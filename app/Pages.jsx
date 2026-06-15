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
   Pagina — Sessie-introductie (kort: wat gaan we doen)
   ============================================================ */
function IntroSessionPage({ session, update, editable, logoSrc }) {
  const setHeader = (h) => update((s) => ({ ...s, header: h }));
  const steps = [
    { k: "01", t: "Wie zijn jullie?", d: "We starten met een paar open vragen en scherpen jullie identiteit aan." },
    { k: "02", t: "Waar staan jullie?", d: "Positionering en kenmerken — eerst de huidige situatie, dan de ambitie." },
    { k: "03", t: "Voor wie doen jullie het?", d: "We brengen jullie doelgroep in kaart: wie het nu is en wie jullie wíllen." },
  ];
  return (
    <Slide session={session} editable={editable} logoSrc={logoSrc} onHeaderChange={setHeader}>
      <div className="mv-agenda">
        <div>
          <div className="mv-eyebrow-num">Introductie</div>
          <h1 className="mv-title" style={{ fontSize: 46, marginTop: 6, maxWidth: "18ch" }}>
            Wat gaan we<br />vandaag doen?
          </h1>
          <p className="mv-sub" style={{ fontSize: 20, marginTop: 14, maxWidth: "46ch" }}>
            We verkennen samen jullie merk — in drie stappen. Geen goede of foute
            antwoorden; het gaat om jullie beeld.
          </p>
        </div>
        <ol className="mv-agenda__list">
          {steps.map((s) => (
            <li className="mv-agenda__item" key={s.k}>
              <span className="mv-agenda__num">{s.k}</span>
              <span className="mv-agenda__body">
                <span className="mv-agenda__t">{s.t}</span>
                <span className="mv-agenda__d">{s.d}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </Slide>
  );
}

/* ============================================================
   Pagina — Slot / bedankt
   ============================================================ */
function ClosingPage({ session }) {
  return (
    <div className="mv-closing">
      <div className="mv-closing__top">
        <img className="mv-closing__logo" src="assets/logo-white.png" alt="x vector" />
        <span className="mv-closing__kicker">Merkverkenning</span>
      </div>
      <div className="mv-closing__mid">
        <div className="mv-closing__eyebrow">Tot zover</div>
        <h1 className="mv-closing__title">Bedankt<span className="x">.</span></h1>
        <p className="mv-closing__sub">
          Voor jullie input, openheid en aandacht. Wij gaan hiermee aan de slag en komen terug met
          een scherp beeld van jullie merk.
        </p>
      </div>
      <div className="mv-closing__foot">
        <span>{session.header.klant || "x vector"}</span>
        <span>{session.header.datum || ""}</span>
      </div>
    </div>
  );
}

/* ============================================================
   Pagina 0 — Voorpagina (titelpagina)
   ============================================================ */
function CoverPage({ session, update, editable }) {
  const setH = (k) => (v) => update((s) => ({ ...s, header: { ...s.header, [k]: v } }));
  return (
    <div className="mv-cover">
      <div className="mv-cover__top">
        <img className="mv-cover__logo" src="assets/logo-white.png" alt="x vector" />
        <span className="mv-cover__kicker">Merkverkenning</span>
      </div>
      <div className="mv-cover__mid">
        <div className="mv-cover__eyebrow">
          <EditableText tag="span" value={session.header.fase} onChange={setH("fase")} editable={editable} placeholder="Fase" />
        </div>
        <h1 className="mv-cover__title">
          <EditableText tag="span" value={session.header.titel} onChange={setH("titel")} editable={editable} placeholder="Titel van de sessie" multiline />
          <span className="x">.</span>
        </h1>
      </div>
      <div className="mv-cover__foot">
        <div className="mv-cover__field">
          <span className="lbl">Klant</span>
          <EditableText tag="span" className="val" value={session.header.klant} onChange={setH("klant")} editable={editable} placeholder="Klantnaam" />
        </div>
        <div className="mv-cover__field">
          <span className="lbl">Datum</span>
          <EditableText tag="span" className="val" value={session.header.datum} onChange={setH("datum")} editable={editable} placeholder="Datum" />
        </div>
      </div>
    </div>
  );
}

/* ============================================================
   Pagina — Ter inspiratie (tussenpagina, voorbeeldmerk)
   ============================================================ */
function InspirationPage() {
  return (
    <div className="mv-inspire">
      <figure className="mv-inspire__logo">
        <img src="assets/inspiratie-apple.svg" alt="Apple — Think Different"
          onLoad={(e) => { e.currentTarget.parentNode.classList.add("has-img"); }}
          onError={(e) => { e.currentTarget.style.display = "none"; }} />
        <figcaption className="mv-inspire__ph">LOGO<br />Apple</figcaption>
      </figure>
      <blockquote className="mv-inspire__quote">
        <p>We maken producten die er geweldig uit zien, optimaal werken en simpel te bedienen zijn.</p>
        <cite>Apple</cite>
      </blockquote>
    </div>
  );
}

/* ============================================================
   Pagina — Welk merk? (beeldvullend voorbeeld, klik onthult logo)
   ============================================================ */
function GuessBrandPage({ image, logo, alt, caption, variant }) {
  const [revealed, setRevealed] = React.useState(false);
  React.useEffect(() => { setRevealed(false); }, [image]);
  if (variant === "split") {
    return (
      <div className="mv-guess mv-guess--split">
        <div className="mv-guess__imgwrap">
          <img className="mv-guess__img" src={image} alt="" />
        </div>
        <div className="mv-guess__panel">
          <button className={"mv-guess__box" + (revealed ? " is-revealed" : "")}
            onClick={() => setRevealed(true)} aria-label="Onthul het merk">
            {revealed ? (
              <img className="mv-guess__logo" src={logo} alt={alt} />
            ) : (
              <span className="mv-guess__qwrap">
                <span className="mv-guess__q">Welk merk denk je aan?</span>
                <span className="mv-guess__hint">tik om te onthullen</span>
              </span>
            )}
          </button>
          {revealed && caption && (
            <p className="mv-guess__caption">{caption}</p>
          )}
        </div>
      </div>
    );
  }
  return (
    <div className="mv-guess">
      <img className="mv-guess__bg" src={image} alt="" />
      <div className="mv-guess__panel">
        <button className={"mv-guess__box" + (revealed ? " is-revealed" : "")}
          onClick={() => setRevealed(true)} aria-label="Onthul het merk">
          {revealed ? (
            <img className="mv-guess__logo" src={logo} alt={alt} />
          ) : (
            <span className="mv-guess__qwrap">
              <span className="mv-guess__q">Welk merk denk je aan?</span>
              <span className="mv-guess__hint">tik om te onthullen</span>
            </span>
          )}
        </button>
        {revealed && caption && (
          <p className="mv-guess__caption">{caption}</p>
        )}
      </div>
    </div>
  );
}

/* ============================================================
   Pagina — Marktleiders vergeleken (beeldvullend, twee panelen)
   ============================================================ */
function CompareLeadersPage() {
  return (
    <div className="mv-compare">
      <div className="mv-compare__side">
        <img className="mv-compare__bg" src="assets/compare-ryanair.jpg" alt="" />
        <div className="mv-compare__content">
          <span className="mv-compare__label">Marktleider</span>
          <span className="mv-compare__chip"><img src="assets/compare-ryanair-logo.png" alt="Ryanair" /></span>
          <span className="mv-compare__desc">Prijsvechter — zo veel mogelijk mensen, zo laag mogelijke prijs.</span>
        </div>
      </div>
      <div className="mv-compare__side">
        <img className="mv-compare__bg" src="assets/compare-emirates.jpg" alt="" />
        <div className="mv-compare__content">
          <span className="mv-compare__label">Marktleider</span>
          <span className="mv-compare__chip"><img src="assets/compare-emirates-logo.png" alt="Emirates" /></span>
          <span className="mv-compare__desc">Ongekende luxe — de veeleisende premiumreiziger.</span>
        </div>
      </div>
      <div className="mv-compare__badge">Allebei marktleider — totaal andere doelgroep</div>
    </div>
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
      <div className="mv-intro2col">
        <div className="mv-intro2col__main">
          <div className="mv-eyebrow-num">01 · Introductievraag</div>
          <h1 className="mv-introq">
            <EditableText tag="span" value={session.intro.kroegVraag} onChange={setQ} editable={editable}
              placeholder="Introductievraag…" multiline />
          </h1>
          {editable && (
            <>
              <div style={{ marginTop: 16 }}><LaterFlag /></div>
              <AutoTextarea value={session.intro.kroegAntwoord} onChange={setA} minRows={4}
                placeholder="Antwoord (later in te vullen vanaf de gespreksopname)…" />
            </>
          )}
        </div>
        <div className="mv-intro2col__side">
          <figure className="mv-introfig">
            <img src="assets/intro-gesprek.jpg" alt="" onLoad={(e) => { e.currentTarget.parentNode.classList.add("has-img"); }} onError={(e) => { e.currentTarget.style.display = "none"; }} />
            <figcaption className="mv-introfig__cap">FOTO · mensen in gesprek<br />op een verjaardag / in de kroeg</figcaption>
          </figure>
        </div>
      </div>
    </Slide>
  );
}

/* ============================================================
   Pagina 2 — Persona / Wie is je bedrijf?
   ============================================================ */
const PERSONA_HINTS = [
  "Man of vrouw — of allebei?",
  "Hoe oud is het?",
  "Hoe is het gekleed?",
  "Hoe praat het — formeel of los?",
  "Op de achtergrond, of het middelpunt?",
  "Wat voor auto rijdt het?",
  "Waar woont het, en hoe?",
  "Welke muziek staat er op?",
  "Hoe begroet het mensen?",
  "Wat drinkt het op vrijdagmiddag?",
];

function PersonaPage({ session, update, editable, logoSrc }) {
  const setHeader = (h) => update((s) => ({ ...s, header: h }));
  const setQ = (v) => update((s) => ({ ...s, intro: { ...s.intro, personaVraag: v } }));
  const setA = (v) => update((s) => ({ ...s, intro: { ...s.intro, personaAntwoord: v } }));
  return (
    <Slide session={session} editable={editable} logoSrc={logoSrc} onHeaderChange={setHeader}>
      <div className="mv-intro2col">
        <div className="mv-intro2col__main">
          <div className="mv-eyebrow-num">02 · Wie is je bedrijf, product of dienst?</div>
          <h1 className="mv-introq">
            <EditableText tag="span" value={session.intro.personaVraag} onChange={setQ} editable={editable}
              placeholder="Persona-vraag…" multiline />
          </h1>
          {editable && (
            <>
              <div style={{ marginTop: 16 }}><LaterFlag /></div>
              <AutoTextarea value={session.intro.personaAntwoord} onChange={setA} minRows={4}
                placeholder="Antwoord (later in te vullen vanaf de gespreksopname)…" />
            </>
          )}
        </div>
        <div className="mv-intro2col__side">
          <div className="mv-examples">
            <div className="mv-examples__h">Denk bijvoorbeeld aan…</div>
            <ul className="mv-examples__list">
              {PERSONA_HINTS.map((h, i) => <li key={i}>{h}</li>)}
            </ul>
          </div>
        </div>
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

          {layer === "now" && (
            <QuadLegend competitors={comps} clientColor={session.clientColor} showFuture={needFuture} />
          )}
        </div>

        <div className="mv-quad-main">
          <Quadrant quad={quad} competitors={comps} clientColor={session.clientColor}
            editable={editable} layer={layer} onChange={onQuad} size={600} dimCompetitors={layer === "future"} />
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
          <div className="mv-ovw__h">Kenmerken — nu (grijs) naar ambitie</div>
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
  { key: "cover", nav: "Voorpagina", group: "Voorpagina", Comp: (p) => <CoverPage {...p} /> },
  { key: "introsession", nav: "Introductie", group: "Voorpagina", Comp: (p) => <IntroSessionPage {...p} /> },
  { key: "inspire", nav: "Ter inspiratie", group: "Voorpagina", Comp: (p) => <InspirationPage {...p} /> },
  { key: "intro", nav: "Introductievraag", group: "Verkenning", Comp: (p) => <IntroPage {...p} /> },
  { key: "guessMarlboro", nav: "Welk merk? (Marlboro)", group: "Verkenning", Comp: (p) => <GuessBrandPage {...p} variant="split" image="assets/inspiratie-marlboro.jpg" logo="assets/inspiratie-marlboro-logo.png" alt="Marlboro" /> },
  { key: "guess", nav: "Welk merk? (Harley)", group: "Verkenning", Comp: (p) => <GuessBrandPage {...p} image="assets/inspiratie-biker.jpg" logo="assets/inspiratie-harley.png" alt="Harley-Davidson" caption="Harley-Davidson verkoopt geen motor. Ze verkopen wie je bent als je erop zit." /> },
  { key: "persona", nav: "Persona", group: "Verkenning", Comp: (p) => <PersonaPage {...p} /> },
  { key: "compare", nav: "Marktleiders (voorbeeld)", group: "Verkenning", Comp: (p) => <CompareLeadersPage {...p} /> },
  { key: "comp", nav: "Concurrenten", group: "Verkenning", Comp: (p) => <CompetitorsPage {...p} /> },
  { key: "q1now", nav: "Prijs×Kwaliteit — nu", group: "Kwadrant 1", Comp: (p) => <QuadPage {...p} quadKey="quad1" layer="now" num="04 · Positionering (1)" title="Waar staan de concurrenten?" question="Plaats elke concurrent en jullie eigen positie (NU) in het kwadrant. Sleep de bollen. Klik op ‘Akkoord’ om vast te zetten." /> },
  { key: "q1fut", nav: "Prijs×Kwaliteit — straks", group: "Kwadrant 1", Comp: (p) => <QuadPage {...p} quadKey="quad1" layer="future" num="05 · Ambitie (1.2)" title="Waar willen jullie staan in de toekomst?" question="De huidige posities staan vast. Geef aan wat jullie ambitie is voor de toekomst." /> },
  { key: "q2now", nav: "Authentiek×Progressief — nu", group: "Kwadrant 2", Comp: (p) => <QuadPage {...p} quadKey="quad2" layer="now" num="06 · Positionering (2)" title="Waar staan de concurrenten?" question="Tweede kwadrant. Plaats concurrenten en jullie positie (NU). Klik op ‘Akkoord’ om vast te zetten." /> },
  { key: "q2fut", nav: "Authentiek×Progressief — straks", group: "Kwadrant 2", Comp: (p) => <QuadPage {...p} quadKey="quad2" layer="future" num="07 · Ambitie (2.2)" title="Waar willen jullie staan in de toekomst?" question="De huidige posities staan vast. Geef aan wat jullie ambitie is voor de toekomst." /> },
  { key: "s1", nav: "Kenmerken — nu", group: "Kenmerken", Comp: (p) => <SlidersPage {...p} layer="now" num="08 · Kenmerken (3.1)" title="Waar staan jullie?" question="Schuif de bollen tussen de twee kenmerken, naar de gewenste positie." /> },
  { key: "s2", nav: "Kenmerken — straks", group: "Kenmerken", Comp: (p) => <SlidersPage {...p} layer="future" num="09 · Kenmerken (3.2)" title="Wat is jullie ambitie voor de toekomst?" question="Schuif de bollen tussen de twee kenmerken, naar de gewenste positie." /> },
  { key: "audience", nav: "Doelgroep — nu", group: "Doelgroep", Comp: (p) => <AudiencePage {...p} layer="now" num="10 · Doelgroep (1)" /> },
  { key: "audienceDesired", nav: "Doelgroep — gewenst", group: "Doelgroep", Comp: (p) => <AudiencePage {...p} layer="desired" num="11 · Doelgroep (2)" /> },
  { key: "closing", nav: "Slot — bedankt", group: "Afronding", Comp: (p) => <ClosingPage {...p} /> },
];

window.PAGES = PAGES;
