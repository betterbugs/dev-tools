"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";
import ga from "./css/toolsGroupA.module.scss";

type DiffOp = "equal" | "insert" | "delete";

interface DiffChunk { op: DiffOp; text: string; }

const computeDiff = (a: string, b: string): DiffChunk[] => {
  const aLines = a.split(/\r?\n/);
  const bLines = b.split(/\r?\n/);
  const n = aLines.length, m = bLines.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = aLines[i] === bLines[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const chunks: DiffChunk[] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (aLines[i] === bLines[j]) { chunks.push({ op: "equal", text: aLines[i] }); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) { chunks.push({ op: "delete", text: aLines[i++] }); }
    else { chunks.push({ op: "insert", text: bLines[j++] }); }
  }
  while (i < n) chunks.push({ op: "delete", text: aLines[i++] });
  while (j < m) chunks.push({ op: "insert", text: bLines[j++] });
  return chunks;
};

const renderUnified = (chunks: DiffChunk[]) => (
  <div className={`${ga.gaDiff} ${styles.scrollbar}`}>
    {chunks.map((c, idx) => {
      const sign = c.op === "equal" ? " " : c.op === "insert" ? "+" : "-";
      return (
        <div key={idx} className={ga.gaLine} data-op={c.op}>
          <span className={ga.gaSign}>{sign}</span>
          {c.text}
        </div>
      );
    })}
  </div>
);

const renderSideBySide = (chunks: DiffChunk[]) => {
  const left: string[] = [], right: string[] = [];
  chunks.forEach((c) => {
    if (c.op === "equal") { left.push(c.text); right.push(c.text); }
    else if (c.op === "delete") { left.push(c.text); right.push(""); }
    else { left.push(""); right.push(c.text); }
  });
  const maxLen = Math.max(left.length, right.length);
  while (left.length < maxLen) left.push("");
  while (right.length < maxLen) right.push("");
  return (
    <div className={ga.gaDiffSide}>
      <div className={`${ga.gaDiffCol} ${styles.scrollbar}`}>
        {left.map((line, idx) => (
          <div key={idx} className={ga.gaLine} data-op={line === "" ? "delete" : "equal"}>{line || " "}</div>
        ))}
      </div>
      <div className={`${ga.gaDiffCol} ${styles.scrollbar}`}>
        {right.map((line, idx) => (
          <div key={idx} className={ga.gaLine} data-op={line === "" ? "insert" : "equal"}>{line || " "}</div>
        ))}
      </div>
    </div>
  );
};

const Switch = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <button type="button" role="switch" aria-checked={checked} className={styles.cxSwitch} onClick={() => onChange(!checked)}>
    <i />
    {label}
  </button>
);

const ArrowRight = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const CodeCompareTool = () => {
  const [left, setLeft] = useState("");
  const [right, setRight] = useState("");
  const [view, setView] = useState<"side" | "unified">("side");
  const [ignoreCase, setIgnoreCase] = useState(false);
  const [ignoreWhitespace, setIgnoreWhitespace] = useState(false);
  const [lang, setLang] = useState("auto");
  const [compared, setCompared] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(0);
  const leftFile = useRef<HTMLInputElement>(null);
  const rightFile = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const normalize = (s: string) => {
    let out = s;
    if (ignoreWhitespace) out = out.replace(/[\t ]+/g, " ").replace(/\s*\n\s*/g, "\n");
    if (ignoreCase) out = out.toLowerCase();
    return out;
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const chunks = useMemo(() => computeDiff(normalize(left), normalize(right)), [left, right, ignoreCase, ignoreWhitespace]);
  const stats = useMemo(() => {
    let added = 0, removed = 0, equal = 0; chunks.forEach(c => { if (c.op === "insert") added++; else if (c.op === "delete") removed++; else equal++; });
    return { added, removed, equal };
  }, [chunks]);

  const onCompare = () => {
    if (!left.trim() || !right.trim()) { setError("Please provide both code inputs."); setCompared(false); return; }
    setError(null); setCompared(true);
  };

  const handleUpload = (side: "left" | "right") => (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => { const content = String(ev.target?.result || ""); side === "left" ? setLeft(content) : setRight(content); };
    reader.readAsText(file);
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };
  const download = (content: string, name: string) => { const blob = new Blob([content], { type: "text/plain" }); const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a); URL.revokeObjectURL(url); };

  const combined = `${left}\n\n---\n\n${right}`;
  const count = (t: string) => (t ? t.split("\n").length : 0);

  return (
    <div data-bleed="true">
      <div className={styles.tcTool}>
        {/* Left */}
        <section className={styles.tcPane}>
          <header className={styles.tcHead}>
            <label htmlFor="cc-left">Left</label>
            <div className={styles.tcActions}>
              <input ref={leftFile} type="file" className={styles.cxHidden} onChange={handleUpload("left")} tabIndex={-1} />
              <button type="button" onClick={() => leftFile.current?.click()}>Upload</button>
              <button type="button" onClick={() => setLeft("")} disabled={!left}>Clear</button>
            </div>
          </header>
          <textarea id="cc-left" className={ga.gaCode} value={left} onChange={(e) => setLeft(e.target.value)} placeholder="Paste left code..." spellCheck={false} wrap="off" />
          <div className={styles.tcStatus}>
            <span><b>{count(left)}</b> {count(left) === 1 ? "line" : "lines"}</span>
            <span><b>{left.length}</b> {left.length === 1 ? "char" : "chars"}</span>
          </div>
        </section>

        <div className={styles.tcDivider} aria-hidden="true">
          <span><ArrowRight /></span>
        </div>

        {/* Right */}
        <section className={styles.tcPane} data-out="true">
          <header className={styles.tcHead}>
            <label htmlFor="cc-right">Right</label>
            <div className={styles.tcActions}>
              <input ref={rightFile} type="file" className={styles.cxHidden} onChange={handleUpload("right")} tabIndex={-1} />
              <button type="button" onClick={() => rightFile.current?.click()}>Upload</button>
              <button type="button" onClick={() => setRight("")} disabled={!right}>Clear</button>
            </div>
          </header>
          <textarea id="cc-right" className={ga.gaCode} value={right} onChange={(e) => setRight(e.target.value)} placeholder="Paste right code..." spellCheck={false} wrap="off" />
          <div className={styles.tcStatus}>
            <span><b>{count(right)}</b> {count(right) === 1 ? "line" : "lines"}</span>
            <span><b>{right.length}</b> {right.length === 1 ? "char" : "chars"}</span>
          </div>
        </section>
      </div>

      {/* Controls */}
      <div className={`${ga.gaWide} ${ga.gaBar}`}>
        <span className={ga.gaFieldLabel}>Language</span>
        <select value={lang} onChange={(e) => setLang(e.target.value)} className={ga.gaField} aria-label="Language">
          <option value="auto">Auto</option>
          <option value="js">JavaScript</option>
          <option value="ts">TypeScript</option>
          <option value="json">JSON</option>
          <option value="html">HTML</option>
          <option value="css">CSS</option>
          <option value="py">Python</option>
          <option value="java">Java</option>
          <option value="go">Go</option>
        </select>
        <Switch label="Ignore case" checked={ignoreCase} onChange={setIgnoreCase} />
        <Switch label="Ignore whitespace" checked={ignoreWhitespace} onChange={setIgnoreWhitespace} />
        <span className={ga.gaFieldLabel}>View</span>
        <select value={view} onChange={(e) => setView(e.target.value as "side" | "unified")} className={ga.gaField} aria-label="View">
          <option value="side">Side by side</option>
          <option value="unified">Unified</option>
        </select>
        <button type="button" className={`${ga.gaBtn} ${ga.gaGrow}`} onClick={() => { setLeft(""); setRight(""); setCompared(false); setError(null); }} disabled={!left && !right}>
          Clear
        </button>
        <button type="button" className={`${ga.gaBtn} ${ga.gaBtnPrimary}`} onClick={onCompare}>
          Compare
        </button>
      </div>

      {/* Status */}
      {error && <p className={ga.gaNote} data-kind="error">{error}</p>}
      {compared && !error && (
        <p className={ga.gaNote}>
          Summary: <b className={ga.gaAdded}>{stats.added} added</b>, <b className={ga.gaRemoved}>{stats.removed} removed</b>, <b>{stats.equal} unchanged</b>
        </p>
      )}

      {/* Diff */}
      <div className={ga.gaWide}>
        <div className={ga.gaDiffHead}>
          <span className={ga.gaTitle}>Differences</span>
        </div>
        {view === "unified" ? renderUnified(chunks) : renderSideBySide(chunks)}
      </div>

      {/* Actions */}
      <div className={`${ga.gaWide} ${ga.gaBar}`}>
        <button type="button" className={`${ga.gaBtn} ${ga.gaGrow}`} onClick={() => download(combined, "comparison.txt")}>
          Download
        </button>
        <button type="button" className={`${ga.gaBtn} ${ga.gaBtnPrimary}`} onClick={() => copy(combined)}>
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>
    </div>
  );
};

export default CodeCompareTool;
