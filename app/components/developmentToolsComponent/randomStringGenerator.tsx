"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";
import { capitalizeWord, loadVocabulary, type Vocabulary } from "@/app/libs/helpers";

type Kind = "slug" | "username" | "name" | "domain" | "branch" | "words" | "token";
type Joiner = "-" | "_" | "." | "";
type CaseStyle = "lower" | "title" | "upper";
type TokenSet = "hex" | "alnum" | "numeric";
type Separator = "newline" | "comma" | "space";

const MAX_COUNT = 200;
const TLDS = ["com", "io", "dev", "app", "net"];
const BRANCH_TYPES = ["feature", "fix", "chore", "docs"];

const KINDS: Array<{ value: Kind; label: string }> = [
  { value: "slug", label: "Slug" },
  { value: "username", label: "Username" },
  { value: "name", label: "Project name" },
  { value: "domain", label: "Domain" },
  { value: "branch", label: "Git branch" },
  { value: "words", label: "Words" },
  { value: "token", label: "Token" },
];

const TOKEN_SETS: Record<TokenSet, string> = {
  hex: "0123456789abcdef",
  alnum: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
  numeric: "0123456789",
};

// secure randomness
const rand = (n: number) => {
  const limit = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % n;
};
const pick = <T,>(items: T[]): T => items[rand(items.length)];

// a word not already used in this string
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

const RandomStringGenerator = () => {
  const [kind, setKind] = useState<Kind>("slug");
  const [theme, setTheme] = useState("");
  const [themeLive, setThemeLive] = useState("");
  const [wordCount, setWordCount] = useState(3);
  const [joiner, setJoiner] = useState<Joiner>("-");
  const [caseStyle, setCaseStyle] = useState<CaseStyle>("lower");
  const [addNumber, setAddNumber] = useState(false);
  const [count, setCount] = useState(10);
  const [prefix, setPrefix] = useState("");
  const [suffix, setSuffix] = useState("");
  const [tokenLength, setTokenLength] = useState(24);
  const [tokenSet, setTokenSet] = useState<TokenSet>("hex");
  const [separator, setSeparator] = useState<Separator>("newline");
  const [nonce, setNonce] = useState(0);
  const [wordsNonce, setWordsNonce] = useState(0);
  const [vocab, setVocab] = useState<Vocabulary | null>(null);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<string[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // the theme is applied a moment after typing stops
  useEffect(() => {
    const t = window.setTimeout(() => setThemeLive(theme), 500);
    return () => window.clearTimeout(t);
  }, [theme]);

  // fresh words: on load, when the theme changes, and on "Generate again"
  useEffect(() => {
    if (kind === "token") return;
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
  }, [themeLive, wordsNonce, kind === "token"]); // eslint-disable-line react-hooks/exhaustive-deps

  const meaningful = useMemo(() => {
    if (kind === "token" || !vocab) return null;
    const styleWord = (w: string) => (caseStyle === "title" ? capitalizeWord(w) : caseStyle === "upper" ? w.toUpperCase() : w);
    const number = () => String(10 + rand(90));

    const one = (): string => {
      const used = new Set<string>();
      const adj = () => fresh(vocab.adjectives, used);
      const noun = () => fresh(vocab.nouns, used);
      const verb = () => fresh(vocab.verbs, used);

      switch (kind) {
        case "slug": {
          const parts: string[] = [];
          const adjs = wordCount >= 4 ? 2 : wordCount >= 2 ? 1 : 0;
          for (let i = 0; i < adjs; i++) parts.push(adj());
          while (parts.length < wordCount) parts.push(noun());
          const j = joiner === "" ? "" : joiner;
          const text = parts.map(styleWord).join(j) + (addNumber ? `${j}${number()}` : "");
          return text;
        }
        case "username": {
          const j = joiner;
          return `${adj()}${j}${noun()}${addNumber ? number() : ""}`.toLowerCase();
        }
        case "name": {
          const parts: string[] = [];
          if (wordCount >= 2) parts.push(adj());
          while (parts.length < wordCount) parts.push(noun());
          return parts.map(capitalizeWord).join(" ");
        }
        case "domain":
          return `${adj()}-${noun()}.${pick(TLDS)}`;
        case "branch":
          return `${pick(BRANCH_TYPES)}/${verb()}-${noun()}`;
        default: {
          const pool = [...vocab.nouns, ...vocab.adjectives, ...vocab.verbs];
          return styleWord(pick(pool));
        }
      }
    };

    return one;
  }, [kind, vocab, wordCount, joiner, caseStyle, addNumber]);

  // Random, so made after mount and whenever a setting changes.
  useEffect(() => {
    if (kind === "token") {
      const alphabet = TOKEN_SETS[tokenSet];
      setItems(
        Array.from({ length: count }, () => {
          let s = "";
          for (let i = 0; i < tokenLength; i++) s += alphabet[rand(alphabet.length)];
          return prefix + s + suffix;
        })
      );
      return;
    }
    if (!meaningful) return;
    const seen = new Set<string>();
    const out: string[] = [];
    for (let tries = 0; out.length < count && tries < count * 10 + 50; tries++) {
      const value = prefix + meaningful() + suffix;
      if (seen.has(value)) continue;
      seen.add(value);
      out.push(value);
    }
    setItems(out);
  }, [kind, meaningful, count, prefix, suffix, tokenLength, tokenSet, nonce]);

  const joined = items.join({ newline: "\n", comma: ", ", space: " " }[separator]);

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
    a.download = "random-strings.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const regenerate = () => {
    setNonce(n => n + 1);
    setWordsNonce(n => n + 1);
  };

  const reset = () => {
    setKind("slug");
    setTheme("");
    setThemeLive("");
    setWordCount(3);
    setJoiner("-");
    setCaseStyle("lower");
    setAddNumber(false);
    setCount(10);
    setPrefix("");
    setSuffix("");
    setTokenLength(24);
    setTokenSet("hex");
    setSeparator("newline");
    regenerate();
  };

  const setCountSafe = (n: number) => !Number.isNaN(n) && setCount(Math.min(MAX_COUNT, Math.max(1, Math.round(n))));
  const usesWordCount = kind === "slug" || kind === "name";
  const usesJoiner = kind === "slug" || kind === "username";
  const usesCase = kind === "slug" || kind === "words";
  const usesNumber = kind === "slug" || kind === "username";

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="What kind of string?">
          <div className={styles.rgChips}>
            {KINDS.map(k => (
              <button
                key={k.value}
                type="button"
                aria-pressed={kind === k.value}
                onClick={() => {
                  setKind(k.value);
                  if (k.value === "username") setJoiner("_");
                  else if (k.value === "slug") setJoiner("-");
                  setAddNumber(k.value === "username");
                }}
              >
                {k.label}
              </button>
            ))}
          </div>
        </Block>

        {kind !== "token" ? (
          <>
            <Block title="Theme" hint={theme ? "words related to it" : "optional"}>
              <input className={styles.ocField} value={theme} placeholder="e.g. ocean, space, coffee" spellCheck={false} onChange={e => setTheme(e.target.value)} />
            </Block>

            {usesWordCount && (
              <Block title="Words" hint={`${wordCount}`}>
                <input className={styles.lrRange} type="range" min={1} max={4} value={wordCount} aria-label="Words per string" onChange={e => setWordCount(Number(e.target.value))} />
              </Block>
            )}

            {(usesJoiner || usesCase || usesNumber) && (
              <Block title="Style">
                {usesJoiner && (
                  <Seg
                    label="Joined by"
                    value={joiner}
                    onChange={setJoiner}
                    options={kind === "username" ? [{ value: "_", label: "under _" }, { value: ".", label: "dot ." }, { value: "", label: "none" }] : [{ value: "-", label: "dash -" }, { value: "_", label: "under _" }, { value: ".", label: "dot ." }, { value: "", label: "none" }]}
                  />
                )}
                {usesCase && (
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
                )}
                {usesNumber && <Switch label="Add a number" checked={addNumber} onChange={setAddNumber} />}
              </Block>
            )}
          </>
        ) : (
          <>
            <Block title="Length" hint={`${tokenLength}`}>
              <input className={styles.lrRange} type="range" min={4} max={128} value={tokenLength} aria-label="Token length" onChange={e => setTokenLength(Number(e.target.value))} />
            </Block>
            <Block title="Characters">
              <Seg
                label="Characters"
                value={tokenSet}
                onChange={setTokenSet}
                options={[
                  { value: "hex", label: "Hex" },
                  { value: "alnum", label: "A–Z a–z 0–9" },
                  { value: "numeric", label: "Digits" },
                ]}
              />
            </Block>
          </>
        )}

        <Block title="How many" hint={`max ${MAX_COUNT}`}>
          <div className={styles.lrAmount}>
            <button type="button" onClick={() => setCountSafe(count - 1)} disabled={count <= 1} aria-label="Fewer">
              −
            </button>
            <input
              type="text"
              inputMode="numeric"
              aria-label="How many strings"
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

        <Block title="Wrap with">
          <div className={styles.rgTwo}>
            <label className={styles.rgLabeled}>
              <span>Before</span>
              <input className={styles.ocField} value={prefix} placeholder="prefix" spellCheck={false} onChange={e => setPrefix(e.target.value)} />
            </label>
            <label className={styles.rgLabeled}>
              <span>After</span>
              <input className={styles.ocField} value={suffix} placeholder="suffix" spellCheck={false} onChange={e => setSuffix(e.target.value)} />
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
          <label>{KINDS.find(k => k.value === kind)?.label}s</label>
          <div className={styles.tcActions}>
            <div className={styles.cxSegment} role="group" aria-label="Copy all with">
              {(["newline", "comma", "space"] as Separator[]).map(s => (
                <button key={s} type="button" aria-pressed={separator === s} onClick={() => setSeparator(s)}>
                  {s === "newline" ? "Lines" : s === "comma" ? "Commas" : "Spaces"}
                </button>
              ))}
            </div>
            <button type="button" onClick={download} disabled={!joined}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={() => copy(joined, "all")} disabled={!joined}>
              {copied === "all" ? "Copied ✓" : "Copy all"}
            </button>
          </div>
        </header>

        <div className={`${styles.pwList} ${styles.scrollbar}`} style={{ maxHeight: 340 }}>
          {items.map((p, i) => (
            <button key={`${p}-${i}`} type="button" className={styles.pwRow} onClick={() => copy(p, `s${i}`)} title="Click to copy">
              <code>{p}</code>
              <small>{copied === `s${i}` ? "Copied ✓" : "Copy"}</small>
            </button>
          ))}
          {kind !== "token" && !items.length && <p className={styles.jgNote}>Fetching words…</p>}
        </div>

        <div className={styles.tcStatus}>
          <span>
            <b>{items.length.toLocaleString()}</b> {items.length === 1 ? "string" : "strings"}
          </span>
          {kind !== "token" && vocab && (
            <span className={vocab.live ? styles.cxSaved : undefined} style={vocab.live ? { marginLeft: 0 } : undefined}>
              {vocab.live ? "Fresh words, fetched live" : "Offline: using built-in words"}
            </span>
          )}
          {kind === "token" && <span className={styles.cxSaved}>Secure randomness, made in your browser</span>}
        </div>
      </section>
    </div>
  );
};

export default RandomStringGenerator;
