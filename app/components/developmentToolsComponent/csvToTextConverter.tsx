"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

type Format = "table" | "simple" | "json" | "xml" | "yaml";

const SAMPLE = `Name,Age,City,Occupation
John Doe,30,New York,Engineer
Jane Smith,25,Los Angeles,Designer
Bob Johnson,35,Chicago,Manager
Alice Brown,28,Boston,Developer`;

const DELIMITERS: Array<{ value: string; label: string }> = [
  { value: ",", label: "Comma" },
  { value: ";", label: "Semicolon" },
  { value: "\t", label: "Tab" },
  { value: "|", label: "Pipe" },
  { value: " ", label: "Space" },
];

const FORMATS: Array<{ value: Format; label: string; ext: string; mime: string }> = [
  { value: "table", label: "Table", ext: "txt", mime: "text/plain" },
  { value: "simple", label: "Plain", ext: "txt", mime: "text/plain" },
  { value: "json", label: "JSON", ext: "json", mime: "application/json" },
  { value: "xml", label: "XML", ext: "xml", mime: "application/xml" },
  { value: "yaml", label: "YAML", ext: "yaml", mime: "text/yaml" },
];

// split one line on the delimiter, keeping quoted cells (with delimiters inside) together
const splitLine = (line: string, delimiter: string): string[] => {
  const cells: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (quoted && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (ch === delimiter && !quoted) {
      cells.push(cell.trim());
      cell = "";
    } else cell += ch;
  }
  cells.push(cell.trim());
  return cells;
};

const tag = (h: string) => h.replace(/[^a-zA-Z0-9]/g, "_").replace(/^(\d)/, "_$1") || "column";
const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const convert = (headers: string[], rows: string[][], format: Format): string => {
  if (!headers.length) return "";
  if (format === "table") {
    const widths = headers.map((h, c) => Math.max(h.length, ...rows.map(r => (r[c] ?? "").length)));
    const line = (cells: string[]) => cells.map((v, i) => (v ?? "").padEnd(widths[i])).join(" | ");
    return [line(headers), widths.map(w => "-".repeat(w)).join("-+-"), ...rows.map(r => line(headers.map((_, i) => r[i] ?? "")))].join("\n");
  }
  if (format === "simple") return [headers.join(" "), ...rows.map(r => r.join(" "))].join("\n");
  if (format === "json") return JSON.stringify(rows.map(r => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? ""]))), null, 2);
  if (format === "xml") {
    const body = rows.map((r, n) => `  <row id="${n + 1}">\n${headers.map((h, i) => `    <${tag(h)}>${esc(r[i] ?? "")}</${tag(h)}>`).join("\n")}\n  </row>`).join("\n");
    return `<?xml version="1.0" encoding="UTF-8"?>\n<data>\n${body}\n</data>`;
  }
  return rows.map((r, n) => `row_${n + 1}:\n${headers.map((h, i) => `  ${tag(h)}: "${(r[i] ?? "").replace(/"/g, '\\"')}"`).join("\n")}`).join("\n");
};

const Switch = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <button type="button" role="switch" aria-checked={checked} className={styles.cxSwitch} onClick={() => onChange(!checked)}>
    <i />
    {label}
  </button>
);

const Block = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
  <div className={styles.ccBlock}>
    <div className={styles.ccBlockHead}>
      <span className={styles.lrLabel}>{title}</span>
      {hint && <em>{hint}</em>}
    </div>
    {children}
  </div>
);

const CsvToTextConverter = () => {
  const [csv, setCsv] = useState("");
  const [delimiter, setDelimiter] = useState(",");
  const [format, setFormat] = useState<Format>("table");
  const [hasHeaders, setHasHeaders] = useState(true);
  const [fileName, setFileName] = useState("converted");
  const [url, setUrl] = useState("");
  const [loadingUrl, setLoadingUrl] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const parsed = useMemo(() => {
    const lines = csv.split(/\r?\n/).filter(l => l.trim());
    if (!lines.length) return { headers: [] as string[], rows: [] as string[][] };
    const cells = lines.map(l => splitLine(l, delimiter));
    if (hasHeaders) return { headers: cells[0], rows: cells.slice(1) };
    const width = Math.max(...cells.map(r => r.length));
    return { headers: Array.from({ length: width }, (_, i) => `Column ${i + 1}`), rows: cells };
  }, [csv, delimiter, hasHeaders]);

  const output = useMemo(() => convert(parsed.headers, parsed.rows, format), [parsed, format]);
  const current = FORMATS.find(f => f.value === format)!;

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

  const paste = async () => {
    try {
      setCsv(await navigator.clipboard.readText());
    } catch {
      /* permission denied */
    }
  };

  const download = () => {
    const blob = new Blob([output], { type: `${current.mime};charset=utf-8` });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = `${fileName || "converted"}.${current.ext}`;
    a.click();
    URL.revokeObjectURL(href);
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!/\.(csv|txt|tsv)$/i.test(f.name) && !f.type.startsWith("text/")) {
      setError("Choose a .csv or .txt file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = ev => {
      setCsv(String(ev.target?.result ?? ""));
      setFileName(f.name.replace(/\.[^/.]+$/, ""));
      setError("");
    };
    reader.readAsText(f);
  };

  const loadUrl = async () => {
    if (!url.trim()) return;
    setLoadingUrl(true);
    setError("");
    try {
      const res = await fetch(url.trim());
      if (!res.ok) throw new Error(String(res.status));
      setCsv(await res.text());
    } catch {
      setError("Couldn't load that address. Check the link, or that the site allows downloads from other sites.");
    } finally {
      setLoadingUrl(false);
    }
  };

  const reset = () => {
    setCsv("");
    setDelimiter(",");
    setFormat("table");
    setHasHeaders(true);
    setFileName("converted");
    setUrl("");
    setError("");
  };

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Columns are split by">
          <div className={styles.rgChips}>
            {DELIMITERS.map(d => (
              <button key={d.label} type="button" aria-pressed={delimiter === d.value} onClick={() => setDelimiter(d.value)}>
                {d.label}
              </button>
            ))}
          </div>
        </Block>

        <Block title="Turn it into">
          <div className={styles.rgChips}>
            {FORMATS.map(f => (
              <button key={f.value} type="button" aria-pressed={format === f.value} onClick={() => setFormat(f.value)}>
                {f.label}
              </button>
            ))}
          </div>
          <Switch label="First row is the header" checked={hasHeaders} onChange={setHasHeaders} />
        </Block>

        <Block title="Download name" hint={`.${current.ext}`}>
          <input className={styles.ocField} value={fileName} placeholder="converted" spellCheck={false} onChange={e => setFileName(e.target.value)} />
        </Block>

        <Block title="Load from a link" hint="a public .csv address">
          <div className={styles.rgTwo} style={{ gridTemplateColumns: "1fr auto" }}>
            <input className={styles.ocField} value={url} placeholder="https://example.com/data.csv" spellCheck={false} onChange={e => setUrl(e.target.value)} onKeyDown={e => e.key === "Enter" && loadUrl()} />
            <button type="button" className={styles.lrReset} onClick={loadUrl} disabled={loadingUrl || !url.trim()}>
              {loadingUrl ? "Loading…" : "Load"}
            </button>
          </div>
          {error && <p className={styles.cxError}>{error}</p>}
        </Block>

        <div className={styles.ccFoot}>
          <button type="button" className={styles.lrShuffle} onClick={() => setCsv(SAMPLE)}>
            Try a sample
          </button>
          <button type="button" className={styles.lrReset} onClick={reset}>
            Reset
          </button>
        </div>
      </aside>

      <section className={styles.tcPane}>
        <header className={styles.tcHead}>
          <label htmlFor="ct-input">CSV data</label>
          <div className={styles.tcActions}>
            <input type="file" accept=".csv,.tsv,.txt,text/plain,text/csv" ref={fileRef} onChange={onFile} hidden />
            <button type="button" onClick={() => fileRef.current?.click()}>
              Upload
            </button>
            <button type="button" onClick={paste}>
              Paste
            </button>
            <button type="button" onClick={() => setCsv("")} disabled={!csv}>
              Clear
            </button>
          </div>
        </header>
        <textarea id="ct-input" className={styles.stIn} value={csv} onChange={e => setCsv(e.target.value)} placeholder="Paste CSV here — one row per line" spellCheck={false} wrap="off" />

        <header className={`${styles.tcHead} ${styles.stHead}`} data-out="true">
          <label>{current.label}</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={download} disabled={!output}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={copy} disabled={!output}>
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>
        </header>
        <div className={`${styles.lrText} ${styles.lrCode} ${styles.rgOut} ${styles.scrollbar}`} style={{ height: 214, minHeight: 0, maxHeight: 214 }}>
          {output ? <pre>{output}</pre> : <p className={styles.jgNote}>The converted text appears here as you type.</p>}
        </div>

        <div className={styles.tcStatus}>
          <span>
            <b>{parsed.rows.length}</b> {parsed.rows.length === 1 ? "row" : "rows"}
          </span>
          <span>
            <b>{parsed.headers.length}</b> {parsed.headers.length === 1 ? "column" : "columns"}
          </span>
        </div>
      </section>
    </div>
  );
};

export default CsvToTextConverter;
