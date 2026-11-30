import { isConfirmedStreetAddress } from "@/lib/domain/agency-presence";
import { cityToSlug } from "@/lib/domain/city";
import { normalizeAgencyName } from "@/lib/domain/match";

export type FichaQueueReason = "identity" | "ambiguous" | "insufficient";

export type FichaIntakeDecision =
  | { kind: "reuse"; agencyId: string }
  | { kind: "publish-provisional" }
  | { kind: "queue"; reason: FichaQueueReason };

export type IntakeCandidate = {
  id: string;
  band: "exact" | "probable";
  city: string;
  cities: string[];
  addresses: string[];
  cif?: string;
};

const REVIEW_INPUT_KEYS = [
  "role",
  "rating",
  "narrative",
  "pros",
  "cons",
  "anonymous",
  "publicName",
  "wouldRecommend",
  "incidentTags",
  "incidentSentiments",
  "experienceDate",
  "experienceType",
  "experienceCity",
  "firstHandAttested",
  "noIncentiveAttested",
  "noConflictAttested",
  "termsAccepted",
  "termsVersion",
  "origen",
] as const;

/** Fields the review can be recreated from. Listing data stays in the submission columns. */
export function pendingReviewInput(input: unknown) {
  if (!input || typeof input !== "object") return {};
  const source = input as Record<string, unknown>;
  const stored: Record<string, unknown> = {};
  for (const key of REVIEW_INPUT_KEYS) {
    if (source[key] !== undefined) stored[key] = source[key];
  }
  return stored;
}

function samePlace(left: string, right: string) {
  return normalizeAgencyName(left) === normalizeAgencyName(right);
}

function cifKey(value: string | undefined) {
  const compact = value?.replace(/\s/g, "").toUpperCase();
  return compact || undefined;
}

/**
 * An exact commercial name is not the same company when the city is not
 * already served, the street disagrees, or the CIF disagrees.
 */
export function identityDiscrepancy(
  candidate: IntakeCandidate,
  listing: { city?: string; address?: string; cif?: string },
) {
  const city = listing.city?.trim() ?? "";
  if (city) {
    const served = candidate.cities.length > 0 ? candidate.cities : [candidate.city];
    if (!served.some((item) => cityToSlug(item) === cityToSlug(city))) return true;
  }
  const street = listing.address ?? "";
  if (isConfirmedStreetAddress(street)) {
    const known = candidate.addresses.filter((item) => isConfirmedStreetAddress(item));
    if (known.length > 0 && !known.some((item) => samePlace(item, street))) return true;
  }
  const listedCif = cifKey(listing.cif);
  const knownCif = cifKey(candidate.cif);
  return Boolean(listedCif && knownCif && listedCif !== knownCif);
}

function isAgencyProfilePath(host: string, pathname: string) {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (host === "idealista.com" || host.endsWith(".idealista.com")) {
    return /^\/pro\/[^/]+$/i.test(path) || /^\/inmobiliaria\/[^/]+$/i.test(path);
  }
  if (host === "fotocasa.es" || host.endsWith(".fotocasa.es")) {
    return /^\/(?:es\/)?inmobiliaria\/[^/]+\/[^/]+$/i.test(path);
  }
  return false;
}

/** A corporate website, a search, or a single listing never identifies an office. */
export function isPortalOfficeUrl(value: string | undefined) {
  const trimmed = value?.trim();
  if (!trimmed) return false;
  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return false;
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  return isAgencyProfilePath(host, url.pathname);
}

export function officeCanBeIdentified(input: {
  address?: string;
  portalUrl?: string;
}) {
  return (
    isConfirmedStreetAddress(input.address ?? "") ||
    isPortalOfficeUrl(input.portalUrl)
  );
}

export function decideFichaIntake(input: {
  identified: IntakeCandidate[];
  city?: string;
  address?: string;
  cif?: string;
  portalUrl?: string;
}): FichaIntakeDecision {
  const listing = { city: input.city, address: input.address, cif: input.cif };
  const exact = input.identified.filter((hit) => hit.band === "exact");
  const reusable = exact.filter((hit) => !identityDiscrepancy(hit, listing));
  if (exact.length === 1 && reusable.length === 1) {
    return { kind: "reuse", agencyId: reusable[0].id };
  }
  if (input.identified.length > 1 || exact.length > 1) {
    return { kind: "queue", reason: "ambiguous" };
  }
  if (input.identified.length === 1) return { kind: "queue", reason: "identity" };
  if (officeCanBeIdentified(input)) return { kind: "publish-provisional" };
  return { kind: "queue", reason: "insufficient" };
}

export function fichaQueueNote(reason: FichaQueueReason) {
  if (reason === "ambiguous") {
    return "Varias fichas posibles. Revisar antes de publicar.";
  }
  if (reason === "identity") {
    return "Revisar la identidad antes de publicar. El nombre no basta si la ciudad, el domicilio o la empresa no cuadran.";
  }
  return "Faltan datos para identificar la oficina. Una web corporativa no basta.";
}
