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

const STOP_WORDS = new Set(
  'the and for are but not you all any can had her was one our out has have this that with from they will would there their what about which when your said them been were more some into than then also just like over only very'.split(' ')
);

// the most used words (3+ letters, common filler words left out)
const topKeywords = (text: string): Array<[string, number]> => {
  const counts = new Map<string, number>();
  (text.toLowerCase().match(/[a-z0-9']{3,}/g) || []).forEach(w => {
    if (!STOP_WORDS.has(w)) counts.set(w, (counts.get(w) || 0) + 1);
  });
  return [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 6);
};

const readingTime = (words: number) => {
  if (words === 0) return '0 min';
  if (words < 200) return '< 1 min';
  return `${Math.ceil(words / 200)} min`;
};

/**
 * A big editor on the left and live stats on the right: the tool's headline number as a
 * solid tile, everything else as a small grid.
 */
const focus: Focus = 'words';
const note: string | undefined = undefined;
const charOptions: boolean = false;

const WordCounterComponent = () => {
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
    { label: 'Avg word length', value: words ? (text.replace(/\s+/g, '').length / words).toFixed(1) : '0' },
    { label: 'Longest word', value: text.split(/\s+/).reduce((a, w) => (w.length > a.length ? w : a), '') || '–' },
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

        {topKeywords(text).length > 0 && (
          <div className={styles.tnKeywords}>
            <h4>Top keywords</h4>
            {topKeywords(text).map(([word, n], _i, all) => (
              <div key={word}>
                <span>{word}</span>
                <i style={{ width: `${(n / all[0][1]) * 100}%` }} />
                <b>{n}</b>
              </div>
            ))}
          </div>
        )}

        {note && <p className={styles.tnNote}>{note}</p>}
      </aside>
    </div>
  );
};

export default WordCounterComponent;
