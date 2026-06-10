/* ============================================================
   Portal.jsx — voorportaal: sessies aanmaken / terughalen
   Exposes window.Portal
   ============================================================ */
const { useState: useStatePo, useRef: useRefPo } = React;

const CLIENT_COLOR_CHOICES = ["#3FA535", "#13B4A6", "#F08A24", "#7A5BD6", "#E5197E", "#1C2445"];

function NewSessionModal({ onClose, onCreate }) {
  const today = MVStore.formatDate(Date.now());
  const [f, setF] = useStatePo({ klant: "", fase: "Fase 01", titel: "Verkenning imago en identiteit", datum: today, clientColor: "#3FA535" });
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
                <input type="color" value={f.clientColor[0] === "#" ? f.clientColor : "#3FA535"} onChange={set("clientColor")} />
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

function Portal({ sessions, onOpen, onCreate, onImport, onDuplicate, onDelete }) {
  const [showNew, setShowNew] = useStatePo(false);
  const [menu, setMenu] = useStatePo(null); // {x,y,session}
  const fileRef = useRefPo(null);

  const list = Object.values(sessions).sort((a, b) => b.updatedAt - a.updatedAt);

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
          <img src="assets/logo-xvector-white.svg" alt="x vector" />
          <span className="mv-portal__tag">Merkverkenning · sessie-instrument</span>
        </div>

        <h1>Verkenning van<br />imago &amp; identiteit<span className="x" style={{ color: "var(--xv-red)" }}>.</span></h1>
        <p className="mv-portal__lead">
          Zet een sessie vooraf klaar, vul ’m live in met de klant, en pak ’m later weer op.
          Alles wordt automatisch bewaard in deze browser.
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
