"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

type Join = "space" | "comma" | "semicolon" | "pipe" | "none";

const SAMPLE = "Buy milk\nCall the dentist\n   Finish the report   \n\nBook flights for Friday";

const JOINERS: Array<{ value: Join; label: string; glue: string }> = [
  { value: "space", label: "Space", glue: " " },
  { value: "comma", label: "Comma", glue: ", " },
  { value: "semicolon", label: "Semicolon", glue: "; " },
  { value: "pipe", label: "Pipe", glue: " | " },
  { value: "none", label: "Nothing", glue: "" },
];

const toOneLine = (text: string, glue: string, collapse: boolean, trim: boolean, dropEmpty: boolean): string => {
  let lines = text.split(/\r?\n/);
  if (trim) lines = lines.map(l => l.trim());
  if (dropEmpty) lines = lines.filter(l => l.length > 0);
  let out = lines.join(glue);
  if (collapse) out = out.replace(/[ \t]{2,}/g, " ");
  return trim ? out.trim() : out;
};

const Switch = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <button type="button" role="switch" aria-checked={checked} className={styles.cxSwitch} onClick={() => onChange(!checked)}>
    <i />
    {label}
  </button>
);

const TextToOneLine = () => {
  const [input, setInput] = useState("");
  const [join, setJoin] = useState<Join>("space");
  const [collapse, setCollapse] = useState(true);
  const [trim, setTrim] = useState(true);
  const [dropEmpty, setDropEmpty] = useState(true);
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const glue = JOINERS.find(j => j.value === join)!.glue;
  const output = useMemo(() => toOneLine(input, glue, collapse, trim, dropEmpty), [input, glue, collapse, trim, dropEmpty]);
  const lineCount = input ? input.split(/\r?\n/).length : 0;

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
      setInput(await navigator.clipboard.readText());
    } catch {
      /* permission denied */
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([output], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "text-to-one-line.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = ev => setInput(String(ev.target?.result ?? ""));
    reader.readAsText(f);
    e.target.value = "";
  };

  return (
    <div data-bleed="true">
      <div className={styles.stBar}>
        <span>Join lines with</span>
        <div className={styles.rgChips} role="group" aria-label="Join with">
          {JOINERS.map(j => (
            <button key={j.value} type="button" aria-pressed={join === j.value} onClick={() => setJoin(j.value)}>
              {j.label}
            </button>
          ))}
        </div>
        <Switch label="Collapse extra spaces" checked={collapse} onChange={setCollapse} />
        <Switch label="Trim each line" checked={trim} onChange={setTrim} />
        <Switch label="Skip empty lines" checked={dropEmpty} onChange={setDropEmpty} />
      </div>

      <div className={`${styles.tcTool} ${styles.stSplit}`}>
        <section className={styles.tcPane}>
          <header className={styles.tcHead}>
            <label htmlFor="ol-input">Multi-line text</label>
            <div className={styles.tcActions}>
              <input type="file" accept=".txt,text/plain" ref={fileRef} onChange={onFile} hidden />
              <button type="button" onClick={() => fileRef.current?.click()}>
                Upload
              </button>
              <button type="button" onClick={paste}>
                Paste
              </button>
              <button type="button" onClick={() => setInput(SAMPLE)}>
                Sample
              </button>
              <button type="button" onClick={() => setInput("")} disabled={!input}>
                Clear
              </button>
            </div>
          </header>
          <textarea id="ol-input" value={input} onChange={e => setInput(e.target.value)} placeholder="Paste text on several lines…" spellCheck={false} />
          <div className={styles.tcStatus}>
            <span>
              <b>{lineCount}</b> {lineCount === 1 ? "line" : "lines"}
            </span>
            <span>
              <b>{input.length}</b> chars
            </span>
          </div>
        </section>

        <div className={styles.tcDivider} aria-hidden="true">
          <span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </div>

        <section className={styles.tcPane} data-out="true">
          <header className={styles.tcHead}>
            <label htmlFor="ol-output">One line</label>
            <div className={styles.tcActions}>
              <button type="button" onClick={download} disabled={!output}>
                Download
              </button>
              <button type="button" className={styles.tcPrimary} onClick={copy} disabled={!output}>
                {copied ? "Copied ✓" : "Copy"}
              </button>
            </div>
          </header>
          <textarea id="ol-output" value={output} readOnly placeholder="Your single line appears here as you type" spellCheck={false} />
          <div className={styles.tcStatus}>
            <span>
              <b>{output.length}</b> chars
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};

export default TextToOneLine;
