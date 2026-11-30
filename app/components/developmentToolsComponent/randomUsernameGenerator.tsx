"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";
import { capitalizeWord, loadVocabulary, type Vocabulary } from "@/app/libs/helpers";

type Pattern = "adjnoun" | "nounnoun" | "verbnoun";
type Format = "snake" | "kebab" | "dot" | "camel" | "joined";
type Digits = "0" | "2" | "3" | "4";

const MAX_COUNT = 100;

const rand = (n: number) => {
  const limit = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % n;
};
const pick = <T,>(items: T[]): T => items[rand(items.length)];

const FORMATS: Array<{ value: Format; label: string }> = [
  { value: "snake", label: "snake_case" },
  { value: "kebab", label: "kebab-case" },
  { value: "dot", label: "dot.case" },
  { value: "camel", label: "camelCase" },
  { value: "joined", label: "joined" },
];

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

const RandomUsernameGenerator = () => {
  const [theme, setTheme] = useState("");
  const [themeLive, setThemeLive] = useState("");
  const [pattern, setPattern] = useState<Pattern>("adjnoun");
  const [format, setFormat] = useState<Format>("snake");
  const [digits, setDigits] = useState<Digits>("2");
  const [maxLength, setMaxLength] = useState(20);
  const [count, setCount] = useState(8);
  const [prefix, setPrefix] = useState("");
  const [suffix, setSuffix] = useState("");
  const [nonce, setNonce] = useState(0);
  const [wordsNonce, setWordsNonce] = useState(0);
  const [vocab, setVocab] = useState<Vocabulary | null>(null);
  const [loading, setLoading] = useState(false);
  const [names, setNames] = useState<string[]>([]);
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

  const join = useMemo(
    () => (parts: string[]) => {
      if (format === "camel") return parts.map((p, i) => (i === 0 ? p : capitalizeWord(p))).join("");
      const glue = format === "snake" ? "_" : format === "kebab" ? "-" : format === "dot" ? "." : "";
      return parts.join(glue);
    },
    [format]
  );

  // Random, so made after mount and whenever a setting changes.
  useEffect(() => {
    if (!vocab) return;
    const out: string[] = [];
    const seen = new Set<string>();
    for (let tries = 0; out.length < count && tries < count * 40 + 100; tries++) {
      const first = pattern === "adjnoun" ? pick(vocab.adjectives) : pattern === "verbnoun" ? pick(vocab.verbs) : pick(vocab.nouns);
      const second = pick(vocab.nouns);
      if (first === second) continue;
      const num = digits === "0" ? "" : String(rand(10 ** Number(digits))).padStart(Number(digits), "0");
      const core = join([first, second]) + (num && (format === "snake" || format === "kebab" || format === "dot") ? (format === "snake" ? "_" : format === "kebab" ? "-" : ".") : "") + num;
      const name = prefix + core + suffix;
      if (name.length > maxLength || seen.has(name)) continue;
      seen.add(name);
      out.push(name);
    }
    setNames(out);
  }, [vocab, pattern, format, digits, maxLength, count, prefix, suffix, join, nonce]);

  const joined = names.join("\n");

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
    a.download = "usernames.txt";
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
    setPattern("adjnoun");
    setFormat("snake");
    setDigits("2");
    setMaxLength(20);
    setCount(8);
    setPrefix("");
    setSuffix("");
    regenerate();
  };

  const setCountSafe = (n: number) => !Number.isNaN(n) && setCount(Math.min(MAX_COUNT, Math.max(1, Math.round(n))));
  const tooShort = names.length < count && names.length > 0;

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Theme" hint={theme ? "words related to it" : "optional"}>
          <input className={styles.ocField} value={theme} placeholder="e.g. ocean, space, coffee" spellCheck={false} onChange={e => setTheme(e.target.value)} />
        </Block>

        <Block title="Built from">
          <Seg
            label="Pattern"
            value={pattern}
            onChange={setPattern}
            options={[
              { value: "adjnoun", label: "Adj + noun" },
              { value: "nounnoun", label: "Noun + noun" },
              { value: "verbnoun", label: "Verb + noun" },
            ]}
          />
        </Block>

        <Block title="Format">
          <div className={styles.rgChips}>
            {FORMATS.map(f => (
              <button key={f.value} type="button" aria-pressed={format === f.value} onClick={() => setFormat(f.value)}>
                {f.label}
              </button>
            ))}
          </div>
        </Block>

        <Block title="Number at the end">
          <Seg
            label="Digits"
            value={digits}
            onChange={setDigits}
            options={[
              { value: "0", label: "None" },
              { value: "2", label: "2 digits" },
              { value: "3", label: "3" },
              { value: "4", label: "4" },
            ]}
          />
        </Block>

        <Block title="Longest allowed" hint={`${maxLength} characters`}>
          <input className={styles.lrRange} type="range" min={8} max={32} value={maxLength} aria-label="Maximum length" onChange={e => setMaxLength(Number(e.target.value))} />
        </Block>

        <Block title="How many" hint={`max ${MAX_COUNT}`}>
          <div className={styles.lrAmount}>
            <button type="button" onClick={() => setCountSafe(count - 1)} disabled={count <= 1} aria-label="Fewer">
              −
            </button>
            <input
              type="text"
              inputMode="numeric"
              aria-label="How many usernames"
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
        </Block>

        <Block title="Wrap with">
          <div className={styles.rgTwo}>
            <label className={styles.rgLabeled}>
              <span>Before</span>
              <input className={styles.ocField} value={prefix} placeholder="dev_" spellCheck={false} onChange={e => setPrefix(e.target.value)} />
            </label>
            <label className={styles.rgLabeled}>
              <span>After</span>
              <input className={styles.ocField} value={suffix} placeholder="_01" spellCheck={false} onChange={e => setSuffix(e.target.value)} />
            </label>
          </div>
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
          <label>Usernames</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={download} disabled={!joined}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={() => copy(joined, "all")} disabled={!joined}>
              {copied === "all" ? "Copied ✓" : "Copy all"}
            </button>
          </div>
        </header>

        <div className={`${styles.pwList} ${styles.scrollbar}`} style={{ maxHeight: 340 }}>
          {names.map((n, i) => (
            <button key={`${n}-${i}`} type="button" className={styles.pwRow} onClick={() => copy(n, `u${i}`)} title="Click to copy">
              <code>{n}</code>
              <small>{copied === `u${i}` ? "Copied ✓" : "Copy"}</small>
            </button>
          ))}
          {!names.length && <p className={styles.jgNote}>{loading || !vocab ? "Fetching words…" : "Nothing fits that length. Allow a longer username."}</p>}
        </div>

        <div className={styles.tcStatus}>
          <span>
            <b>{names.length}</b> {names.length === 1 ? "username" : "usernames"}
          </span>
          {tooShort && <span className={styles.cxError}>⚠ Only {names.length} fit within {maxLength} characters</span>}
          {vocab && <span className={vocab.live ? styles.cxSaved : undefined}>{vocab.live ? "Fresh words, fetched live" : "Offline: using built-in words"}</span>}
        </div>
      </section>
    </div>
  );
};

export default RandomUsernameGenerator;
