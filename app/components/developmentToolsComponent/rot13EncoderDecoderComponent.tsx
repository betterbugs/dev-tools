"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

const SAMPLE = "Hello, BetterBugs!\nROT13 turns this into secret text, and back again.";

function rot13Transform(text: string): string {
  return text.replace(/[A-Za-z]/g, (char) => {
    const base = char <= "Z" ? "A".charCodeAt(0) : "a".charCodeAt(0);
    const code = char.charCodeAt(0) - base;
    const rotated = (code + 13) % 26;
    return String.fromCharCode(base + rotated);
  });
}

const Rot13EncoderDecoderComponent: React.FC = () => {
  const [inputText, setInputText] = useState<string>("");
  const [copied, setCopied] = useState<"in" | "out" | null>(null);
  const timer = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const outputText = useMemo(() => rot13Transform(inputText), [inputText]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (text: string, key: "in" | "out") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(null), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  const paste = async () => {
    try {
      setInputText(await navigator.clipboard.readText());
    } catch {
      /* permission denied */
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([outputText], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "rot13.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = ev => setInputText(String(ev.target?.result ?? ""));
    reader.readAsText(f);
    e.target.value = "";
  };

  const letters = (inputText.match(/[A-Za-z]/g) || []).length;

  return (
    <div data-bleed="true">
      <div className={`${styles.tcTool} ${styles.stSplit}`}>
        <section className={styles.tcPane}>
          <header className={styles.tcHead}>
            <label htmlFor="r13-input">Input</label>
            <div className={styles.tcActions}>
              <input type="file" accept=".txt,text/plain" ref={fileRef} onChange={onFile} hidden />
              <button type="button" onClick={() => fileRef.current?.click()}>
                Upload
              </button>
              <button type="button" onClick={paste}>
                Paste
              </button>
              <button type="button" onClick={() => setInputText(SAMPLE)}>
                Sample
              </button>
              <button type="button" onClick={() => copy(inputText, "in")} disabled={!inputText}>
                {copied === "in" ? "Copied ✓" : "Copy"}
              </button>
              <button type="button" onClick={() => setInputText("")} disabled={!inputText}>
                Clear
              </button>
            </div>
          </header>
          <textarea id="r13-input" value={inputText} onChange={e => setInputText(e.target.value)} placeholder="Type or paste text here…" spellCheck={false} />
          <div className={styles.tcStatus}>
            <span>
              <b>{inputText.length}</b> chars
            </span>
            <span>
              <b>{letters}</b> {letters === 1 ? "letter" : "letters"} rotated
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
            <label htmlFor="r13-output">Output (ROT13)</label>
            <div className={styles.tcActions}>
              <button type="button" onClick={download} disabled={!outputText}>
                Download
              </button>
              <button type="button" className={styles.tcPrimary} onClick={() => copy(outputText, "out")} disabled={!outputText}>
                {copied === "out" ? "Copied ✓" : "Copy"}
              </button>
            </div>
          </header>
          <textarea id="r13-output" value={outputText} readOnly placeholder="The result appears here as you type" spellCheck={false} />
          <div className={styles.tcStatus}>
            <span>Encoding and decoding are the same step: run the output through again to get the original.</span>
          </div>
        </section>
      </div>
    </div>
  );
};

export default Rot13EncoderDecoderComponent;
