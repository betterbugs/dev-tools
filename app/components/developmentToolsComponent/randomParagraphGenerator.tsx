"use client";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

type Source = "random" | "ai";

const CONSONANTS = "bcdfghjklmnpqrstvwxyz".split("");
const VOWELS = "aeiou".split("");

const int = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

// a pronounceable made-up word
const word = (minLen = 2, maxLen = 10): string => {
  const length = int(minLen, maxLen);
  const letters: string[] = [];
  let vowel = Math.random() < 0.4;
  for (let i = 0; i < length; i++) {
    letters.push(vowel ? VOWELS[int(0, VOWELS.length - 1)] : CONSONANTS[int(0, CONSONANTS.length - 1)]);
    vowel = !vowel || Math.random() < 0.3;
  }
  if (!letters.some(l => VOWELS.includes(l))) letters[int(0, letters.length - 1)] = VOWELS[int(0, VOWELS.length - 1)];
  return letters.join("");
};

const sentence = (minWords: number, maxWords: number) => {
  const words = Array.from({ length: int(minWords, maxWords) }, () => word(2, 10));
  const text = words.join(" ");
  return text.charAt(0).toUpperCase() + text.slice(1) + ".";
};

const paragraph = (sentences: number, minWords: number, maxWords: number, lead: boolean) => {
  let text = Array.from({ length: sentences }, () => sentence(minWords, maxWords)).join(" ");
  if (lead) {
    const opener = `${word(4, 6)} ${word(4, 6)}`;
    text = `${opener.charAt(0).toUpperCase()}${opener.slice(1)}. ${text.charAt(0).toLowerCase()}${text.slice(1)}`;
  }
  return text;
};

// Readable English without a server: sentences assembled from plain building blocks.
const SUBJECTS = ["The team", "A curious developer", "The new feature", "Every project", "A small change", "The designer", "The old system", "A careful review", "Good documentation", "A quiet morning"];
const VERBS = ["improves", "simplifies", "explains", "reveals", "supports", "changes", "shapes", "protects", "speeds up", "clarifies", "strengthens", "rewrites"];
const OBJECTS = ["the whole process", "how people work", "the final result", "every release", "daily decisions", "the product roadmap", "the user experience", "long-term quality", "the way we test", "a lot of small details", "what comes next", "the shared plan"];
const TAILS = ["without extra effort", "in surprising ways", "when it matters most", "from day one", "over time", "with very little noise", "for everyone involved", "", "", ""];
const CONNECTORS = ["However,", "Meanwhile,", "In practice,", "As a result,", "Still,", "For example,", "In the end,"];

const pickOne = <T,>(items: T[]): T => items[int(0, items.length - 1)];

const readableSentence = (first: boolean) => {
  const subject = pickOne(SUBJECTS);
  const tail = pickOne(TAILS);
  const head = !first && Math.random() < 0.35 ? `${pickOne(CONNECTORS)} ${subject.charAt(0).toLowerCase()}${subject.slice(1)}` : subject;
  return `${head} ${pickOne(VERBS)} ${pickOne(OBJECTS)}${tail ? ` ${tail}` : ""}.`;
};

const readableText = (paragraphs: number, sentences: number) =>
  Array.from({ length: paragraphs }, () => Array.from({ length: sentences }, (_, i) => readableSentence(i === 0)).join(" ")).join("\n\n");

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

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

const Stepper = ({ value, lo, hiLimit, set, label }: { value: number; lo: number; hiLimit: number; set: (n: number) => void; label: string }) => (
  <div className={styles.lrAmount}>
    <button type="button" onClick={() => set(clamp(value - 1, lo, hiLimit))} disabled={value <= lo} aria-label={`Fewer ${label}`}>
      −
    </button>
    <input
      type="text"
      inputMode="numeric"
      aria-label={label}
      value={value}
      onChange={e => {
        const d = e.target.value.replace(/D/g, "");
        if (d) set(clamp(Number(d), lo, hiLimit));
      }}
    />
    <button type="button" onClick={() => set(clamp(value + 1, lo, hiLimit))} disabled={value >= hiLimit} aria-label={`More ${label}`}>
      +
    </button>
  </div>
);

const RandomParagraphGenerator = () => {
  const [source, setSource] = useState<Source>("random");
  const [paragraphs, setParagraphs] = useState(3);
  const [sentences, setSentences] = useState(4);
  const [minWords, setMinWords] = useState(6);
  const [maxWords, setMaxWords] = useState(14);
  const [lead, setLead] = useState(true);
  const [nonce, setNonce] = useState(0);
  const [offline, setOffline] = useState<string[]>([]);
  const [aiText, setAiText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(0);
  const abort = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      abort.current?.abort();
    },
    []
  );

  const hi = Math.max(minWords, maxWords);

  // Random, so generated after mount and whenever a setting changes.
  useEffect(() => {
    if (source !== "random") return;
    setOffline(Array.from({ length: paragraphs }, () => paragraph(sentences, minWords, hi, lead)));
  }, [source, paragraphs, sentences, minWords, hi, lead, nonce]);

  const generateAi = useCallback(async () => {
    abort.current?.abort();
    abort.current = new AbortController();
    // no answer within 4 seconds: write the text locally instead
    let timedOut = false;
    const giveUp = window.setTimeout(() => {
      timedOut = true;
      abort.current?.abort();
    }, 4000);
    setLoading(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/generate-paragraphs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "paragraphs",
          paragraphs,
          sentencesPerParagraph: sentences,
          minWords,
          maxWords: hi,
          startWithLorem: false,
          clientSeed: Math.random().toString(36).substring(7),
          timestamp: Date.now(),
        }),
        signal: abort.current.signal,
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}) as { error?: string });
        throw new Error(err?.error || `Request failed with ${res.status}`);
      }
      const data = (await res.json()) as { text?: string };
      setAiText(data.text || "");
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError" && !timedOut) {
        setError("Request cancelled.");
      } else {
        // no AI service here (or it failed): write readable text locally instead
        setAiText(readableText(paragraphs, sentences));
        setNotice("The AI service isn't reachable, so this is built-in readable text.");
      }
    } finally {
      window.clearTimeout(giveUp);
      setLoading(false);
      abort.current = null;
    }
  }, [paragraphs, sentences, minWords, hi]);

  const blocks = useMemo(() => (source === "ai" ? aiText.split(/\n{2,}/).filter(Boolean) : offline), [source, aiText, offline]);
  const text = blocks.join("\n\n");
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
    a.download = "paragraphs.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setSource("random");
    setParagraphs(3);
    setSentences(4);
    setMinWords(6);
    setMaxWords(14);
    setLead(true);
    setAiText("");
    setError(null);
    setNotice(null);
    setNonce(n => n + 1);
  };

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Text from" hint={source === "ai" ? "real sentences" : "made-up words"}>
          <Seg
            label="Source"
            value={source}
            onChange={setSource}
            options={[
              { value: "random", label: "Random words" },
              { value: "ai", label: "Readable English" },
            ]}
          />
        </Block>

        <Block title="Paragraphs" hint="1–20">
          <Stepper value={paragraphs} lo={1} hiLimit={20} set={setParagraphs} label="paragraphs" />
        </Block>

        <Block title="Sentences each" hint={`${sentences}`}>
          <input className={styles.lrRange} type="range" min={1} max={15} value={sentences} aria-label="Sentences per paragraph" onChange={e => setSentences(Number(e.target.value))} />
        </Block>

        <Block title="Words per sentence" hint={`${minWords}–${hi}`}>
          <div className={styles.rgTwo}>
            <label className={styles.rgLabeled}>
              <span>At least</span>
              <input
                className={styles.ocField}
                inputMode="numeric"
                value={minWords}
                onChange={e => {
                  const d = e.target.value.replace(/\D/g, "");
                  if (d) setMinWords(clamp(Number(d), 2, 30));
                }}
              />
            </label>
            <label className={styles.rgLabeled}>
              <span>At most</span>
              <input
                className={styles.ocField}
                inputMode="numeric"
                value={maxWords}
                onChange={e => {
                  const d = e.target.value.replace(/\D/g, "");
                  if (d) setMaxWords(clamp(Number(d), 2, 30));
                }}
              />
            </label>
          </div>
        </Block>

        {source === "random" && (
          <Block title="Options">
            <Switch label="Add an opening phrase" checked={lead} onChange={setLead} />
          </Block>
        )}

        <div className={styles.ccFoot}>
          {source === "ai" ? (
            loading ? (
              <button type="button" className={styles.lrShuffle} onClick={() => abort.current?.abort()}>
                Cancel
              </button>
            ) : (
              <button type="button" className={styles.lrShuffle} onClick={generateAi}>
                Write readable text
              </button>
            )
          ) : (
            <button type="button" className={styles.lrShuffle} onClick={() => setNonce(n => n + 1)}>
              Generate again
            </button>
          )}
          <button type="button" className={styles.lrReset} onClick={reset}>
            Reset
          </button>
        </div>
      </aside>

      <section className={styles.tcPane} data-out="true">
        <header className={styles.tcHead}>
          <label>Paragraphs</label>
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
          {loading ? (
            <p className={styles.jgNote}>Writing your paragraphs…</p>
          ) : blocks.length ? (
            blocks.map((b, i) => <p key={i}>{b}</p>)
          ) : (
            <p className={styles.jgNote}>{source === "ai" ? "Press “Write readable text” to get real English sentences." : ""}</p>
          )}
        </div>
        <div className={styles.tcStatus}>
          <span>
            <b>{blocks.length}</b> {blocks.length === 1 ? "paragraph" : "paragraphs"}
          </span>
          <span>
            <b>{words}</b> {words === 1 ? "word" : "words"}
          </span>
          <span>
            <b>{text.length}</b> chars
          </span>
          {notice && !error && <span className={styles.cxSaved}>{notice}</span>}
          {error && (
            <span className={styles.cxError} title={error}>
              ⚠ {error}
            </span>
          )}
        </div>
      </section>
    </div>
  );
};

export default RandomParagraphGenerator;
