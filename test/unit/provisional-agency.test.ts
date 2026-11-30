import { beforeEach, describe, expect, it } from "vitest";

import { agencyPlaceKey } from "@/lib/domain/agency-identity";
import { REVIEW_TERMS_VERSION } from "@/lib/domain/review-authenticity";
import { isPublicReview } from "@/lib/domain/review-visibility";
import { MemoryStore } from "@/lib/repositories/memory-store";
import { AdminService } from "@/lib/services/admin-service";
import {
  AgencySubmissionError,
  AgencySubmissionService,
} from "@/lib/services/agency-submission-service";
import { ClaimService } from "@/lib/services/claim-service";
import { ProvisionalAgencyService } from "@/lib/services/provisional-agency-service";
import { ReviewError, ReviewService } from "@/lib/services/review-service";

const PROS = "La gestión fue rápida y clara en todo momento.";
const CONS = "Algún retraso menor contestando correos por la tarde.";

describe("provisional agency from a review", () => {
  let store: MemoryStore;
  let service: ProvisionalAgencyService;
  let admin: AdminService;

  beforeEach(() => {
    store = new MemoryStore();
    const reviews = new ReviewService(store);
    service = new ProvisionalAgencyService(store, reviews);
    admin = new AdminService(
      store,
      new ClaimService(store, false),
      new AgencySubmissionService(store, undefined, reviews),
    );
  });

  async function author() {
    const user = await store.createUser({ email: "ana@gmail.com" });
    user.emailVerified = true;
    await store.updateUser(user);
    return user;
  }

  function opened(
    result: Awaited<ReturnType<ProvisionalAgencyService["publishWithReview"]>>,
  ) {
    if (!result.agency || !result.review) {
      throw new Error("expected an agency and a review");
    }
    return { ...result, agency: result.agency, review: result.review };
  }

  function payload(overrides: Record<string, unknown> = {}) {
    return {
      name: "Fincas del Río",
      city: "Madrid",
      address: "Calle de Atocha 10",
      role: "inquilino",
      rating: 3,
      title: "Tardaron con la fianza",
      narrative: "Tardaron tres semanas en devolver la fianza del piso.",
      pros: PROS,
      cons: CONS,
      experienceDate: new Date().toISOString().slice(0, 10),
      experienceType: "alquiler",
      experienceCity: "Madrid",
      firstHandAttested: true,
      noIncentiveAttested: true,
      noConflictAttested: true,
      termsAccepted: true,
      termsVersion: REVIEW_TERMS_VERSION,
      ...overrides,
    };
  }

  it("normalizes name and city for dedup", () => {
    expect(agencyPlaceKey("  Fincas   García ", "Málaga")).toBe(
      agencyPlaceKey("fincas garcia", "malaga"),
    );
  });

  it("does not create a ficha named only after a city", async () => {
    const user = await author();
    const before = (await store.listAgencies()).length;
    await expect(
      service.publishWithReview(user, payload({ name: "Madrid", city: "Madrid" })),
    ).rejects.toThrow(/nombre comercial/);
    expect((await store.listAgencies()).length).toBe(before);
  });

  it("reuses the ficha when an alias confirms the name", async () => {
    const user = await author();
    const before = (await store.listAgencies()).length;
    const result = await service.publishWithReview(
      user,
      payload({ name: "Sol Gestión", city: "Madrid", address: "" }),
    );
    expect(result.queued).toBe(false);
    expect(result.createdAgency).toBe(false);
    expect(result.agency?.slug).toBe("inmobiliaria-sol-madrid");
    expect((await store.listAgencies()).length).toBe(before);
    expect(result.review?.agencyId).toBe(result.agency?.id);
  });

  it("queues a probable name instead of opening another ficha", async () => {
    const user = await author();
    const before = (await store.listAgencies()).length;
    const queued = await service.publishWithReview(
      user,
      payload({
        name: "Inmobiliaria Sol Centro",
        city: "Madrid",
        address: "Calle de Atocha 10",
        website: "https://www.inmobiliariasol.es",
      }),
    );
    expect(queued.queued).toBe(true);
    expect(queued.queueReason).toBe("identity");
    expect(queued.agency).toBeNull();
    expect((await store.listAgencies()).length).toBe(before);
    const pending = await store.listAgencySubmissions();
    expect(pending[0]?.note).toMatch(/Revisar la identidad/);
    expect(pending[0]?.pendingReview?.input).not.toHaveProperty("website");
    expect(pending[0]?.pendingReview?.input).toMatchObject({ narrative: payload().narrative });
  });

  it("does not attribute an exact name in another city", async () => {
    const user = await author();
    const before = (await store.listAgencies()).length;
    const queued = await service.publishWithReview(
      user,
      payload({
        name: "Inmobiliaria Sol",
        city: "Valencia",
        address: "Calle Colón 8",
      }),
    );
    expect(queued.queued).toBe(true);
    expect(queued.queueReason).toBe("identity");
    expect((await store.listAgencies()).length).toBe(before);
  });

  it("approves a queued ficha once when the action is repeated", async () => {
    const user = await author();
    await service.publishWithReview(
      user,
      payload({ name: "Oficina Doble", city: "Bilbao", address: "" }),
    );
    const [submission] = await store.listAgencySubmissions();
    const [first, second] = await Promise.allSettled([
      admin.approveAgencySubmission(submission.id),
      admin.approveAgencySubmission(submission.id),
    ]);
    const fulfilled = [first, second].filter((result) => result.status === "fulfilled");
    expect(fulfilled).toHaveLength(1);
    const again = await admin.approveAgencySubmission(submission.id);
    expect(again.id).toBe(fulfilled[0]?.status === "fulfilled" ? fulfilled[0].value.id : "");
    const agencies = (await store.listAgencies()).filter((agency) => agency.name === "Oficina Doble");
    expect(agencies).toHaveLength(1);
    expect(await store.listReviewsByAgency(agencies[0].id)).toHaveLength(1);
  });

  it("does not attach a homonym until the moderator chooses", async () => {
    const owner = await author();
    const madrid = opened(
      await service.publishWithReview(
        owner,
        payload({ name: "Norte Gestión", city: "Madrid", address: "Calle Mayor 12" }),
      ),
    );
    madrid.agency.cif = "B11111111";
    await store.updateAgency(madrid.agency);

    const other = await store.createUser({ email: "luis@gmail.com" });
    other.emailVerified = true;
    await store.updateUser(other);
    const queued = await service.publishWithReview(
      other,
      payload({ name: "Norte Gestión", city: "Valencia", address: "Calle Colón 8" }),
    );
    expect(queued.queueReason).toBe("identity");
    const [submission] = (await store.listAgencySubmissions()).filter(
      (item) => item.city === "Valencia",
    );

    await expect(admin.approveAgencySubmission(submission.id)).rejects.toBeInstanceOf(
      AgencySubmissionError,
    );
    expect(await store.listReviewsByAgency(madrid.agency.id)).toHaveLength(1);

    const independent = await admin.approveAgencySubmission(submission.id, {
      decision: "create",
    });
    expect(independent.id).not.toBe(madrid.agency.id);
    expect(independent.city).toBe("Valencia");
    expect(independent.cif).toBeUndefined();
    expect(await store.listReviewsByAgency(madrid.agency.id)).toHaveLength(1);
    const createdReviews = await store.listReviewsByAgency(independent.id);
    expect(createdReviews).toHaveLength(1);

    const third = await store.createUser({ email: "marta@gmail.com" });
    third.emailVerified = true;
    await store.updateUser(third);
    await service.publishWithReview(
      third,
      payload({ name: "Norte Gestión", city: "Bilbao", address: "Gran Vía 4" }),
    );
    const bilbao = (await store.listAgencySubmissions()).find((item) => item.city === "Bilbao");
    const reused = await admin.approveAgencySubmission(bilbao!.id, {
      decision: "reuse",
      agencyId: madrid.agency.id,
    });
    expect(reused.id).toBe(madrid.agency.id);
    expect(await store.listReviewsByAgency(madrid.agency.id)).toHaveLength(2);
    const named = (await store.listAgencies()).filter(
      (agency) => agency.name === "Norte Gestión",
    );
    expect(named).toHaveLength(2);
    expect(named.map((agency) => agency.cif).filter(Boolean)).toEqual(["B11111111"]);
  });

  it("publishes the review on a provisional ficha", async () => {
    const user = await author();
    const before = (await store.listAgencies()).length;
    const result = opened(await service.publishWithReview(user, payload()));

    expect(result.createdAgency).toBe(true);
    expect(result.agency.provisional).toBe(true);
    expect(result.agency.address).toBe("Calle de Atocha 10");
    expect(result.review.moderated).toBe(true);
    expect(isPublicReview(result.review)).toBe(true);
    expect((await store.listAgencies()).length).toBe(before + 1);
  });

  it("queues a ficha that only has a name and a city", async () => {
    const user = await author();
    const before = (await store.listAgencies()).length;
    const result = await service.publishWithReview(
      user,
      payload({ address: "", website: "https://www.fincasdelrio.es" }),
    );
    expect(result.queued).toBe(true);
    expect(result.queueReason).toBe("insufficient");
    expect((await store.listAgencies()).length).toBe(before);
  });

  it("publishes a provisional ficha from a portal profile", async () => {
    const user = await author();
    const result = await service.publishWithReview(
      user,
      payload({
        address: "",
        idealistaUrl: "https://www.idealista.com/inmobiliaria/fincas-del-rio/",
      }),
    );
    expect(result.queued).toBe(false);
    expect(result.agency?.provisional).toBe(true);
    expect(result.review?.moderated).toBe(true);
  });

  it("publishes the queued review only after the ficha is approved", async () => {
    const user = await author();
    const queued = await service.publishWithReview(
      user,
      payload({ name: "Oficina Sin Calle", city: "Bilbao", address: "" }),
    );
    expect(queued.queued).toBe(true);
    const [submission] = await store.listAgencySubmissions();
    const agency = await admin.approveAgencySubmission(submission.id);
    expect(agency.provisional).toBeUndefined();
    const reviews = await store.listReviewsByAgency(agency.id);
    expect(reviews).toHaveLength(1);
    expect(reviews[0]?.moderated).toBe(true);
    expect(isPublicReview(reviews[0]!)).toBe(true);
  });

  it("attaches the review to the existing ficha instead of duplicating", async () => {
    const user = await author();
    const before = (await store.listAgencies()).length;
    const result = opened(
      await service.publishWithReview(
        user,
        payload({
          name: "  inmobiliaria   sol ",
          city: "madrid",
          address: "",
        }),
      ),
    );

    expect(result.createdAgency).toBe(false);
    expect(result.agency.slug).toBe("inmobiliaria-sol-madrid");
    expect(result.agency.provisional).toBeUndefined();
    expect((await store.listAgencies()).length).toBe(before);
    expect(result.review.agencyId).toBe(result.agency.id);
  });

  it("does not create a ficha when the text has a phone", async () => {
    const user = await author();
    const before = (await store.listAgencies()).length;
    await expect(
      service.publishWithReview(
        user,
        payload({
          name: "Agencia Teléfono",
          cons: "Llamad al 600 111 222 y lo explico con calma.",
        }),
      ),
    ).rejects.toBeInstanceOf(ReviewError);
    expect((await store.listAgencies()).length).toBe(before);
  });

  it("keeps an estafa accusation off the public ficha", async () => {
    const user = await author();
    const result = opened(
      await service.publishWithReview(
        user,
        payload({
          name: "Agencia Retenida",
          cons: "Fue una estafa con la fianza y no devolvieron nada.",
        }),
      ),
    );

    expect(result.agency.provisional).toBe(true);
    expect(result.review.moderated).toBe(false);
    expect(isPublicReview(result.review)).toBe(false);
    expect(result.review.prefilterCodes).toContain("crime_accusation");
  });

  it("lets admin verify and merge a provisional ficha", async () => {
    const user = await author();
    const created = opened(
      await service.publishWithReview(
        user,
        payload({ name: "Oficina Norte", city: "Madrid" }),
      ),
    );
    const verified = await admin.verifyProvisionalAgency(created.agency.id);
    expect(verified.provisional).toBe(false);

    const second = opened(
      await service.publishWithReview(
        user,
        payload({
          name: "Oficina Duplicada",
          city: "Valencia",
          title: "Otra experiencia distinta",
        }),
      ),
    );
    const target = created.agency;
    const merged = await admin.mergeProvisionalAgency(second.agency.id, target.slug);
    expect(merged.id).toBe(target.id);
    expect(await store.findAgencyById(second.agency.id)).toBeNull();
    expect(await store.findAgencyIdByLegacySlug(second.agency.slug)).toBe(target.id);
    const reviews = await store.listReviewsByAgency(target.id);
    expect(reviews.some((review) => review.id === second.review.id)).toBe(true);
  });
});
