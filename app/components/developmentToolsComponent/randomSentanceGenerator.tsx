"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";
import { loadVocabulary, thirdPerson, withArticle, type Vocabulary } from "@/app/libs/helpers";

type Size = "short" | "medium" | "long";
type Layout = "lines" | "spaced" | "single";
type Marks = "mix" | "period";

const MAX_COUNT = 100;

const rand = (n: number) => Math.floor(Math.random() * n);
const pick = <T,>(items: T[]): T => items[rand(items.length)];

// a word not already used in this sentence
const fresh = (list: string[], used: Set<string>) => {
  for (let i = 0; i < 12; i++) {
    const w = pick(list);
    if (!used.has(w)) {
      used.add(w);
      return w;
    }
  }
  return pick(list);
};

// one clause, all lower case, built from live words
const clause = (v: Vocabulary, used: Set<string>): string => {
  const adj = () => fresh(v.adjectives, used);
  const noun = () => fresh(v.nouns, used);
  const verb = () => thirdPerson(fresh(v.verbs, used));
  const forms: Array<() => string> = [
    () => `the ${adj()} ${noun()} ${verb()} the ${adj()} ${noun()}`,
    () => {
      const subject = noun();
      return `${withArticle(subject)} ${verb()} ${withArticle(`${adj()} ${noun()}`)}`;
    },
    () => `every ${noun()} ${verb()} the ${adj()} ${noun()}`,
    () => `sometimes the ${adj()} ${noun()} ${verb()} ${withArticle(noun())}`,
    () => `the ${noun()} ${verb()} ${withArticle(`${adj()} ${noun()}`)}`,
  ];
  return pick(forms)();
};

const tail = (v: Vocabulary, used: Set<string>) => {
  const adj = () => fresh(v.adjectives, used);
  const noun = () => fresh(v.nouns, used);
  return pick([() => ` in the ${adj()} ${noun()}`, () => ` near ${withArticle(noun())}`, () => ` with ${withArticle(`${adj()} ${noun()}`)}`, () => ` for the ${noun()}`])();
};

const sentence = (v: Vocabulary, size: Size, capitalize: boolean, marks: Marks) => {
  const used = new Set<string>();
  let text = clause(v, used);
  if (size === "medium") text += tail(v, used);
  if (size === "long") text += `${pick([", and ", ", but ", ", while "])}${clause(v, used)}${tail(v, used)}`;
  if (capitalize) text = text.charAt(0).toUpperCase() + text.slice(1);
  return text + (marks === "mix" && rand(5) === 0 ? "!" : ".");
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

const RandomSentanceGenerator = () => {
  const [theme, setTheme] = useState("");
  const [themeLive, setThemeLive] = useState("");
  const [count, setCount] = useState(5);
  const [size, setSize] = useState<Size>("medium");
  const [capitalize, setCapitalize] = useState(true);
  const [marks, setMarks] = useState<Marks>("mix");
  const [layout, setLayout] = useState<Layout>("lines");
  const [nonce, setNonce] = useState(0);
  const [wordsNonce, setWordsNonce] = useState(0);
  const [vocab, setVocab] = useState<Vocabulary | null>(null);
  const [loading, setLoading] = useState(false);
  const [sentences, setSentences] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // the theme is applied a moment after typing stops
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

  // Random, so made after mount and whenever a setting changes.
  useEffect(() => {
    if (!vocab) return;
    setSentences(Array.from({ length: count }, () => sentence(vocab, size, capitalize, marks)));
  }, [vocab, count, size, capitalize, marks, nonce]);

  const text = useMemo(() => sentences.join(layout === "lines" ? "\n" : layout === "spaced" ? "\n\n" : " "), [sentences, layout]);
  const words = text.trim() ? text.trim().split(/\s+/).length : 0;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "sentences.txt";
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
    setCount(5);
    setSize("medium");
    setCapitalize(true);
    setMarks("mix");
    setLayout("lines");
    regenerate();
  };

  const setCountSafe = (n: number) => !Number.isNaN(n) && setCount(Math.min(MAX_COUNT, Math.max(1, Math.round(n))));

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Theme" hint={theme ? "words related to it" : "optional"}>
          <input className={styles.ocField} value={theme} placeholder="e.g. ocean, space, coffee" spellCheck={false} onChange={e => setTheme(e.target.value)} />
        </Block>

        <Block title="How many" hint={`max ${MAX_COUNT}`}>
          <div className={styles.lrAmount}>
            <button type="button" onClick={() => setCountSafe(count - 1)} disabled={count <= 1} aria-label="Fewer">
              −
            </button>
            <input
              type="text"
              inputMode="numeric"
              aria-label="How many sentences"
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
            {[1, 5, 10, 25, 50].map(n => (
              <button key={n} type="button" aria-pressed={count === n} onClick={() => setCountSafe(n)}>
                {n}
              </button>
            ))}
          </div>
        </Block>

        <Block title="Sentence length">
          <Seg
            label="Sentence length"
            value={size}
            onChange={setSize}
            options={[
              { value: "short", label: "Short" },
              { value: "medium", label: "Medium" },
              { value: "long", label: "Long" },
            ]}
          />
        </Block>

        <Block title="Style">
          <Switch label="Capital first letter" checked={capitalize} onChange={setCapitalize} />
          <Seg
            label="End marks"
            value={marks}
            onChange={setMarks}
            options={[
              { value: "mix", label: ". or !" },
              { value: "period", label: "Periods only" },
            ]}
          />
        </Block>

        <Block title="Layout">
          <Seg
            label="Layout"
            value={layout}
            onChange={setLayout}
            options={[
              { value: "lines", label: "Lines" },
              { value: "spaced", label: "Spaced" },
              { value: "single", label: "One block" },
            ]}
          />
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
          <label>Sentences</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={download} disabled={!text}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={copy} disabled={!text}>
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>
        </header>
        <div className={`${styles.lrText} ${styles.rgOut} ${styles.scrollbar}`} style={{ maxHeight: 400 }}>
          {sentences.length ? (
            layout === "spaced" ? (
              sentences.map((s, i) => <p key={i}>{s}</p>)
            ) : (
              <p style={{ whiteSpace: "pre-line" }}>{text}</p>
            )
          ) : (
            <p className={styles.jgNote}>Fetching words…</p>
          )}
        </div>
        <div className={styles.tcStatus}>
          <span>
            <b>{sentences.length}</b> {sentences.length === 1 ? "sentence" : "sentences"}
          </span>
          <span>
            <b>{words}</b> {words === 1 ? "word" : "words"}
          </span>
          {vocab && <span className={vocab.live ? styles.cxSaved : undefined}>{vocab.live ? "Fresh words, fetched live" : "Offline: using built-in words"}</span>}
        </div>
      </section>
    </div>
  );
};

export default RandomSentanceGenerator;
