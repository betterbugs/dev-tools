"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

type Spaces = "all" | "spaces" | "collapse" | "keep";

const SAMPLE = "  Hello    world,   this  text has \t odd   spacing.  \n\n   Second line   is   padded   too.   \n\n\n  Last   one.  ";

const SPACE_MODES: Array<{ value: Spaces; label: string }> = [
  { value: "all", label: "Remove all whitespace" },
  { value: "spaces", label: "Remove spaces" },
  { value: "collapse", label: "Collapse repeated spaces" },
  { value: "keep", label: "Leave spaces" },
];

const clean = (text: string, spaces: Spaces, trimLines: boolean, dropEmpty: boolean): string => {
  let out = text;
  if (trimLines) out = out.split(/\r?\n/).map(l => l.trim()).join("\n");
  if (spaces === "all") out = out.replace(/\s+/g, "");
  else if (spaces === "spaces") out = out.replace(/ +/g, "");
  else if (spaces === "collapse") out = out.replace(/[ \t]{2,}/g, " ");
  if (dropEmpty) out = out.split(/\r?\n/).filter(l => l.trim().length > 0).join("\n");
  return out;
};

const Switch = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <button type="button" role="switch" aria-checked={checked} className={styles.cxSwitch} onClick={() => onChange(!checked)}>
    <i />
    {label}
  </button>
);

const RemoveSpaces = () => {
  const [input, setInput] = useState("");
  const [spaces, setSpaces] = useState<Spaces>("spaces");
  const [trimLines, setTrimLines] = useState(true);
  const [dropEmpty, setDropEmpty] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const output = useMemo(() => clean(input, spaces, trimLines, dropEmpty), [input, spaces, trimLines, dropEmpty]);
  const removed = input.length - output.length;
  const lines = (t: string) => (t ? t.split(/\r?\n/).length : 0);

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
    a.download = "remove-spaces.txt";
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
        <div className={styles.rgChips} role="group" aria-label="Spaces">
          {SPACE_MODES.map(m => (
            <button key={m.value} type="button" aria-pressed={spaces === m.value} onClick={() => setSpaces(m.value)}>
              {m.label}
            </button>
          ))}
        </div>
        <Switch label="Trim each line" checked={trimLines} onChange={setTrimLines} />
        <Switch label="Drop empty lines" checked={dropEmpty} onChange={setDropEmpty} />
      </div>

      <div className={`${styles.tcTool} ${styles.stSplit}`}>
        <section className={styles.tcPane}>
          <header className={styles.tcHead}>
            <label htmlFor="rs-input">Your text</label>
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
          <textarea id="rs-input" value={input} onChange={e => setInput(e.target.value)} placeholder="Paste text with extra spaces…" spellCheck={false} />
          <div className={styles.tcStatus}>
            <span>
              <b>{input.length}</b> chars
            </span>
            <span>
              <b>{lines(input)}</b> {lines(input) === 1 ? "line" : "lines"}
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
            <label htmlFor="rs-output">Cleaned text</label>
            <div className={styles.tcActions}>
              <button type="button" onClick={download} disabled={!output}>
                Download
              </button>
              <button type="button" className={styles.tcPrimary} onClick={copy} disabled={!output}>
                {copied ? "Copied ✓" : "Copy"}
              </button>
            </div>
          </header>
          <textarea id="rs-output" value={output} readOnly placeholder="The cleaned text appears here as you type" spellCheck={false} />
          <div className={styles.tcStatus}>
            <span>
              <b>{output.length}</b> chars
            </span>
            <span>
              <b>{lines(output)}</b> {lines(output) === 1 ? "line" : "lines"}
            </span>
            {removed > 0 && (
              <span className={styles.cxSaved}>
                <b>{removed}</b> removed
              </span>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

export default RemoveSpaces;
