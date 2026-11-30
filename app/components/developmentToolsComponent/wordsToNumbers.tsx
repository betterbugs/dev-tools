"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

// Basic English words-to-number conversion supporting negatives and decimals.
// Converts number words found anywhere in the text to their numeric forms.

type Token = string;

const SMALL_NUMBERS: Record<string, number> = {
  zero: 0,
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  thirteen: 13,
  fourteen: 14,
  fifteen: 15,
  sixteen: 16,
  seventeen: 17,
  eighteen: 18,
  nineteen: 19,
  twenty: 20,
  thirty: 30,
  forty: 40,
  fifty: 50,
  sixty: 60,
  seventy: 70,
  eighty: 80,
  ninety: 90,
};

const SCALE_NUMBERS: Record<string, number> = {
  hundred: 100,
  thousand: 1_000,
  million: 1_000_000,
  billion: 1_000_000_000,
  trillion: 1_000_000_000_000,
};

const DECIMAL_MARKERS = new Set(["point", "dot", "decimal"]);

const NORMALIZE_MAP: Record<string, string> = {
  oh: "zero",
};

const isWordBoundary = (ch: string) => /[^a-zA-Z]/.test(ch);

function tokenize(text: string): Token[] {
  // Split into words while keeping punctuation as separate tokens
  const tokens: Token[] = [];
  let current = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (/^[a-zA-Z]$/.test(ch)) {
      current += ch;
    } else {
      if (current) tokens.push(current);
      tokens.push(ch);
      current = "";
    }
  }
  if (current) tokens.push(current);
  return tokens;
}

function normalizeWord(w: string): string {
  const lc = w.toLowerCase();
  // keep hyphenated tokens as a single word so we parse "forty-five" correctly
  const cleaned = lc.trim();
  return NORMALIZE_MAP[cleaned] ?? cleaned;
}

function parseIntegerWords(words: string[]): {
  value: number | null;
  used: number;
} {
  // Parses sequences like "two hundred thirty five thousand six hundred and seven"
  let total = 0;
  let current = 0;
  let used = 0;
  let consumedAny = false;

  while (used < words.length) {
    const w = words[used];
    if (w === "and") {
      used++;
      continue;
    }

    // Support hyphenated tens like "forty-five"
    if (
      /^(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-([a-z]+)$/.test(
        w
      )
    ) {
      const [_, tensWord, onesWord] = w.match(
        /^(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)-([a-z]+)$/
      )!;
      const tens = SMALL_NUMBERS[tensWord];
      const ones = SMALL_NUMBERS[onesWord] ?? 0;
      current += (tens || 0) + (ones || 0);
      used++;
      consumedAny = true;
      continue;
    }

    if (SMALL_NUMBERS[w] !== undefined) {
      current += SMALL_NUMBERS[w];
      used++;
      consumedAny = true;
      continue;
    }

    if (w in SCALE_NUMBERS) {
      const scale = SCALE_NUMBERS[w];
      if (current === 0) current = 1; // "hundred" as 100, e.g., "one hundred" vs "hundred"
      current *= scale;
      total += current;
      current = 0;
      used++;
      consumedAny = true;
      continue;
    }

    break;
  }

  if (!consumedAny) return { value: null, used: 0 };
  return { value: total + current, used };
}

function parseNumberWordsAt(
  words: string[],
  startIdx: number
): { value: number | null; used: number } {
  const slice = words.slice(startIdx);
  if (slice.length === 0) return { value: null, used: 0 };

  let sign = 1;
  let idx = 0;
  if (slice[idx] === "minus" || slice[idx] === "negative") {
    sign = -1;
    idx++;
  }

  const intPart = parseIntegerWords(slice.slice(idx));
  if (intPart.value === null) return { value: null, used: 0 };
  idx += intPart.used;

  let value = intPart.value;

  // If next word is a plain number token (e.g., '123') or signed float, stop here to avoid accidental addition
  if (idx < slice.length && /^-?\d+(?:\.\d+)?$/.test(slice[idx])) {
    return { value: sign * value, used: idx };
  }

  if (idx < slice.length && DECIMAL_MARKERS.has(slice[idx])) {
    idx++;
    // parse decimal digits as sequence of small numbers (zero..nine)
    let decimalStr = "";
    let consumed = 0;
    while (idx + consumed < slice.length) {
      const w = slice[idx + consumed];
      if (SMALL_NUMBERS[w] !== undefined && SMALL_NUMBERS[w] < 10) {
        decimalStr += String(SMALL_NUMBERS[w]);
        consumed++;
        continue;
      }
      break;
    }
    if (decimalStr.length > 0) {
      value = Number(`${value}.${decimalStr}`);
      idx += consumed;
    }
  }

  return { value: sign * value, used: idx };
}

function convertWordsToNumbersInText(
  text: string,
  opts?: { thousandsSeparator?: boolean }
): string {
  const convertLine = (line: string): string => {
    const tokens = tokenize(line);
    // Build word-only view with indices mapping to token positions
    const words: string[] = [];
    const wordTokenIdx: number[] = [];
    for (let i = 0; i < tokens.length; i++) {
      const t = tokens[i];
      if (/^[a-zA-Z]+$/.test(t)) {
        words.push(normalizeWord(t));
        wordTokenIdx.push(i);
      }
    }

    const replacements: Array<{
      startToken: number;
      endToken: number;
      text: string;
    }> = [];

    let i = 0;
    while (i < words.length) {
      const word = words[i];
      const looksNumericWord =
        SMALL_NUMBERS[word] !== undefined ||
        word in SCALE_NUMBERS ||
        word === "and" ||
        word === "minus" ||
        word === "negative" ||
        DECIMAL_MARKERS.has(word);
      if (!looksNumericWord) {
        i++;
        continue;
      }

      const { value, used } = parseNumberWordsAt(words, i);
      if (value === null || used === 0) {
        i++;
        continue;
      }

      const startToken = wordTokenIdx[i];
      const endToken = wordTokenIdx[i + used - 1];
      // Replace continuous run of tokens from startToken to endToken with numeric string
      const formatted = opts?.thousandsSeparator
        ? Number.isInteger(value)
          ? Math.trunc(value).toLocaleString("en-US")
          : value.toLocaleString("en-US")
        : String(value);
      replacements.push({ startToken, endToken, text: formatted });
      i += used;
    }

    if (replacements.length === 0) return line;

    // Apply replacements on tokens array
    let result = "";
    let tokenIdx = 0;
    let repIdx = 0;
    while (tokenIdx < tokens.length) {
      if (
        repIdx < replacements.length &&
        tokenIdx === replacements[repIdx].startToken
      ) {
        result += replacements[repIdx].text;
        tokenIdx = replacements[repIdx].endToken + 1;
        repIdx++;
        continue;
      }
      result += tokens[tokenIdx];
      tokenIdx++;
    }
    return result;
  };

  // Process each line independently to avoid summing across lines
  const lines = text.split(/\r?\n/);
  return lines.map(convertLine).join("\n");
}

const SAMPLE = "I paid two hundred and fifty dollars for forty-two items.\nThe total was one thousand two hundred and thirty-four point five six.\nIt was minus seven degrees at five in the morning.";

const extractNumbersFromText = (text: string): string[] => text.match(/-?\d{1,3}(?:,\d{3})*(?:\.\d+)?|-?\d+(?:\.\d+)?/g) || [];

const Switch = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <button type="button" role="switch" aria-checked={checked} className={styles.cxSwitch} onClick={() => onChange(!checked)}>
    <i />
    {label}
  </button>
);

const WordsToNumbers = () => {
  const [input, setInput] = useState("");
  const [thousandsSep, setThousandsSep] = useState(false);
  const [numbersOnly, setNumbersOnly] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const converted = useMemo(() => convertWordsToNumbersInText(input, { thousandsSeparator: thousandsSep }), [input, thousandsSep]);
  const output = useMemo(() => (numbersOnly ? Array.from(new Set(extractNumbersFromText(converted))).join("\n") : converted), [converted, numbersOnly]);
  const found = useMemo(() => extractNumbersFromText(converted).length, [converted]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  const paste = async () => {
    try {
      setInput(await navigator.clipboard.readText());
    } catch {
      /* permission denied */
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([output], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "words-to-numbers.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = ev => setInput(String(ev.target?.result ?? ""));
    reader.readAsText(f);
    e.target.value = "";
  };

  return (
    <div data-bleed="true">
      <div className={styles.stBar}>
        <Switch label="Thousands separator (1,234)" checked={thousandsSep} onChange={setThousandsSep} />
        <Switch label="List numbers only, no duplicates" checked={numbersOnly} onChange={setNumbersOnly} />
      </div>

      <div className={`${styles.tcTool} ${styles.stSplit}`}>
        <section className={styles.tcPane}>
          <header className={styles.tcHead}>
            <label htmlFor="wn-input">Numbers in words</label>
            <div className={styles.tcActions}>
              <input type="file" accept=".txt,text/plain" ref={fileRef} onChange={onFile} hidden />
              <button type="button" onClick={() => fileRef.current?.click()}>
                Upload
              </button>
              <button type="button" onClick={paste}>
                Paste
              </button>
              <button type="button" onClick={() => setInput(SAMPLE)}>
                Sample
              </button>
              <button type="button" onClick={() => setInput("")} disabled={!input}>
                Clear
              </button>
            </div>
          </header>
          <textarea id="wn-input" value={input} onChange={e => setInput(e.target.value)} placeholder="e.g. One thousand two hundred and thirty-four point five six" spellCheck={false} />
          <div className={styles.tcStatus}>
            <span>Understands negatives, decimals (“point”), hyphens and “and”</span>
          </div>
        </section>

        <div className={styles.tcDivider} aria-hidden="true">
          <span>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </span>
        </div>

        <section className={styles.tcPane} data-out="true">
          <header className={styles.tcHead}>
            <label htmlFor="wn-output">With digits</label>
            <div className={styles.tcActions}>
              <button type="button" onClick={download} disabled={!output}>
                Download
              </button>
              <button type="button" className={styles.tcPrimary} onClick={copy} disabled={!output}>
                {copied ? "Copied ✓" : "Copy"}
              </button>
            </div>
          </header>
          <textarea id="wn-output" value={output} readOnly placeholder="Numbers written as digits appear here as you type" spellCheck={false} />
          <div className={styles.tcStatus}>
            <span>
              <b>{found}</b> {found === 1 ? "number" : "numbers"}
            </span>
          </div>
        </section>
      </div>
    </div>
  );
};

export default WordsToNumbers;
