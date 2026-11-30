'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import styles from "../../developmentToolsStyles.module.scss";

const SAMPLE = 'The quick brown fox jumps over the lazy dog.\nPack my box with five dozen liquor jugs.';

const ArrowRight = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const stats = (text: string) => ({
  chars: text.length,
  words: text.trim() ? text.trim().split(/\s+/).length : 0,
  lines: text ? text.split('\n').length : 0,
});

const Status = ({ text }: { text: string }) => {
  const s = stats(text);
  return (
    <div className={styles.tcStatus}>
      <span>
        <b>{s.words}</b> {s.words === 1 ? 'word' : 'words'}
      </span>
      <span>
        <b>{s.chars}</b> {s.chars === 1 ? 'char' : 'chars'}
      </span>
      <span>
        <b>{s.lines}</b> {s.lines === 1 ? 'line' : 'lines'}
      </span>
    </div>
  );
};

/**
 * One split-view surface: type or paste on the left, the converted text appears on the
 * right as you type. Each side has a status bar; the result can be copied or downloaded.
 */
const transform = (text: string) => text.toUpperCase();
const inputLabel = 'Your text';
const outputLabel = 'UPPERCASE';
const fileName = 'uppercase.txt';

const UpperCaseConverterComponent = () => {
  const [input, setInput] = useState('');
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(0);

  const output = useMemo(() => transform(input), [transform, input]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable (e.g. insecure context): nothing to do */
    }
  };

  const paste = async () => {
    try {
      setInput(await navigator.clipboard.readText());
    } catch {
      /* permission denied: the user can still paste with the keyboard */
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([output], { type: 'text/plain;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={styles.tcTool} data-bleed="true">
      <section className={styles.tcPane}>
        <header className={styles.tcHead}>
          <label htmlFor="tct-input">{inputLabel}</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={paste}>
              Paste
            </button>
            <button type="button" onClick={() => setInput(SAMPLE)}>
              Sample
            </button>
            <button type="button" onClick={() => setInput('')} disabled={!input}>
              Clear
            </button>
          </div>
        </header>
        <textarea
          id="tct-input"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Type or paste your text here…"
          spellCheck={false}
        />
        <Status text={input} />
      </section>

      <div className={styles.tcDivider} aria-hidden="true">
        <span>
          <ArrowRight />
        </span>
      </div>

      <section className={styles.tcPane} data-out="true">
        <header className={styles.tcHead}>
          <label htmlFor="tct-output">{outputLabel}</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={download} disabled={!output}>
              Download
            </button>
            <button
              type="button"
              className={styles.tcPrimary}
              onClick={copy}
              disabled={!output}
              data-done={copied}
            >
              {copied ? 'Copied ✓' : 'Copy'}
            </button>
          </div>
        </header>
        <textarea
          id="tct-output"
          value={output}
          readOnly
          placeholder="Your result appears here as you type"
          spellCheck={false}
        />
        <Status text={output} />
      </section>
    </div>
  );
};

export default UpperCaseConverterComponent;
