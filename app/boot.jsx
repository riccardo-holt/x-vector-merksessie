/* ============================================================
   App.jsx — shell, navigatie, voorbereidingsmodus, opslaan
   ============================================================ */
const { useState, useEffect, useRef, useCallback } = React;
const LOGO_NAVY = "assets/logo-color.png";   // color wordmark (navy + red x) — crisp PNG
const LOGO_WHITE = "assets/logo-white.png";

const NAV_KEY = "xv_mv_nav_v1";

function LoginScreen({ onSignIn, busy, error, onLocal }) {
  const presetEmail = (window.MV_SUPABASE && window.MV_SUPABASE.loginEmail) || "";
  const [email, setEmail] = useState(presetEmail);
  const [pw, setPw] = useState("");
  const submit = (e) => { if (e) e.preventDefault(); if (!busy) onSignIn(email, pw); };
  return (
    <div className="mv-login">
      <form className="mv-login__card" onSubmit={submit}>
        <img className="mv-login__logo" src={LOGO_NAVY} alt="x vector" />
        <h1>Merkverkenning</h1>
        <p className="mv-login__sub">Log in om verder te gaan.</p>
        {!presetEmail && (
          <div className="mv-field">
            <label>E-mail</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="naam@xvector.nl" autoFocus autoComplete="username" />
          </div>
        )}
        <div className="mv-field">
          <label>Wachtwoord</label>
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)}
            placeholder="Je wachtwoord" autoFocus={!!presetEmail} autoComplete="current-password" />
        </div>
        {error && <div className="mv-login__err">{error}</div>}
        <button className="mv-login__btn" type="submit" disabled={busy || !pw}>
          {busy ? "Bezig…" : "Inloggen"}
        </button>
        {onLocal && (
          <button type="button" className="mv-login__local" onClick={onLocal}>
            Even lokaal verkennen — zonder database
          </button>
        )}
      </form>
    </div>
  );
}

function MerkverkenningApp() {
  const [sessions, setSessions] = useState(() => MVStore.loadAll());
  const [view, setView] = useState("portal");      // 'portal' | 'session'
  const [currentId, setCurrentId] = useState(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [prep, setPrep] = useState(false);
  const [saving, setSaving] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [cloudStatus, setCloudStatus] = useState(MVCloud.configured() ? "loading" : "local"); // local|loading|ok|error
  const authGate = MVCloud.configured();
  const [authUser, setAuthUser] = useState(null);
  const [authReady, setAuthReady] = useState(!authGate); // no cloud → no login needed
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState(null);
  const [localMode, setLocalMode] = useState(false); // doorklikken zonder database (lokaal testen)

  const [wrapRef, scale] = useStageScale(1600, 900);
  const saveTimer = useRef(null);
  const firstRun = useRef(true);
  const dirty = useRef(new Set());
  const markDirty = (id) => { if (id) dirty.current.add(id); };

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

  // check existing login + subscribe to auth changes
  useEffect(() => {
    if (!authGate) return;
    let unsub = null;
    MVCloud.getUser().then((u) => {
      setAuthUser(u);
      setAuthReady(true);
      MVCloud.onAuth((next) => setAuthUser(next)).then((fn) => { unsub = fn; });
    }).catch((e) => { console.error("auth check mislukt", e); setAuthReady(true); });
    return () => { if (unsub) unsub(); };
    // eslint-disable-next-line
  }, []);

  const doSignIn = useCallback(async (email, password) => {
    setAuthBusy(true); setAuthError(null);
    const r = await MVCloud.signIn(email, password);
    setAuthBusy(false);
    if (!r.ok) { setAuthError(r.error || "Inloggen mislukt."); return; }
    setAuthUser(r.user);
  }, []);

  const doSignOut = useCallback(async () => {
    await MVCloud.signOut();
    setAuthUser(null);
  }, []);

  // pull shared sessions from the database on startup (cloud is the source of truth)
  const pullCloud = useCallback(() => {
    if (!MVCloud.configured()) { setCloudStatus("local"); return; }
    setCloudStatus("loading");
    MVCloud.loadAll().then((cloudMap) => {
      if (cloudMap) {
        setSessions((prev) => {
          const merged = { ...prev };
          Object.keys(cloudMap).forEach((id) => {
            const c = MVStore.hydrate({ ...cloudMap[id] });
            const local = merged[id];
            if (!local || (c.updatedAt || 0) >= (local.updatedAt || 0)) merged[id] = c;
          });
          return merged;
        });
      }
      setCloudStatus("ok");
    }).catch((e) => { console.error("cloud load mislukt", e); setCloudStatus("error"); });
  }, []);

  useEffect(() => { if (!authGate || authUser) pullCloud(); /* eslint-disable-next-line */ }, [authUser]);

  // persist sessions (debounced) — local always, plus cloud upsert for changed sessions
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    setSaving(true);
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      MVStore.saveAll(sessions);
      if (MVCloud.configured() && dirty.current.size) {
        const ids = [...dirty.current];
        dirty.current.clear();
        try {
          for (const id of ids) { if (sessions[id]) await MVCloud.upsert(sessions[id]); }
          setCloudStatus("ok");
        } catch (e) { console.error("cloud opslaan mislukt", e); setCloudStatus("error"); }
      }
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
    markDirty(currentId);
  }, [currentId]);

  // ---- session lifecycle ----
  const openSession = (id) => { setCurrentId(id); setPageIndex(0); setPrep(false); setView("session"); };
  const createSession = (meta) => {
    const s = MVStore.newSession(meta);
    setSessions((prev) => ({ ...prev, [s.id]: s }));
    markDirty(s.id);
    setCurrentId(s.id); setPageIndex(0); setPrep(true); setView("session");
  };
  const importSession = (obj) => {
    if (!obj || typeof obj !== "object") return alert("Ongeldig bestand.");
    const s = MVStore.hydrate({ ...obj });
    s.id = MVStore.uid(); // fresh id to avoid clashing
    s.updatedAt = Date.now();
    setSessions((prev) => ({ ...prev, [s.id]: s }));
    markDirty(s.id);
  };
  const duplicateSession = (id) => {
    const src = sessions[id]; if (!src) return;
    const copy = JSON.parse(JSON.stringify(src));
    copy.id = MVStore.uid();
    copy.header = { ...copy.header, klant: (copy.header.klant || "Sessie") + " (kopie)" };
    copy.createdAt = copy.updatedAt = Date.now();
    setSessions((prev) => ({ ...prev, [copy.id]: copy }));
    markDirty(copy.id);
  };
  const deleteSession = (id) => {
    setSessions((prev) => { const n = { ...prev }; delete n[id]; return n; });
    dirty.current.delete(id);
    if (MVCloud.configured()) MVCloud.remove(id).catch((e) => console.error("cloud verwijderen mislukt", e));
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

  if (authGate && !authReady) {
    return <div className="mv-login"><div className="mv-login__checking">Even controleren…</div></div>;
  }
  if (authGate && !authUser && !localMode) {
    return <LoginScreen onSignIn={doSignIn} busy={authBusy} error={authError}
      onLocal={() => { setLocalMode(true); setCloudStatus("local"); }} />;
  }

  if (view === "portal") {
    return (
      <Portal sessions={sessions} onOpen={openSession} onCreate={createSession}
        onImport={importSession} onDuplicate={duplicateSession} onDelete={deleteSession}
        cloudStatus={cloudStatus} onReloadCloud={pullCloud} onCloudConfigChange={pullCloud}
        authUser={authUser} onSignOut={doSignOut} />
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
