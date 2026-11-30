import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  Agency,
  AgencyResponse,
  AgencySubmission,
  Claim,
  ContentNotice,
  PendingVerification,
  PublicationMode,
  PublicationPolicy,
  PublicationPolicyChange,
  Review,
  Session,
  User,
} from "@/lib/domain/types";

import {
  mapAgency,
  mapAgencyResponse,
  mapClaim,
  mapContentNotice,
  mapPendingVerification,
  mapReview,
  mapSession,
  mapUser,
  type AgencyRow,
  type AgencyResponseRow,
  type ClaimRow,
  type ContentNoticeRow,
  type PendingVerificationRow,
  type ReviewRow,
  type SessionRow,
  type UserRow,
} from "./mappers";
import type { Repository } from "./types";

function throwIfError(error: { message: string } | null) {
  if (error) throw new Error(error.message);
}

function isMissingPromoTable(message: string) {
  return /promo_visits|schema cache|does not exist/i.test(message);
}

export class SupabaseRepository implements Repository {
  constructor(private readonly client: SupabaseClient) {}

  async findUserByPhone(phone: string) {
    const { data, error } = await this.client
      .from("users")
      .select("*")
      .eq("phone", phone)
      .maybeSingle();
    throwIfError(error);
    return data ? mapUser(data as UserRow) : null;
  }

  async findUserByEmail(email: string) {
    const { data, error } = await this.client
      .from("users")
      .select("*")
      .eq("email", email.toLowerCase())
      .maybeSingle();
    throwIfError(error);
    return data ? mapUser(data as UserRow) : null;
  }

  async findUserById(id: string) {
    const { data, error } = await this.client
      .from("users")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    throwIfError(error);
    return data ? mapUser(data as UserRow) : null;
  }

  async createUser(input: { phone?: string; email?: string }) {
    const { data, error } = await this.client
      .from("users")
      .insert({
        phone: input.phone ?? null,
        email: input.email?.toLowerCase() ?? null,
      })
      .select("*")
      .single();
    throwIfError(error);
    return mapUser(data as UserRow);
  }

  async updateUser(user: User) {
    const { error } = await this.client
      .from("users")
      .update({
        phone: user.phone ?? null,
        email: user.email?.toLowerCase() ?? null,
        phone_verified: user.phoneVerified,
        email_verified: user.emailVerified,
        last_activity_at: user.lastActivityAt.toISOString(),
      })
      .eq("id", user.id);
    throwIfError(error);
  }

  async savePendingVerification(verification: PendingVerification) {
    const { error } = await this.client.from("pending_verifications").upsert({
      phone: verification.phone,
      code: verification.code,
      expires_at: verification.expiresAt.toISOString(),
    });
    throwIfError(error);
  }

  async getPendingVerification(phone: string) {
    const { data, error } = await this.client
      .from("pending_verifications")
      .select("*")
      .eq("phone", phone)
      .maybeSingle();
    throwIfError(error);
    return data
      ? mapPendingVerification(data as PendingVerificationRow)
      : null;
  }

  async deletePendingVerification(phone: string) {
    const { error } = await this.client
      .from("pending_verifications")
      .delete()
      .eq("phone", phone);
    throwIfError(error);
  }

  async savePendingEmailVerification(verification: {
    email: string;
    code: string;
    expiresAt: Date;
  }) {
    const { error } = await this.client
      .from("pending_email_verifications")
      .upsert({
        email: verification.email.toLowerCase(),
        code: verification.code,
        expires_at: verification.expiresAt.toISOString(),
      });
    throwIfError(error);
  }

  async getPendingEmailVerification(email: string) {
    const { data, error } = await this.client
      .from("pending_email_verifications")
      .select("*")
      .eq("email", email.toLowerCase())
      .maybeSingle();
    throwIfError(error);
    return data
      ? {
          email: data.email as string,
          code: data.code as string,
          expiresAt: new Date(data.expires_at as string),
        }
      : null;
  }

  async deletePendingEmailVerification(email: string) {
    const { error } = await this.client
      .from("pending_email_verifications")
      .delete()
      .eq("email", email.toLowerCase());
    throwIfError(error);
  }

  async createSession(session: Session) {
    const { error } = await this.client.from("sessions").insert({
      token: session.token,
      user_id: session.userId,
      expires_at: session.expiresAt.toISOString(),
    });
    throwIfError(error);
  }

  async findSessionByToken(token: string) {
    const { data, error } = await this.client
      .from("sessions")
      .select("*")
      .eq("token", token)
      .maybeSingle();
    throwIfError(error);
    return data ? mapSession(data as SessionRow) : null;
  }

  async listAgencies() {
    const { data, error } = await this.client.from("agencies").select("*");
    throwIfError(error);
    return (data as AgencyRow[]).map(mapAgency);
  }

  async findAgencyById(id: string) {
    const { data, error } = await this.client
      .from("agencies")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    throwIfError(error);
    return data ? mapAgency(data as AgencyRow) : null;
  }

  async findAgencyBySlug(slug: string) {
    const { data, error } = await this.client
      .from("agencies")
      .select("*")
      .eq("slug", slug)
      .maybeSingle();
    throwIfError(error);
    return data ? mapAgency(data as AgencyRow) : null;
  }

  async findAgencyIdByLegacySlug(slug: string) {
    const { data, error } = await this.client
      .from("agency_slug_redirects")
      .select("agency_id")
      .eq("slug", slug)
      .maybeSingle();
    throwIfError(error);
    return (data?.agency_id as string | undefined) ?? null;
  }

  async updateAgency(agency: Agency) {
    const { error } = await this.client
      .from("agencies")
      .update({
        slug: agency.slug,
        name: agency.name,
        cif: agency.cif ?? null,
        address: agency.address,
        city: agency.city,
        postal_code: agency.postalCode,
        phone: agency.phone,
        phone_published: agency.phonePublished,
        email: agency.email,
        legal_name: agency.legalName ?? null,
        legal_address: agency.legalAddress ?? null,
        website: agency.website ?? null,
        google_maps_url: agency.googleMapsUrl ?? null,
        idealista_url: agency.idealistaUrl ?? null,
        fotocasa_url: agency.fotocasaUrl ?? null,
        claimed: agency.claimed,
        verified: agency.verified,
        premium: agency.premium,
        logo_path: agency.logoPath ?? null,
        brand_slug: agency.brandSlug ?? null,
        brand_name: agency.brandName ?? null,
        ...(agency.provisional !== undefined
          ? { provisional: agency.provisional }
          : {}),
      })
      .eq("id", agency.id);
    throwIfError(error);
  }

  async createAgency(agency: Agency) {
    const { error } = await this.client.from("agencies").insert({
      id: agency.id,
      slug: agency.slug,
      name: agency.name,
      cif: agency.cif ?? null,
      legal_name: agency.legalName ?? null,
      legal_address: agency.legalAddress ?? null,
      address: agency.address,
      city: agency.city,
      postal_code: agency.postalCode,
      phone: agency.phone,
      phone_published: agency.phonePublished,
      email: agency.email,
      website: agency.website ?? null,
      google_maps_url: agency.googleMapsUrl ?? null,
      idealista_url: agency.idealistaUrl ?? null,
      fotocasa_url: agency.fotocasaUrl ?? null,
      claimed: agency.claimed,
      verified: agency.verified,
      premium: agency.premium,
      logo_path: agency.logoPath ?? null,
      brand_slug: agency.brandSlug ?? null,
      brand_name: agency.brandName ?? null,
      created_at: agency.createdAt.toISOString(),
      ...(agency.provisional ? { provisional: true } : {}),
    });
    throwIfError(error);
  }

  async listReviewsByAgency(agencyId: string) {
    const { data, error } = await this.client
      .from("reviews")
      .select("*")
      .eq("agency_id", agencyId);
    throwIfError(error);
    return (data as ReviewRow[]).map(mapReview);
  }

  async listReviewsByUser(userId: string) {
    const { data, error } = await this.client
      .from("reviews")
      .select("*")
      .eq("user_id", userId);
    throwIfError(error);
    return (data as ReviewRow[]).map(mapReview);
  }

  async listAllReviews() {
    const { data, error } = await this.client
      .from("reviews")
      .select("*")
      .order("created_at", { ascending: false });
    throwIfError(error);
    return (data as ReviewRow[]).map(mapReview);
  }

  async listReviewVisibility() {
    const pageSize = 1000;
    const rows: {
      agencyId: string;
      moderated: boolean;
      flagged: boolean;
      deletedAt?: Date;
      experienceCity?: string;
    }[] = [];

    for (let from = 0; ; from += pageSize) {
      const { data, error } = await this.client
        .from("reviews")
        .select("agency_id, moderated, flagged, deleted_at, experience_city")
        .order("id", { ascending: true })
        .range(from, from + pageSize - 1);
      throwIfError(error);
      const batch = (data ?? []) as {
        agency_id: string;
        moderated: boolean;
        flagged: boolean;
        deleted_at: string | null;
        experience_city: string | null;
      }[];
      for (const row of batch) {
        rows.push({
          agencyId: row.agency_id,
          moderated: row.moderated,
          flagged: row.flagged,
          deletedAt: row.deleted_at ? new Date(row.deleted_at) : undefined,
          experienceCity: row.experience_city?.trim() || undefined,
        });
      }
      if (batch.length < pageSize) break;
    }

    return rows;
  }

  async findReviewById(id: string) {
    const { data, error } = await this.client
      .from("reviews")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    throwIfError(error);
    return data ? mapReview(data as ReviewRow) : null;
  }

  async updateReview(review: Review) {
    const { error } = await this.client
      .from("reviews")
      .update({
        rating: review.rating,
        title: review.title,
        body: review.body,
        pros: review.pros ?? null,
        cons: review.cons ?? null,
        anonymous: review.anonymous,
        public_name: review.publicName ?? null,
        would_recommend: review.wouldRecommend ?? null,
        incident_tags: review.incidentTags,
        incident_sentiments: review.incidentSentiments,
        helpful_count: review.helpfulCount,
        verification_level: review.verificationLevel,
        moderated: review.moderated,
        flagged: review.flagged,
        moderation_reason: review.moderationReason ?? null,
        moderated_at: review.moderatedAt?.toISOString() ?? null,
        edited_at: review.editedAt?.toISOString() ?? null,
        deleted_at: review.deletedAt?.toISOString() ?? null,
        prefilter_outcome: review.prefilterOutcome ?? null,
        prefilter_codes: review.prefilterCodes ?? [],
        prefilter_reasons: review.prefilterReasons ?? [],
      })
      .eq("id", review.id);
    throwIfError(error);
  }

  async createReview(review: Review) {
    const { error } = await this.client.from("reviews").insert({
      id: review.id,
      user_id: review.userId,
      agency_id: review.agencyId,
      role: review.role,
      rating: review.rating,
      title: review.title,
      body: review.body,
      pros: review.pros ?? null,
      cons: review.cons ?? null,
      anonymous: review.anonymous,
      public_name: review.publicName ?? null,
      would_recommend: review.wouldRecommend ?? null,
      helpful_count: review.helpfulCount,
      incident_tags: review.incidentTags,
      incident_sentiments: review.incidentSentiments,
      experience_date: review.experienceDate.toISOString().slice(0, 10),
      experience_type: review.experienceType,
      experience_city: review.experienceCity ?? null,
      first_hand_attested: review.firstHandAttested,
      no_incentive_attested: review.noIncentiveAttested,
      no_conflict_attested: review.noConflictAttested,
      verification_level: review.verificationLevel,
      identity_verification: review.identityVerification,
      evidence_path: review.evidencePath ?? null,
      evidence_delete_after: review.evidenceDeleteAfter?.toISOString() ?? null,
      terms_version: review.termsVersion,
      terms_accepted_at: review.termsAcceptedAt.toISOString(),
      created_at: review.createdAt.toISOString(),
      edited_at: review.editedAt?.toISOString() ?? null,
      deleted_at: review.deletedAt?.toISOString() ?? null,
      moderated: review.moderated,
      flagged: review.flagged,
      moderation_reason: review.moderationReason ?? null,
      moderated_at: review.moderatedAt?.toISOString() ?? null,
      prefilter_outcome: review.prefilterOutcome ?? null,
      prefilter_codes: review.prefilterCodes ?? [],
      prefilter_reasons: review.prefilterReasons ?? [],
      origen: review.origen ?? null,
    });
    throwIfError(error);
  }

  async addReviewHelpful(userId: string, reviewId: string) {
    const { error } = await this.client.from("review_helpful").insert({
      user_id: userId,
      review_id: reviewId,
    });
    if (error?.code === "23505") {
      const review = await this.findReviewById(reviewId);
      return { added: false, helpfulCount: review?.helpfulCount ?? 0 };
    }
    throwIfError(error);

    const { count, error: countError } = await this.client
      .from("review_helpful")
      .select("*", { count: "exact", head: true })
      .eq("review_id", reviewId);
    throwIfError(countError);
    const helpfulCount = count ?? 0;
    const { error: updateError } = await this.client
      .from("reviews")
      .update({ helpful_count: helpfulCount })
      .eq("id", reviewId);
    throwIfError(updateError);
    return { added: true, helpfulCount };
  }

  async createContentNotice(notice: ContentNotice) {
    const review = await this.findReviewById(notice.reviewId);
    if (!review) throw new Error("Review not found");
    const { error } = await this.client.from("content_notices").insert({
      id: notice.id,
      review_id: notice.reviewId,
      reporter_name: notice.reporterName,
      reporter_email: notice.reporterEmail,
      reporter_ip: notice.reporterIp ?? null,
      relationship: notice.relationship ?? null,
      category: notice.category,
      exact_excerpt: notice.exactExcerpt,
      legal_reason: notice.legalReason,
      evidence_url: notice.evidenceUrl ?? null,
      good_faith_attested: notice.goodFaithAttested,
      status: notice.status,
      review_snapshot: {
        title: review.title,
        body: review.body,
        pros: review.pros,
        cons: review.cons,
        agencyId: review.agencyId,
        authorId: review.userId,
      },
      created_at: notice.createdAt.toISOString(),
      acknowledged_at: notice.acknowledgedAt.toISOString(),
    });
    throwIfError(error);
  }

  async listContentNotices() {
    const { data, error } = await this.client
      .from("content_notices")
      .select("*")
      .order("created_at", { ascending: false });
    throwIfError(error);
    return (data as ContentNoticeRow[]).map(mapContentNotice);
  }

  async findContentNoticeById(id: string) {
    const { data, error } = await this.client
      .from("content_notices")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    throwIfError(error);
    return data ? mapContentNotice(data as ContentNoticeRow) : null;
  }

  async updateContentNotice(notice: ContentNotice) {
    const { error } = await this.client
      .from("content_notices")
      .update({
        status: notice.status,
        decided_at: notice.decidedAt?.toISOString() ?? null,
        decision_reason: notice.decisionReason ?? null,
        decision_rule: notice.decisionRule ?? null,
        author_notified_at: notice.authorNotifiedAt?.toISOString() ?? null,
        reporter_notified_at: notice.reporterNotifiedAt?.toISOString() ?? null,
        appealed_at: notice.appealedAt?.toISOString() ?? null,
        appeal_reason: notice.appealReason ?? null,
        appeal_decided_at: notice.appealDecidedAt?.toISOString() ?? null,
        appeal_decision: notice.appealDecision ?? null,
        appeal_decision_reason: notice.appealDecisionReason ?? null,
      })
      .eq("id", notice.id);
    throwIfError(error);
  }

  async listSavedAgencies(userId: string) {
    const { data, error } = await this.client
      .from("saved_agencies")
      .select("agency_id, created_at")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });
    throwIfError(error);
    const rows = (data ?? []) as { agency_id: string }[];
    const agencies = await Promise.all(
      rows.map((row) => this.findAgencyById(row.agency_id)),
    );
    return agencies.filter((agency): agency is Agency => agency !== null);
  }

  async saveAgency(userId: string, agencyId: string) {
    const { error } = await this.client.from("saved_agencies").upsert(
      { user_id: userId, agency_id: agencyId },
      { onConflict: "user_id,agency_id" },
    );
    throwIfError(error);
  }

  async unsaveAgency(userId: string, agencyId: string) {
    const { error } = await this.client
      .from("saved_agencies")
      .delete()
      .eq("user_id", userId)
      .eq("agency_id", agencyId);
    throwIfError(error);
  }

  async isAgencySaved(userId: string, agencyId: string) {
    const { data, error } = await this.client
      .from("saved_agencies")
      .select("agency_id")
      .eq("user_id", userId)
      .eq("agency_id", agencyId)
      .maybeSingle();
    throwIfError(error);
    return Boolean(data);
  }

  async createClaim(claim: Claim) {
    const { error } = await this.client.from("claims").insert({
      id: claim.id,
      agency_id: claim.agencyId,
      user_id: claim.userId,
      contact_name: claim.contactName,
      contact_email: claim.contactEmail,
      contact_phone: claim.contactPhone,
      representative_role: claim.representativeRole,
      company_cif: claim.companyCif ?? null,
      evidence: claim.evidence,
      documentation_urls: claim.documentationUrls,
      attestation_accepted: claim.attestationAccepted,
      business_phone_verified: claim.businessPhoneVerified,
      verification_path: claim.verificationPath,
      work_email_domain_match: claim.workEmailDomainMatch,
      status: claim.status,
      requested_at: claim.requestedAt.toISOString(),
      resolved_at: claim.resolvedAt?.toISOString() ?? null,
    });
    throwIfError(error);
  }

  async listClaims() {
    const { data, error } = await this.client
      .from("claims")
      .select("*")
      .order("requested_at", { ascending: false });
    throwIfError(error);
    return (data as ClaimRow[]).map(mapClaim);
  }

  async findClaimById(id: string) {
    const { data, error } = await this.client
      .from("claims")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    throwIfError(error);
    return data ? mapClaim(data as ClaimRow) : null;
  }

  async updateClaim(claim: Claim) {
    const { error } = await this.client
      .from("claims")
      .update({
        status: claim.status,
        resolved_at: claim.resolvedAt?.toISOString() ?? null,
      })
      .eq("id", claim.id);
    throwIfError(error);
  }

  async findResponseByReviewId(reviewId: string) {
    const { data, error } = await this.client
      .from("agency_responses")
      .select("*")
      .eq("review_id", reviewId)
      .maybeSingle();
    throwIfError(error);
    return data ? mapAgencyResponse(data as AgencyResponseRow) : null;
  }

  async createAgencyResponse(response: AgencyResponse) {
    const { error } = await this.client.from("agency_responses").insert({
      id: response.id,
      review_id: response.reviewId,
      agency_id: response.agencyId,
      body: response.body,
      created_at: response.createdAt.toISOString(),
    });
    throwIfError(error);
  }

  async listAliasesByAgency(agencyId: string) {
    const { data, error } = await this.client
      .from("agency_name_aliases")
      .select("*")
      .eq("agency_id", agencyId);
    throwIfError(error);
    return (data ?? []).map((row) => ({
      id: row.id as string,
      agencyId: row.agency_id as string,
      alias: row.alias as string,
      kind: row.kind as import("@/lib/domain/types").AgencyAliasKind,
      effectiveUntil: row.effective_until
        ? new Date(row.effective_until as string)
        : undefined,
      sourceUrl: (row.source_url as string) ?? undefined,
      note: (row.note as string) ?? undefined,
    }));
  }

  async listAllAliases() {
    const { data, error } = await this.client.from("agency_name_aliases").select("*");
    throwIfError(error);
    return (data ?? []).map((row) => ({
      id: row.id as string,
      agencyId: row.agency_id as string,
      alias: row.alias as string,
      kind: row.kind as import("@/lib/domain/types").AgencyAliasKind,
      effectiveUntil: row.effective_until
        ? new Date(row.effective_until as string)
        : undefined,
      sourceUrl: (row.source_url as string) ?? undefined,
      note: (row.note as string) ?? undefined,
    }));
  }

  async createAlias(alias: import("@/lib/domain/types").AgencyNameAlias) {
    const { error } = await this.client.from("agency_name_aliases").insert({
      id: alias.id,
      agency_id: alias.agencyId,
      alias: alias.alias,
      kind: alias.kind,
      effective_until: alias.effectiveUntil?.toISOString() ?? null,
      source_url: alias.sourceUrl ?? null,
      note: alias.note ?? null,
    });
    throwIfError(error);
  }

  private mapLocation(row: Record<string, unknown>): import("@/lib/domain/types").AgencyLocation {
    return {
      id: row.id as string,
      agencyId: row.agency_id as string,
      kind: row.kind as import("@/lib/domain/types").AgencyLocationKind,
      status: row.status as import("@/lib/domain/types").AgencyLocationStatus,
      label: (row.label as string) ?? undefined,
      address: row.address as string,
      city: row.city as string,
      postalCode: (row.postal_code as string) ?? "",
      note: (row.note as string) ?? undefined,
      sourceUrl: (row.source_url as string) ?? undefined,
      createdAt: new Date(row.created_at as string),
    };
  }

  async listLocationsByAgency(agencyId: string) {
    const { data, error } = await this.client
      .from("agency_locations")
      .select("*")
      .eq("agency_id", agencyId)
      .order("created_at", { ascending: true });
    throwIfError(error);
    return (data ?? []).map((row) => this.mapLocation(row));
  }

  async listPublishedLocations() {
    const { data, error } = await this.client
      .from("agency_locations")
      .select("*")
      .eq("status", "publicado");
    throwIfError(error);
    return (data ?? []).map((row) => this.mapLocation(row));
  }

  async listPendingLocations() {
    const { data, error } = await this.client
      .from("agency_locations")
      .select("*")
      .eq("status", "pendiente")
      .order("created_at", { ascending: false });
    throwIfError(error);
    return (data ?? []).map((row) => this.mapLocation(row));
  }

  async createLocation(location: import("@/lib/domain/types").AgencyLocation) {
    const { error } = await this.client.from("agency_locations").insert({
      id: location.id,
      agency_id: location.agencyId,
      kind: location.kind,
      status: location.status,
      label: location.label ?? null,
      address: location.address,
      city: location.city,
      postal_code: location.postalCode,
      note: location.note ?? null,
      source_url: location.sourceUrl ?? null,
      created_at: location.createdAt.toISOString(),
    });
    throwIfError(error);
  }

  async updateLocation(location: import("@/lib/domain/types").AgencyLocation) {
    const { error } = await this.client
      .from("agency_locations")
      .update({
        kind: location.kind,
        status: location.status,
        label: location.label ?? null,
        address: location.address,
        city: location.city,
        postal_code: location.postalCode,
        note: location.note ?? null,
        source_url: location.sourceUrl ?? null,
      })
      .eq("id", location.id);
    throwIfError(error);
  }

  async findLocationById(id: string) {
    const { data, error } = await this.client
      .from("agency_locations")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    throwIfError(error);
    return data ? this.mapLocation(data) : null;
  }

  async deleteLocation(id: string) {
    const { error } = await this.client.from("agency_locations").delete().eq("id", id);
    throwIfError(error);
  }

  private mapTip(row: Record<string, unknown>): import("@/lib/domain/types").AgencyTip {
    return {
      id: row.id as string,
      agencyId: row.agency_id as string,
      userId: row.user_id as string,
      kind: row.kind as import("@/lib/domain/types").AgencyTipKind,
      status: row.status as import("@/lib/domain/types").AgencyTipStatus,
      address: (row.address as string) ?? undefined,
      city: (row.city as string) ?? undefined,
      postalCode: (row.postal_code as string) ?? undefined,
      label: (row.label as string) ?? undefined,
      alias: (row.alias as string) ?? undefined,
      year: typeof row.year === "number" ? row.year : undefined,
      note: (row.note as string) ?? undefined,
      sourceUrl: (row.source_url as string) ?? undefined,
      evidencePath: (row.evidence_path as string) ?? undefined,
      createdAt: new Date(row.created_at as string),
      resolvedAt: row.resolved_at ? new Date(row.resolved_at as string) : undefined,
    };
  }

  async createTip(tip: import("@/lib/domain/types").AgencyTip) {
    const { error } = await this.client.from("agency_tips").insert({
      id: tip.id,
      agency_id: tip.agencyId,
      user_id: tip.userId,
      kind: tip.kind,
      status: tip.status,
      address: tip.address ?? null,
      city: tip.city ?? null,
      postal_code: tip.postalCode ?? null,
      label: tip.label ?? null,
      alias: tip.alias ?? null,
      year: tip.year ?? null,
      note: tip.note ?? null,
      source_url: tip.sourceUrl ?? null,
      evidence_path: tip.evidencePath ?? null,
      created_at: tip.createdAt.toISOString(),
      resolved_at: tip.resolvedAt?.toISOString() ?? null,
    });
    throwIfError(error);
  }

  async listPendingTips() {
    const { data, error } = await this.client
      .from("agency_tips")
      .select("*")
      .eq("status", "pendiente")
      .order("created_at", { ascending: false });
    throwIfError(error);
    return (data ?? []).map((row) => this.mapTip(row));
  }

  async findTipById(id: string) {
    const { data, error } = await this.client
      .from("agency_tips")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    throwIfError(error);
    return data ? this.mapTip(data) : null;
  }

  async updateTip(tip: import("@/lib/domain/types").AgencyTip) {
    const { error } = await this.client
      .from("agency_tips")
      .update({
        status: tip.status,
        resolved_at: tip.resolvedAt?.toISOString() ?? null,
      })
      .eq("id", tip.id);
    throwIfError(error);
  }

  async countPendingTips(userId: string, agencyId: string) {
    const { count, error } = await this.client
      .from("agency_tips")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("agency_id", agencyId)
      .eq("status", "pendiente");
    throwIfError(error);
    return count ?? 0;
  }

  async savePendingBusinessLineVerification(
    userId: string,
    agencyId: string,
    verification: PendingVerification,
  ) {
    const { error } = await this.client
      .from("pending_business_line_verifications")
      .upsert({
        user_id: userId,
        agency_id: agencyId,
        code: verification.code,
        expires_at: verification.expiresAt.toISOString(),
      });
    throwIfError(error);
  }

  async getPendingBusinessLineVerification(userId: string, agencyId: string) {
    const { data, error } = await this.client
      .from("pending_business_line_verifications")
      .select("*")
      .eq("user_id", userId)
      .eq("agency_id", agencyId)
      .maybeSingle();
    throwIfError(error);
    if (!data) return null;
    return {
      phone: "",
      code: data.code as string,
      expiresAt: new Date(data.expires_at as string),
    };
  }

  async deletePendingBusinessLineVerification(userId: string, agencyId: string) {
    const { error } = await this.client
      .from("pending_business_line_verifications")
      .delete()
      .eq("user_id", userId)
      .eq("agency_id", agencyId);
    throwIfError(error);
  }

  async markBusinessLineVerified(
    userId: string,
    agencyId: string,
    expiresAt: Date,
  ) {
    const { error } = await this.client
      .from("agency_business_line_verified")
      .upsert({
        user_id: userId,
        agency_id: agencyId,
        verified_at: new Date().toISOString(),
        expires_at: expiresAt.toISOString(),
      });
    throwIfError(error);
  }

  async hasBusinessLineVerified(userId: string, agencyId: string) {
    const { data, error } = await this.client
      .from("agency_business_line_verified")
      .select("expires_at")
      .eq("user_id", userId)
      .eq("agency_id", agencyId)
      .maybeSingle();
    throwIfError(error);
    if (!data) return false;
    return new Date(data.expires_at as string) > new Date();
  }

  async clearBusinessLineVerified(userId: string, agencyId: string) {
    const { error } = await this.client
      .from("agency_business_line_verified")
      .delete()
      .eq("user_id", userId)
      .eq("agency_id", agencyId);
    throwIfError(error);
  }

  async createAgencySubmission(submission: AgencySubmission) {
    const { error } = await this.client.from("agency_submissions").insert({
      id: submission.id,
      user_id: submission.userId,
      name: submission.name,
      city: submission.city,
      postal_code: submission.postalCode,
      address: submission.address,
      no_phone_online: submission.noPhoneOnline,
      phone: submission.phone ?? null,
      email: submission.email ?? null,
      website: submission.website ?? null,
      idealista_url: submission.idealistaUrl ?? null,
      note: submission.note ?? null,
      ...(submission.pendingReview
        ? { pending_review: submission.pendingReview }
        : {}),
      status: submission.status,
      created_at: submission.createdAt.toISOString(),
      resolved_at: submission.resolvedAt?.toISOString() ?? null,
      created_agency_id: submission.createdAgencyId ?? null,
      created_agency_slug: submission.createdAgencySlug ?? null,
    });
    throwIfError(error);
  }

  async listAgencySubmissions() {
    const { data, error } = await this.client
      .from("agency_submissions")
      .select("*")
      .order("created_at", { ascending: false });
    throwIfError(error);
    return (data ?? []).map((row) => this.mapSubmission(row));
  }

  async findAgencySubmissionById(id: string) {
    const { data, error } = await this.client
      .from("agency_submissions")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    throwIfError(error);
    return data ? this.mapSubmission(data) : null;
  }

  async updateAgencySubmission(submission: AgencySubmission) {
    const { error } = await this.client
      .from("agency_submissions")
      .update({
        status: submission.status,
        resolved_at: submission.resolvedAt?.toISOString() ?? null,
        created_agency_id: submission.createdAgencyId ?? null,
        created_agency_slug: submission.createdAgencySlug ?? null,
        approval_claimed_at: submission.approvalClaimedAt?.toISOString() ?? null,
      })
      .eq("id", submission.id);
    throwIfError(error);
  }

  async tryClaimAgencySubmission(id: string, now = new Date()) {
    const stale = new Date(now.getTime() - 120_000).toISOString();
    const { data, error } = await this.client
      .from("agency_submissions")
      .update({ approval_claimed_at: now.toISOString() })
      .eq("id", id)
      .eq("status", "pendiente")
      .or(`approval_claimed_at.is.null,approval_claimed_at.lt.${stale}`)
      .select("id");
    throwIfError(error);
    return (data?.length ?? 0) > 0;
  }

  async releaseAgencySubmissionClaim(id: string) {
    const { error } = await this.client
      .from("agency_submissions")
      .update({ approval_claimed_at: null })
      .eq("id", id)
      .eq("status", "pendiente");
    throwIfError(error);
  }

  async getPublicationPolicy(): Promise<PublicationPolicy> {
    const { data, error } = await this.client
      .from("publication_policy")
      .select("mode, updated_at, updated_by")
      .eq("id", 1)
      .maybeSingle();
    if (error && /publication_policy|schema cache|does not exist/i.test(error.message)) {
      return {
        mode: "immediate",
        updatedAt: new Date(0),
        updatedBy: "valor por defecto",
      };
    }
    throwIfError(error);
    if (!data) {
      return {
        mode: "immediate",
        updatedAt: new Date(0),
        updatedBy: "valor por defecto",
      };
    }
    const row = data as {
      mode: PublicationMode;
      updated_at: string;
      updated_by: string;
    };
    return {
      mode: row.mode,
      updatedAt: new Date(row.updated_at),
      updatedBy: row.updated_by,
    };
  }

  async listPublicationPolicyChanges(): Promise<PublicationPolicyChange[]> {
    const { data, error } = await this.client
      .from("publication_policy_audit")
      .select("id, mode, previous_mode, changed_by, changed_at")
      .order("changed_at", { ascending: false });
    if (error && /publication_policy|schema cache|does not exist/i.test(error.message)) {
      return [];
    }
    throwIfError(error);
    return (
      (data ?? []) as Array<{
        id: string;
        mode: PublicationMode;
        previous_mode: PublicationMode;
        changed_by: string;
        changed_at: string;
      }>
    ).map((row) => ({
      id: row.id,
      mode: row.mode,
      previousMode: row.previous_mode,
      changedBy: row.changed_by,
      changedAt: new Date(row.changed_at),
    }));
  }

  async setPublicationPolicy(change: PublicationPolicyChange) {
    const { error: auditError } = await this.client
      .from("publication_policy_audit")
      .insert({
        id: change.id,
        mode: change.mode,
        previous_mode: change.previousMode,
        changed_by: change.changedBy,
        changed_at: change.changedAt.toISOString(),
      });
    throwIfError(auditError);
    const { error } = await this.client.from("publication_policy").upsert({
      id: 1,
      mode: change.mode,
      updated_at: change.changedAt.toISOString(),
      updated_by: change.changedBy,
    });
    throwIfError(error);
  }

  async recordPromoVisit(source: string, campaign: string) {
    const { data, error } = await this.client
      .from("promo_visits")
      .select("visits")
      .eq("source", source)
      .eq("campaign", campaign)
      .maybeSingle();
    if (error && isMissingPromoTable(error.message)) return;
    throwIfError(error);
    const now = new Date().toISOString();
    if (!data) {
      const { error: insertError } = await this.client.from("promo_visits").insert({
        source,
        campaign,
        visits: 1,
        updated_at: now,
      });
      if (insertError && /duplicate|unique/i.test(insertError.message)) {
        await this.recordPromoVisit(source, campaign);
        return;
      }
      if (insertError && isMissingPromoTable(insertError.message)) return;
      throwIfError(insertError);
      return;
    }
    const { error: updateError } = await this.client
      .from("promo_visits")
      .update({
        visits: Number(data.visits ?? 0) + 1,
        updated_at: now,
      })
      .eq("source", source)
      .eq("campaign", campaign);
    if (updateError && isMissingPromoTable(updateError.message)) return;
    throwIfError(updateError);
  }

  async listPromoVisits() {
    const { data, error } = await this.client
      .from("promo_visits")
      .select("source, campaign, visits, updated_at")
      .order("visits", { ascending: false });
    if (error && isMissingPromoTable(error.message)) return [];
    throwIfError(error);
    return (
      (data ?? []) as Array<{
        source: string;
        campaign: string;
        visits: number;
        updated_at: string;
      }>
    ).map((row) => ({
      source: row.source,
      campaign: row.campaign,
      visits: row.visits,
      updatedAt: new Date(row.updated_at),
    }));
  }

  async reassignAgencyChildren(fromId: string, toId: string) {
    const tables = [
      "reviews",
      "agency_locations",
      "agency_name_aliases",
      "agency_responses",
      "claims",
      "agency_tips",
      "agency_slug_redirects",
    ];
    for (const table of tables) {
      const { error } = await this.client
        .from(table)
        .update({ agency_id: toId })
        .eq("agency_id", fromId);
      throwIfError(error);
    }

    const { data: fromSaves, error: fromError } = await this.client
      .from("saved_agencies")
      .select("user_id")
      .eq("agency_id", fromId);
    throwIfError(fromError);
    const { data: toSaves, error: toError } = await this.client
      .from("saved_agencies")
      .select("user_id")
      .eq("agency_id", toId);
    throwIfError(toError);
    const targetUsers = new Set(
      (toSaves ?? []).map((row) => row.user_id as string),
    );
    for (const row of fromSaves ?? []) {
      if (!targetUsers.has(row.user_id as string)) continue;
      const { error } = await this.client
        .from("saved_agencies")
        .delete()
        .eq("agency_id", fromId)
        .eq("user_id", row.user_id);
      throwIfError(error);
    }
    const { error: moveSaves } = await this.client
      .from("saved_agencies")
      .update({ agency_id: toId })
      .eq("agency_id", fromId);
    throwIfError(moveSaves);

    const { error: submissions } = await this.client
      .from("agency_submissions")
      .update({ created_agency_id: toId })
      .eq("created_agency_id", fromId);
    throwIfError(submissions);
  }

  async saveSlugRedirect(slug: string, agencyId: string) {
    const { error } = await this.client.from("agency_slug_redirects").upsert({
      slug,
      agency_id: agencyId,
    });
    throwIfError(error);
  }

  async deleteAgency(id: string) {
    const { error } = await this.client.from("agencies").delete().eq("id", id);
    throwIfError(error);
  }

  private mapSubmission(row: Record<string, unknown>): AgencySubmission {
    return {
      id: row.id as string,
      userId: row.user_id as string,
      name: row.name as string,
      city: row.city as string,
      postalCode: row.postal_code as string,
      address: row.address as string,
      noPhoneOnline: Boolean(row.no_phone_online),
      phone: (row.phone as string) ?? undefined,
      email: (row.email as string) ?? undefined,
      website: (row.website as string) ?? undefined,
      idealistaUrl: (row.idealista_url as string) ?? undefined,
      note: (row.note as string) ?? undefined,
      pendingReview: row.pending_review
        ? (row.pending_review as AgencySubmission["pendingReview"])
        : undefined,
      approvalClaimedAt: row.approval_claimed_at
        ? new Date(row.approval_claimed_at as string)
        : undefined,
      status: row.status as AgencySubmission["status"],
      createdAt: new Date(row.created_at as string),
      resolvedAt: row.resolved_at
        ? new Date(row.resolved_at as string)
        : undefined,
      createdAgencyId: (row.created_agency_id as string) ?? undefined,
      createdAgencySlug: (row.created_agency_slug as string) ?? undefined,
    };
  }
}
