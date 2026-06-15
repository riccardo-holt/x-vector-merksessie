/* ============================================================
   Quadrant.jsx — sleepbaar kwadrant + legenda
   Exposes window.Quadrant, window.ensureQuadPlaced, window.QuadLegend
   ============================================================ */
const { useRef: useRefQ, useCallback: useCallbackQ } = React;

/* Auto-place any dot that doesn't have a position yet, so everything is
   on the board ready to drag. Returns a new quad if changes were made, else null. */
function ensureQuadPlaced(quad, competitors, layer, needFuture) {
  const next = { ...quad, dots: { ...quad.dots } };
  let changed = false;

  // competitors: spread in a loose cluster around centre-left
  let i = 0;
  competitors.forEach((c) => {
    if (!next.dots[c.id]) {
      const col = i % 4, row = Math.floor(i / 4);
      next.dots[c.id] = {
        x: 0.30 + col * 0.055,
        y: 0.30 + row * 0.085,
      };
      changed = true;
    }
    i++;
  });
  // drop positions for removed competitors
  Object.keys(next.dots).forEach((id) => {
    if (!competitors.find((c) => c.id === id)) { delete next.dots[id]; changed = true; }
  });

  if (!next.clientNow) { next.clientNow = { x: 0.5, y: 0.5 }; changed = true; }
  if (needFuture && !next.clientFuture) { next.clientFuture = { x: 0.62, y: 0.4 }; changed = true; }

  return changed ? next : null;
}

function QuadLegend({ competitors, clientColor, showFuture }) {
  const GREY = "#8388A0";
  return (
    <div className="mv-legend">
      <div className="mv-legend__title">Legenda</div>
      <div className="mv-legend__list">
        {competitors.map((c) => (
          <div className="mv-legend__item" key={c.id}>
            <span className="lg-dot" style={{ background: c.color }} />
            <span>{c.name || "Naamloos"}</span>
          </div>
        ))}
        {!showFuture && (
          <div className="mv-legend__item is-client">
            <span className="lg-dot" style={{ background: clientColor }} />
            <span><strong>Jullie</strong></span>
          </div>
        )}
        {showFuture && (
          <>
            <div className="mv-legend__item is-client">
              <span className="lg-dot" style={{ background: GREY }} />
              <span><strong>Nu</strong></span>
            </div>
            <div className="mv-legend__item">
              <span className="lg-dot lg-future" style={{ borderColor: clientColor }} />
              <span><strong>Ambitie</strong></span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Quadrant({ quad, competitors, clientColor, editable, layer, onChange, size = 600, dimCompetitors = false }) {
  const plotRef = useRefQ(null);
  const dragRef = useRefQ(null);

  const lockedNow = !!quad.lockedNow;
  const nowDraggable = layer === "now" && !lockedNow;
  const futureLayer = layer === "future";

  const setAxis = (k) => (v) => onChange({ ...quad, axes: { ...quad.axes, [k]: v } });

  const clamp = (n) => Math.max(0.03, Math.min(0.97, n));

  const startDrag = (kind, id) => (e) => {
    const draggable =
      kind === "comp" || kind === "now" ? nowDraggable : futureLayer;
    if (!draggable) return;
    e.preventDefault();
    e.stopPropagation();
    dragRef.current = { kind, id };
    const move = (ev) => {
      const rect = plotRef.current.getBoundingClientRect();
      const x = clamp((ev.clientX - rect.left) / rect.width);
      const y = clamp((ev.clientY - rect.top) / rect.height);
      const d = dragRef.current;
      if (!d) return;
      if (d.kind === "comp") {
        onChange({ ...quad, dots: { ...quad.dots, [d.id]: { x, y } } });
      } else if (d.kind === "now") {
        onChange({ ...quad, clientNow: { x, y } });
      } else {
        onChange({ ...quad, clientFuture: { x, y } });
      }
    };
    const up = () => {
      dragRef.current = null;
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  const Dot = ({ pos, color, kind, id, label, future, draggable }) => {
    if (!pos) return null;
    const cls = ["mv-dot"];
    if (kind !== "comp") cls.push("mv-dot--client");
    if (future) cls.push("mv-dot--future");
    if (!draggable) cls.push("is-locked");
    return (
      <div
        className={cls.join(" ")}
        style={{
          left: pos.x * 100 + "%",
          top: pos.y * 100 + "%",
          background: future ? "transparent" : color,
        }}
        onPointerDown={draggable ? startDrag(kind, id) : undefined}
      >
        {future && <span className="ring" style={{ borderColor: color }} />}
        {label && <span className="mv-dot__tag">{label}</span>}
      </div>
    );
  };

  return (
    <div className="mv-plot-wrap" style={{ width: size, height: size }}>
      <div className="mv-axislabel top">
        <EditableText value={quad.axes.top} onChange={setAxis("top")} editable={editable} placeholder="boven" />
      </div>
      <div className="mv-axislabel bottom">
        <EditableText value={quad.axes.bottom} onChange={setAxis("bottom")} editable={editable} placeholder="onder" />
      </div>
      <div className="mv-axislabel left">
        <EditableText value={quad.axes.left} onChange={setAxis("left")} editable={editable} placeholder="links" />
      </div>
      <div className="mv-axislabel right">
        <EditableText value={quad.axes.right} onChange={setAxis("right")} editable={editable} placeholder="rechts" />
      </div>

      <div className="mv-plot" ref={plotRef} style={{ width: size, height: size }}>
        <div className="mv-plot__axis-v" />
        <div className="mv-plot__axis-h" />

        {competitors.map((c) => (
          <Dot
            key={c.id}
            kind="comp"
            id={c.id}
            pos={quad.dots[c.id]}
            color={dimCompetitors ? "#C7C9D4" : c.color}
            label={c.name || "Naamloos"}
            draggable={nowDraggable}
          />
        ))}

        <Dot
          kind="now"
          pos={quad.clientNow}
          color={clientColor}
          draggable={nowDraggable}
        />

        {futureLayer && (
          <Dot
            kind="future"
            future
            pos={quad.clientFuture}
            color={clientColor}
            draggable={true}
          />
        )}
      </div>
    </div>
  );
}

Object.assign(window, { Quadrant, ensureQuadPlaced, QuadLegend });
