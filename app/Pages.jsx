/* ============================================================
   Pages.jsx — de 9 pagina's + overzicht
   Exposes window.PAGES (array of {key, nav, group, Comp})
   Each page component receives:
     { session, update, editable, goNext, goPrev, logoSrc }
   update(updaterFn)  — updaterFn(session) => newSession
   ============================================================ */
const { useEffect: useEffectP } = React;

/* ---------- shared slide scaffold ---------- */
function Slide({ session, editable, logoSrc, children, onHeaderChange }) {
  return (
    <div className="mv-slide">
      <SlideHeader header={session.header} onChange={onHeaderChange} editable={editable} logoSrc={logoSrc} />
      <div className="mv-slide__body">{children}</div>
    </div>
  );
}

function TitleBlock({ num, title, sub }) {
  return (
    <div>
      {num && <div className="mv-eyebrow-num">{num}</div>}
      <h1 className="mv-title">{title}</h1>
      {sub && <p className="mv-sub">{sub}</p>}
    </div>
  );
}

function LaterFlag() {
  return (
    <span className="mv-laterflag"><Icon name="mic" /> Niet live — later invullen vanaf de opname</span>
  );
}

/* ============================================================
   Pagina 1 — Introductievraag (kroeg)
   ============================================================ */
function IntroPage({ session, update, editable, logoSrc }) {
  const setHeader = (h) => update((s) => ({ ...s, header: h }));
  const setQ = (v) => update((s) => ({ ...s, intro: { ...s.intro, kroegVraag: v } }));
  const setA = (v) => update((s) => ({ ...s, intro: { ...s.intro, kroegAntwoord: v } }));
  return (
    <Slide session={session} editable={editable} logoSrc={logoSrc} onHeaderChange={setHeader}>
      <div style={{ maxWidth: 1100 }}>
        <TitleBlock num="01 · Introductievraag" title="" />
        <h1 className="mv-title" style={{ fontSize: 40, fontWeight: 500, lineHeight: 1.18, marginTop: 4 }}>
          <EditableText tag="span" value={session.intro.kroegVraag} onChange={setQ} editable={editable}
            placeholder="Introductievraag…" multiline />
        </h1>
        <div style={{ marginTop: 14 }}><LaterFlag /></div>
        <AutoTextarea value={session.intro.kroegAntwoord} onChange={setA} minRows={4}
          placeholder="Antwoord (later in te vullen vanaf de gespreksopname)…" />
      </div>
    </Slide>
  );
}

/* ============================================================
   Pagina 2 — Persona / Wie is je bedrijf?
   ============================================================ */
function PersonaPage({ session, update, editable, logoSrc }) {
  const setHeader = (h) => update((s) => ({ ...s, header: h }));
  const setQ = (v) => update((s) => ({ ...s, intro: { ...s.intro, personaVraag: v } }));
  const setA = (v) => update((s) => ({ ...s, intro: { ...s.intro, personaAntwoord: v } }));
  return (
    <Slide session={session} editable={editable} logoSrc={logoSrc} onHeaderChange={setHeader}>
      <div style={{ maxWidth: 1100 }}>
        <div className="mv-eyebrow-num">02 · Wie is je bedrijf, product of dienst?</div>
        <h1 className="mv-title" style={{ fontSize: 40, fontWeight: 500, lineHeight: 1.18, marginTop: 8 }}>
          <EditableText tag="span" value={session.intro.personaVraag} onChange={setQ} editable={editable}
            placeholder="Persona-vraag…" multiline />
        </h1>
        <div style={{ marginTop: 14 }}><LaterFlag /></div>
        <AutoTextarea value={session.intro.personaAntwoord} onChange={setA} minRows={4}
          placeholder="Antwoord (later in te vullen vanaf de gespreksopname)…" />
      </div>
    </Slide>
  );
}

/* ============================================================
   Pagina 3 — Concurrenten (live invullen)
   ============================================================ */
function CompetitorsPage({ session, update, logoSrc, editable }) {
  const setHeader = (h) => update((s) => ({ ...s, header: h }));
  const comps = session.competitors;

  const addComp = () => update((s) => {
    const used = s.competitors.map((c) => c.color);
    return { ...s, competitors: [...s.competitors, { id: MVStore.uid(), name: "", color: MVStore.nextColor(used) }] };
  });
  const setName = (id, name) => update((s) => ({ ...s, competitors: s.competitors.map((c) => c.id === id ? { ...c, name } : c) }));
  const setColor = (id, color) => update((s) => ({ ...s, competitors: s.competitors.map((c) => c.id === id ? { ...c, color } : c) }));
  const del = (id) => update((s) => ({ ...s, competitors: s.competitors.filter((c) => c.id !== id) }));

  return (
    <Slide session={session} editable={editable} logoSrc={logoSrc} onHeaderChange={setHeader}>
      <div className="mv-eyebrow-num">03 · Concurrenten</div>
      <h1 className="mv-title" style={{ marginTop: 6 }}>Wie zijn jullie concurrenten?</h1>
      <p className="mv-sub" style={{ marginTop: 10 }}>
        Voeg ze hier toe — elk krijgt een eigen kleur die je later in de kwadranten terugziet.
      </p>

      <div className="mv-comp-grid">
        {comps.map((c, i) => (
          <div className="mv-comp-row" key={c.id}>
            <span className="mv-comp-num">{String(i + 1).padStart(2, "0")}</span>
            <span className="mv-swatch" style={{ background: c.color }} title="Kleur aanpassen">
              <input type="color" value={toHex(c.color)} onChange={(e) => setColor(c.id, e.target.value)} />
            </span>
            <input className="mv-comp-input" value={c.name} placeholder="Naam concurrent…"
              onChange={(e) => setName(c.id, e.target.value)} autoFocus={i === comps.length - 1 && !c.name} />
            <button className="mv-comp-del" onClick={() => del(c.id)} title="Verwijderen"><Icon name="trash" /></button>
          </div>
        ))}
      </div>

      <button className="mv-addcomp" onClick={addComp}><Icon name="plus" /> Concurrent toevoegen</button>
      {comps.length === 0 && <p className="mv-hint" style={{ marginTop: 16 }}>Nog geen concurrenten — voeg er minstens één toe om de kwadranten te vullen.</p>}
    </Slide>
  );
}

function toHex(c) {
  if (!c) return "#000000";
  if (c[0] === "#") return c.length === 4 ? "#" + c.slice(1).split("").map((x) => x + x).join("") : c;
  // hsl(...) → approximate by drawing to canvas
  try {
    const cv = document.createElement("canvas"); cv.width = cv.height = 1;
    const ctx = cv.getContext("2d"); ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1);
    const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
    return "#" + [r, g, b].map((n) => n.toString(16).padStart(2, "0")).join("");
  } catch (e) { return "#888888"; }
}

/* ============================================================
   Quadrant pages (4,5,6,7)
   ============================================================ */
function QuadPage({ session, update, editable, goNext, logoSrc, quadKey, layer, num, title, question }) {
  const quad = session[quadKey];
  const comps = session.competitors;
  const setHeader = (h) => update((s) => ({ ...s, header: h }));
  const needFuture = layer === "future";

  useEffectP(() => {
    const placed = ensureQuadPlaced(quad, comps, layer, needFuture);
    if (placed) update((s) => ({ ...s, [quadKey]: placed }));
    // eslint-disable-next-line
  }, [comps.length, layer, quadKey]);

  const onQuad = (q) => update((s) => ({ ...s, [quadKey]: q }));
  const setLock = (v) => update((s) => ({ ...s, [quadKey]: { ...s[quadKey], lockedNow: v } }));

  const locked = !!quad.lockedNow;

  return (
    <Slide session={session} editable={editable} logoSrc={logoSrc} onHeaderChange={setHeader}>
      <div className="mv-quad-layout">
        <div className="mv-quad-aside">
          <div className="mv-eyebrow-num">{num}</div>
          <h1 className="mv-title" style={{ fontSize: 38, marginTop: 6 }}>{title}</h1>
          <p className="mv-sub" style={{ fontSize: 18, marginTop: 10 }}>{question}</p>

          {layer === "now" && (
            <div className="mv-quad-status">
              {!locked
                ? <Btn variant="accent" icon="check" onClick={() => setLock(true)}>Akkoord — vastzetten</Btn>
                : <>
                    <span className="mv-locktag"><Icon name="lock" /> Vastgezet</span>
                    <Btn variant="ghost" size="sm" icon="unlock" onClick={() => setLock(false)}>Wijzig</Btn>
                  </>}
            </div>
          )}
          {layer === "future" && (
            <div className="mv-quad-status">
              <span className="mv-locktag"><Icon name="lock" /> Huidige posities vast</span>
            </div>
          )}

          <QuadLegend competitors={comps} clientColor={session.clientColor} showFuture={needFuture} />
        </div>

        <div className="mv-quad-main">
          <Quadrant quad={quad} competitors={comps} clientColor={session.clientColor}
            editable={editable} layer={layer} onChange={onQuad} size={600} />
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================
   Sliders pages (8,9)
   ============================================================ */
function SlidersPage({ session, update, editable, goNext, logoSrc, layer, num, title, question }) {
  const sliders = session.sliders;
  const setHeader = (h) => update((s) => ({ ...s, header: h }));

  useEffectP(() => {
    const placed = ensureSlidersPlaced(sliders, layer);
    if (placed) update((s) => ({ ...s, sliders: placed }));
    // eslint-disable-next-line
  }, [layer, sliders.rows.length]);

  const onSliders = (sl) => update((s) => ({ ...s, sliders: sl }));
  const setLock = (v) => update((s) => ({ ...s, sliders: { ...s.sliders, lockedNow: v } }));
  const locked = !!sliders.lockedNow;

  return (
    <Slide session={session} editable={editable} logoSrc={logoSrc} onHeaderChange={setHeader}>
      <div className="mv-row" style={{ alignItems: "flex-end", justifyContent: "space-between" }}>
        <div>
          <div className="mv-eyebrow-num">{num}</div>
          <h1 className="mv-title" style={{ fontSize: 38, marginTop: 6 }}>{title}</h1>
          <p className="mv-sub" style={{ fontSize: 18, marginTop: 8 }}>{question}</p>
        </div>
        <div className="mv-quad-status" style={{ marginTop: 0 }}>
          {layer === "now"
            ? (!locked
                ? <Btn variant="accent" icon="check" onClick={() => setLock(true)}>Akkoord — vastzetten</Btn>
                : <>
                    <span className="mv-locktag"><Icon name="lock" /> Vastgezet</span>
                    <Btn variant="ghost" size="sm" icon="unlock" onClick={() => setLock(false)}>Wijzig</Btn>
                  </>)
            : <span className="mv-locktag"><Icon name="lock" /> Huidige posities vast</span>}
        </div>
      </div>

      <Sliders sliders={sliders} clientColor={session.clientColor} editable={editable} layer={layer} onChange={onSliders} />
    </Slide>
  );
}

/* ============================================================
   Overzicht (samenvatting)
   ============================================================ */
function OverviewPage({ session, update, editable, logoSrc }) {
  const setHeader = (h) => update((s) => ({ ...s, header: h }));
  const comps = session.competitors;
  return (
    <Slide session={session} editable={editable} logoSrc={logoSrc} onHeaderChange={setHeader}>
      <div className="mv-ovw">
        <div className="mv-row" style={{ justifyContent: "space-between", alignItems: "baseline" }}>
          <div>
            <div className="mv-eyebrow-num">Samenvatting</div>
            <h1 className="mv-title" style={{ fontSize: 34, marginTop: 4 }}>Het hele beeld in één oogopslag</h1>
          </div>
          <div className="mv-mini-list">
            {comps.map((c) => (
              <span className="it" key={c.id}><span className="d" style={{ background: c.color }} />{c.name || "Naamloos"}</span>
            ))}
            <span className="it"><span className="d" style={{ background: session.clientColor }} /><strong>Jullie</strong></span>
          </div>
        </div>

        <div className="mv-ovw__grid">
          <div className="mv-ovw__panel">
            <div className="mv-ovw__h">Prijs × Kwaliteit</div>
            <div style={{ display: "flex", justifyContent: "center", paddingTop: 34 }}>
              <Quadrant quad={session.quad1} competitors={comps} clientColor={session.clientColor}
                editable={false} layer="future" onChange={() => {}} size={300} />
            </div>
          </div>
          <div className="mv-ovw__panel">
            <div className="mv-ovw__h">Authentiek × Progressief</div>
            <div style={{ display: "flex", justifyContent: "center", paddingTop: 34 }}>
              <Quadrant quad={session.quad2} competitors={comps} clientColor={session.clientColor}
                editable={false} layer="future" onChange={() => {}} size={300} />
            </div>
          </div>
        </div>

        <div style={{ marginTop: 8 }}>
          <div className="mv-ovw__h">Kenmerken — nu (●) naar straks (◎)</div>
          <div style={{ marginTop: -14 }}>
            <Sliders sliders={session.sliders} clientColor={session.clientColor} editable={false} layer="future" onChange={() => {}} />
          </div>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================
   Page registry
   ============================================================ */
const PAGES = [
  { key: "intro", nav: "Introductievraag", group: "Verkenning", Comp: (p) => <IntroPage {...p} /> },
  { key: "persona", nav: "Persona", group: "Verkenning", Comp: (p) => <PersonaPage {...p} /> },
  { key: "comp", nav: "Concurrenten", group: "Verkenning", Comp: (p) => <CompetitorsPage {...p} /> },
  { key: "q1now", nav: "Prijs×Kwaliteit — nu", group: "Kwadrant 1", Comp: (p) => <QuadPage {...p} quadKey="quad1" layer="now" num="04 · Positionering (1)" title="Waar staan de concurrenten?" question="Plaats elke concurrent en jullie eigen positie (NU) in het kwadrant. Sleep de bollen. Klik op ‘Akkoord’ om vast te zetten." /> },
  { key: "q1fut", nav: "Prijs×Kwaliteit — straks", group: "Kwadrant 1", Comp: (p) => <QuadPage {...p} quadKey="quad1" layer="future" num="05 · Ambitie (1.2)" title="Waar willen jullie staan?" question="De huidige posities staan vast. Plaats de bol STRAKS waar jullie naartoe willen." /> },
  { key: "q2now", nav: "Authentiek×Progressief — nu", group: "Kwadrant 2", Comp: (p) => <QuadPage {...p} quadKey="quad2" layer="now" num="06 · Positionering (2)" title="Waar staan de concurrenten?" question="Tweede kwadrant. Plaats concurrenten en jullie positie (NU). Klik op ‘Akkoord’ om vast te zetten." /> },
  { key: "q2fut", nav: "Authentiek×Progressief — straks", group: "Kwadrant 2", Comp: (p) => <QuadPage {...p} quadKey="quad2" layer="future" num="07 · Ambitie (2.2)" title="Waar willen jullie staan?" question="De huidige posities staan vast. Plaats de bol STRAKS waar jullie naartoe willen." /> },
  { key: "s1", nav: "Kenmerken — nu", group: "Kenmerken", Comp: (p) => <SlidersPage {...p} layer="now" num="08 · Kenmerken (3.1)" title="Waar staan jullie?" question="Schuif per regel de bol NU tussen de twee kenmerken. Klik op ‘Akkoord’ om vast te zetten." /> },
  { key: "s2", nav: "Kenmerken — straks", group: "Kenmerken", Comp: (p) => <SlidersPage {...p} layer="future" num="09 · Kenmerken (3.2)" title="Waar willen jullie staan?" question="De huidige posities staan vast. Schuif de bol STRAKS naar de gewenste positie." /> },
  { key: "overview", nav: "Overzicht", group: "Afronding", Comp: (p) => <OverviewPage {...p} /> },
];

window.PAGES = PAGES;
