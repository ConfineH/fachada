import { describe, expect, it } from "vitest";

import {
  decideFichaIntake,
  identityDiscrepancy,
  isPortalOfficeUrl,
  officeCanBeIdentified,
  type IntakeCandidate,
} from "@/lib/domain/ficha-intake";

function hit(
  id: string,
  band: IntakeCandidate["band"],
  overrides: Partial<IntakeCandidate> = {},
): IntakeCandidate {
  return {
    id,
    band,
    city: "Madrid",
    cities: ["Madrid"],
    addresses: ["Calle Mayor 12"],
    ...overrides,
  };
}

describe("ficha intake", () => {
  it("reuses the single exact ficha in the same city", () => {
    expect(
      decideFichaIntake({
        identified: [hit("sol", "exact")],
        city: "Madrid",
        address: "",
      }),
    ).toEqual({ kind: "reuse", agencyId: "sol" });
  });

  it("does not reuse an exact name in another city or at another street", () => {
    expect(
      decideFichaIntake({
        identified: [hit("sol", "exact")],
        city: "Valencia",
        address: "Calle de Atocha 10",
      }),
    ).toEqual({ kind: "queue", reason: "identity" });
    expect(
      decideFichaIntake({
        identified: [hit("sol", "exact")],
        city: "Madrid",
        address: "Calle de Atocha 10",
      }),
    ).toEqual({ kind: "queue", reason: "identity" });
    expect(
      identityDiscrepancy(hit("sol", "exact", { cif: "B11111111" }), {
        city: "Madrid",
        cif: "B22222222",
      }),
    ).toBe(true);
  });

  it("reuses the exact ficha even when another name is only probable", () => {
    expect(
      decideFichaIntake({
        identified: [hit("sol", "exact"), hit("otra", "probable", { addresses: [] })],
        city: "Madrid",
      }).kind,
    ).toBe("reuse");
  });

  it("queues one probable name and several unidentified names", () => {
    expect(
      decideFichaIntake({
        identified: [hit("sol", "probable")],
        address: "Calle de Atocha 10",
      }),
    ).toEqual({ kind: "queue", reason: "identity" });
    expect(
      decideFichaIntake({
        identified: [
          hit("a", "probable"),
          hit("b", "probable", { city: "Sevilla", cities: ["Sevilla"] }),
        ],
      }),
    ).toEqual({ kind: "queue", reason: "ambiguous" });
  });

  it("publishes a new ficha only with a street or a portal profile", () => {
    expect(
      decideFichaIntake({
        identified: [],
        address: "Calle de Atocha 10",
      }).kind,
    ).toBe("publish-provisional");
    expect(
      decideFichaIntake({
        identified: [],
        portalUrl: "https://www.idealista.com/inmobiliaria/fincas/",
      }).kind,
    ).toBe("publish-provisional");
  });

  it("does not treat a corporate website as an office", () => {
    expect(isPortalOfficeUrl("https://www.tecnocasa.es/oficinas")).toBe(false);
    expect(isPortalOfficeUrl("https://www.idealista.com/")).toBe(false);
    expect(isPortalOfficeUrl("https://www.idealista.com/inmueble/12345678/")).toBe(false);
    expect(isPortalOfficeUrl("https://www.idealista.com/alquiler-viviendas/madrid/")).toBe(false);
    expect(isPortalOfficeUrl("https://www.idealista.com/pro/fincas-del-rio/")).toBe(true);
    expect(
      isPortalOfficeUrl("https://www.fotocasa.es/es/comprar/vivienda/madrid/calle/1/d"),
    ).toBe(false);
    expect(
      isPortalOfficeUrl("https://www.fotocasa.es/es/inmobiliaria/fincas-del-rio/12345"),
    ).toBe(true);
    expect(
      officeCanBeIdentified({
        address: "sede en Madrid",
        portalUrl: "https://www.empresa.es",
      }),
    ).toBe(false);
    expect(
      decideFichaIntake({
        identified: [],
        address: "",
        portalUrl: "https://www.empresa.es",
      }),
    ).toEqual({ kind: "queue", reason: "insufficient" });
  });
});
