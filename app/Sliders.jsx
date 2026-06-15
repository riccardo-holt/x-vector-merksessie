/* ============================================================
   Sliders.jsx — 6 tegenstrijdige kenmerken
   Exposes window.Sliders, window.ensureSlidersPlaced
   ============================================================ */

function ensureSlidersPlaced(sliders, layer) {
  const next = { ...sliders, values: { ...sliders.values } };
  let changed = false;
  sliders.rows.forEach((r) => {
    const v = next.values[r.id] ? { ...next.values[r.id] } : {};
    if (v.now == null) { v.now = 0.5; changed = true; }
    if (layer === "future" && v.future == null) { v.future = v.now; changed = true; }
    next.values[r.id] = v;
  });
  // prune removed rows
  Object.keys(next.values).forEach((id) => {
    if (!sliders.rows.find((r) => r.id === id)) { delete next.values[id]; changed = true; }
  });
  return changed ? next : null;
}

function Sliders({ sliders, clientColor, editable, layer, onChange }) {
  const lockedNow = !!sliders.lockedNow;
  const nowDraggable = layer === "now" && !lockedNow;
  const futureLayer = layer === "future";

  const setRow = (id, k) => (v) => {
    onChange({ ...sliders, rows: sliders.rows.map((r) => (r.id === id ? { ...r, [k]: v } : r)) });
  };
  const setValue = (rowId, which, x) => {
    const cur = sliders.values[rowId] || {};
    onChange({ ...sliders, values: { ...sliders.values, [rowId]: { ...cur, [which]: x } } });
  };
  const addRow = () => {
    const id = "r" + Date.now().toString(36) + Math.floor(Math.random() * 1000);
    onChange({
      ...sliders,
      rows: [...sliders.rows, { id, left: "", right: "" }],
      values: { ...sliders.values, [id]: { now: 0.5 } },
    });
  };
  const deleteRow = (id) => {
    const values = { ...sliders.values };
    delete values[id];
    onChange({ ...sliders, rows: sliders.rows.filter((r) => r.id !== id), values });
  };

  return (
    <div className="mv-sliders">
      {sliders.rows.map((r) => (
        <SliderRow
          key={r.id}
          row={r}
          value={sliders.values[r.id] || { now: 0.5 }}
          clientColor={clientColor}
          editable={editable}
          nowDraggable={nowDraggable}
          futureLayer={futureLayer}
          setRow={setRow}
          setValue={setValue}
          onDelete={() => deleteRow(r.id)}
          canDelete={editable && sliders.rows.length > 1}
        />
      ))}
      {editable && (
        <div className="mv-sliders__add">
          <Btn variant="ghost" size="sm" icon="plus" onClick={addRow}>Kenmerk toevoegen</Btn>
        </div>
      )}
    </div>
  );
}

function SliderRow({ row, value, clientColor, editable, nowDraggable, futureLayer, setRow, setValue, onDelete, canDelete }) {
  const trackRef = React.useRef(null);

  const startDrag = (which) => (e) => {
    const draggable = which === "now" ? nowDraggable : futureLayer;
    if (!draggable) return;
    e.preventDefault();
    e.stopPropagation();
    const move = (ev) => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      let x = (ev.clientX - rect.left) / rect.width;
      x = Math.max(0.02, Math.min(0.98, x));
      setValue(row.id, which, x);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };

  return (
    <div className="mv-srow">
      <div className="mv-srow__label l">
        <EditableText value={row.left} onChange={setRow(row.id, "left")} editable={editable} placeholder="links" />
      </div>
      <div className="mv-track" ref={trackRef}>
        <div className="mv-track__line" />
        <div className="mv-track__tick" />
        <div
          className={"mv-dot mv-dot--client" + (nowDraggable ? "" : " is-locked")}
          style={{ left: value.now * 100 + "%", top: "50%", background: futureLayer ? "#8388A0" : clientColor }}
          onPointerDown={startDrag("now")}
        />
        {futureLayer && value.future != null && (
          <div
            className="mv-dot mv-dot--client mv-dot--future"
            style={{ left: value.future * 100 + "%", top: "50%" }}
            onPointerDown={startDrag("future")}
          >
            <span className="ring" style={{ borderColor: clientColor }} />
          </div>
        )}
      </div>
      <div className="mv-srow__label r">
        <EditableText value={row.right} onChange={setRow(row.id, "right")} editable={editable} placeholder="rechts" />
      </div>
      {canDelete && (
        <button className="mv-srow__del" onClick={onDelete} aria-label="Kenmerk verwijderen" title="Verwijderen">
          <Icon name="trash" size={18} />
        </button>
      )}
    </div>
  );
}

Object.assign(window, { Sliders, ensureSlidersPlaced, SliderRow });
