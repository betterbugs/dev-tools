"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

type Style = "text" | "words" | "lines" | "letters" | "mirror" | "flip" | "upside";

const SAMPLE = "Hello world, this is BetterBugs.\nReverse me in seven different ways!";

const reverseChars = (s: string) => Array.from(s).reverse().join("");
const swapCase = (s: string) => s.replace(/[a-zA-Z]/g, ch => (ch === ch.toLowerCase() ? ch.toUpperCase() : ch.toLowerCase()));

const upsideDownMap: Record<string, string> = {
  a: "ɐ", b: "q", c: "ɔ", d: "p", e: "ǝ", f: "ɟ", g: "ɓ", h: "ɥ", i: "ᴉ", j: "ɾ", k: "ʞ", l: "ʃ", m: "ɯ", n: "u", o: "o", p: "d", q: "b", r: "ɹ", s: "s", t: "ʇ", u: "n", v: "ʌ", w: "ʍ", x: "x", y: "ʎ", z: "z",
  A: "∀", B: "ᗺ", C: "Ɔ", D: "◖", E: "Ǝ", F: "Ⅎ", G: "פ", H: "H", I: "I", J: "ſ", K: "ʞ", L: "˥", M: "W", N: "N", O: "O", P: "Ԁ", Q: "Ό", R: "ᴚ", S: "S", T: "⊥", U: "∩", V: "Λ", W: "M", X: "X", Y: "⅄", Z: "Z",
  0: "0", 1: "Ɩ", 2: "ᄅ", 3: "Ɛ", 4: "ㄣ", 5: "ϛ", 6: "9", 7: "ㄥ", 8: "8", 9: "6",
  ".": "˙", ",": "'", '"': ",", "'": ",", "?": "¿", "!": "¡", "[": "]", "]": "[", "(": ")", ")": "(", "{": "}", "}": "{",
};

const mirrorMap: Record<string, string> = {
  a: "ɒ", b: "d", c: "ɔ", d: "b", e: "ɘ", f: "ɟ", g: "ƃ", h: "ɥ", i: "ᴉ", j: "ɾ", k: "ʞ", l: "l", m: "ɯ", n: "u", o: "o", p: "q", q: "p", r: "ɿ", s: "s", t: "ʇ", u: "n", v: "ʌ", w: "ʍ", x: "x", y: "ʎ", z: "z",
  A: "A", B: "ᙠ", C: "Ɔ", D: "ᗡ", E: "Ǝ", F: "Ⅎ", G: "Ꭾ", H: "H", I: "I", J: "Ⴑ", K: "⋊", L: "⅃", M: "M", N: "N", O: "O", P: "Ԁ", Q: "Ọ", R: "Я", S: "S", T: "T", U: "U", V: "V", W: "W", X: "X", Y: "Y", Z: "Z",
};

const STYLES: Array<{ value: Style; label: string; hint: string; run: (t: string) => string }> = [
  { value: "text", label: "Reverse text", hint: "every character, back to front", run: reverseChars },
  { value: "words", label: "Reverse word order", hint: "last word first", run: t => t.split(/\r?\n/).map(l => l.split(/(\s+)/).reverse().join("")).join("\n") },
  { value: "lines", label: "Reverse lines", hint: "last line first", run: t => t.split(/\r?\n/).reverse().join("\n") },
  { value: "letters", label: "Flip each word", hint: "letters reversed inside every word", run: t => t.split(/(\s+)/).map(p => (/^\s+$/.test(p) ? p : reverseChars(p))).join("") },
  { value: "mirror", label: "Mirror", hint: "like a reflection in a mirror", run: t => Array.from(t).map(c => mirrorMap[c] ?? c).join("") },
  { value: "upside", label: "Upside down", hint: "turn the text over", run: t => Array.from(t).reverse().map(c => upsideDownMap[c] ?? c).join("") },
  { value: "flip", label: "Swap case", hint: "Upper ↔ lower", run: swapCase },
];

const counts = (text: string) => ({
  chars: text.length,
  words: (text.trim().match(/\S+/g) || []).length,
  sentences: (text.match(/[^.!?]+[.!?]+/g) || (text.trim() ? [text] : [])).length,
  paragraphs: text.split(/\n{2,}/).filter(p => p.trim()).length,
});

const ReverseTextGenerator = () => {
  const [input, setInput] = useState("");
  const [style, setStyle] = useState<Style>("text");
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const current = STYLES.find(s => s.value === style)!;
  const output = useMemo(() => current.run(input), [current, input]);
  const c = counts(input);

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
    a.download = "reversed.txt";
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
        <div className={styles.rgChips} role="group" aria-label="Style">
          {STYLES.map(s => (
            <button key={s.value} type="button" aria-pressed={style === s.value} onClick={() => setStyle(s.value)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className={`${styles.tcTool} ${styles.stSplit}`}>
        <section className={styles.tcPane}>
          <header className={styles.tcHead}>
            <label htmlFor="rt-input">Your text</label>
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
          <textarea id="rt-input" value={input} onChange={e => setInput(e.target.value)} placeholder="Type or paste your text here…" spellCheck={false} />
          <div className={styles.tcStatus}>
            <span>
              <b>{c.words}</b> {c.words === 1 ? "word" : "words"}
            </span>
            <span>
              <b>{c.chars}</b> chars
            </span>
            <span>
              <b>{c.sentences}</b> {c.sentences === 1 ? "sentence" : "sentences"}
            </span>
            <span>
              <b>{c.paragraphs}</b> {c.paragraphs === 1 ? "paragraph" : "paragraphs"}
            </span>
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
            <label htmlFor="rt-output">{current.label}</label>
            <div className={styles.tcActions}>
              <button type="button" onClick={download} disabled={!output}>
                Download
              </button>
              <button type="button" className={styles.tcPrimary} onClick={copy} disabled={!output}>
                {copied ? "Copied ✓" : "Copy"}
              </button>
            </div>
          </header>
          <textarea id="rt-output" value={output} readOnly placeholder="The result appears here as you type" spellCheck={false} />
          <div className={styles.tcStatus}>
            <span>{current.hint}</span>
          </div>
        </section>
      </div>
    </div>
  );
};

export default ReverseTextGenerator;
