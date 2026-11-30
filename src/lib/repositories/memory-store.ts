import { randomUUID } from "node:crypto";

import { REVIEW_TERMS_VERSION } from "@/lib/domain/review-authenticity";
import { DEFAULT_PUBLICATION_MODE } from "@/lib/domain/review-visibility";
import type {
  Agency,
  AgencyLocation,
  AgencyNameAlias,
  AgencyResponse,
  AgencySubmission,
  AgencyTip,
  Claim,
  ContentNotice,
  PendingEmailVerification,
  PublicationPolicy,
  PublicationPolicyChange,
  PendingVerification,
  Review,
  Session,
  User,
} from "@/lib/domain/types";
import {
  DEMO_ALIASES,
  DEMO_LOCATIONS,
  DEMO_REVIEWS,
  createDemoUserId,
} from "@/lib/seed/demo-content";

import { stableEntityId } from "@/lib/domain/stable-id";

import type { Repository } from "./types";

const MADRID_AGENCIES: Omit<Agency, "id" | "createdAt">[] = [
  {
    slug: "inmobiliaria-sol-madrid",
    name: "Inmobiliaria Sol",
    cif: "B12345678",
    legalName: "Inmobiliaria Sol Madrid S.L.",
    address: "Calle Mayor 12",
    legalAddress: "Calle Alcalá 100, 28009 Madrid (domicilio social)",
    city: "Madrid",
    postalCode: "28013",
    phone: "+34911222333",
    phonePublished: true,
    email: "info@inmobiliariasol.es",
    website: "https://www.inmobiliariasol.es",
    claimed: false,
    verified: false,
    premium: false,
  },
  {
    slug: "gestion-urbana-madrid",
    name: "Gestión Urbana",
    address: "Gran Vía 45",
    city: "Madrid",
    postalCode: "28013",
    phone: "+34911444555",
    phonePublished: true,
    email: "hola@gestionurbana.es",
    claimed: false,
    verified: false,
    premium: false,
  },
  {
    slug: "pisos-barcelona",
    name: "Pisos Barcelona",
    address: "Passeig de Gràcia 1",
    city: "Barcelona",
    postalCode: "08007",
    phone: "+34933666777",
    phonePublished: true,
    email: "contacto@pisosbarcelona.es",
    claimed: false,
    verified: false,
    premium: false,
  },
  {
    slug: "inmobiliaria-javier-valencia",
    name: "Inmobiliaria Javier",
    address: "Calle Colón 28",
    city: "Valencia",
    postalCode: "46004",
    phone: "+34961222333",
    phonePublished: true,
    email: "hola@inmobiliariajavier.es",
    idealistaUrl: "https://www.idealista.com/pro/inmobiliaria-javier/",
    claimed: false,
    verified: false,
    premium: false,
  },
];

export class MemoryStore implements Repository {
  private users = new Map<string, User>();
  private usersByPhone = new Map<string, string>();
  private usersByEmail = new Map<string, string>();
  private pendingVerifications = new Map<string, PendingVerification>();
  private pendingEmailVerifications = new Map<string, PendingEmailVerification>();
  private sessions = new Map<string, Session>();
  private agencies = new Map<string, Agency>();
  private agenciesBySlug = new Map<string, string>();
  private reviews: Review[] = [];
  private contentNotices: ContentNotice[] = [];
  private claims: Claim[] = [];
  private responses = new Map<string, AgencyResponse>();
  private aliases: AgencyNameAlias[] = [];
  private locations: AgencyLocation[] = [];
  private tips: AgencyTip[] = [];
  private submissions: AgencySubmission[] = [];
  private pendingBusinessLine = new Map<string, PendingVerification>();
  private businessLineVerified = new Map<string, Date>();
  private reviewHelpful = new Set<string>();
  private savedAgencies: { userId: string; agencyId: string; createdAt: Date }[] =
    [];
  private publicationPolicy: PublicationPolicy = {
    mode: DEFAULT_PUBLICATION_MODE,
    updatedAt: new Date(0),
    updatedBy: "valor por defecto",
  };
  private publicationPolicyChanges: PublicationPolicyChange[] = [];
  private slugRedirects = new Map<string, string>();
  private promoVisits = new Map<
    string,
    { source: string; campaign: string; visits: number; updatedAt: Date }
  >();

  private businessKey(userId: string, agencyId: string) {
    return `${userId}:${agencyId}`;
  }

  constructor() {
    this.seedAgencies();
    this.seedDemoContent();
  }

  private seedAgencies() {
    for (const seed of MADRID_AGENCIES) {
      const agency: Agency = {
        ...seed,
        id: stableEntityId("agency", seed.slug),
        createdAt: new Date(),
      };
      this.agencies.set(agency.id, agency);
      this.agenciesBySlug.set(agency.slug, agency.id);
    }
  }

  reset() {
    this.users.clear();
    this.usersByPhone.clear();
    this.usersByEmail.clear();
    this.pendingVerifications.clear();
    this.pendingEmailVerifications.clear();
    this.sessions.clear();
    this.agencies.clear();
    this.agenciesBySlug.clear();
    this.reviews = [];
    this.contentNotices = [];
    this.claims = [];
    this.responses.clear();
    this.aliases = [];
    this.locations = [];
    this.tips = [];
    this.submissions = [];
    this.pendingBusinessLine.clear();
    this.businessLineVerified.clear();
    this.reviewHelpful.clear();
    this.savedAgencies = [];
    this.slugRedirects.clear();
    this.promoVisits.clear();
    this.seedAgencies();
    this.seedDemoContent();
  }

  private seedDemoContent() {
    const demoUserId = createDemoUserId();
    for (const seed of DEMO_REVIEWS) {
      const agencyId = this.agenciesBySlug.get(seed.agencySlug);
      if (!agencyId) continue;
      const review: Review = {
        id: randomUUID(),
        userId: demoUserId,
        agencyId,
        role: seed.role,
        rating: seed.rating,
        title: seed.title,
        body: seed.body,
        pros: seed.pros,
        cons: seed.cons,
        anonymous: seed.anonymous,
        publicName: seed.publicName,
        wouldRecommend: seed.wouldRecommend,
        helpfulCount: seed.helpfulCount,
        incidentTags: seed.incidentTags,
        incidentSentiments: {},
        experienceDate: new Date(),
        experienceType: "alquiler",
        firstHandAttested: true,
        noIncentiveAttested: true,
        noConflictAttested: true,
        verificationLevel: "declarada",
        identityVerification: "email",
        termsVersion: REVIEW_TERMS_VERSION,
        termsAcceptedAt: new Date(),
        createdAt: new Date(),
        moderated: seed.moderated,
        flagged: seed.flagged,
      };
      this.reviews.push(review);
    }

    for (const seed of DEMO_ALIASES) {
      const agencyId = this.agenciesBySlug.get(seed.agencySlug);
      if (!agencyId) continue;
      this.aliases.push({
        id: randomUUID(),
        agencyId,
        alias: seed.alias,
        kind: seed.kind,
        effectiveUntil: seed.effectiveUntil,
        sourceUrl: seed.sourceUrl,
        note: seed.note,
      });
    }

    for (const seed of DEMO_LOCATIONS) {
      const agencyId = this.agenciesBySlug.get(seed.agencySlug);
      if (!agencyId) continue;
      this.locations.push({
        id: randomUUID(),
        agencyId,
        kind: seed.kind,
        status: seed.status,
        label: seed.label,
        address: seed.address,
        city: seed.city,
        postalCode: seed.postalCode,
        note: seed.note,
        createdAt: new Date(),
      });
    }
  }

  async findUserByPhone(phone: string) {
    const id = this.usersByPhone.get(phone);
    return id ? (this.users.get(id) ?? null) : null;
  }

  async findUserByEmail(email: string) {
    const id = this.usersByEmail.get(email.toLowerCase());
    return id ? (this.users.get(id) ?? null) : null;
  }

  async findUserById(id: string) {
    return this.users.get(id) ?? null;
  }

  async createUser(input: { phone?: string; email?: string }) {
    const email = input.email?.toLowerCase();
    const user: User = {
      id: randomUUID(),
      phone: input.phone,
      email,
      phoneVerified: false,
      emailVerified: false,
      createdAt: new Date(),
      lastActivityAt: new Date(),
    };
    this.users.set(user.id, user);
    if (user.phone) this.usersByPhone.set(user.phone, user.id);
    if (email) this.usersByEmail.set(email, user.id);
    return user;
  }

  async updateUser(user: User) {
    this.users.set(user.id, user);
    if (user.phone) this.usersByPhone.set(user.phone, user.id);
    if (user.email) this.usersByEmail.set(user.email.toLowerCase(), user.id);
  }

  async savePendingVerification(verification: PendingVerification) {
    this.pendingVerifications.set(verification.phone, verification);
  }

  async getPendingVerification(phone: string) {
    return this.pendingVerifications.get(phone) ?? null;
  }

  async deletePendingVerification(phone: string) {
    this.pendingVerifications.delete(phone);
  }

  async savePendingEmailVerification(verification: PendingEmailVerification) {
    this.pendingEmailVerifications.set(
      verification.email.toLowerCase(),
      { ...verification, email: verification.email.toLowerCase() },
    );
  }

  async getPendingEmailVerification(email: string) {
    return this.pendingEmailVerifications.get(email.toLowerCase()) ?? null;
  }

  async deletePendingEmailVerification(email: string) {
    this.pendingEmailVerifications.delete(email.toLowerCase());
  }

  async createSession(session: Session) {
    this.sessions.set(session.token, session);
  }

  async findSessionByToken(token: string) {
    return this.sessions.get(token) ?? null;
  }

  async listAgencies() {
    return [...this.agencies.values()];
  }

  async findAgencyById(id: string) {
    return this.agencies.get(id) ?? null;
  }

  async findAgencyIdByLegacySlug(slug: string) {
    return this.slugRedirects.get(slug) ?? null;
  }

  async findAgencyBySlug(slug: string) {
    const id = this.agenciesBySlug.get(slug);
    return id ? (this.agencies.get(id) ?? null) : null;
  }

  async updateAgency(agency: Agency) {
    this.agencies.set(agency.id, agency);
    this.agenciesBySlug.set(agency.slug, agency.id);
  }

  async createAgency(agency: Agency) {
    if (this.agenciesBySlug.has(agency.slug)) {
      throw new Error("Agency slug already exists");
    }
    this.agencies.set(agency.id, agency);
    this.agenciesBySlug.set(agency.slug, agency.id);
  }

  async createAgencySubmission(submission: AgencySubmission) {
    this.submissions.push(submission);
  }

  async listAgencySubmissions() {
    return [...this.submissions].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
  }

  async findAgencySubmissionById(id: string) {
    return this.submissions.find((s) => s.id === id) ?? null;
  }

  async updateAgencySubmission(submission: AgencySubmission) {
    const index = this.submissions.findIndex((s) => s.id === submission.id);
    if (index >= 0) this.submissions[index] = submission;
  }

  async tryClaimAgencySubmission(id: string, now = new Date()) {
    const submission = this.submissions.find((item) => item.id === id);
    if (!submission || submission.status !== "pendiente") return false;
    const claimedAt = submission.approvalClaimedAt?.getTime();
    if (claimedAt !== undefined && now.getTime() - claimedAt < 120_000) return false;
    submission.approvalClaimedAt = now;
    return true;
  }

  async releaseAgencySubmissionClaim(id: string) {
    const submission = this.submissions.find((item) => item.id === id);
    if (!submission || submission.status !== "pendiente") return;
    submission.approvalClaimedAt = undefined;
  }

  async listReviewsByAgency(agencyId: string) {
    return this.reviews.filter((r) => r.agencyId === agencyId);
  }

  async listReviewsByUser(userId: string) {
    return this.reviews.filter((r) => r.userId === userId);
  }

  async listAllReviews() {
    return [...this.reviews].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
  }

  async listReviewVisibility() {
    return this.reviews.map((review) => ({
      agencyId: review.agencyId,
      moderated: review.moderated,
      flagged: review.flagged,
      deletedAt: review.deletedAt,
      experienceCity: review.experienceCity,
    }));
  }

  async findReviewById(id: string) {
    return this.reviews.find((r) => r.id === id) ?? null;
  }

  async updateReview(review: Review) {
    const index = this.reviews.findIndex((r) => r.id === review.id);
    if (index >= 0) this.reviews[index] = review;
  }

  async createReview(review: Review) {
    this.reviews.push(review);
  }

  async addReviewHelpful(userId: string, reviewId: string) {
    const key = `${userId}:${reviewId}`;
    const review = this.reviews.find((r) => r.id === reviewId);
    if (!review) return { added: false, helpfulCount: 0 };
    if (this.reviewHelpful.has(key)) {
      return { added: false, helpfulCount: review.helpfulCount };
    }
    this.reviewHelpful.add(key);
    review.helpfulCount += 1;
    return { added: true, helpfulCount: review.helpfulCount };
  }

  async createContentNotice(notice: ContentNotice) {
    this.contentNotices.push(notice);
  }

  async listContentNotices() {
    return [...this.contentNotices].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
  }

  async findContentNoticeById(id: string) {
    return this.contentNotices.find((notice) => notice.id === id) ?? null;
  }

  async updateContentNotice(notice: ContentNotice) {
    const index = this.contentNotices.findIndex((item) => item.id === notice.id);
    if (index >= 0) this.contentNotices[index] = notice;
  }

  async listSavedAgencies(userId: string) {
    return this.savedAgencies
      .filter((row) => row.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .flatMap((row) => {
        const agency = this.agencies.get(row.agencyId);
        return agency ? [agency] : [];
      });
  }

  async saveAgency(userId: string, agencyId: string) {
    if (this.savedAgencies.some((row) => row.userId === userId && row.agencyId === agencyId)) {
      return;
    }
    this.savedAgencies.push({ userId, agencyId, createdAt: new Date() });
  }

  async unsaveAgency(userId: string, agencyId: string) {
    this.savedAgencies = this.savedAgencies.filter(
      (row) => !(row.userId === userId && row.agencyId === agencyId),
    );
  }

  async isAgencySaved(userId: string, agencyId: string) {
    return this.savedAgencies.some(
      (row) => row.userId === userId && row.agencyId === agencyId,
    );
  }

  async createClaim(claim: Claim) {
    this.claims.push(claim);
  }

  async listClaims() {
    return [...this.claims];
  }

  async findClaimById(id: string) {
    return this.claims.find((c) => c.id === id) ?? null;
  }

  async updateClaim(claim: Claim) {
    const index = this.claims.findIndex((c) => c.id === claim.id);
    if (index >= 0) this.claims[index] = claim;
  }

  async findResponseByReviewId(reviewId: string) {
    return this.responses.get(reviewId) ?? null;
  }

  async createAgencyResponse(response: AgencyResponse) {
    this.responses.set(response.reviewId, response);
  }

  async listAliasesByAgency(agencyId: string) {
    return this.aliases.filter((a) => a.agencyId === agencyId);
  }

  async listAllAliases() {
    return [...this.aliases];
  }

  async createAlias(alias: AgencyNameAlias) {
    this.aliases.push(alias);
  }

  async listLocationsByAgency(agencyId: string) {
    return this.locations.filter((location) => location.agencyId === agencyId);
  }

  async listPublishedLocations() {
    return this.locations.filter((location) => location.status === "publicado");
  }

  async listPendingLocations() {
    return this.locations.filter((location) => location.status === "pendiente");
  }

  async createLocation(location: AgencyLocation) {
    this.locations.push(location);
  }

  async updateLocation(location: AgencyLocation) {
    const index = this.locations.findIndex((item) => item.id === location.id);
    if (index >= 0) this.locations[index] = location;
  }

  async findLocationById(id: string) {
    return this.locations.find((location) => location.id === id) ?? null;
  }

  async deleteLocation(id: string) {
    this.locations = this.locations.filter((location) => location.id !== id);
  }

  async createTip(tip: AgencyTip) {
    this.tips.push(tip);
  }

  async listPendingTips() {
    return this.tips.filter((tip) => tip.status === "pendiente");
  }

  async findTipById(id: string) {
    return this.tips.find((tip) => tip.id === id) ?? null;
  }

  async updateTip(tip: AgencyTip) {
    const index = this.tips.findIndex((item) => item.id === tip.id);
    if (index >= 0) this.tips[index] = tip;
  }

  async countPendingTips(userId: string, agencyId: string) {
    return this.tips.filter(
      (tip) =>
        tip.userId === userId &&
        tip.agencyId === agencyId &&
        tip.status === "pendiente",
    ).length;
  }

  async savePendingBusinessLineVerification(
    userId: string,
    agencyId: string,
    verification: PendingVerification,
  ) {
    this.pendingBusinessLine.set(
      this.businessKey(userId, agencyId),
      verification,
    );
  }

  async getPendingBusinessLineVerification(userId: string, agencyId: string) {
    return (
      this.pendingBusinessLine.get(this.businessKey(userId, agencyId)) ?? null
    );
  }

  async deletePendingBusinessLineVerification(userId: string, agencyId: string) {
    this.pendingBusinessLine.delete(this.businessKey(userId, agencyId));
  }

  async markBusinessLineVerified(
    userId: string,
    agencyId: string,
    expiresAt: Date,
  ) {
    this.businessLineVerified.set(this.businessKey(userId, agencyId), expiresAt);
  }

  async hasBusinessLineVerified(userId: string, agencyId: string) {
    const expiresAt = this.businessLineVerified.get(
      this.businessKey(userId, agencyId),
    );
    if (!expiresAt) return false;
    if (expiresAt < new Date()) {
      this.businessLineVerified.delete(this.businessKey(userId, agencyId));
      return false;
    }
    return true;
  }

  async clearBusinessLineVerified(userId: string, agencyId: string) {
    this.businessLineVerified.delete(this.businessKey(userId, agencyId));
  }

  async getPublicationPolicy() {
    return this.publicationPolicy;
  }

  async listPublicationPolicyChanges() {
    return [...this.publicationPolicyChanges].sort(
      (a, b) => b.changedAt.getTime() - a.changedAt.getTime(),
    );
  }

  async setPublicationPolicy(change: PublicationPolicyChange) {
    this.publicationPolicy = {
      mode: change.mode,
      updatedAt: change.changedAt,
      updatedBy: change.changedBy,
    };
    this.publicationPolicyChanges.push(change);
  }

  async recordPromoVisit(source: string, campaign: string) {
    const key = `${source}\0${campaign}`;
    const current = this.promoVisits.get(key);
    this.promoVisits.set(key, {
      source,
      campaign,
      visits: (current?.visits ?? 0) + 1,
      updatedAt: new Date(),
    });
  }

  async listPromoVisits() {
    return [...this.promoVisits.values()].sort((a, b) => b.visits - a.visits);
  }

  async reassignAgencyChildren(fromId: string, toId: string) {
    for (const review of this.reviews) {
      if (review.agencyId === fromId) review.agencyId = toId;
    }
    for (const location of this.locations) {
      if (location.agencyId === fromId) location.agencyId = toId;
    }
    for (const alias of this.aliases) {
      if (alias.agencyId === fromId) alias.agencyId = toId;
    }
    for (const response of this.responses.values()) {
      if (response.agencyId === fromId) response.agencyId = toId;
    }
    for (const claim of this.claims) {
      if (claim.agencyId === fromId) claim.agencyId = toId;
    }
    for (const tip of this.tips) {
      if (tip.agencyId === fromId) tip.agencyId = toId;
    }
    for (const submission of this.submissions) {
      if (submission.createdAgencyId === fromId) submission.createdAgencyId = toId;
    }
    const kept = new Set(
      this.savedAgencies
        .filter((item) => item.agencyId === toId)
        .map((item) => item.userId),
    );
    this.savedAgencies = this.savedAgencies.flatMap((item) => {
      if (item.agencyId !== fromId) return [item];
      if (kept.has(item.userId)) return [];
      return [{ ...item, agencyId: toId }];
    });
    for (const [slug, agencyId] of this.slugRedirects) {
      if (agencyId === fromId) this.slugRedirects.set(slug, toId);
    }
  }

  async saveSlugRedirect(slug: string, agencyId: string) {
    this.slugRedirects.set(slug, agencyId);
  }

  async deleteAgency(id: string) {
    this.agencies.delete(id);
    for (const [slug, agencyId] of this.agenciesBySlug) {
      if (agencyId === id) this.agenciesBySlug.delete(slug);
    }
    this.reviews = this.reviews.filter((review) => review.agencyId !== id);
    this.locations = this.locations.filter((location) => location.agencyId !== id);
  }
}

let globalStore: MemoryStore | null = null;

const MEMORY_STORE_KEY = Symbol.for("fachada.memoryStore");

export function getMemoryStore(): MemoryStore {
  const globalRef = globalThis as typeof globalThis & {
    [MEMORY_STORE_KEY]?: MemoryStore;
  };
  if (globalRef[MEMORY_STORE_KEY]) {
    return globalRef[MEMORY_STORE_KEY];
  }
  if (!globalStore) globalStore = new MemoryStore();
  globalRef[MEMORY_STORE_KEY] = globalStore;
  return globalStore;
}

export function resetStore() {
  if (globalStore) globalStore.reset();
}
