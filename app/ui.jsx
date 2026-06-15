/* ============================================================
   ui.jsx — gedeelde UI-componenten
   Exposes via window: Icon, Btn, IconBtn, EditableText, AutoTextarea,
   useStageScale, SlideHeader, useClickOutside
   ============================================================ */
const { useState, useRef, useEffect, useLayoutEffect, useCallback } = React;

/* ---------- Lucide-style inline icons (1.75 stroke, geometric) ---------- */
const ICONS = {
  prev: "M15 18l-6-6 6-6",
  next: "M9 18l6-6-6-6",
  plus: "M12 5v14M5 12h14",
  trash: "M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14",
  check: "M20 6L9 17l-5-5",
  lock: "M6 10V8a6 6 0 1112 0v2M4 10h16v11H4z",
  unlock: "M6 10V8a6 6 0 0111.5-2.5M4 10h16v11H4z",
  edit: "M12 20h9M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4z",
  download: "M12 3v12M7 10l5 5 5-5M5 21h14",
  upload: "M12 21V9M7 14l5-5 5 5M5 3h14",
  grid: "M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z",
  folder: "M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  back: "M19 12H5M12 19l-7-7 7-7",
  settings: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.6 1.6 0 00-2.7 1.1V21a2 2 0 01-4 0v-.1A1.6 1.6 0 005 19.4l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.6 1.6 0 00-1.1-2.7H1a2 2 0 010-4h.1A1.6 1.6 0 002.6 5l-.1-.1a2 2 0 112.8-2.8l.1.1a1.6 1.6 0 001.8.3H9a1.6 1.6 0 001-1.5V1a2 2 0 014 0v.1a1.6 1.6 0 001 1.5 1.6 1.6 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.6 1.6 0 00-.3 1.8V9a1.6 1.6 0 001.5 1H23a2 2 0 010 4h-.1a1.6 1.6 0 00-1.5 1z",
  x: "M18 6L6 18M6 6l12 12",
  clock: "M12 7v5l3 2M12 21a9 9 0 100-18 9 9 0 000 18z",
  flag: "M4 15s1-1 4-1 5 2 8 2 4-1 4-1V4s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7",
  dots: "M12 5h.01M12 12h.01M12 19h.01",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  mic: "M12 2a3 3 0 013 3v6a3 3 0 01-6 0V5a3 3 0 013-3zM19 10a7 7 0 01-14 0M12 19v3",
};

function Icon({ name, size = 20, style, strokeWidth = 1.75 }) {
  const d = ICONS[name];
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      style={style} aria-hidden="true">
      {d.split("M").filter(Boolean).map((seg, i) => <path key={i} d={"M" + seg} />)}
    </svg>
  );
}

function Btn({ children, variant, size, icon, iconRight, ...rest }) {
  const cls = ["mv-btn"];
  if (variant) cls.push("mv-btn--" + variant);
  if (size) cls.push("mv-btn--" + size);
  return (
    <button className={cls.join(" ")} {...rest}>
      {icon && <Icon name={icon} />}
      {children && <span>{children}</span>}
      {iconRight && <Icon name={iconRight} />}
    </button>
  );
}

function IconBtn({ name, title, size, ...rest }) {
  return (
    <button className="mv-iconbtn" title={title} aria-label={title} {...rest}>
      <Icon name={name} size={size} />
    </button>
  );
}

/* ---------- Inline editable text (contenteditable) ---------- */
function EditableText({ value, onChange, editable, placeholder, className, multiline, style, tag = "span" }) {
  const ref = useRef(null);
  // keep DOM in sync only when value changes externally (not while typing)
  useEffect(() => {
    if (ref.current && ref.current.textContent !== (value || "")) {
      ref.current.textContent = value || "";
    }
  }, [value]);

  const Tag = tag;
  const handleInput = (e) => onChange(e.currentTarget.textContent);
  const handleKey = (e) => {
    if (!multiline && e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); }
  };
  return (
    <Tag
      ref={ref}
      className={"mv-editable " + (editable ? "is-editable " : "") + (className || "")}
      contentEditable={!!editable}
      suppressContentEditableWarning
      spellCheck={false}
      data-empty={editable ? placeholder : undefined}
      onInput={handleInput}
      onKeyDown={handleKey}
      style={style}
    />
  );
}

/* ---------- Auto-growing textarea (answers) ---------- */
function AutoTextarea({ value, onChange, placeholder, className, minRows = 3, style, readOnly }) {
  const ref = useRef(null);
  const resize = () => {
    const el = ref.current; if (!el) return;
    el.style.height = "auto";
    el.style.height = el.scrollHeight + "px";
  };
  useLayoutEffect(resize, [value]);
  return (
    <textarea
      ref={ref}
      className={"mv-answerbox " + (className || "")}
      value={value || ""}
      placeholder={placeholder}
      rows={minRows}
      readOnly={readOnly}
      style={style}
      onChange={(e) => { onChange(e.target.value); resize(); }}
    />
  );
}

/* ---------- Stage scaler: fits 1600x900 canvas into its container ---------- */
function useStageScale(designW = 1600, designH = 900) {
  const [node, setNode] = useState(null);
  const [scale, setScale] = useState(1);
  const wrapRef = useCallback((el) => setNode(el), []);
  useLayoutEffect(() => {
    if (!node) return;
    const compute = () => {
      const r = node.getBoundingClientRect();
      const pad = 24;
      const s = Math.min((r.width - pad) / designW, (r.height - pad) / designH);
      setScale(s > 0 ? s : 0.1);
    };
    compute();
    const ro = new ResizeObserver(compute);
    ro.observe(node);
    window.addEventListener("resize", compute);
    return () => { ro.disconnect(); window.removeEventListener("resize", compute); };
  }, [node, designW, designH]);
  return [wrapRef, scale];
}

/* ---------- click outside ---------- */
function useClickOutside(ref, handler) {
  useEffect(() => {
    const fn = (e) => { if (ref.current && !ref.current.contains(e.target)) handler(); };
    document.addEventListener("mousedown", fn);
    return () => document.removeEventListener("mousedown", fn);
  }, [handler]);
}

/* ---------- The editable session header inside a slide ---------- */
function SlideHeader({ header, onChange, editable, logoSrc }) {
  const set = (k) => (v) => onChange({ ...header, [k]: v });
  return (
    <div className="mv-head">
      <div className="mv-head__crumbs">
        <EditableText value={header.klant} onChange={set("klant")} editable={editable} placeholder="KLANTNAAM" />
        <span className="sep">/</span>
        <EditableText value={header.fase} onChange={set("fase")} editable={editable} placeholder="FASE" />
        <span className="sep">/</span>
        <EditableText value={header.titel} onChange={set("titel")} editable={editable} placeholder="TITEL" />
      </div>
      <div className="mv-head__right">
        <span className="mv-head__date">
          <EditableText value={header.datum} onChange={set("datum")} editable={editable} placeholder="DATUM" />
        </span>
        <img className="mv-head__logo" src={logoSrc} alt="x vector" />
      </div>
    </div>
  );
}

Object.assign(window, {
  Icon, Btn, IconBtn, EditableText, AutoTextarea, useStageScale, useClickOutside, SlideHeader,
});
