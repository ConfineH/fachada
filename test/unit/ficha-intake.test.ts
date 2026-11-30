import { describe, expect, it } from "vitest";

import {
  decideFichaIntake,
  isPortalOfficeUrl,
  officeCanBeIdentified,
} from "@/lib/domain/ficha-intake";

describe("ficha intake", () => {
  it("reuses the single exact ficha", () => {
    expect(
      decideFichaIntake({
        identified: [{ id: "sol", band: "exact" }],
        address: "",
      }),
    ).toEqual({ kind: "reuse", agencyId: "sol" });
  });

  it("reuses the exact ficha even when another name is only probable", () => {
    expect(
      decideFichaIntake({
        identified: [
          { id: "sol", band: "exact" },
          { id: "otra", band: "probable" },
        ],
      }).kind,
    ).toBe("reuse");
  });

  it("queues one probable name and several unidentified names", () => {
    expect(
      decideFichaIntake({
        identified: [{ id: "sol", band: "probable" }],
        address: "Calle de Atocha 10",
      }),
    ).toEqual({ kind: "queue", reason: "identity" });
    expect(
      decideFichaIntake({
        identified: [
          { id: "a", band: "probable" },
          { id: "b", band: "probable" },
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
