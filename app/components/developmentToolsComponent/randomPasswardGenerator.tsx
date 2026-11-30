"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";
import { loadVocabulary, type Vocabulary } from "@/app/libs/helpers";

type Mode = "chars" | "words";
type Separator = "newline" | "comma" | "space";
type Joiner = "-" | "." | "_" | " ";

const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = LOWER.toUpperCase();
const NUMS = "0123456789";
const SYMBOLS = "!@#$%^&*()-_=+[]{};:,.?/";
const AMBIGUOUS = new Set(["0", "O", "o", "1", "l", "I"]);

// secure randomness: never Math.random for a password
const rand = (n: number) => {
  const limit = Math.floor(0x100000000 / n) * n;
  const buf = new Uint32Array(1);
  do crypto.getRandomValues(buf);
  while (buf[0] >= limit);
  return buf[0] % n;
};
const pick = (s: string | string[]) => s[rand(s.length)];

const humanTime = (bits: number) => {
  // 10 billion guesses a second against a leaked hash, half the space on average
  const seconds = Math.pow(2, bits - 1) / 1e10;
  if (seconds < 1) return "instantly";
  const units: Array<[number, string]> = [
    [60, "seconds"],
    [3600, "minutes"],
    [86400, "hours"],
    [86400 * 365, "days"],
    [86400 * 365 * 100, "years"],
  ];
  if (seconds < 60) return `${Math.round(seconds)} seconds`;
  if (seconds < 3600) return `${Math.round(seconds / 60)} minutes`;
  if (seconds < 86400) return `${Math.round(seconds / 3600)} hours`;
  if (seconds < 86400 * 365) return `${Math.round(seconds / 86400)} days`;
  const years = seconds / (86400 * 365);
  if (years < 1000) return `${Math.round(years).toLocaleString()} years`;
  if (years < 1e6) return `${Math.round(years / 1000).toLocaleString()} thousand years`;
  if (years < 1e9) return `${Math.round(years / 1e6).toLocaleString()} million years`;
  if (years < 1.4e10) return `${Math.round(years / 1e9).toLocaleString()} billion years`;
  void units;
  return "longer than the age of the universe";
};

const rating = (bits: number) => (bits < 40 ? { label: "Weak", tone: "bad" } : bits < 60 ? { label: "Fair", tone: "mid" } : bits < 80 ? { label: "Strong", tone: "good" } : { label: "Excellent", tone: "best" });

const kindOf = (ch: string) => (/[a-z]/.test(ch) ? "l" : /[A-Z]/.test(ch) ? "u" : /[0-9]/.test(ch) ? "d" : /\s/.test(ch) ? "w" : "s");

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

const RandomPasswardGenerator = () => {
  const [mode, setMode] = useState<Mode>("chars");
  const [length, setLength] = useState(16);
  const [count, setCount] = useState(5);
  const [useLower, setUseLower] = useState(true);
  const [useUpper, setUseUpper] = useState(true);
  const [useNumbers, setUseNumbers] = useState(true);
  const [useSymbols, setUseSymbols] = useState(true);
  const [avoidAmbiguous, setAvoidAmbiguous] = useState(true);
  const [wordCount, setWordCount] = useState(4);
  const [joiner, setJoiner] = useState<Joiner>("-");
  const [capitalize, setCapitalize] = useState(true);
  const [addNumber, setAddNumber] = useState(true);
  const [separator, setSeparator] = useState<Separator>("newline");
  const [reveal, setReveal] = useState(true);
  const [nonce, setNonce] = useState(0);
  const [wordsNonce, setWordsNonce] = useState(0);
  const [vocab, setVocab] = useState<Vocabulary | null>(null);
  const [loading, setLoading] = useState(false);
  const [passwords, setPasswords] = useState<string[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // passphrases use fresh live words each time, so the list is never a fixed one
  useEffect(() => {
    if (mode !== "words") return;
    let alive = true;
    setLoading(true);
    loadVocabulary().then(v => {
      if (alive) {
        setVocab(v);
        setLoading(false);
      }
    });
    return () => {
      alive = false;
    };
  }, [mode, wordsNonce]);

  const wordList = useMemo(() => (vocab ? Array.from(new Set([...vocab.nouns, ...vocab.adjectives, ...vocab.verbs])).filter(w => w.length >= 4 && w.length <= 8) : []), [vocab]);

  const sets = useMemo(() => {
    const strip = (s: string) => (avoidAmbiguous ? s.split("").filter(c => !AMBIGUOUS.has(c)).join("") : s);
    const used = [useLower && LOWER, useUpper && UPPER, useNumbers && NUMS, useSymbols && SYMBOLS].filter(Boolean).map(s => strip(s as string)).filter(Boolean);
    return used.length ? used : [strip(LOWER)];
  }, [useLower, useUpper, useNumbers, useSymbols, avoidAmbiguous]);

  const pool = useMemo(() => sets.join(""), [sets]);

  const bits = useMemo(
    () => (mode === "chars" ? length * Math.log2(pool.length) : wordCount * Math.log2(Math.max(2, wordList.length)) + (addNumber ? Math.log2(100) : 0)),
    [mode, length, pool, wordCount, addNumber, wordList]
  );

  const buildOne = () => {
    if (mode === "words") {
      const words = Array.from({ length: wordCount }, () => {
        const w = pick(wordList);
        return capitalize ? w.charAt(0).toUpperCase() + w.slice(1) : w;
      });
      if (addNumber) words.push(String(rand(100)));
      return words.join(joiner);
    }
    const out: string[] = [];
    for (const set of sets) if (out.length < length) out.push(pick(set)); // at least one of each kind
    while (out.length < length) out.push(pick(pool));
    for (let i = out.length - 1; i > 0; i--) {
      const j = rand(i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out.join("");
  };

  // Random, so made after mount and whenever a setting changes.
  useEffect(() => {
    if (mode === "words" && !wordList.length) {
      setPasswords([]);
      return;
    }
    setPasswords(Array.from({ length: count }, buildOne));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, length, count, sets, pool, wordCount, joiner, capitalize, addNumber, nonce, wordList]);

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

  const all = passwords.join({ newline: "\n", comma: ", ", space: " " }[separator]);
  const verdict = rating(bits);
  const meter = Math.min(100, (bits / 128) * 100);

  const download = () => {
    const url = URL.createObjectURL(new Blob([all], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "passwords.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setMode("chars");
    setLength(16);
    setCount(5);
    setUseLower(true);
    setUseUpper(true);
    setUseNumbers(true);
    setUseSymbols(true);
    setAvoidAmbiguous(true);
    setWordCount(4);
    setJoiner("-");
    setCapitalize(true);
    setAddNumber(true);
    setSeparator("newline");
    setReveal(true);
    setNonce(n => n + 1);
  };

  const setCountSafe = (n: number) => !Number.isNaN(n) && setCount(Math.min(50, Math.max(1, Math.round(n))));

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Type">
          <Seg
            label="Password type"
            value={mode}
            onChange={setMode}
            options={[
              { value: "chars", label: "Characters" },
              { value: "words", label: "Passphrase" },
            ]}
          />
        </Block>

        {mode === "chars" ? (
          <>
            <Block title="Length" hint={`${length} characters`}>
              <input className={styles.lrRange} type="range" min={4} max={128} value={length} aria-label="Password length" onChange={e => setLength(Number(e.target.value))} />
              <div className={styles.lrPresets}>
                {[8, 12, 16, 24, 32, 64].map(n => (
                  <button key={n} type="button" aria-pressed={length === n} onClick={() => setLength(n)}>
                    {n}
                  </button>
                ))}
              </div>
            </Block>
            <Block title="Characters">
              <div className={styles.ccTwo}>
                <Switch label="a–z" checked={useLower} onChange={setUseLower} />
                <Switch label="A–Z" checked={useUpper} onChange={setUseUpper} />
                <Switch label="0–9" checked={useNumbers} onChange={setUseNumbers} />
                <Switch label="!@#$" checked={useSymbols} onChange={setUseSymbols} />
              </div>
              <Switch label="Skip look-alikes (0 O 1 l I)" checked={avoidAmbiguous} onChange={setAvoidAmbiguous} />
            </Block>
          </>
        ) : (
          <>
            <Block title="Words" hint={wordList.length ? `${wordCount} from ${wordList.length} live words` : `${wordCount}`}>
              <input className={styles.lrRange} type="range" min={3} max={10} value={wordCount} aria-label="Number of words" onChange={e => setWordCount(Number(e.target.value))} />
            </Block>
            <Block title="Style">
              <Seg
                label="Joiner"
                value={joiner}
                onChange={setJoiner}
                options={[
                  { value: "-", label: "dash -" },
                  { value: ".", label: "dot ." },
                  { value: "_", label: "under _" },
                  { value: " ", label: "space" },
                ]}
              />
              <div className={styles.ccTwo}>
                <Switch label="Capitalize" checked={capitalize} onChange={setCapitalize} />
                <Switch label="Add number" checked={addNumber} onChange={setAddNumber} />
              </div>
            </Block>
          </>
        )}

        <Block title="How many" hint="1–50">
          <div className={styles.lrAmount}>
            <button type="button" onClick={() => setCountSafe(count - 1)} disabled={count <= 1} aria-label="Fewer">
              −
            </button>
            <input
              type="text"
              inputMode="numeric"
              aria-label="How many passwords"
              value={count}
              onChange={e => {
                const d = e.target.value.replace(/\D/g, "");
                if (d) setCountSafe(Number(d));
              }}
            />
            <button type="button" onClick={() => setCountSafe(count + 1)} disabled={count >= 50} aria-label="More">
              +
            </button>
          </div>
        </Block>

        <div className={styles.ccFoot}>
          <button type="button" className={styles.lrShuffle} onClick={() => {
              setNonce(n => n + 1);
              if (mode === "words") setWordsNonce(n => n + 1);
            }} disabled={loading}>
            {loading ? "Fetching words…" : "Generate again"}
          </button>
          <button type="button" className={styles.lrReset} onClick={reset}>
            Reset
          </button>
        </div>
      </aside>

      <section className={styles.tcPane} data-out="true">
        <header className={styles.tcHead}>
          <label>Passwords</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={() => setReveal(r => !r)}>
              {reveal ? "Hide" : "Show"}
            </button>
            <button type="button" onClick={download} disabled={!all}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={() => copy(all, "all")} disabled={!all}>
              {copied === "all" ? "Copied ✓" : "Copy all"}
            </button>
          </div>
        </header>

        <div className={styles.pwMeter} data-tone={verdict.tone}>
          <div className={styles.pwMeterTop}>
            <b>{verdict.label}</b>
            <span>{Math.round(bits)} bits of entropy</span>
            <em>Cracked in {humanTime(bits)}</em>
          </div>
          <div className={styles.pwBar} aria-hidden="true">
            <i style={{ width: `${meter}%` }} />
          </div>
        </div>

        <div className={`${styles.pwList} ${styles.scrollbar}`}>
          {passwords.map((p, i) => (
            <button key={`${p}-${i}`} type="button" className={styles.pwRow} onClick={() => copy(p, `p${i}`)} title="Click to copy">
              <code>
                {reveal ? (
                  p.split("").map((ch, j) => (
                    <span key={j} data-t={kindOf(ch)}>
                      {ch === " " ? " " : ch}
                    </span>
                  ))
                ) : (
                  "•".repeat(Math.min(p.length, 40))
                )}
              </code>
              <small>{copied === `p${i}` ? "Copied ✓" : "Copy"}</small>
            </button>
          ))}
        </div>

        <div className={styles.tcStatus}>
          <span>
            <b>{passwords.length}</b> {passwords.length === 1 ? "password" : "passwords"}
          </span>
          <span>{mode === "words" ? "Words fetched live; your passphrases are made in your browser and never sent." : "Made in your browser with secure randomness. Nothing is sent or stored."}</span>
        </div>
      </section>
    </div>
  );
};

export default RandomPasswardGenerator;
