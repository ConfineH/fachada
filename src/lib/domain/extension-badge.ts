import type { MatchBand } from "@/lib/domain/match";

export type ExtensionResolution = "exact" | "probable" | "ambiguous" | "none";

export type ExtensionBadgeHit = {
  name: string;
  band: MatchBand;
  urlPath: string;
  ratings: {
    inquilino: { reviewCount: number };
    propietario: { reviewCount: number };
  };
};

export function extensionResolution(input: {
  cityOnly: boolean;
  identified: Array<{ band: MatchBand }>;
}): ExtensionResolution {
  if (input.cityOnly) return "none";
  if (input.identified.length > 1) return "ambiguous";
  const only = input.identified[0];
  if (only?.band === "exact") return "exact";
  if (only?.band === "probable") return "probable";
  return "none";
}

function experienceCount(hit: ExtensionBadgeHit) {
  return hit.ratings.inquilino.reviewCount + hit.ratings.propietario.reviewCount;
}

/** Copy for the Idealista badge. Probable and ambiguous never present scores. */
export function extensionBadge(input: {
  cityOnly: boolean;
  identified: ExtensionBadgeHit[];
  query: string;
}) {
  const resolution = extensionResolution(input);
  if (resolution === "exact") {
    const hit = input.identified[0];
    const count = experienceCount(hit);
    const experiences =
      count === 0
        ? "Sin valoraciones"
        : `${count} ${count === 1 ? "experiencia" : "experiencias"}`;
    return {
      resolution,
      label: `Coincide con ${hit.name} · ${experiences}`,
      hrefPath: hit.urlPath,
    };
  }
  if (resolution === "probable") {
    const hit = input.identified[0];
    return {
      resolution,
      label: `Puede coincidir con ${hit.name}. No atribuimos las reseñas.`,
      hrefPath: hit.urlPath,
    };
  }
  if (resolution === "ambiguous") {
    const params = new URLSearchParams({ q: input.query.trim() });
    return {
      resolution,
      label: "Varias fichas posibles",
      hrefPath: `/inquilinos?${params.toString()}`,
    };
  }
  return {
    resolution: "none" as const,
    label: "Sin datos Fachada",
    hrefPath: null,
  };
}
