/* ============================================================
   Portal.jsx — voorportaal: sessies aanmaken / terughalen
   Exposes window.Portal
   ============================================================ */
const { useState: useStatePo, useRef: useRefPo } = React;

const CLIENT_COLOR_CHOICES = ["#EB5E57", "#1CA7EC", "#F08A24", "#7A5BD6", "#E5197E", "#3FA535", "#13B4A6"];

function NewSessionModal({ onClose, onCreate }) {
  const today = MVStore.formatDate(Date.now());
  const [f, setF] = useStatePo({ klant: "", fase: "Fase 01", titel: "Verkenning imago en identiteit", datum: today, clientColor: "#EB5E57" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target ? e.target.value : e });
  return (
    <div className="mv-modal-bg" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="mv-modal">
        <div className="mv-modal__head">
          <h3>Nieuwe sessie</h3>
          <p className="mv-hint" style={{ marginTop: 4 }}>Zet alvast de basis klaar — je kunt alles later nog aanpassen.</p>
        </div>
        <div className="mv-modal__body">
          <div className="mv-field">
            <label>Klantnaam</label>
            <input value={f.klant} onChange={set("klant")} placeholder="Bijv. Hotel Restaurant Princenhof" autoFocus />
          </div>
          <div className="mv-field mv-field--row">
            <div className="mv-field"><label>Fase</label><input value={f.fase} onChange={set("fase")} /></div>
            <div className="mv-field"><label>Datum</label><input value={f.datum} onChange={set("datum")} /></div>
          </div>
          <div className="mv-field">
            <label>Titel</label>
            <input value={f.titel} onChange={set("titel")} />
          </div>
          <div className="mv-field">
            <label>Kleur van de klant (jullie-bollen)</label>
            <div className="mv-row" style={{ gap: 10, flexWrap: "wrap" }}>
              {CLIENT_COLOR_CHOICES.map((c) => (
                <button key={c} onClick={() => setF({ ...f, clientColor: c })}
                  title={c}
                  style={{
                    width: 34, height: 34, borderRadius: 999, background: c, cursor: "pointer",
                    border: f.clientColor === c ? "3px solid var(--xv-ink)" : "2px solid rgba(0,0,0,0.12)",
                    boxShadow: f.clientColor === c ? "0 0 0 2px #fff inset" : "none",
                  }} />
              ))}
              <span className="mv-swatch" style={{ width: 34, height: 34, background: f.clientColor }} title="Eigen kleur">
                <input type="color" value={f.clientColor[0] === "#" ? f.clientColor : "#EB5E57"} onChange={set("clientColor")} />
              </span>
            </div>
          </div>
        </div>
        <div className="mv-modal__foot">
          <Btn variant="ghost" onClick={onClose}>Annuleer</Btn>
          <Btn variant="accent" icon="check" onClick={() => onCreate(f)} disabled={!f.klant.trim()}>Sessie aanmaken</Btn>
        </div>
      </div>
    </div>
  );
}

function SessionCard({ s, onOpen, onMenu }) {
  const prog = MVStore.progress(s);
  return (
    <div className="mv-scard" onClick={() => onOpen(s.id)}>
      <div className="mv-scard__menu">
        <button title="Meer" onClick={(e) => { e.stopPropagation(); onMenu(e, s); }}><Icon name="dots" /></button>
      </div>
      <div className="mv-scard__klant">{s.header.klant || "Naamloze sessie"}</div>
      <div className="mv-scard__meta">{s.header.fase} · {s.header.datum}</div>
      <div className="mv-scard__chips">
        {s.competitors.slice(0, 10).map((c) => <span className="c" key={c.id} style={{ background: c.color }} />)}
        <span className="c" style={{ background: s.clientColor, boxShadow: "0 0 0 1.5px var(--xv-navy)" }} />
      </div>
      <div className="mv-scard__prog">
        <span>{prog}%</span>
        <div className="mv-scard__bar"><i style={{ width: prog + "%" }} /></div>
      </div>
    </div>
  );
}

function Portal({ sessions, onOpen, onCreate, onImport, onDuplicate, onDelete, cloudStatus, onReloadCloud, onCloudConfigChange, authUser, onSignOut }) {
  const [showNew, setShowNew] = useStatePo(false);
  const [menu, setMenu] = useStatePo(null); // {x,y,session}
  const [showDb, setShowDb] = useStatePo(false);
  const fileRef = useRefPo(null);

  const list = Object.values(sessions).sort((a, b) => b.updatedAt - a.updatedAt);

  const cloudOn = cloudStatus && cloudStatus !== "local";

  const handleImport = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const obj = JSON.parse(reader.result);
        onImport(obj);
      } catch (err) { alert("Kon dit bestand niet lezen — is het een geldig sessiebestand?"); }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  return (
    <div className="mv-portal">
      <div className="mv-portal__inner">
        <div className="mv-portal__top">
          <img src="assets/logo-white.png" alt="x vector" />
          <span className="mv-portal__tag">Merkverkenning · sessie-instrument</span>
          <button className="mv-dbchip" onClick={() => setShowDb(true)}
            title="Database-instellingen">
            <span className={"mv-dbchip__dot is-" + (cloudStatus || "local")} />
            {cloudStatus === "ok" ? "Database verbonden"
              : cloudStatus === "loading" ? "Verbinden…"
              : cloudStatus === "error" ? "Database — fout"
              : "Lokaal (deze browser)"}
            <Icon name="settings" size={15} />
          </button>
          {authUser && (
            <button className="mv-dbchip" onClick={onSignOut} title={"Ingelogd als " + (authUser.email || "")}>
              <Icon name="back" size={15} /> Uitloggen
            </button>
          )}
        </div>

        <h1>Verkenning van<br />imago &amp; identiteit<span className="x" style={{ color: "var(--xv-red)" }}>.</span></h1>
        <p className="mv-portal__lead">
          Zet een sessie vooraf klaar, vul ’m live in met de klant, en pak ’m later weer op.
          {cloudOn
            ? " Alles wordt bewaard in de database — op elk apparaat terug te vinden."
            : " Alles wordt automatisch bewaard in deze browser."}
        </p>

        <div className="mv-portal__actions">
          <button className="mv-bigbtn" onClick={() => setShowNew(true)}><Icon name="plus" size={22} /> Nieuwe sessie</button>
          <button className="mv-bigbtn mv-bigbtn--ghost" onClick={() => fileRef.current.click()}><Icon name="upload" size={20} /> Sessie inladen</button>
          <input ref={fileRef} type="file" accept="application/json,.json" style={{ display: "none" }} onChange={handleImport} />
        </div>

        <div className="mv-portal__sectitle">Eerdere sessies</div>
        {list.length === 0
          ? <div className="mv-empty">Nog geen sessies. Maak er één aan of laad een bestand in.</div>
          : <div className="mv-sessions">
              {list.map((s) => (
                <SessionCard key={s.id} s={s} onOpen={onOpen}
                  onMenu={(e, sess) => setMenu({ x: e.clientX, y: e.clientY, session: sess })} />
              ))}
            </div>}
      </div>

      {showNew && <NewSessionModal onClose={() => setShowNew(false)} onCreate={(f) => { setShowNew(false); onCreate(f); }} />}

      {showDb && <SupabaseModal onClose={() => setShowDb(false)} cloudStatus={cloudStatus}
        onReload={onReloadCloud} onChange={onCloudConfigChange} authUser={authUser} onSignOut={onSignOut} />}

      {menu && (
        <PortalMenu menu={menu} onClose={() => setMenu(null)}
          onOpen={onOpen} onDuplicate={onDuplicate} onDelete={onDelete} />
      )}
    </div>
  );
}

function PortalMenu({ menu, onClose, onOpen, onDuplicate, onDelete }) {
  const ref = useRefPo(null);
  useClickOutside(ref, onClose);
  const s = menu.session;
  const exportSession = () => {
    const blob = new Blob([JSON.stringify(s, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const safe = (s.header.klant || "sessie").replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    a.href = url; a.download = `merkverkenning-${safe}.json`; a.click();
    URL.revokeObjectURL(url);
    onClose();
  };
  const x = Math.min(menu.x, window.innerWidth - 240);
  const y = Math.min(menu.y, window.innerHeight - 200);
  return (
    <div className="mv-pop" ref={ref} style={{ left: x, top: y }}>
      <button onClick={() => { onOpen(s.id); }}><Icon name="folder" /> Openen</button>
      <button onClick={() => { onDuplicate(s.id); onClose(); }}><Icon name="copy" /> Dupliceren</button>
      <button onClick={exportSession}><Icon name="download" /> Exporteren (.json)</button>
      <div className="mv-pop__sep" />
      <button className="danger" onClick={() => {
        if (confirm(`Sessie “${s.header.klant || "naamloos"}” verwijderen? Dit kan niet ongedaan worden gemaakt.`)) { onDelete(s.id); onClose(); }
      }}><Icon name="trash" /> Verwijderen</button>
    </div>
  );
}

Object.assign(window, { Portal });

function SupabaseModal({ onClose, cloudStatus, onReload, onChange, authUser, onSignOut }) {
  const current = MVCloud.getConfig();
  const baked = (window.MV_SUPABASE && !/REPLACE/i.test(window.MV_SUPABASE.url || "REPLACE")) ? window.MV_SUPABASE : null;
  const [url, setUrl] = useStatePo(current && current.source === "browser" ? current.url : "");
  const [key, setKey] = useStatePo(current && current.source === "browser" ? current.anonKey : "");
  const [busy, setBusy] = useStatePo(false);
  const [result, setResult] = useStatePo(null); // {ok, msg}

  const doTest = async () => {
    if (!url.trim() || !key.trim()) { setResult({ ok: false, msg: "Vul beide velden in." }); return; }
    setBusy(true); setResult(null);
    const r = await MVCloud.test({ url, anonKey: key });
    setBusy(false);
    setResult(r.ok ? { ok: true, msg: "Verbinding gelukt — tabel ‘sessions’ gevonden." } : { ok: false, msg: r.error });
  };
  const doSave = async () => {
    if (!url.trim() || !key.trim()) { setResult({ ok: false, msg: "Vul beide velden in." }); return; }
    setBusy(true);
    const r = await MVCloud.test({ url, anonKey: key });
    if (!r.ok) { setBusy(false); setResult({ ok: false, msg: r.error }); return; }
    MVCloud.setConfig({ url, anonKey: key });
    setBusy(false);
    onChange && onChange();
    onClose();
  };
  const doClear = () => {
    MVCloud.clearConfig();
    onChange && onChange();
    onClose();
  };

  return (
    <div className="mv-modal-bg" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="mv-modal" style={{ maxWidth: 560 }}>
        <div className="mv-modal__head">
          <h3>Database (Supabase)</h3>
          <p className="mv-hint" style={{ marginTop: 4 }}>
            Verbind met je Supabase-project om sessies centraal te bewaren — op elk apparaat terug te vinden.
            Zonder verbinding werkt de tool gewoon lokaal in deze browser.
          </p>
        </div>
        <div className="mv-modal__body">
          <div className="mv-dbstatus">
            <span className={"mv-dbchip__dot is-" + (cloudStatus || "local")} />
            {cloudStatus === "ok" ? "Verbonden"
              : cloudStatus === "loading" ? "Verbinden…"
              : cloudStatus === "error" ? "Verbindingsfout — controleer URL/sleutel of de tabel."
              : "Niet verbonden (lokaal)"}
            {baked && <span className="mv-hint" style={{ marginLeft: 8 }}>· standaard ingesteld via config.js</span>}
          </div>
          {authUser && (
            <div className="mv-dbstatus" style={{ marginTop: -8 }}>
              <Icon name="folder" size={15} /> Ingelogd als <strong style={{ fontWeight: 600 }}>{authUser.email}</strong>
              <button className="mv-linkbtn" style={{ marginLeft: "auto" }} onClick={() => { onSignOut && onSignOut(); onClose(); }}>Uitloggen</button>
            </div>
          )}
          <div className="mv-field">
            <label>Project URL</label>
            <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://xxxxxxxx.supabase.co" spellCheck={false} />
          </div>
          <div className="mv-field">
            <label>anon (public) key</label>
            <input value={key} onChange={(e) => setKey(e.target.value)} placeholder="eyJhbGciOi…" spellCheck={false} />
          </div>
          {result && (
            <div className="mv-dbresult" style={{ color: result.ok ? "var(--xv-green, #2c7)" : "var(--xv-red)" }}>
              {result.ok ? "✓ " : "✕ "}{result.msg}
            </div>
          )}
          <p className="mv-hint" style={{ marginTop: 10 }}>
            Te vinden in Supabase → Project → Settings → API. De ‘anon public’ key is bedoeld voor gebruik in de browser.
          </p>
        </div>
        <div className="mv-modal__foot" style={{ justifyContent: "space-between" }}>
          <Btn variant="ghost" onClick={doClear}>Verbinding wissen</Btn>
          <div className="mv-row" style={{ gap: 10 }}>
            <Btn variant="ghost" onClick={doTest} disabled={busy}>{busy ? "Bezig…" : "Test verbinding"}</Btn>
            <Btn variant="accent" icon="check" onClick={doSave} disabled={busy}>Opslaan &amp; verbinden</Btn>
          </div>
        </div>
      </div>
    </div>
  );
}
