import { describe, expect, it } from "vitest";

import { extensionBadge } from "@/lib/domain/extension-badge";

const hit = (
  name: string,
  band: "exact" | "probable",
  inquilino = 2,
  propietario = 0,
) => ({
  name,
  band,
  urlPath: `/agencias/${name.toLowerCase()}`,
  ratings: {
    inquilino: { reviewCount: inquilino },
    propietario: { reviewCount: propietario },
  },
});

describe("extension badge", () => {
  it("attributes only a single exact name and counts both lenses", () => {
    const badge = extensionBadge({
      cityOnly: false,
      query: "Tecnocasa",
      identified: [hit("Tecnocasa", "exact", 1, 0)],
    });
    expect(badge.resolution).toBe("exact");
    expect(badge.label).toBe("Coincide con Tecnocasa · 1 experiencia");
    expect(badge.hrefPath).toBe("/agencias/tecnocasa");
  });

  it("says there are no ratings instead of a zero score", () => {
    const badge = extensionBadge({
      cityOnly: false,
      query: "Alfa",
      identified: [hit("Alfa", "exact", 0, 0)],
    });
    expect(badge.label).toBe("Coincide con Alfa · Sin valoraciones");
  });

  it("links a single probable name without presenting its reviews as fact", () => {
    const badge = extensionBadge({
      cityOnly: false,
      query: "Sol",
      identified: [hit("Inmobiliaria Sol", "probable", 4, 1)],
    });
    expect(badge.resolution).toBe("probable");
    expect(badge.label).not.toMatch(/experiencia|de 5|4/);
    expect(badge.label).toContain("No atribuimos las reseñas");
    expect(badge.hrefPath).toBe("/agencias/inmobiliaria sol");
  });

  it("does not pick a ficha when more than one name qualifies", () => {
    const badge = extensionBadge({
      cityOnly: false,
      query: "Sol",
      identified: [hit("Inmobiliaria Sol", "exact"), hit("Sol Gestión", "probable")],
    });
    expect(badge.resolution).toBe("ambiguous");
    expect(badge.hrefPath).toBe("/inquilinos?q=Sol");
    expect(badge.label).toBe("Varias fichas posibles");
  });

  it("does not attribute a city query", () => {
    const badge = extensionBadge({
      cityOnly: true,
      query: "Madrid",
      identified: [hit("Alfa", "exact")],
    });
    expect(badge).toEqual({
      resolution: "none",
      label: "Sin datos Fachada",
      hrefPath: null,
    });
  });
});
