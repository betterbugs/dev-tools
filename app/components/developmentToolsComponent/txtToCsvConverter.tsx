"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

const SAMPLE = `Name,Age,City,Occupation
John Doe,30,New York,Engineer
Jane Smith,25,Los Angeles,Designer
Bob Johnson,35,Chicago,Manager
Alice Brown,28,Boston,Developer
Mike Wilson,32,Seattle,Analyst`;

const DELIMITERS: Array<{ value: string; label: string }> = [
  { value: ",", label: "Comma" },
  { value: ";", label: "Semicolon" },
  { value: "\t", label: "Tab" },
  { value: "|", label: "Pipe" },
  { value: " ", label: "Space" },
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

const escapeCell = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);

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

const TxtToCsvConverter = () => {
  const [text, setText] = useState("");
  const [delimiter, setDelimiter] = useState(",");
  const [hasHeaders, setHasHeaders] = useState(true);
  const [fileName, setFileName] = useState("data");
  const [url, setUrl] = useState("");
  const [loadingUrl, setLoadingUrl] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const parsed = useMemo(() => {
    const lines = text.split(/\r?\n/).filter(l => l.trim());
    if (!lines.length) return { headers: [] as string[], rows: [] as string[][] };
    const cells = lines.map(l => splitLine(l, delimiter));
    if (hasHeaders) return { headers: cells[0], rows: cells.slice(1) };
    const width = Math.max(...cells.map(r => r.length));
    return { headers: Array.from({ length: width }, (_, i) => `Column ${i + 1}`), rows: cells };
  }, [text, delimiter, hasHeaders]);

  // output is always comma-separated CSV, whatever the input delimiter was
  const csv = useMemo(() => {
    if (!parsed.headers.length) return "";
    const width = parsed.headers.length;
    const line = (cells: string[]) => Array.from({ length: width }, (_, i) => escapeCell(cells[i] ?? "")).join(",");
    return [line(parsed.headers), ...parsed.rows.map(line)].join("\r\n");
  }, [parsed]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(csv);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  const paste = async () => {
    try {
      setText(await navigator.clipboard.readText());
    } catch {
      /* permission denied */
    }
  };

  const download = () => {
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = `${fileName || "data"}.csv`;
    a.click();
    URL.revokeObjectURL(href);
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!/\.(csv|txt|tsv)$/i.test(f.name) && !f.type.startsWith("text/")) {
      setError("Choose a .txt or .csv file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = ev => {
      setText(String(ev.target?.result ?? ""));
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
      setText(await res.text());
    } catch {
      setError("Couldn't load that address. Check the link, or that the site allows downloads from other sites.");
    } finally {
      setLoadingUrl(false);
    }
  };

  const reset = () => {
    setText("");
    setDelimiter(",");
    setHasHeaders(true);
    setFileName("data");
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
          <Switch label="First row is the header" checked={hasHeaders} onChange={setHasHeaders} />
        </Block>

        <Block title="Download name" hint=".csv">
          <input className={styles.ocField} value={fileName} placeholder="data" spellCheck={false} onChange={e => setFileName(e.target.value)} />
        </Block>

        <Block title="Load from a link" hint="a public .txt address">
          <div className={styles.rgTwo} style={{ gridTemplateColumns: "1fr auto" }}>
            <input className={styles.ocField} value={url} placeholder="https://example.com/data.txt" spellCheck={false} onChange={e => setUrl(e.target.value)} onKeyDown={e => e.key === "Enter" && loadUrl()} />
            <button type="button" className={styles.lrReset} onClick={loadUrl} disabled={loadingUrl || !url.trim()}>
              {loadingUrl ? "Loading…" : "Load"}
            </button>
          </div>
          {error && <p className={styles.cxError}>{error}</p>}
        </Block>

        <div className={styles.ccFoot}>
          <button type="button" className={styles.lrShuffle} onClick={() => { setText(SAMPLE); setDelimiter(","); setHasHeaders(true); setError(""); }}>
            Try a sample
          </button>
          <button type="button" className={styles.lrReset} onClick={reset}>
            Reset
          </button>
        </div>
      </aside>

      <section className={styles.tcPane}>
        <header className={styles.tcHead}>
          <label htmlFor="tc-input">Text data</label>
          <div className={styles.tcActions}>
            <input type="file" accept=".txt,.csv,.tsv,text/plain,text/csv" ref={fileRef} onChange={onFile} hidden />
            <button type="button" onClick={() => fileRef.current?.click()}>
              Upload
            </button>
            <button type="button" onClick={paste}>
              Paste
            </button>
            <button type="button" onClick={() => setText("")} disabled={!text}>
              Clear
            </button>
          </div>
        </header>
        <textarea id="tc-input" className={styles.stIn} value={text} onChange={e => setText(e.target.value)} placeholder="Paste text here — one row per line, columns split by your delimiter" spellCheck={false} wrap="off" />

        <header className={`${styles.tcHead} ${styles.stHead}`} data-out="true">
          <label>CSV</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={download} disabled={!csv}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={copy} disabled={!csv}>
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>
        </header>
        <div className={`${styles.lrText} ${styles.lrCode} ${styles.rgOut} ${styles.scrollbar}`} style={{ height: 214, minHeight: 0, maxHeight: 214 }}>
          {csv ? <pre>{csv}</pre> : <p className={styles.jgNote}>The CSV appears here as you type.</p>}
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

export default TxtToCsvConverter;
