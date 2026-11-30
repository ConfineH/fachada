import { isConfirmedStreetAddress } from "@/lib/domain/agency-presence";

export type FichaQueueReason = "identity" | "ambiguous" | "insufficient";

export type FichaIntakeDecision =
  | { kind: "reuse"; agencyId: string }
  | { kind: "publish-provisional" }
  | { kind: "queue"; reason: FichaQueueReason };

type IdentifiedHit = { id: string; band: "exact" | "probable" };

/** A corporate website never identifies an office. Only a street or a portal profile does. */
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
  const portal =
    host === "idealista.com" ||
    host.endsWith(".idealista.com") ||
    host === "fotocasa.es" ||
    host.endsWith(".fotocasa.es");
  return portal && url.pathname.replace(/\/+$/, "").length > 1;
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
  identified: IdentifiedHit[];
  address?: string;
  portalUrl?: string;
}): FichaIntakeDecision {
  const exact = input.identified.filter((hit) => hit.band === "exact");
  if (exact.length === 1) return { kind: "reuse", agencyId: exact[0].id };
  if (input.identified.length > 1) return { kind: "queue", reason: "ambiguous" };
  if (input.identified.length === 1) return { kind: "queue", reason: "identity" };
  if (officeCanBeIdentified(input)) return { kind: "publish-provisional" };
  return { kind: "queue", reason: "insufficient" };
}

export function fichaQueueNote(reason: FichaQueueReason) {
  if (reason === "ambiguous") {
    return "Varias fichas posibles. Revisar antes de publicar.";
  }
  if (reason === "identity") {
    return "El nombre puede ser una ficha que ya existe. Revisar antes de publicar.";
  }
  return "Faltan datos para identificar la oficina. Una web corporativa no basta.";
}
