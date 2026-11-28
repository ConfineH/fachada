(function () {
  const API_BASE =
    localStorage.getItem("fachada_api_base") || "https://fachada.app";

  function normalize(text) {
    return (text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function findAgencyNameEl() {
    const selectors = [
      "[data-testid='advertiser-name']",
      ".professional-name",
      "a[href*='inmobiliaria']",
      ".about-advertiser-name",
    ];
    for (const sel of selectors) {
      const el = document.querySelector(sel);
      if (el?.textContent?.trim()) return el;
    }
    return null;
  }

  function badgeFromPayload(data) {
    if (data.badge && typeof data.badge.label === "string") return data.badge;
    if (data.match?.urlPath) {
      const inq = data.match.ratings?.inquilino?.reviewCount || 0;
      const prop = data.match.ratings?.propietario?.reviewCount || 0;
      const count = inq + prop;
      const experiences =
        count === 0
          ? "Sin valoraciones"
          : `${count} ${count === 1 ? "experiencia" : "experiencias"}`;
      return {
        resolution: "exact",
        label: `Coincide con ${data.match.name} · ${experiences}`,
        hrefPath: data.match.urlPath,
      };
    }
    return {
      resolution: "none",
      label: "Sin datos Fachada",
      hrefPath: null,
    };
  }

  function paint(wrap, badge) {
    wrap.textContent = "";
    const quiet = badge.resolution !== "exact";
    wrap.style.background = quiet ? "#f5f5f4" : "#fef3c7";
    wrap.style.color = quiet ? "#44403c" : "#92400e";
    if (!badge.hrefPath) {
      wrap.textContent = badge.label;
      return;
    }
    const link = document.createElement("a");
    link.href = badge.hrefPath.startsWith("http")
      ? badge.hrefPath
      : `${API_BASE}${badge.hrefPath}`;
    link.target = "_blank";
    link.rel = "noopener";
    link.style.color = "inherit";
    link.textContent = badge.label;
    wrap.appendChild(link);
  }

  async function injectBadge(nameEl, name) {
    if (nameEl.dataset.fachadaBadge) return;
    nameEl.dataset.fachadaBadge = "1";

    const wrap = document.createElement("span");
    wrap.className = "fachada-badge";
    wrap.style.cssText =
      "display:inline-flex;margin-left:8px;align-items:center;gap:4px;font-size:12px;font-weight:600;color:#44403c;background:#f5f5f4;padding:2px 8px;border-radius:999px;max-width:16rem;";
    wrap.textContent = "Fachada…";
    wrap.title =
      "Información independiente de Fachada. No afiliada, autorizada ni respaldada por Idealista.";
    nameEl.appendChild(wrap);

    try {
      const url = `${API_BASE}/api/agencies/match?name=${encodeURIComponent(name)}`;
      const res = await fetch(url);
      const data = await res.json();
      paint(wrap, badgeFromPayload(data));
    } catch {
      wrap.textContent = "Fachada no disponible";
      wrap.style.background = "#f5f5f4";
      wrap.style.color = "#57534e";
    }
  }

  function scan() {
    const nameEl = findAgencyNameEl();
    if (!nameEl) return;
    const name = nameEl.textContent?.trim();
    if (!name || normalize(name).length < 3) return;
    void injectBadge(nameEl, name);
  }

  scan();
  const observer = new MutationObserver(() => scan());
  observer.observe(document.body, { childList: true, subtree: true });
})();
