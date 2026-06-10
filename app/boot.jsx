/* ============================================================
   App.jsx — shell, navigatie, voorbereidingsmodus, opslaan
   ============================================================ */
const { useState, useEffect, useRef, useCallback } = React;
const LOGO_NAVY = "assets/logo-xvector.svg";   // color wordmark (navy + red x)
const LOGO_WHITE = "assets/logo-xvector-white.svg";

const NAV_KEY = "xv_mv_nav_v1";

function MerkverkenningApp() {
  const [sessions, setSessions] = useState(() => MVStore.loadAll());
  const [view, setView] = useState("portal");      // 'portal' | 'session'
  const [currentId, setCurrentId] = useState(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [prep, setPrep] = useState(false);
  const [saving, setSaving] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);

  const [wrapRef, scale] = useStageScale(1600, 900);
  const saveTimer = useRef(null);
  const firstRun = useRef(true);

  // restore last position
  useEffect(() => {
    try {
      const nav = JSON.parse(localStorage.getItem(NAV_KEY) || "null");
      if (nav && nav.id && sessions[nav.id]) {
        setCurrentId(nav.id);
        setPageIndex(Math.min(nav.page || 0, PAGES.length - 1));
        setView("session");
      }
    } catch (e) {}
    // eslint-disable-next-line
  }, []);

  // persist sessions (debounced)
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    setSaving(true);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      MVStore.saveAll(sessions);
      setSaving(false);
    }, 350);
    return () => clearTimeout(saveTimer.current);
  }, [sessions]);

  // persist nav position
  useEffect(() => {
    if (view === "session" && currentId) {
      localStorage.setItem(NAV_KEY, JSON.stringify({ id: currentId, page: pageIndex }));
    }
  }, [view, currentId, pageIndex]);

  const session = currentId ? sessions[currentId] : null;

  const update = useCallback((updater) => {
    setSessions((prev) => {
      const cur = prev[currentId];
      if (!cur) return prev;
      const next = updater(cur);
      next.updatedAt = Date.now();
      return { ...prev, [currentId]: next };
    });
  }, [currentId]);

  // ---- session lifecycle ----
  const openSession = (id) => { setCurrentId(id); setPageIndex(0); setPrep(false); setView("session"); };
  const createSession = (meta) => {
    const s = MVStore.newSession(meta);
    setSessions((prev) => ({ ...prev, [s.id]: s }));
    setCurrentId(s.id); setPageIndex(0); setPrep(true); setView("session");
  };
  const importSession = (obj) => {
    if (!obj || typeof obj !== "object") return alert("Ongeldig bestand.");
    const s = MVStore.hydrate({ ...obj });
    s.id = MVStore.uid(); // fresh id to avoid clashing
    s.updatedAt = Date.now();
    setSessions((prev) => ({ ...prev, [s.id]: s }));
  };
  const duplicateSession = (id) => {
    const src = sessions[id]; if (!src) return;
    const copy = JSON.parse(JSON.stringify(src));
    copy.id = MVStore.uid();
    copy.header = { ...copy.header, klant: (copy.header.klant || "Sessie") + " (kopie)" };
    copy.createdAt = copy.updatedAt = Date.now();
    setSessions((prev) => ({ ...prev, [copy.id]: copy }));
  };
  const deleteSession = (id) => {
    setSessions((prev) => { const n = { ...prev }; delete n[id]; return n; });
    if (currentId === id) { setView("portal"); setCurrentId(null); }
  };
  const exportCurrent = () => {
    if (!session) return;
    const blob = new Blob([JSON.stringify(session, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safe = (session.header.klant || "sessie").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    a.href = url; a.download = `merkverkenning-${safe}.json`; a.click();
    URL.revokeObjectURL(url);
  };

  // ---- navigation ----
  const goTo = useCallback((i) => setPageIndex(Math.max(0, Math.min(PAGES.length - 1, i))), []);
  const goNext = useCallback(() => setPageIndex((i) => Math.min(PAGES.length - 1, i + 1)), []);
  const goPrev = useCallback(() => setPageIndex((i) => Math.max(0, i - 1)), []);

  // keyboard nav
  useEffect(() => {
    const onKey = (e) => {
      if (view !== "session") return;
      const t = e.target;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if (typing) return;
      if (e.key === "ArrowRight") goNext();
      else if (e.key === "ArrowLeft") goPrev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [view, goNext, goPrev]);

  if (view === "portal") {
    return (
      <Portal sessions={sessions} onOpen={openSession} onCreate={createSession}
        onImport={importSession} onDuplicate={duplicateSession} onDelete={deleteSession} />
    );
  }

  if (!session) { setView("portal"); return null; }

  const page = PAGES[pageIndex];
  const props = { session, update, editable: prep, goNext, goPrev, logoSrc: LOGO_NAVY };

  return (
    <div className="mv-app">
      <div className="mv-stage" ref={wrapRef}>
        {prep && (
          <div style={{
            position: "absolute", top: 14, left: "50%", transform: "translateX(-50%)",
            background: "var(--xv-red)", color: "#fff", zIndex: 40,
            padding: "8px 18px", borderRadius: 999, fontSize: 13, fontWeight: 500, letterSpacing: "0.06em",
            display: "flex", alignItems: "center", gap: 8, boxShadow: "var(--shadow-md)",
          }}>
            <Icon name="edit" size={15} /> VOORBEREIDING — teksten, assen &amp; kenmerken zijn aanpasbaar
          </div>
        )}
        <div className="mv-canvas" style={{ transform: `scale(${scale})` }}>
          <page.Comp {...props} />
        </div>
      </div>

      <div className="mv-bar">
        <div className="mv-bar__left">
          <IconBtn name="back" title="Terug naar overzicht" onClick={() => { setView("portal"); setJumpOpen(false); }} />
          <div className="mv-bar__brand"><img src={LOGO_WHITE} alt="x vector" /></div>
          <span className="mv-bar__title">{session.header.klant || "Naamloze sessie"}</span>
        </div>

        <div className="mv-bar__center">
          <IconBtn name="prev" title="Vorige (←)" onClick={goPrev} disabled={pageIndex === 0} />
          <span className="mv-bar__pageno">{String(pageIndex + 1).padStart(2, "0")} / {String(PAGES.length).padStart(2, "0")}</span>
          <IconBtn name="next" title="Volgende (→)" onClick={goNext} disabled={pageIndex === PAGES.length - 1} />
        </div>

        <div className="mv-bar__right">
          <span className={"mv-savechip" + (saving ? " is-saving" : "")}>
            <span className="dot" />{saving ? "Bewaren…" : "Bewaard"}
          </span>
          <button className={"mv-prep" + (prep ? " is-on" : "")} onClick={() => setPrep((p) => !p)} title="Voorbereidingsmodus aan/uit">
            <span className="pip" /> Voorbereiden
          </button>
          <div style={{ position: "relative" }}>
            <IconBtn name="list" title="Naar pagina…" onClick={() => setJumpOpen((o) => !o)} />
            {jumpOpen && <JumpMenu pageIndex={pageIndex} goTo={(i) => { goTo(i); setJumpOpen(false); }}
              onExport={() => { exportCurrent(); setJumpOpen(false); }}
              onClose={() => setJumpOpen(false)} />}
          </div>
        </div>
      </div>
    </div>
  );
}

function JumpMenu({ pageIndex, goTo, onExport, onClose }) {
  const ref = useRef(null);
  useClickOutside(ref, onClose);
  // group pages
  const groups = [];
  PAGES.forEach((p, i) => {
    let g = groups.find((x) => x.name === p.group);
    if (!g) { g = { name: p.group, items: [] }; groups.push(g); }
    g.items.push({ p, i });
  });
  return (
    <div className="mv-pop" ref={ref} style={{ right: 0, bottom: "calc(100% + 10px)", maxHeight: 460, overflowY: "auto", minWidth: 280 }}>
      {groups.map((g) => (
        <div key={g.name}>
          <div className="mv-pop__label">{g.name}</div>
          {g.items.map(({ p, i }) => (
            <button key={p.key} onClick={() => goTo(i)} style={i === pageIndex ? { background: "var(--xv-grey-100)", fontWeight: 600 } : null}>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: 12, color: "var(--xv-grey-500)", width: 22 }}>{String(i + 1).padStart(2, "0")}</span>
              {p.nav}
            </button>
          ))}
        </div>
      ))}
      <div className="mv-pop__sep" />
      <button onClick={onExport}><Icon name="download" /> Sessie exporteren (.json)</button>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<MerkverkenningApp />);
