"use client";
import React, { useEffect, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

type FieldType =
  | "autoId"
  | "uuid"
  | "fullName"
  | "firstName"
  | "lastName"
  | "username"
  | "email"
  | "phone"
  | "city"
  | "country"
  | "string"
  | "lorem"
  | "integer"
  | "decimal"
  | "boolean"
  | "date"
  | "url"
  | "ip"
  | "color"
  | "choice";

interface FieldDef {
  id: number;
  name: string;
  type: FieldType;
  min?: number;
  max?: number;
  length?: number;
  decimals?: number;
  options?: string;
}

type Format = "json" | "ndjson" | "csv";
type Indent = "2" | "4" | "tab" | "min";

const TYPE_GROUPS: Array<{ label: string; types: Array<{ value: FieldType; label: string }> }> = [
  {
    label: "Identity",
    types: [
      { value: "autoId", label: "Auto ID" },
      { value: "uuid", label: "UUID" },
      { value: "fullName", label: "Full name" },
      { value: "firstName", label: "First name" },
      { value: "lastName", label: "Last name" },
      { value: "username", label: "Username" },
      { value: "email", label: "Email" },
      { value: "phone", label: "Phone" },
    ],
  },
  {
    label: "Place & web",
    types: [
      { value: "city", label: "City" },
      { value: "country", label: "Country" },
      { value: "url", label: "URL" },
      { value: "ip", label: "IP address" },
    ],
  },
  {
    label: "Values",
    types: [
      { value: "integer", label: "Integer" },
      { value: "decimal", label: "Decimal" },
      { value: "boolean", label: "Boolean" },
      { value: "date", label: "Date (ISO)" },
      { value: "color", label: "Color (hex)" },
      { value: "choice", label: "One of a list" },
    ],
  },
  {
    label: "Text",
    types: [
      { value: "string", label: "Random string" },
      { value: "lorem", label: "Lorem sentence" },
    ],
  },
];

const FIRST = ["Ava", "Liam", "Noah", "Emma", "Mia", "Lucas", "Aria", "Ethan", "Zoe", "Leo", "Nora", "Ivy", "Kai", "Maya", "Omar", "Sana", "Ravi", "Anya", "Theo", "Luna"];
const LAST = ["Smith", "Patel", "Garcia", "Kim", "Nguyen", "Brown", "Silva", "Khan", "Müller", "Rossi", "Sato", "Lopez", "Cohen", "Ivanov", "Walker", "Reyes", "Ali", "Singh", "Clark", "Dubois"];
const CITIES = ["London", "Mumbai", "New York", "Berlin", "Tokyo", "São Paulo", "Toronto", "Sydney", "Paris", "Lagos", "Seoul", "Madrid", "Dubai", "Austin", "Cape Town"];
const COUNTRIES = ["United Kingdom", "India", "United States", "Germany", "Japan", "Brazil", "Canada", "Australia", "France", "Nigeria", "South Korea", "Spain", "UAE", "South Africa", "Mexico"];
const WORDS = ["lorem", "ipsum", "dolor", "sit", "amet", "consectetur", "adipiscing", "elit", "sed", "eiusmod", "tempor", "labore", "magna", "aliqua", "veniam", "nostrud", "ullamco", "commodo", "dolore", "fugiat"];

const int = (min: number, max: number) => {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return Math.floor(Math.random() * (hi - lo + 1)) + lo;
};
const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];
const word = (n: number) => Array.from({ length: n }, () => String.fromCharCode(97 + int(0, 25))).join("");
const uuid = () =>
  "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });

const value = (f: FieldDef, row: number): unknown => {
  switch (f.type) {
    case "autoId":
      return (f.min ?? 1) + row;
    case "uuid":
      return uuid();
    case "fullName":
      return `${pick(FIRST)} ${pick(LAST)}`;
    case "firstName":
      return pick(FIRST);
    case "lastName":
      return pick(LAST);
    case "username":
      return `${pick(FIRST).toLowerCase()}${pick(["_", ".", ""])}${pick(LAST).toLowerCase()}${int(1, 99)}`;
    case "email":
      return `${pick(FIRST).toLowerCase()}.${pick(LAST).toLowerCase()}${int(1, 99)}@${pick(["example.com", "mail.test", "demo.io", "sample.dev"])}`;
    case "phone":
      return `+1 (${int(200, 989)}) ${int(200, 999)}-${String(int(0, 9999)).padStart(4, "0")}`;
    case "city":
      return pick(CITIES);
    case "country":
      return pick(COUNTRIES);
    case "url":
      return `https://www.${word(int(4, 9))}.${pick(["com", "io", "dev", "org"])}/${word(int(3, 8))}`;
    case "ip":
      return `${int(1, 223)}.${int(0, 255)}.${int(0, 255)}.${int(1, 254)}`;
    case "integer":
      return int(f.min ?? 0, f.max ?? 100);
    case "decimal": {
      const lo = f.min ?? 0;
      const hi = f.max ?? 100;
      return Number((Math.random() * (hi - lo) + lo).toFixed(f.decimals ?? 2));
    }
    case "boolean":
      return Math.random() < 0.5;
    case "date":
      return new Date(int(new Date(2015, 0, 1).getTime(), Date.now())).toISOString();
    case "color":
      return `#${int(0, 0xffffff).toString(16).padStart(6, "0")}`;
    case "choice": {
      const options = (f.options ?? "").split(",").map(o => o.trim()).filter(Boolean);
      return options.length ? pick(options) : null;
    }
    case "string":
      return word(Math.max(1, f.length ?? 8));
    case "lorem": {
      const words = Array.from({ length: Math.max(1, f.length ?? 8) }, () => pick(WORDS));
      const text = words.join(" ");
      return text.charAt(0).toUpperCase() + text.slice(1) + ".";
    }
    default:
      return null;
  }
};

const PRESETS: Array<{ label: string; fields: Array<Omit<FieldDef, "id">> }> = [
  {
    label: "Users",
    fields: [
      { name: "id", type: "autoId" },
      { name: "name", type: "fullName" },
      { name: "email", type: "email" },
      { name: "phone", type: "phone" },
      { name: "city", type: "city" },
      { name: "active", type: "boolean" },
      { name: "createdAt", type: "date" },
    ],
  },
  {
    label: "Products",
    fields: [
      { name: "id", type: "uuid" },
      { name: "name", type: "lorem", length: 3 },
      { name: "category", type: "choice", options: "Electronics, Books, Home, Toys, Sports" },
      { name: "price", type: "decimal", min: 1, max: 500, decimals: 2 },
      { name: "stock", type: "integer", min: 0, max: 500 },
      { name: "rating", type: "decimal", min: 1, max: 5, decimals: 1 },
    ],
  },
  {
    label: "Orders",
    fields: [
      { name: "orderId", type: "autoId", min: 1001 },
      { name: "customerId", type: "uuid" },
      { name: "status", type: "choice", options: "pending, paid, shipped, delivered, cancelled" },
      { name: "total", type: "decimal", min: 5, max: 900, decimals: 2 },
      { name: "items", type: "integer", min: 1, max: 8 },
      { name: "placedAt", type: "date" },
    ],
  },
  {
    label: "Blog posts",
    fields: [
      { name: "id", type: "uuid" },
      { name: "title", type: "lorem", length: 6 },
      { name: "author", type: "username" },
      { name: "body", type: "lorem", length: 30 },
      { name: "likes", type: "integer", min: 0, max: 2000 },
      { name: "publishedAt", type: "date" },
      { name: "link", type: "url" },
    ],
  },
];

const MAX_ROWS = 5000;
const SHOW_LIMIT = 200_000;

const csvCell = (v: unknown) => {
  if (v === null || v === undefined) return "";
  const s = String(v);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const build = (fields: FieldDef[], count: number, format: Format, indent: Indent, nullRate: number): string => {
  const active = fields.length ? fields : [{ id: 0, name: "id", type: "uuid" as FieldType }];
  const rows: Array<Record<string, unknown>> = [];
  for (let i = 0; i < count; i++) {
    const row: Record<string, unknown> = {};
    for (const f of active) {
      const skip = f.type !== "autoId" && nullRate > 0 && Math.random() * 100 < nullRate;
      row[f.name.trim() || "field"] = skip ? null : value(f, i);
    }
    rows.push(row);
  }
  if (format === "ndjson") return rows.map(r => JSON.stringify(r)).join("\n");
  if (format === "csv") {
    const keys = Object.keys(rows[0] ?? {});
    return [keys.map(csvCell).join(","), ...rows.map(r => keys.map(k => csvCell(r[k])).join(","))].join("\n");
  }
  const space = indent === "min" ? 0 : indent === "tab" ? "\t" : Number(indent);
  return JSON.stringify(rows, null, space);
};

const ROW = 36;
const VISIBLE = 8;

// A listbox that shows 8 rows at a time and scrolls. It is fixed-positioned so the
// scrolling side panel can't clip it, and it opens upwards when there is no room below.
const TypeMenu = ({ value, onChange }: { value: FieldType; onChange: (v: FieldType) => void }) => {
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState<{ top: number; left: number; width: number; up: boolean }>({ top: 0, left: 0, width: 0, up: false });
  const [active, setActive] = useState(0);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const rows = TYPE_GROUPS.flatMap(g => [{ header: g.label } as { header: string; value?: FieldType; label?: string }, ...g.types.map(t => ({ header: "", value: t.value, label: t.label }))]);
  const current = TYPE_GROUPS.flatMap(g => g.types).find(t => t.value === value);

  const show = () => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const height = ROW * VISIBLE + 12;
    const up = window.innerHeight - r.bottom < height + 8 && r.top > height;
    setBox({ top: up ? r.top - height - 4 : r.bottom + 4, left: r.left, width: Math.max(r.width, 190), up });
    setActive(rows.findIndex(x => x.value === value));
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!list.current?.contains(t) && !btn.current?.contains(t)) setOpen(false);
    };
    const onMove = (e: Event) => {
      if (!list.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [open]);

  // keep the highlighted row in view
  useEffect(() => {
    if (open && list.current) {
      const el = list.current.children[active] as HTMLElement | undefined;
      el?.scrollIntoView({ block: "nearest" });
    }
  }, [open, active]);

  const step = (dir: 1 | -1) => {
    let i = active;
    do i = (i + dir + rows.length) % rows.length;
    while (rows[i].header);
    setActive(i);
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        show();
      }
      return;
    }
    if (e.key === "Escape") setOpen(false);
    else if (e.key === "ArrowDown") (e.preventDefault(), step(1));
    else if (e.key === "ArrowUp") (e.preventDefault(), step(-1));
    else if (e.key === "Enter") {
      e.preventDefault();
      const row = rows[active];
      if (row?.value) onChange(row.value);
      setOpen(false);
    }
  };

  return (
    <>
      <button
        ref={btn}
        type="button"
        className={styles.rgSelect}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Field type"
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKey}
      >
        <span>{current?.label ?? value}</span>
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M2 3.5 5 6.5 8 3.5" />
        </svg>
      </button>
      {open && (
        <div
          ref={list}
          role="listbox"
          className={`${styles.rgMenu} ${styles.scrollbar}`}
          style={{ top: box.top, left: box.left, width: box.width, maxHeight: ROW * VISIBLE + 12 }}
        >
          {rows.map((row, i) =>
            row.header ? (
              <div key={`h-${row.header}`} className={styles.rgMenuHead} role="presentation">
                {row.header}
              </div>
            ) : (
              <button
                key={row.value}
                type="button"
                role="option"
                aria-selected={row.value === value}
                data-active={i === active}
                className={styles.rgMenuItem}
                onMouseEnter={() => setActive(i)}
                onClick={() => {
                  onChange(row.value as FieldType);
                  setOpen(false);
                  btn.current?.focus();
                }}
              >
                {row.label}
              </button>
            )
          )}
        </div>
      )}
    </>
  );
};

function Seg<T extends string>({ value: v, options, onChange, label }: { value: T; options: Array<{ value: T; label: string }>; onChange: (v: T) => void; label: string }) {
  return (
    <div className={styles.rgSeg} role="group" aria-label={label}>
      {options.map(o => (
        <button key={o.value} type="button" aria-pressed={v === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

const RandomJsonDataGenerator = () => {
  const nextId = useRef(100);
  const make = (list: Array<Omit<FieldDef, "id">>): FieldDef[] => list.map(f => ({ ...f, id: nextId.current++ }));

  const [fields, setFields] = useState<FieldDef[]>(() => make(PRESETS[0].fields));
  const [count, setCount] = useState(10);
  const [format, setFormat] = useState<Format>("json");
  const [indent, setIndent] = useState<Indent>("2");
  const [nullRate, setNullRate] = useState(0);
  const [nonce, setNonce] = useState(0);
  const [output, setOutput] = useState("");
  const [copied, setCopied] = useState(false);
  const [openField, setOpenField] = useState<number | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // close the options dropdown on an outside click or Escape
  useEffect(() => {
    if (!optionsOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest("[data-options]")) setOptionsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOptionsOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [optionsOpen]);

  // Random output, so it is built after mount and a moment after every change.
  useEffect(() => {
    const t = window.setTimeout(() => setOutput(build(fields, count, format, indent, nullRate)), 150);
    return () => window.clearTimeout(t);
  }, [fields, count, format, indent, nullRate, nonce]);

  const update = (id: number, patch: Partial<FieldDef>) => setFields(prev => prev.map(f => (f.id === id ? { ...f, ...patch } : f)));
  const setAmount = (n: number) => !Number.isNaN(n) && setCount(Math.min(MAX_ROWS, Math.max(1, Math.round(n))));
  const num = (v: string) => (v.trim() === "" || Number.isNaN(Number(v)) ? undefined : Number(v));

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  const download = () => {
    const ext = format === "csv" ? "csv" : format === "ndjson" ? "ndjson" : "json";
    const type = format === "csv" ? "text/csv" : "application/json";
    const url = URL.createObjectURL(new Blob([output], { type: `${type};charset=utf-8` }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `random-data.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const shown = output.length > SHOW_LIMIT ? output.slice(0, SHOW_LIMIT) : output;
  const kb = output.length / 1024;

  const hasSettings = (t: FieldType) => ["string", "lorem", "integer", "decimal", "autoId", "choice"].includes(t);

  return (
    <div className={styles.jgTool} data-bleed="true">
      <aside className={styles.jgSchema}>
        <header className={styles.jgHead}>
          <label>Fields</label>
          <div className={styles.jgPresets} role="group" aria-label="Start from a template">
            {PRESETS.map(p => (
              <button key={p.label} type="button" onClick={() => setFields(make(p.fields))}>
                {p.label}
              </button>
            ))}
          </div>
        </header>

        <div className={`${styles.jgList} ${styles.scrollbar}`}>
          {fields.map(f => (
            <div key={f.id} className={styles.jgRow}>
              <div className={styles.jgRowTop}>
                <input value={f.name} placeholder="field name" spellCheck={false} aria-label="Field name" onChange={e => update(f.id, { name: e.target.value })} />
                <TypeMenu value={f.type} onChange={type => update(f.id, { type })} />
                {hasSettings(f.type) ? (
                  <button
                    type="button"
                    className={styles.jgGear}
                    aria-label="Field settings"
                    aria-expanded={openField === f.id}
                    title="Settings"
                    onClick={() => setOpenField(openField === f.id ? null : f.id)}
                  >
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                      <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
                      <circle cx="16" cy="7" r="2" />
                      <circle cx="8" cy="17" r="2" />
                    </svg>
                  </button>
                ) : (
                  <span />
                )}
                <button type="button" className={styles.rgX} aria-label="Remove field" onClick={() => setFields(prev => prev.filter(x => x.id !== f.id))}>
                  ×
                </button>
              </div>

              {openField === f.id && (
                <div className={styles.jgParams}>
                  {(f.type === "string" || f.type === "lorem") && (
                    <label>
                      {f.type === "string" ? "length" : "words"}
                      <input inputMode="numeric" value={f.length ?? 8} onChange={e => update(f.id, { length: Math.min(200, num(e.target.value) ?? 1) })} />
                    </label>
                  )}
                  {(f.type === "integer" || f.type === "decimal") && (
                    <>
                      <label>
                        min
                        <input inputMode="decimal" value={f.min ?? 0} onChange={e => update(f.id, { min: num(e.target.value) })} />
                      </label>
                      <label>
                        max
                        <input inputMode="decimal" value={f.max ?? 100} onChange={e => update(f.id, { max: num(e.target.value) })} />
                      </label>
                      {f.type === "decimal" && (
                        <label>
                          places
                          <input inputMode="numeric" value={f.decimals ?? 2} onChange={e => update(f.id, { decimals: Math.min(10, num(e.target.value) ?? 0) })} />
                        </label>
                      )}
                    </>
                  )}
                  {f.type === "autoId" && (
                    <label>
                      start at
                      <input inputMode="numeric" value={f.min ?? 1} onChange={e => update(f.id, { min: num(e.target.value) })} />
                    </label>
                  )}
                  {f.type === "choice" && (
                    <label className={styles.jgWide}>
                      options
                      <input value={f.options ?? ""} placeholder="red, green, blue" spellCheck={false} onChange={e => update(f.id, { options: e.target.value })} />
                    </label>
                  )}
                </div>
              )}
            </div>
          ))}
          {!fields.length && <p className={styles.jgEmpty}>No fields yet. Add one, or pick a template above.</p>}
        </div>

        <footer className={styles.jgFoot}>
          <button type="button" className={styles.jgAdd} onClick={() => setFields(prev => [...prev, ...make([{ name: `field${prev.length + 1}`, type: "string" }])])}>
            + Add field
          </button>
        </footer>
      </aside>

      <section className={styles.tcPane} data-out="true">
        <header className={styles.tcHead}>
          <label>Result</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={() => setNonce(n => n + 1)}>
              Regenerate
            </button>
            <button type="button" onClick={download} disabled={!output}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={copy} disabled={!output}>
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>
        </header>

        <div className={styles.jgBar}>
          <div className={styles.jgBarGroup}>
            <span>Rows</span>
            <div className={styles.jgStep}>
              <button type="button" onClick={() => setAmount(count - 1)} disabled={count <= 1} aria-label="Fewer rows">
                −
              </button>
              <input
                type="text"
                inputMode="numeric"
                aria-label="Number of rows"
                value={count}
                onChange={e => {
                  const d = e.target.value.replace(/\D/g, "");
                  if (d) setAmount(Number(d));
                }}
              />
              <button type="button" onClick={() => setAmount(count + 1)} disabled={count >= MAX_ROWS} aria-label="More rows">
                +
              </button>
            </div>
          </div>

          <Seg
            label="Format"
            value={format}
            onChange={setFormat}
            options={[
              { value: "json", label: "JSON" },
              { value: "ndjson", label: "NDJSON" },
              { value: "csv", label: "CSV" },
            ]}
          />

          <button type="button" data-options aria-expanded={optionsOpen} className={styles.jgOpt} onClick={() => setOptionsOpen(o => !o)}>
            More options
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 3.5 5 6.5 8 3.5" />
            </svg>
          </button>
        </div>

        {optionsOpen && (
          <div className={`${styles.cxPopover} ${styles.jgPop}`} data-options role="dialog" aria-label="More options">
            {format === "json" && (
              <div className={styles.cxSection}>
                <h5>Indent</h5>
                <Seg
                  label="Indent"
                  value={indent}
                  onChange={setIndent}
                  options={[
                    { value: "2", label: "2 spaces" },
                    { value: "4", label: "4 spaces" },
                    { value: "tab", label: "Tab" },
                    { value: "min", label: "Minified" },
                  ]}
                />
              </div>
            )}
            <div className={styles.cxSection}>
              <h5>Empty values: {nullRate}%</h5>
              <input className={styles.lrRange} type="range" min={0} max={50} step={5} value={nullRate} aria-label="Percent of values that are null" onChange={e => setNullRate(Number(e.target.value))} />
              <p className={styles.jgNote}>Turns this share of values into null, handy for testing missing data.</p>
            </div>
          </div>
        )}

        <div className={`${styles.jgOut} ${styles.scrollbar}`}>
          <pre>{shown}</pre>
        </div>
        <div className={styles.tcStatus}>
          <span>
            <b>{count.toLocaleString()}</b> {count === 1 ? "row" : "rows"}
          </span>
          <span>
            <b>{fields.length}</b> {fields.length === 1 ? "field" : "fields"}
          </span>
          <span>
            <b>{kb < 10 ? kb.toFixed(1) : Math.round(kb)}</b> KB
          </span>
          {output.length > SHOW_LIMIT && <span className={styles.cxSaved}>Showing the first 200,000 characters. Copy or download for all.</span>}
        </div>
      </section>
    </div>
  );
};

export default RandomJsonDataGenerator;
