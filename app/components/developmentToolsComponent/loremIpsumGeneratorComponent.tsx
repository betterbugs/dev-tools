"use client";
import React, { useEffect, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";
import { lorem } from "@/app/libs/constants";

type Mode = "paragraph" | "word" | "character";
type Format = "text" | "html";

const MODES: Array<{
  value: Mode;
  label: string;
  singular: string;
  plural: string;
  start: number;
  max: number;
  presets: number[];
}> = [
  { value: "paragraph", label: "Paragraphs", singular: "paragraph", plural: "paragraphs", start: 3, max: 50, presets: [1, 3, 5, 10, 20] },
  { value: "word", label: "Words", singular: "word", plural: "words", start: 50, max: 500, presets: [10, 25, 50, 100, 250] },
  { value: "character", label: "Characters", singular: "character", plural: "characters", start: 200, max: 2000, presets: [50, 100, 200, 500, 1000] },
];

const STORAGE_KEY = "loremSettings";
const CLASSIC = "Lorem ipsum dolor sit amet, consectetur adipiscing elit";

// Every distinct word of the source text is the word bank. It is built on first use, not at
// import time: libs/constants imports this component, so `lorem` is not ready yet at that point.
let wordBank: string[] | null = null;
const getWordBank = (): string[] =>
  (wordBank ??= Array.from(
    new Set(lorem.toLowerCase().replace(/[^a-z\s]/g, " ").split(/\s+/).filter(Boolean))
  ));

const randomWord = () => {
  const bank = getWordBank();
  return bank[Math.floor(Math.random() * bank.length)];
};
const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// 8–16 random words, no word twice in a row, a comma in the middle of longer sentences
const makeSentence = (): string => {
  const length = 8 + Math.floor(Math.random() * 9);
  const words: string[] = [];
  for (let i = 0; i < length; i++) {
    let word = randomWord();
    while (word === words[i - 1]) word = randomWord();
    words.push(word);
  }
  if (length > 10) words[Math.floor(length / 2)] += ",";
  return capitalize(words.join(" ")) + ".";
};

interface Options {
  sentencesPer: number;
  classic: boolean;
}

const generate = (type: Mode, count: number, { sentencesPer, classic }: Options): string[] => {
  if (type === "paragraph") {
    return Array.from({ length: count }, (_, p) => {
      const sentences = Array.from({ length: sentencesPer }, makeSentence);
      // the very first sentence is the classic opening line
      if (classic && p === 0) sentences[0] = CLASSIC + ".";
      return sentences.join(" ");
    });
  }

  if (type === "word") {
    const opening = classic ? CLASSIC.toLowerCase().replace(/,/g, "").split(" ") : [];
    const words = opening.slice(0, count);
    while (words.length < count) {
      let word = randomWord();
      while (word === words[words.length - 1]) word = randomWord();
      words.push(word);
    }
    return [capitalize(words.join(" "))];
  }

  // characters: a stream of sentences cut to the exact length
  let stream = classic ? CLASSIC + ". " : "";
  while (stream.length < count) stream += makeSentence() + " ";
  return [stream.slice(0, count).trimEnd().padEnd(count, ".").slice(0, count)];
};

const Switch = ({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    className={styles.cxSwitch}
    onClick={() => onChange(!checked)}
  >
    <i />
    {label}
  </button>
);

const LoremIpsumGeneratorComponent = () => {
  const [type, setType] = useState<Mode>("paragraph");
  const [count, setCount] = useState<number>(3);
  const [sentencesPer, setSentencesPer] = useState(5);
  const [classic, setClassic] = useState(true);
  const [format, setFormat] = useState<Format>("text");
  const [nonce, setNonce] = useState(0); // bumped by "Shuffle" to roll new text
  const [blocks, setBlocks] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const timer = useRef<number>(0);

  const mode = MODES.find((m) => m.value === type) ?? MODES[0];

  // restore the last settings (after mount, so the server render stays identical)
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved) {
        const m = MODES.find((x) => x.value === saved.type);
        if (m) {
          setType(m.value);
          setCount(Math.min(m.max, Math.max(1, Number(saved.count) || m.start)));
        }
        if (typeof saved.sentencesPer === "number") setSentencesPer(Math.min(10, Math.max(1, saved.sentencesPer)));
        if (typeof saved.classic === "boolean") setClassic(saved.classic);
        if (saved.format === "text" || saved.format === "html") setFormat(saved.format);
      }
    } catch {
      /* no saved settings, or storage unavailable */
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ type, count, sentencesPer, classic, format }));
    } catch {
      /* storage unavailable: settings just won't be remembered */
    }
  }, [loaded, type, count, sentencesPer, classic, format]);

  // Generated after mount (it is random, so it must not be part of the server render)
  useEffect(() => {
    if (!loaded) return;
    setBlocks(generate(type, count, { sentencesPer, classic }));
  }, [loaded, type, count, sentencesPer, classic, nonce]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const changeType = (next: Mode) => {
    setType(next);
    setCount(MODES.find((m) => m.value === next)?.start ?? 1);
  };

  const setAmount = (value: number) => {
    if (Number.isNaN(value)) return;
    setCount(Math.min(mode.max, Math.max(1, Math.round(value))));
  };

  // what is shown, copied and downloaded
  const output =
    format === "html" ? blocks.map((block) => `<p>${block}</p>`).join("\n") : blocks.join("\n\n");
  const plain = blocks.join(" ");
  const words = plain.trim() ? plain.trim().split(/\s+/).length : 0;
  const seconds = Math.max(0, Math.round((words / 220) * 60));
  const readTime = seconds < 60 ? `${seconds} sec` : `${Math.round(seconds / 60)} min`;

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

  const download = () => {
    const isHtml = format === "html";
    const url = URL.createObjectURL(
      new Blob([output], { type: isHtml ? "text/html;charset=utf-8" : "text/plain;charset=utf-8" })
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = isHtml ? "lorem-ipsum.html" : "lorem-ipsum.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setType("paragraph");
    setCount(3);
    setSentencesPer(5);
    setClassic(true);
    setFormat("text");
    setNonce((n) => n + 1);
  };

  return (
    <div className={styles.lrTool} data-bleed="true">
      <aside className={styles.lrControls}>
        <div className={styles.lrGroup} role="group" aria-label="Generate by">
          <span className={styles.lrLabel}>Generate by</span>
          <div className={styles.lrSeg}>
            {MODES.map((m) => (
              <button key={m.value} type="button" aria-pressed={type === m.value} onClick={() => changeType(m.value)}>
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.lrGroup}>
          <label className={styles.lrLabel} htmlFor="lorem-amount">
            Amount <small>(max {mode.max})</small>
          </label>
          <div className={styles.lrAmount}>
            <button type="button" onClick={() => setAmount(count - 1)} disabled={count <= 1} aria-label="Fewer">
              −
            </button>
            <input
              id="lorem-amount"
              type="text"
              inputMode="numeric"
              value={count}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "");
                if (digits) setAmount(Number(digits));
              }}
            />
            <button type="button" onClick={() => setAmount(count + 1)} disabled={count >= mode.max} aria-label="More">
              +
            </button>
          </div>
          <input
            className={styles.lrRange}
            type="range"
            min={1}
            max={mode.max}
            value={count}
            onChange={(e) => setAmount(Number(e.target.value))}
            aria-label={`Number of ${mode.plural}`}
          />
          <div className={styles.lrPresets}>
            {mode.presets.map((n) => (
              <button key={n} type="button" aria-pressed={count === n} onClick={() => setAmount(n)}>
                {n}
              </button>
            ))}
          </div>
        </div>

        {type === "paragraph" && (
          <div className={styles.lrGroup}>
            <label className={styles.lrLabel} htmlFor="lorem-sentences">
              Sentences per paragraph <small>({sentencesPer})</small>
            </label>
            <input
              id="lorem-sentences"
              className={styles.lrRange}
              type="range"
              min={1}
              max={10}
              value={sentencesPer}
              onChange={(e) => setSentencesPer(Number(e.target.value))}
            />
          </div>
        )}

        <div className={styles.lrGroup}>
          <span className={styles.lrLabel}>Options</span>
          <div className={styles.lrOptions}>
            <Switch label="Start with “Lorem ipsum…”" checked={classic} onChange={setClassic} />
            <Switch label="Wrap in HTML <p> tags" checked={format === "html"} onChange={(on) => setFormat(on ? "html" : "text")} />
          </div>
        </div>

        <div className={styles.lrFooter}>
          <button type="button" className={styles.lrShuffle} onClick={() => setNonce((n) => n + 1)}>
            Shuffle text
          </button>
          <button type="button" className={styles.lrReset} onClick={reset}>
            Reset
          </button>
        </div>
      </aside>

      <section className={styles.tcPane} data-out="true">
        <header className={styles.tcHead}>
          <label>Lorem ipsum</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={download} disabled={!output}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={copy} disabled={!output}>
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>
        </header>
        <div className={`${styles.lrText} ${format === "html" ? styles.lrCode : ""} ${styles.scrollbar}`}>
          {format === "html" ? (
            <pre>{output}</pre>
          ) : (
            blocks.map((block, i) => <p key={i}>{block}</p>)
          )}
        </div>
        <div className={styles.tcStatus}>
          <span>
            <b>{words}</b> {words === 1 ? "word" : "words"}
          </span>
          <span>
            <b>{plain.length}</b> {plain.length === 1 ? "char" : "chars"}
          </span>
          {type === "paragraph" && (
            <span>
              <b>{blocks.length}</b> {blocks.length === 1 ? "paragraph" : "paragraphs"}
            </span>
          )}
          <span>
            ~<b>{readTime}</b> read
          </span>
        </div>
      </section>
    </div>
  );
};

export default LoremIpsumGeneratorComponent;
