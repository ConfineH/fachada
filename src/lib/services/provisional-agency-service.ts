import { randomUUID } from "node:crypto";

import { z } from "zod";

import { isConfirmedStreetAddress } from "@/lib/domain/agency-presence";
import { buildAgencySlug, ensureUniqueSlug } from "@/lib/domain/agency-slug";
import { brandSlugFromName, presenceCities, servesCity } from "@/lib/domain/company-presence";
import {
  decideFichaIntake,
  fichaQueueNote,
  isPortalOfficeUrl,
  pendingReviewInput,
  type FichaQueueReason,
} from "@/lib/domain/ficha-intake";
import {
  collectAgencyMatches,
  nameIsCityLabel,
  normalizeAgencyName,
} from "@/lib/domain/match";
import {
  reviewAllowedNames,
  screenReviewText,
} from "@/lib/domain/review-prefilter";
import type { Agency, AgencyLocation, Review, User } from "@/lib/domain/types";
import type { Repository } from "@/lib/repositories/types";
import { ReviewError, ReviewService } from "@/lib/services/review-service";

const listingSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Indica el nombre de la inmobiliaria")
    .max(120),
  city: z.string().trim().min(2, "Indica la ciudad").max(80),
  address: z.string().trim().max(180).optional(),
  website: z.string().trim().max(300).optional(),
  idealistaUrl: z.string().trim().max(500).optional(),
});

const textSchema = z.object({
  title: z.string().optional(),
  narrative: z.string().optional(),
  pros: z.string().optional(),
  cons: z.string().optional(),
  publicName: z.string().optional(),
  anonymous: z.boolean().optional(),
  experienceCity: z.string().optional(),
});

export class ProvisionalAgencyService {
  constructor(
    private readonly repo: Repository,
    private readonly reviews: ReviewService,
  ) {}

  async publishWithReview(
    user: User | undefined,
    input: unknown,
    options: { evidencePath?: string } = {},
  ) {
    const listing = listingSchema.parse(input);
    const text = textSchema.parse(input);
    if (!user) {
      throw new ReviewError("Account verification required");
    }
    if (
      nameIsCityLabel(listing.name, listing.city) ||
      (await this.nameIsKnownCity(listing.name))
    ) {
      throw new ReviewError(
        "Indica el nombre comercial. Una ciudad no crea una ficha.",
      );
    }
    const identified = await this.identifiedHits(listing.name);
    const decision = decideFichaIntake({
      identified,
      city: listing.city,
      address: listing.address,
      portalUrl: listing.idealistaUrl,
    });
    const existing =
      decision.kind === "reuse"
        ? await this.repo.findAgencyById(decision.agencyId)
        : null;
    if (decision.kind === "reuse" && !existing) {
      throw new ReviewError("No se ha podido abrir la ficha existente.");
    }
    const screen = screenReviewText({
      title: text.title,
      body: text.narrative,
      pros: text.pros,
      cons: text.cons,
      publicName: text.anonymous === false ? text.publicName : undefined,
      allowedNames: reviewAllowedNames({
        name: existing?.name ?? listing.name,
        legalName: existing?.legalName,
        brandName: existing?.brandName ?? listing.name,
        cities: [text.experienceCity, listing.city, existing?.city],
      }),
    });
    if (screen.outcome === "block") {
      throw new ReviewError(screen.hits.map((hit) => hit.message).join(" "));
    }

    if (decision.kind === "queue") {
      await this.queueFicha(user, listing, decision.reason, input, options.evidencePath);
      return {
        agency: null,
        review: null,
        createdAgency: false,
        queued: true,
        queueReason: decision.reason,
      };
    }

    let createdId: string | null = null;
    try {
      const agency = existing ?? (await this.createProvisional(listing));
      if (!existing) createdId = agency.id;
      else await this.ensureOffice(agency, listing);
      const review = await this.reviews.create(
        user,
        {
          ...(typeof input === "object" && input ? input : {}),
          agencyId: agency.id,
        },
        options,
      );
      return {
        agency,
        review,
        createdAgency: !existing,
        queued: false,
      };
    } catch (error) {
      if (createdId) await this.repo.deleteAgency(createdId);
      throw error;
    }
  }

  private async nameIsKnownCity(name: string) {
    const label = normalizeAgencyName(name);
    if (!label) return false;
    const agencies = await this.repo.listAgencies();
    if (agencies.some((agency) => normalizeAgencyName(agency.city) === label)) {
      return true;
    }
    const locations = await this.repo.listPublishedLocations();
    return locations.some((location) => normalizeAgencyName(location.city) === label);
  }

  private async identifiedHits(name: string) {
    const [agencies, aliases, locations] = await Promise.all([
      this.repo.listAgencies(),
      this.repo.listAllAliases(),
      this.repo.listPublishedLocations(),
    ]);
    return collectAgencyMatches(name, agencies, aliases).identified.flatMap((hit) => {
      const agency = agencies.find((item) => item.id === hit.id);
      if (!agency) return [];
      const offices = locations.filter((location) => location.agencyId === agency.id);
      return [{
        id: hit.id,
        band: hit.band === "probable" ? ("probable" as const) : ("exact" as const),
        city: agency.city,
        cities: presenceCities(agency, offices),
        addresses: [agency.address, ...offices.map((location) => location.address)],
        cif: agency.cif,
      }];
    });
  }

  private async queueFicha(
    user: User,
    listing: { name: string; city: string; address?: string; idealistaUrl?: string },
    reason: FichaQueueReason,
    input: unknown,
    evidencePath?: string,
  ) {
    const portal = isPortalOfficeUrl(listing.idealistaUrl)
      ? listing.idealistaUrl?.trim()
      : undefined;
    await this.repo.createAgencySubmission({
      id: randomUUID(),
      userId: user.id,
      name: listing.name.trim(),
      city: listing.city.trim(),
      postalCode: "",
      address: listing.address?.trim() ?? "",
      noPhoneOnline: true,
      idealistaUrl: portal,
      note: fichaQueueNote(reason),
      pendingReview: {
        input: pendingReviewInput(input),
        evidencePath,
      },
      status: "pendiente",
      createdAt: new Date(),
    });
  }

  private async ensureOffice(
    agency: Agency,
    listing: { city: string; address?: string },
  ) {
    if (!isConfirmedStreetAddress(listing.address ?? "")) return;
    const locations = await this.repo.listLocationsByAgency(agency.id);
    if (servesCity(agency, locations, listing.city)) return;
    const location: AgencyLocation = {
      id: randomUUID(),
      agencyId: agency.id,
      kind: "branch",
      status: "publicado",
      address: listing.address!.trim(),
      city: listing.city.trim(),
      postalCode: "",
      createdAt: new Date(),
    };
    await this.repo.createLocation(location);
  }

  private async createProvisional(listing: {
    name: string;
    city: string;
    address?: string;
  }): Promise<Agency> {
    const base = buildAgencySlug(listing.name, listing.city);
    const unique = await this.uniqueSlug(base);
    const agency: Agency = {
      id: randomUUID(),
      slug: unique,
      name: listing.name.trim(),
      brandSlug: brandSlugFromName(listing.name),
      brandName: listing.name.trim(),
      address: listing.address?.trim() ?? "",
      city: listing.city.trim(),
      postalCode: "",
      phonePublished: false,
      phone: "",
      email: "",
      claimed: false,
      verified: false,
      premium: false,
      provisional: true,
      createdAt: new Date(),
    };
    await this.repo.createAgency(agency);
    return agency;
  }

  private async uniqueSlug(base: string) {
    const taken = new Set(
      (await this.repo.listAgencies()).map((agency) => agency.slug),
    );
    return ensureUniqueSlug(base, (candidate) => taken.has(candidate));
  }
}

export type ProvisionalReviewResult = {
  agency: Agency | null;
  review: Review | null;
  createdAgency: boolean;
  queued: boolean;
  queueReason?: FichaQueueReason;
};
