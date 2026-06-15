/* ============================================================
   store.jsx — sessiemodel, localStorage, kleuren, defaults
   Exposes window.MVStore
   ============================================================ */
(function () {
  const LS_KEY = "xv_merkverkenning_sessions_v1";

  // ---- Curated, well-separated palette for competitors ----
  // High-contrast, distinguishable hues (mirrors the example's spread).
  const COMP_PALETTE = [
    "#E5197E", // magenta
    "#1CA7EC", // sky blue
    "#F2A100", // amber
    "#7B1E7A", // purple
    "#0E2C5A", // deep navy-blue
    "#F2796B", // salmon
    "#0E9594", // teal
    "#8FB339", // olive-lime
    "#C8102E", // crimson
    "#5B3A29", // brown
    "#3D348B", // indigo
    "#E07A00", // orange
    "#00897B", // emerald-teal
    "#AD1457", // berry
    "#546E7A", // slate
  ];

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function nextColor(used) {
    for (const c of COMP_PALETTE) {
      if (!used.includes(c)) return c;
    }
    // fall back to golden-angle generated hue if palette exhausted
    const h = (used.length * 137.508) % 360;
    return `hsl(${h.toFixed(0)} 70% 48%)`;
  }

  // ---- Defaults (the standard opbouw; content varies per session) ----
  function defaultAxes1() {
    return { top: "Hoge prijs", bottom: "Lage prijs", left: "Lage kwaliteit", right: "Hoge kwaliteit" };
  }
  function defaultAxes2() {
    return { top: "Authentiek", bottom: "Namaak", left: "Progressief", right: "Conservatief" };
  }
  function defaultCharacteristics() {
    return [
      { id: uid(), left: "Toegankelijk", right: "Exclusief" },
      { id: uid(), left: "Speels", right: "Serieus" },
      { id: uid(), left: "Modern", right: "Klassiek" },
      { id: uid(), left: "Persoonlijk", right: "Zakelijk" },
      { id: uid(), left: "Vernieuwend", right: "Vertrouwd" },
      { id: uid(), left: "Eenvoudig", right: "Luxe" },
    ];
  }

  function newSession(opts = {}) {
    const now = Date.now();
    return {
      id: uid(),
      createdAt: now,
      updatedAt: now,
      header: {
        klant: opts.klant || "",
        fase: opts.fase || "Fase 01",
        titel: opts.titel || "Verkenning imago en identiteit",
        datum: opts.datum || formatDate(now),
      },
      clientColor: opts.clientColor || "#EB5E57", // x vector rood als standaard
      intro: {
        kroegVraag:
          "Je bent op een verjaardag. Daar zijn mensen die jou nog niet goed kennen. Iemand vraagt waar je werkt.\n\nWat zeg je?",
        kroegAntwoord: "",
        personaVraag:
          "Wie is je bedrijf, product of dienst? Stel: het komt de ruimte binnen — hoe ziet het eruit?",
        personaAntwoord: "",
      },
      competitors: [], // {id, name, color}
      quad1: blankQuad(defaultAxes1()),
      quad2: blankQuad(defaultAxes2()),
      sliders: {
        rows: defaultCharacteristics(), // {id,left,right}
        values: {}, // rowId -> {now: 0..1, future: 0..1|null}
        lockedNow: false,
      },
      audience: { ranked: [], labels: {}, lockedNow: false, desired: [] }, // volgorde (max 6) + tekst-overrides + lock + gewenste top 3
      notes: "",
    };
  }

  function blankQuad(axes) {
    return {
      axes,
      // positions are {x,y} in 0..1 within the plot square (origin top-left).
      // dots: competitorId -> {x,y} | (absent = not yet placed)
      dots: {},
      clientNow: null, // {x,y}
      clientFuture: null,
      lockedNow: false,
    };
  }

  function formatDate(ts) {
    const d = new Date(ts);
    const months = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];
    return `${d.getDate()} ${months[d.getMonth()]} ${d.getFullYear()}`;
  }

  // ---- Migration / safety for older or partial sessions ----
  function hydrate(s) {
    if (!s) return s;
    if (!s.quad1) s.quad1 = blankQuad(defaultAxes1());
    if (!s.quad2) s.quad2 = blankQuad(defaultAxes2());
    if (!s.sliders) s.sliders = { rows: defaultCharacteristics(), values: {}, lockedNow: false };
    if (!s.sliders.values) s.sliders.values = {};
    if (!s.audience || !Array.isArray(s.audience.ranked)) s.audience = { ranked: [], labels: {}, lockedNow: false, desired: [] };
    if (!s.audience.labels) s.audience.labels = {};
    if (!Array.isArray(s.audience.desired)) s.audience.desired = [];
    if (!s.intro) s.intro = {};
    if (!Array.isArray(s.competitors)) s.competitors = [];
    if (!s.clientColor) s.clientColor = "#EB5E57";
    return s;
  }

  // ---- Persistence ----
  function loadAll() {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (!raw) return {};
      const obj = JSON.parse(raw);
      Object.keys(obj).forEach((k) => hydrate(obj[k]));
      return obj;
    } catch (e) {
      console.warn("kon sessies niet laden", e);
      return {};
    }
  }

  function saveAll(map) {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(map));
      return true;
    } catch (e) {
      console.error("opslaan mislukt", e);
      return false;
    }
  }

  // ---- Progress estimate for portal cards ----
  function progress(s) {
    let done = 0;
    const steps = 7;
    if (s.competitors && s.competitors.length) done++;
    if (s.quad1 && s.quad1.lockedNow) done++;
    if (s.quad1 && s.quad1.clientFuture) done++;
    if (s.quad2 && s.quad2.lockedNow) done++;
    if (s.quad2 && s.quad2.clientFuture) done++;
    if (s.sliders && s.sliders.lockedNow) done++;
    if (s.sliders && Object.values(s.sliders.values || {}).some((v) => v && v.future != null)) done++;
    return Math.round((done / steps) * 100);
  }

  window.MVStore = {
    LS_KEY,
    COMP_PALETTE,
    uid,
    nextColor,
    newSession,
    blankQuad,
    defaultAxes1,
    defaultAxes2,
    defaultCharacteristics,
    formatDate,
    hydrate,
    loadAll,
    saveAll,
    progress,
  };
})();
