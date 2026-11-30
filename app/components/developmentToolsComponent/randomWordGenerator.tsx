"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";
import { capitalizeWord, loadVocabulary, type Vocabulary } from "@/app/libs/helpers";

type Part = "any" | "nouns" | "verbs" | "adjectives";
type CaseStyle = "lower" | "title" | "upper";
type View = "chips" | "list";
type Separator = "newline" | "comma" | "space";

const MAX_COUNT = 200;

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

const shuffle = <T,>(items: T[]): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

const Switch = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <button type="button" role="switch" aria-checked={checked} className={styles.cxSwitch} onClick={() => onChange(!checked)}>
    <i />
    {label}
  </button>
);

function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: Array<{ value: T; label: string }>; onChange: (v: T) => void; label: string }) {
  return (
    <div className={styles.rgSeg} role="group" aria-label={label}>
      {options.map(o => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

const Block = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
  <div className={styles.ccBlock}>
    <div className={styles.ccBlockHead}>
      <span className={styles.lrLabel}>{title}</span>
      {hint && <em>{hint}</em>}
    </div>
    {children}
  </div>
);

const RandomWordGenerator = () => {
  const [theme, setTheme] = useState("");
  const [themeLive, setThemeLive] = useState("");
  const [part, setPart] = useState<Part>("any");
  const [count, setCount] = useState(12);
  const [minLen, setMinLen] = useState(4);
  const [maxLen, setMaxLen] = useState(9);
  const [caseStyle, setCaseStyle] = useState<CaseStyle>("lower");
  const [unique, setUnique] = useState(true);
  const [view, setView] = useState<View>("chips");
  const [separator, setSeparator] = useState<Separator>("newline");
  const [nonce, setNonce] = useState(0);
  const [wordsNonce, setWordsNonce] = useState(0);
  const [vocab, setVocab] = useState<Vocabulary | null>(null);
  const [loading, setLoading] = useState(false);
  const [words, setWords] = useState<string[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    const t = window.setTimeout(() => setThemeLive(theme), 500);
    return () => window.clearTimeout(t);
  }, [theme]);

  // fresh words: on load, when the theme changes, and on "Generate again"
  useEffect(() => {
    let alive = true;
    setLoading(true);
    loadVocabulary(themeLive).then(v => {
      if (alive) {
        setVocab(v);
        setLoading(false);
      }
    });
    return () => {
      alive = false;
    };
  }, [themeLive, wordsNonce]);

  const hi = Math.max(minLen, maxLen);

  const pool = useMemo(() => {
    if (!vocab) return [];
    const source = part === "nouns" ? vocab.nouns : part === "verbs" ? vocab.verbs : part === "adjectives" ? vocab.adjectives : [...vocab.nouns, ...vocab.adjectives, ...vocab.verbs];
    return source.filter(w => w.length >= minLen && w.length <= hi);
  }, [vocab, part, minLen, hi]);

  // Random, so made after mount and whenever a setting changes.
  useEffect(() => {
    if (!pool.length) {
      setWords([]);
      return;
    }
    const style = (w: string) => (caseStyle === "title" ? capitalizeWord(w) : caseStyle === "upper" ? w.toUpperCase() : w);
    if (unique) setWords(shuffle(pool).slice(0, count).map(style));
    else setWords(Array.from({ length: count }, () => style(pool[Math.floor(Math.random() * pool.length)])));
  }, [pool, count, caseStyle, unique, nonce]);

  const joined = words.join({ newline: "\n", comma: ", ", space: " " }[separator]);

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([joined], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "random-words.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const regenerate = () => {
    setNonce(n => n + 1);
    setWordsNonce(n => n + 1);
  };

  const reset = () => {
    setTheme("");
    setThemeLive("");
    setPart("any");
    setCount(12);
    setMinLen(4);
    setMaxLen(9);
    setCaseStyle("lower");
    setUnique(true);
    setView("chips");
    setSeparator("newline");
    regenerate();
  };

  const setCountSafe = (n: number) => !Number.isNaN(n) && setCount(clamp(Math.round(n), 1, MAX_COUNT));
  const short = unique && words.length < count && pool.length > 0;

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Theme" hint={theme ? "words related to it" : "optional"}>
          <input className={styles.ocField} value={theme} placeholder="e.g. ocean, space, coffee" spellCheck={false} onChange={e => setTheme(e.target.value)} />
        </Block>

        <Block title="Kind of word">
          <Seg
            label="Part of speech"
            value={part}
            onChange={setPart}
            options={[
              { value: "any", label: "Any" },
              { value: "nouns", label: "Nouns" },
              { value: "verbs", label: "Verbs" },
              { value: "adjectives", label: "Adjs" },
            ]}
          />
        </Block>

        <Block title="How many" hint={`max ${MAX_COUNT}`}>
          <div className={styles.lrAmount}>
            <button type="button" onClick={() => setCountSafe(count - 1)} disabled={count <= 1} aria-label="Fewer">
              −
            </button>
            <input
              type="text"
              inputMode="numeric"
              aria-label="How many words"
              value={count}
              onChange={e => {
                const d = e.target.value.replace(/\D/g, "");
                if (d) setCountSafe(Number(d));
              }}
            />
            <button type="button" onClick={() => setCountSafe(count + 1)} disabled={count >= MAX_COUNT} aria-label="More">
              +
            </button>
          </div>
          <div className={styles.lrPresets}>
            {[5, 12, 25, 50, 100].map(n => (
              <button key={n} type="button" aria-pressed={count === n} onClick={() => setCountSafe(n)}>
                {n}
              </button>
            ))}
          </div>
        </Block>

        <Block title="Word length" hint={`${minLen}–${hi} letters`}>
          <div className={styles.rgTwo}>
            <label className={styles.rgLabeled}>
              <span>At least</span>
              <input
                className={styles.ocField}
                inputMode="numeric"
                value={minLen}
                onChange={e => {
                  const d = e.target.value.replace(/\D/g, "");
                  if (d) setMinLen(clamp(Number(d), 3, 9));
                }}
              />
            </label>
            <label className={styles.rgLabeled}>
              <span>At most</span>
              <input
                className={styles.ocField}
                inputMode="numeric"
                value={maxLen}
                onChange={e => {
                  const d = e.target.value.replace(/\D/g, "");
                  if (d) setMaxLen(clamp(Number(d), 3, 9));
                }}
              />
            </label>
          </div>
        </Block>

        <Block title="Style">
          <Seg
            label="Letter case"
            value={caseStyle}
            onChange={setCaseStyle}
            options={[
              { value: "lower", label: "lower" },
              { value: "title", label: "Title" },
              { value: "upper", label: "UPPER" },
            ]}
          />
          <Switch label="No repeated words" checked={unique} onChange={setUnique} />
        </Block>

        <div className={styles.ccFoot}>
          <button type="button" className={styles.lrShuffle} onClick={regenerate} disabled={loading}>
            {loading ? "Fetching words…" : "Generate again"}
          </button>
          <button type="button" className={styles.lrReset} onClick={reset}>
            Reset
          </button>
        </div>
      </aside>

      <section className={styles.tcPane} data-out="true">
        <header className={styles.tcHead}>
          <label>Random words</label>
          <div className={styles.tcActions}>
            <div className={styles.cxSegment} role="group" aria-label="View">
              <button type="button" aria-pressed={view === "chips"} onClick={() => setView("chips")}>
                Chips
              </button>
              <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>
                List
              </button>
            </div>
            <button type="button" onClick={download} disabled={!joined}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={() => copy(joined, "all")} disabled={!joined}>
              {copied === "all" ? "Copied ✓" : "Copy all"}
            </button>
          </div>
        </header>

        {view === "chips" ? (
          <div className={`${styles.wdChips} ${styles.scrollbar}`}>
            {words.map((w, i) => (
              <button key={`${w}-${i}`} type="button" onClick={() => copy(w, `w${i}`)} title="Click to copy">
                {copied === `w${i}` ? "Copied ✓" : w}
              </button>
            ))}
            {!words.length && <p className={styles.jgNote}>{loading || !vocab ? "Fetching words…" : "No words match this length. Widen the range."}</p>}
          </div>
        ) : (
          <>
            <div className={`${styles.lrText} ${styles.lrCode} ${styles.rgOut} ${styles.scrollbar}`} style={{ maxHeight: 320 }}>
              <pre>{joined}</pre>
            </div>
            <div className={styles.clSep}>
              <span>Separator</span>
              <Seg
                label="Separator"
                value={separator}
                onChange={setSeparator}
                options={[
                  { value: "newline", label: "Lines" },
                  { value: "comma", label: "Comma" },
                  { value: "space", label: "Space" },
                ]}
              />
            </div>
          </>
        )}

        <div className={styles.tcStatus}>
          <span>
            <b>{words.length}</b> {words.length === 1 ? "word" : "words"}
          </span>
          {pool.length > 0 && (
            <span>
              from <b>{pool.length}</b> matching words
            </span>
          )}
          {short && <span className={styles.cxError}>⚠ Only {pool.length} different words fit these filters</span>}
          {vocab && <span className={vocab.live ? styles.cxSaved : undefined}>{vocab.live ? "Fresh words, fetched live" : "Offline: using built-in words"}</span>}
        </div>
      </section>
    </div>
  );
};

export default RandomWordGenerator;
