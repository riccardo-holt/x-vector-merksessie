/* ============================================================
   Audience.jsx — doelgroep prioriteren (drag-and-drop) + gewenste top 3
   Exposes window.AudiencePage
   layer="now"     → stap 1: alle 6 op volgorde leggen, daarna vastzetten
   layer="desired" → stap 2: vastgezette opstelling als referentie,
                      klant markeert met vlaggetjes de gewenste top 3
   Pointer-based drag → werkt op desktop én tablet.
   Kaarttekst bewerkbaar in de Wijzig-modus.
   ============================================================ */

const AUD_ICONS = {
  invoice: "M7 3h7l4 4v14H7zM14 3v4h4M9.5 12h6M9.5 15.5h6",
  key: "M14 7a3 3 0 100 6 3 3 0 000-6zM13 10H3M6 10v3M9.5 10v2.5",
  shield: "M12 3l7 3v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z",
  compass: "M12 21a9 9 0 100-18 9 9 0 000 18zM15.5 8.5l-2 5-5 2 2-5z",
  building: "M4 21V5l8-2v18M12 21h8V9l-8-2M7 8h1M7 12h1M7 16h1M15.5 12h1M15.5 16h1",
  rotate: "M21 12a9 9 0 11-3-6.7M21 4v4h-4",
};

function AudIcon({ name, size = 26 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d={AUD_ICONS[name]} />
    </svg>
  );
}

const AUDIENCE_CARDS = [
  { id: "a1", icon: "invoice", text: "De MKB-ondernemer met een stapel onbetaalde facturen", short: "de MKB-ondernemer met onbetaalde facturen" },
  { id: "a2", icon: "key", text: "De verhuurder met een huurder die niet betaalt", short: "de verhuurder met een niet-betalende huurder" },
  { id: "a3", icon: "shield", text: "Het bedrijf dat juridisch advies wil vóórdat het misgaat", short: "het bedrijf dat juridisch advies zoekt" },
  { id: "a4", icon: "compass", text: "De particulier die in een conflict zit en niet weet waar te beginnen", short: "de particulier in een conflict" },
  { id: "a5", icon: "building", text: "De instelling (zorg, woningcorporatie) met structurele incasso-behoefte", short: "de instelling met structurele incasso-behoefte" },
  { id: "a6", icon: "rotate", text: "De ondernemer die zelf al heeft geprobeerd te innen en vastloopt", short: "de ondernemer die zelf vastloopt met innen" },
];
const AUD_BY_ID = Object.fromEntries(AUDIENCE_CARDS.map((c) => [c.id, c]));
const N_SLOTS = AUDIENCE_CARDS.length; // 6
const RANKS = ["Primair", "Secundair", "Tertiair", "4e", "5e", "6e"];

function AudiencePage({ session, update, editable, logoSrc, layer = "now", num = "10 · Doelgroep" }) {
  const setHeader = (h) => update((s) => ({ ...s, header: h }));
  const audience = session.audience || { ranked: [], labels: {}, lockedNow: false, desired: [] };
  const labels = audience.labels || {};
  const desired = audience.desired || [];
  const lockedNow = !!audience.lockedNow;
  const desiredLayer = layer === "desired";
  const nowDraggable = !desiredLayer && !lockedNow && !editable;

  const slots = Array.from({ length: N_SLOTS }, (_, i) =>
    audience.ranked[i] != null ? audience.ranked[i] : null
  );
  const poolCards = AUDIENCE_CARDS.filter((c) => !slots.includes(c.id));
  const topFilled = slots.slice(0, 3).every(Boolean);

  const cardText = (id) => (labels[id] != null && labels[id] !== "" ? labels[id] : AUD_BY_ID[id].text);
  const summaryText = (id) => (labels[id] != null && labels[id] !== "" ? labels[id] : AUD_BY_ID[id].short);

  const [drag, setDrag] = React.useState(null); // {id,x,y}
  const [hover, setHover] = React.useState(null); // slot index | 'pool' | null
  const slotRefs = React.useRef([]);
  const poolRef = React.useRef(null);

  const setRanked = (next) =>
    update((s) => ({ ...s, audience: { ...(s.audience || {}), ranked: next } }));
  const setLock = (v) =>
    update((s) => ({ ...s, audience: { ...(s.audience || {}), lockedNow: v } }));
  const setLabel = (id) => (v) =>
    update((s) => {
      const a = s.audience || {};
      return { ...s, audience: { ...a, labels: { ...(a.labels || {}), [id]: v } } };
    });
  const toggleDesired = (id) =>
    update((s) => {
      const a = s.audience || {};
      const cur = Array.isArray(a.desired) ? a.desired : [];
      let next;
      if (cur.includes(id)) next = cur.filter((x) => x !== id);
      else if (cur.length >= 3) return s; // max 3
      else next = [...cur, id];
      return { ...s, audience: { ...a, desired: next } };
    });

  const pointIn = (el, x, y) => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };
  const targetAt = (x, y) => {
    for (let i = 0; i < N_SLOTS; i++) if (pointIn(slotRefs.current[i], x, y)) return i;
    if (pointIn(poolRef.current, x, y)) return "pool";
    return null;
  };

  const start = (id) => (e) => {
    if (!nowDraggable) return; // vastgezet, gewenst-laag of bewerken → niet slepen
    e.preventDefault();
    setDrag({ id, x: e.clientX, y: e.clientY });
    const move = (ev) => {
      setDrag({ id, x: ev.clientX, y: ev.clientY });
      setHover(targetAt(ev.clientX, ev.clientY));
    };
    const up = (ev) => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      applyDrop(id, targetAt(ev.clientX, ev.clientY));
      setDrag(null);
      setHover(null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const applyDrop = (id, t) => {
    const next = [...slots];
    const from = next.indexOf(id);
    if (t === "pool") {
      if (from >= 0) { next[from] = null; setRanked(next); }
      return;
    }
    if (t === null) return;
    if (from === t) return;
    const occupant = next[t];
    next[t] = id;
    if (from >= 0) next[from] = occupant;
    setRanked(next);
  };

  const tapAssign = (id) => () => {
    if (drag || !nowDraggable) return;
    const next = [...slots];
    const empty = next.indexOf(null);
    if (empty >= 0) { next[empty] = id; setRanked(next); }
  };
  const tapRemove = (i) => () => {
    if (drag || !nowDraggable) return;
    const next = [...slots];
    next[i] = null;
    setRanked(next);
  };

  const CardBody = ({ id }) => (
    <>
      <span className="mv-aud-card__ic"><AudIcon name={AUD_BY_ID[id].icon} /></span>
      {editable ? (
        <EditableText className="mv-aud-card__txt" tag="span" value={cardText(id)}
          onChange={setLabel(id)} editable={true} multiline placeholder="Klanttype…" />
      ) : (
        <span className="mv-aud-card__txt">{cardText(id)}</span>
      )}
    </>
  );

  return (
    <Slide session={session} logoSrc={logoSrc} onHeaderChange={setHeader}>
      <div className="mv-aud">
        <div>
          <div className="mv-eyebrow-num">{num}</div>
          <h1 className="mv-title" style={{ fontSize: 38, marginTop: 6 }}>
            {desiredLayer ? "Wie wíllen jullie als klant?" : "Wie zijn jullie klanten?"}
          </h1>
          <p className="mv-sub" style={{ fontSize: 18, marginTop: 8 }}>
            {desiredLayer
              ? "Markeer met een vlaggetje de top 3 die jullie gewenste doelgroep is. De volgorde van aantikken bepaalt 1, 2 en 3."
              : editable
                ? "Pas hier de klanttypes aan voor deze klant. In de sessie leg je ze samen op volgorde."
                : "Leg alle klanttypes op volgorde van belang. Plek 1 = primair, 2 = secundair, 3 = tertiair — daarna 4 t/m 6."}
          </p>
        </div>

        {/* pool — alleen op de nu-laag */}
        {!desiredLayer && (
          <div className={"mv-aud-pool" + (hover === "pool" ? " is-hover" : "") + (editable ? " is-edit" : "")} ref={poolRef}>
            {poolCards.map((c) => (
              <div
                key={c.id}
                className={"mv-aud-card" + (drag && drag.id === c.id ? " is-dragging" : "") + (editable ? " is-edit" : "") + (lockedNow ? " is-locked" : "")}
                onPointerDown={start(c.id)}
                onClick={tapAssign(c.id)}
              >
                <CardBody id={c.id} />
              </div>
            ))}
            {poolCards.length === 0 && (
              <div className="mv-aud-pool__empty">Alle kaartjes geplaatst — sleep er één terug om te wisselen.</div>
            )}
          </div>
        )}

        {/* dropzone */}
        <div className={"mv-aud-zone" + (desiredLayer ? " is-desired" : "")}>
          <div className="mv-aud-zone__title">
            {desiredLayer ? "Markeer jullie gewenste top 3" : "Dit zijn onze klanten — op volgorde"}
          </div>
          <div className="mv-aud-slots">
            {slots.map((id, i) => {
              const dRank = id ? desired.indexOf(id) : -1;
              const flagged = dRank >= 0;
              return (
                <div
                  key={i}
                  ref={(el) => (slotRefs.current[i] = el)}
                  className={"mv-aud-slot" + (hover === i ? " is-hover" : "") + (id ? " is-filled" : "") + (i < 3 ? " is-top" : "") + (flagged ? " is-flagged" : "")}
                >
                  {!desiredLayer && <span className="mv-aud-slot__num">{i + 1}</span>}
                  {!desiredLayer && <span className="mv-aud-slot__rank">{RANKS[i]}</span>}
                  {id ? (
                    <div
                      className={"mv-aud-card mv-aud-card--placed" + (drag && drag.id === id ? " is-dragging" : "") + (editable ? " is-edit" : "") + (!nowDraggable && !desiredLayer ? " is-locked" : "") + (desiredLayer ? " is-ref" : "")}
                      onPointerDown={start(id)}
                      onClick={desiredLayer ? undefined : tapRemove(i)}
                    >
                      <CardBody id={id} />
                      {desiredLayer && !editable && (
                        <button
                          className={"mv-aud-flag" + (flagged ? " is-on" : "")}
                          onClick={() => toggleDesired(id)}
                          aria-label={flagged ? "Vlag verwijderen" : "Markeer als gewenst"}
                          title={flagged ? "Vlag verwijderen" : "Markeer als gewenste doelgroep"}
                        >
                          <Icon name="flag" size={18} />
                          {flagged && <span className="mv-aud-flag__n">{dRank + 1}</span>}
                        </button>
                      )}
                    </div>
                  ) : (
                    <span className="mv-aud-slot__ph">
                      {desiredLayer ? "— nog niet geplaatst in stap 1 —" : "Sleep hier een klanttype"}
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {/* status / vastzetten — alleen op de nu-laag */}
          {!desiredLayer && !editable && (
            <div className="mv-quad-status" style={{ marginTop: 18 }}>
              {!lockedNow
                ? <Btn variant="accent" icon="check" onClick={() => setLock(true)}>Akkoord — vastzetten</Btn>
                : <>
                    <span className="mv-locktag"><Icon name="lock" /> Vastgezet</span>
                    <Btn variant="ghost" size="sm" icon="unlock" onClick={() => setLock(false)}>Wijzig</Btn>
                  </>}
            </div>
          )}

          {!desiredLayer && topFilled && (
            <p className="mv-aud-summary">
              Jullie <strong>primaire</strong> doelgroep is {summaryText(slots[0])},
              {" "}<strong>secundair</strong> {summaryText(slots[1])},
              {" "}<strong>tertiair</strong> {summaryText(slots[2])}.
            </p>
          )}

          {desiredLayer && desired.length === 3 && (
            <p className="mv-aud-summary">
              Jullie <strong>gewenste</strong> doelgroep: 1. {summaryText(desired[0])},
              {" "}2. {summaryText(desired[1])}, 3. {summaryText(desired[2])}.
            </p>
          )}
        </div>
      </div>

      {drag && ReactDOM.createPortal(
        <div className="mv-aud-ghost" style={{ left: drag.x, top: drag.y }}>
          <span className="mv-aud-card__ic"><AudIcon name={AUD_BY_ID[drag.id].icon} /></span>
          <span className="mv-aud-card__txt">{cardText(drag.id)}</span>
        </div>,
        document.body
      )}
    </Slide>
  );
}

Object.assign(window, { AudiencePage });
