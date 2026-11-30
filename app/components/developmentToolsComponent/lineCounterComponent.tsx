'use client';
import React, { useEffect, useRef, useState } from 'react';
import styles from "../../developmentToolsStyles.module.scss";

type Focus = 'words' | 'characters' | 'sentences' | 'lines';

const SAMPLE =
  'BetterBugs turns any bug you find into a complete, developer-ready report in one click.\nIt captures the screen, console and network logs for you. No more back-and-forth!';

const LABELS: Record<Focus, string> = {
  words: 'Words',
  characters: 'Characters',
  sentences: 'Sentences',
  lines: 'Lines',
};

const countWords = (text: string) => (text.trim() ? text.trim().split(/\s+/).length : 0);
const countSentences = (text: string) =>
  text
    .trim()
    .split(/[.!?]+/)
    .filter(sentence => sentence.trim().length > 0).length;
// only lines with content count as a line
const countLines = (text: string) =>
  text.split(/\r?\n/).filter(line => line.trim().length > 0).length;

const readingTime = (words: number) => {
  if (words === 0) return '0 min';
  if (words < 200) return '< 1 min';
  return `${Math.ceil(words / 200)} min`;
};

/**
 * A big editor on the left and live stats on the right: the tool's headline number as a
 * solid tile, everything else as a small grid.
 */
const focus: Focus = 'lines';
const note: string | undefined = "Empty lines are not counted. Only lines with content count as a line.";
const charOptions: boolean = false;

const LineCounterComponent = () => {
  const [text, setText] = useState('');
  const [includeSpaces, setIncludeSpaces] = useState(true);
  const [includeSpecialChars, setIncludeSpecialChars] = useState(true);
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // characters, honouring the two options (they only exist on the characters tool)
  let chars = text;
  if (charOptions && !includeSpaces) chars = chars.replace(/\s+/g, '');
  if (charOptions && !includeSpecialChars) chars = chars.replace(/[^a-zA-Z0-9\s]/g, '');

  const words = countWords(text);
  const values: Record<Focus, number> = {
    words,
    characters: chars.length,
    sentences: countSentences(text),
    lines: countLines(text),
  };

  const others: Array<{ label: string; value: string | number }> = [
    ...(['words', 'characters', 'sentences', 'lines'] as Focus[])
      .filter(k => k !== focus)
      .map(k => ({ label: LABELS[k], value: values[k] })),
    { label: 'No spaces', value: text.replace(/\s+/g, '').length },
    { label: 'Reading time', value: readingTime(words) },
    { label: 'Blank lines', value: text ? text.split(/\r?\n/).filter(l => !l.trim()).length : 0 },
    { label: 'Longest line', value: text.split(/\r?\n/).reduce((a, l) => Math.max(a, l.length), 0) },
    { label: 'Avg line length', value: countLines(text) ? Math.round(text.split(/\r?\n/).filter(l => l.trim()).reduce((a, l) => a + l.length, 0) / countLines(text)) : 0 },
  ];

  const copyCount = async () => {
    try {
      await navigator.clipboard.writeText(String(values[focus]));
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable: nothing to do */
    }
  };

  const paste = async () => {
    try {
      setText(await navigator.clipboard.readText());
    } catch {
      /* permission denied: the user can still paste with the keyboard */
    }
  };

  return (
    <div className={styles.tnTool} data-bleed="true">
      <section className={styles.tcPane}>
        <header className={styles.tcHead}>
          <label htmlFor="counter-input">Your text</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={paste}>
              Paste
            </button>
            <button type="button" onClick={() => setText(SAMPLE)}>
              Sample
            </button>
            <button type="button" onClick={() => setText('')} disabled={!text}>
              Clear
            </button>
          </div>
        </header>
        <textarea
          id="counter-input"
          value={text}
          onChange={e => setText(e.target.value)}
          placeholder="Type or paste your text here…"
          spellCheck={false}
        />
      </section>

      <aside className={styles.tnStats} aria-live="polite">
        <div className={styles.tnHero}>
          <span>{LABELS[focus]}</span>
          <b>{values[focus].toLocaleString()}</b>
          <button type="button" onClick={copyCount} disabled={!text}>
            {copied ? 'Copied ✓' : 'Copy count'}
          </button>
        </div>

        {charOptions && (
          <div className={styles.tnOptions}>
            <button
              type="button"
              role="switch"
              aria-checked={includeSpaces}
              onClick={() => setIncludeSpaces(v => !v)}
            >
              <i />
              Include spaces
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={includeSpecialChars}
              onClick={() => setIncludeSpecialChars(v => !v)}
            >
              <i />
              Include special characters
            </button>
          </div>
        )}

        <dl className={styles.tnGrid}>
          {others.map(item => (
            <div key={item.label}>
              <dt>{item.label}</dt>
              <dd>{typeof item.value === 'number' ? item.value.toLocaleString() : item.value}</dd>
            </div>
          ))}
        </dl>

        {note && <p className={styles.tnNote}>{note}</p>}
      </aside>
    </div>
  );
};

export default LineCounterComponent;
