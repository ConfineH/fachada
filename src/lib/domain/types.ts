import type { IncidentSentiments, IncidentTag } from "@/lib/domain/incidents";
import type { AgencyRoleRatings } from "@/lib/domain/ratings";
import type { ReviewOrigin } from "@/lib/domain/review-origin";

export type UserRole = "inquilino" | "propietario";

export type ReviewExperienceType =
  | "visita"
  | "negociacion"
  | "alquiler"
  | "incidencia"
  | "gestion";

export type ReviewVerificationLevel = "declarada" | "acreditada";

export type ClaimStatus = "pendiente" | "aprobado" | "rechazado";

export type AgencySubmissionStatus = "pendiente" | "aprobado" | "rechazado";

export type ClaimEvidenceType =
  | "cif_document"
  | "corporate_registry"
  | "power_of_attorney"
  | "domain_proof"
  | "storefront_video";

export type RepresentativeRole =
  | "director"
  | "administrador"
  | "comercial"
  | "marketing"
  | "rrhh"
  | "otro";

export interface ClaimEvidenceItem {
  type: ClaimEvidenceType;
  url: string;
}

export interface User {
  id: string;
  phone?: string;
  email?: string;
  phoneVerified: boolean;
  emailVerified: boolean;
  createdAt: Date;
  lastActivityAt: Date;
}

export interface Agency {
  id: string;
  slug: string;
  name: string;
  cif?: string;
  legalName?: string;
  /** Oficina principal / sede comercial (lo destacado en ficha). */
  address: string;
  /** Domicilio social o fiscal; bloque legal, no sustituye la oficina. */
  legalAddress?: string;
  city: string;
  postalCode: string;
  /** false cuando el alta indica que no hay teléfono público (contacto no verificado). */
  phonePublished: boolean;
  phone: string;
  email: string;
  website?: string;
  googleMapsUrl?: string;
  idealistaUrl?: string;
  fotocasaUrl?: string;
  claimed: boolean;
  verified: boolean;
  premium: boolean;
  createdAt: Date;
  logoPath?: string;
  /** Marca compartida por varias empresas. La nota de marca solo suma si hay CIF distintos. */
  brandSlug?: string;
  brandName?: string;
  /** Alta hecha desde una reseña. Visible, pero aún no contrastada. */
  provisional?: boolean;
}

export type AgencyAliasKind = "commercial" | "legal" | "former";

export interface AgencyNameAlias {
  id: string;
  agencyId: string;
  alias: string;
  kind: AgencyAliasKind;
  effectiveUntil?: Date;
  sourceUrl?: string;
  note?: string;
}

export type AgencyTipKind =
  | "principal"
  | "branch"
  | "former_name"
  | "legal_name"
  | "logo";

export type AgencyTipStatus = "pendiente" | "aprobado" | "rechazado";

export interface AgencyTip {
  id: string;
  agencyId: string;
  userId: string;
  kind: AgencyTipKind;
  status: AgencyTipStatus;
  address?: string;
  city?: string;
  postalCode?: string;
  label?: string;
  alias?: string;
  year?: number;
  note?: string;
  sourceUrl?: string;
  evidencePath?: string;
  createdAt: Date;
  resolvedAt?: Date;
}

export type AgencyLocationKind = "branch" | "reported";

export type AgencyLocationStatus = "pendiente" | "publicado";

export interface AgencyLocation {
  id: string;
  agencyId: string;
  kind: AgencyLocationKind;
  status: AgencyLocationStatus;
  label?: string;
  address: string;
  city: string;
  postalCode: string;
  note?: string;
  sourceUrl?: string;
  createdAt: Date;
}

export interface Review {
  id: string;
  userId: string;
  agencyId: string;
  role: UserRole;
  rating: number;
  title: string;
  body: string;
  pros?: string;
  cons?: string;
  anonymous: boolean;
  publicName?: string;
  wouldRecommend?: boolean;
  helpfulCount: number;
  incidentTags: IncidentTag[];
  incidentSentiments: IncidentSentiments;
  experienceDate: Date;
  experienceType: ReviewExperienceType;
  /** Ciudad del piso, o de la oficina si no hubo piso. Filtra dentro de la ficha. */
  experienceCity?: string;
  firstHandAttested: boolean;
  noIncentiveAttested: boolean;
  noConflictAttested: boolean;
  verificationLevel: ReviewVerificationLevel;
  identityVerification: "email" | "phone";
  evidencePath?: string;
  evidenceDeleteAfter?: Date;
  termsVersion: string;
  termsAcceptedAt: Date;
  createdAt: Date;
  editedAt?: Date;
  deletedAt?: Date;
  moderated: boolean;
  flagged: boolean;
  moderationReason?: string;
  moderatedAt?: Date;
  /** clean = pasó el prefiltro; held = el autor envió un texto retenido. */
  prefilterOutcome?: "clean" | "held";
  prefilterCodes?: string[];
  prefilterReasons?: string[];
  /** Calculadora de la que llegó (?desde=). Vacío si no vino de ninguna. */
  origen?: ReviewOrigin;
}

export type PublicationMode = "immediate" | "premoderation";

export interface PublicationPolicy {
  mode: PublicationMode;
  updatedAt: Date;
  updatedBy: string;
}

export interface PublicationPolicyChange {
  id: string;
  mode: PublicationMode;
  previousMode: PublicationMode;
  changedBy: string;
  changedAt: Date;
}

export type ContentNoticeCategory =
  | "honor"
  | "privacy"
  | "personal_data"
  | "threat"
  | "intellectual_property"
  | "fake_experience"
  | "other_illegal"
  | "false_statement"
  | "not_customer"
  | "offensive_or_crime"
  | "spam"
  | "other";

export type ContentNoticeStatus =
  | "pendiente"
  | "retirado"
  | "mantenido"
  | "informacion_requerida";

export interface ContentNotice {
  id: string;
  reviewId: string;
  reporterName: string;
  reporterEmail: string;
  reporterIp?: string;
  relationship?: string;
  category: ContentNoticeCategory;
  exactExcerpt: string;
  legalReason: string;
  evidenceUrl?: string;
  goodFaithAttested: boolean;
  status: ContentNoticeStatus;
  createdAt: Date;
  acknowledgedAt: Date;
  decidedAt?: Date;
  decisionReason?: string;
  decisionRule?: string;
  authorNotifiedAt?: Date;
  reporterNotifiedAt?: Date;
  appealedAt?: Date;
  appealReason?: string;
  appealDecidedAt?: Date;
  appealDecision?: "confirmada" | "revocada";
  appealDecisionReason?: string;
}

export interface PendingFichaReview {
  input: Record<string, unknown>;
  evidencePath?: string;
}

export interface AgencySubmission {
  id: string;
  userId: string;
  name: string;
  city: string;
  postalCode: string;
  address: string;
  noPhoneOnline: boolean;
  phone?: string;
  email?: string;
  website?: string;
  idealistaUrl?: string;
  note?: string;
  pendingReview?: PendingFichaReview;
  /** Set while an approval is in progress. A stale claim can be taken again. */
  approvalClaimedAt?: Date;
  status: AgencySubmissionStatus;
  createdAt: Date;
  resolvedAt?: Date;
  createdAgencyId?: string;
  createdAgencySlug?: string;
}

export interface Claim {
  id: string;
  agencyId: string;
  userId: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  representativeRole: RepresentativeRole;
  companyCif?: string;
  evidence: ClaimEvidenceItem[];
  documentationUrls: string[];
  attestationAccepted: boolean;
  businessPhoneVerified: boolean;
  /** business_phone = OTP línea publicada; document_only = sin teléfono en ficha */
  verificationPath: "business_phone" | "document_only";
  workEmailDomainMatch: boolean;
  status: ClaimStatus;
  requestedAt: Date;
  resolvedAt?: Date;
}

export interface AgencyResponse {
  id: string;
  reviewId: string;
  agencyId: string;
  body: string;
  createdAt: Date;
}


export interface AgencyWithStats extends Agency {
  averageRating: number;
  reviewCount: number;
  roleRatings: AgencyRoleRatings;
  presenceCities?: string[];
}

export interface ReviewWithResponse extends Review {
  response?: AgencyResponse;
}

export interface PendingEmailVerification {
  email: string;
  code: string;
  expiresAt: Date;
}

export interface PendingVerification {
  phone: string;
  code: string;
  expiresAt: Date;
}

export interface Session {
  token: string;
  userId: string;
  expiresAt: Date;
}
