import { randomUUID } from "node:crypto";

import { isConfirmedStreetAddress } from "@/lib/domain/agency-presence";
import { buildAgencySlug } from "@/lib/domain/agency-slug";
import { brandSlugFromName, companyKey, servesCity } from "@/lib/domain/company-presence";
import { isAccountVerified } from "@/lib/domain/identity";
import type { Agency, AgencyLocation, AgencySubmission, User } from "@/lib/domain/types";
import { agencySubmissionInputSchema } from "@/lib/domain/validation";
import { notifyModerationQueue } from "@/lib/ops/moderation-alert";
import type { Repository } from "@/lib/repositories/types";
import type { EmailProvider } from "@/lib/services/email-provider";
import type { ReviewService } from "@/lib/services/review-service";

export type SubmissionApproval =
  | { decision: "reuse"; agencyId: string }
  | { decision: "create" };

export class AgencySubmissionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AgencySubmissionError";
  }
}

export class AgencySubmissionService {
  constructor(
    private readonly repo: Repository,
    private readonly email?: EmailProvider,
    private readonly reviews?: ReviewService,
  ) {}

  async submit(user: User | undefined, input: unknown): Promise<AgencySubmission> {
    if (!isAccountVerified(user)) {
      throw new AgencySubmissionError("Account verification required");
    }

    const data = agencySubmissionInputSchema.parse(input);

    const existing = await this.findSameCompany(data.name);
    if (existing) {
      const locations = await this.repo.listLocationsByAgency(existing.id);
      if (servesCity(existing, locations, data.city)) {
        throw new AgencySubmissionError(
          "Esa inmobiliaria ya está en esa ciudad. Búscala y deja tu reseña.",
        );
      }
    }

    const pending = await this.repo.listAgencySubmissions();
    const duplicatePending = pending.some(
      (s) =>
        s.status === "pendiente" &&
        companyKey(s.name) === companyKey(data.name) &&
        s.city.trim().toLowerCase() === data.city.trim().toLowerCase(),
    );
    if (duplicatePending) {
      throw new AgencySubmissionError(
        "Ya hay una solicitud pendiente para esa inmobiliaria. La revisaremos pronto.",
      );
    }

    const submission: AgencySubmission = {
      id: randomUUID(),
      userId: user.id,
      name: data.name,
      city: data.city,
      postalCode: data.postalCode,
      address: data.address,
      noPhoneOnline: data.noPhoneOnline,
      phone: data.noPhoneOnline ? undefined : data.phone,
      email: data.email,
      website: data.website,
      idealistaUrl: data.idealistaUrl,
      note: data.note,
      status: "pendiente",
      createdAt: new Date(),
    };

    await this.repo.createAgencySubmission(submission);
    await notifyModerationQueue(this.email, {
      kind: "Inmobiliaria sugerida",
      detail: `${submission.name} (${submission.city}).`,
    });
    return submission;
  }

  async approve(
    submissionId: string,
    approval?: SubmissionApproval,
  ): Promise<Agency> {
    const current = await this.repo.findAgencySubmissionById(submissionId);
    if (!current) throw new AgencySubmissionError("Submission not found");
    const finished = await this.agencyIfAlreadyApproved(current);
    if (finished) return finished;
    if (current.status !== "pendiente") {
      throw new AgencySubmissionError("Submission already resolved");
    }
    const homonyms = await this.sameNameAgencies(current.name);
    const needsChoice = Boolean(current.pendingReview) && homonyms.length > 0;
    if (needsChoice && !approval) {
      throw new AgencySubmissionError(
        "Elige si la reseña reutiliza una ficha existente o abre una empresa independiente.",
      );
    }
    if (approval?.decision === "reuse") {
      const chosen = await this.repo.findAgencyById(approval.agencyId);
      if (!chosen) throw new AgencySubmissionError("La ficha elegida no existe.");
    }
    const claimed = await this.repo.tryClaimAgencySubmission(submissionId);
    if (!claimed) {
      const again = await this.repo.findAgencySubmissionById(submissionId);
      const done = again ? await this.agencyIfAlreadyApproved(again) : null;
      if (done) return done;
      throw new AgencySubmissionError(
        "La solicitud ya se está aprobando. Espera un momento y vuelve a intentarlo.",
      );
    }

    const submission = (await this.repo.findAgencySubmissionById(submissionId)) ?? current;
    const chosen =
      approval?.decision === "reuse"
        ? await this.repo.findAgencyById(approval.agencyId)
        : null;
    const existing =
      approval?.decision === "create" || needsChoice
        ? null
        : await this.findSameCompany(submission.name);
    let createdId: string | null = null;
    let agency: Agency;
    try {
      if (chosen) {
        agency = chosen;
        await this.addOfficeIfNew(chosen, submission);
      } else if (existing) {
        agency = existing;
        await this.addOfficeIfNew(existing, submission);
      } else {
        agency = await this.createAgencyFromSubmission(submission);
        createdId = agency.id;
      }
      await this.publishQueuedReview(submission, agency);
      submission.status = "aprobado";
      submission.resolvedAt = new Date();
      submission.createdAgencyId = agency.id;
      submission.createdAgencySlug = agency.slug;
      submission.approvalClaimedAt = undefined;
      await this.repo.updateAgencySubmission(submission);
      return agency;
    } catch (error) {
      if (createdId) await this.repo.deleteAgency(createdId);
      await this.repo.releaseAgencySubmissionClaim(submissionId);
      throw error;
    }
  }

  private async agencyIfAlreadyApproved(submission: AgencySubmission) {
    if (submission.status !== "aprobado" || !submission.createdAgencyId) return null;
    return this.repo.findAgencyById(submission.createdAgencyId);
  }

  private async publishQueuedReview(submission: AgencySubmission, agency: Agency) {
    if (!submission.pendingReview) return;
    if (!this.reviews) {
      throw new AgencySubmissionError("No se puede publicar la reseña en cola.");
    }
    const user = await this.repo.findUserById(submission.userId);
    if (!user) throw new AgencySubmissionError("La cuenta que envió la reseña ya no existe.");
    const own = await this.repo.listReviewsByUser(user.id);
    if (own.some((review) => review.agencyId === agency.id && !review.deletedAt)) return;
    await this.reviews.create(
      user,
      { ...submission.pendingReview.input, agencyId: agency.id },
      { evidencePath: submission.pendingReview.evidencePath },
    );
  }

  private async createAgencyFromSubmission(submission: AgencySubmission) {

    const baseSlug = buildAgencySlug(submission.name);
    const slugFinal = await this.resolveUniqueSlug(baseSlug);

    const phonePublished = !submission.noPhoneOnline;
    const agency: Agency = {
      id: randomUUID(),
      slug: slugFinal,
      name: submission.name.trim(),
      brandSlug: brandSlugFromName(submission.name),
      brandName: submission.name.trim(),
      address: submission.address.trim(),
      city: submission.city.trim(),
      postalCode: submission.postalCode.trim(),
      phonePublished,
      phone: phonePublished ? submission.phone!.trim() : "",
      email: submission.email?.trim() ?? "",
      website: submission.website,
      idealistaUrl: submission.idealistaUrl,
      claimed: false,
      verified: false,
      premium: false,
      createdAt: new Date(),
    };

    await this.repo.createAgency(agency);
    return agency;
  }

  private async addOfficeIfNew(agency: Agency, submission: AgencySubmission) {
    const locations = await this.repo.listLocationsByAgency(agency.id);
    if (
      !isConfirmedStreetAddress(submission.address) ||
      servesCity(agency, locations, submission.city)
    ) {
      return;
    }
    const location: AgencyLocation = {
      id: randomUUID(),
      agencyId: agency.id,
      kind: "branch",
      status: "publicado",
      address: submission.address.trim(),
      city: submission.city.trim(),
      postalCode: submission.postalCode.trim(),
      createdAt: new Date(),
    };
    await this.repo.createLocation(location);
  }

  private async sameNameAgencies(name: string) {
    const key = companyKey(name);
    const agencies = await this.repo.listAgencies();
    return agencies.filter((agency) => companyKey(agency.name) === key);
  }

  private async findSameCompany(name: string) {
    const [first] = await this.sameNameAgencies(name);
    return first ?? null;
  }

  private async resolveUniqueSlug(base: string) {
    let slug = base;
    let i = 2;
    while (await this.repo.findAgencyBySlug(slug)) {
      slug = `${base}-${i}`;
      i += 1;
    }
    return slug;
  }

  async reject(submissionId: string) {
    const submission = await this.repo.findAgencySubmissionById(submissionId);
    if (!submission) throw new AgencySubmissionError("Submission not found");
    if (submission.status !== "pendiente") {
      throw new AgencySubmissionError("Submission already resolved");
    }
    submission.status = "rechazado";
    submission.resolvedAt = new Date();
    await this.repo.updateAgencySubmission(submission);
    return submission;
  }
}
