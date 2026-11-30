"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

type Order = "asc" | "desc";
type Mode = "alphabetic" | "length" | "numeric" | "shuffle";
type Unit = "words" | "lines";
type Join = "newline" | "comma" | "space" | "semicolon";
type View = "chips" | "list";

const SAMPLE = "The quick brown fox jumps over the lazy dog.\nPack my box with five dozen liquor jugs, then the fox naps.";
const JOINERS: Record<Join, string> = { newline: "\n", comma: ", ", space: " ", semicolon: "; " };

const tokenize = (text: string, unit: Unit, keepPunctuation: boolean): string[] => {
  if (unit === "lines") return text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  return keepPunctuation ? text.match(/\S+/g) ?? [] : text.match(/[\p{L}\p{N}_'’-]+/gu) ?? [];
};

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

const SortWords = () => {
  const [input, setInput] = useState("");
  const [unit, setUnit] = useState<Unit>("words");
  const [mode, setMode] = useState<Mode>("alphabetic");
  const [order, setOrder] = useState<Order>("asc");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [unique, setUnique] = useState(true);
  const [keepPunctuation, setKeepPunctuation] = useState(false);
  const [join, setJoin] = useState<Join>("newline");
  const [view, setView] = useState<View>("chips");
  const [nonce, setNonce] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const tokens = useMemo(() => tokenize(input, unit, keepPunctuation), [input, unit, keepPunctuation]);

  const rows = useMemo(() => {
    const key = (w: string) => (caseSensitive ? w : w.toLowerCase());
    // keep the first spelling of each word, and count how often it appears
    const map = new Map<string, { raw: string; n: number }>();
    const all: Array<{ raw: string; n: number }> = [];
    for (const w of tokens) {
      const k = key(w);
      const hit = map.get(k);
      if (hit) hit.n += 1;
      else {
        const rec = { raw: w, n: 1 };
        map.set(k, rec);
        all.push(rec);
      }
    }
    let list = unique ? all : tokens.map(w => ({ raw: w, n: 1 }));
    if (mode === "shuffle") return shuffle(list);
    const dir = order === "asc" ? 1 : -1;
    list = [...list].sort((a, b) => {
      if (mode === "length") return (a.raw.length - b.raw.length || key(a.raw).localeCompare(key(b.raw))) * dir;
      if (mode === "numeric") {
        const an = parseFloat(a.raw);
        const bn = parseFloat(b.raw);
        if (Number.isNaN(an) && Number.isNaN(bn)) return key(a.raw).localeCompare(key(b.raw)) * dir;
        if (Number.isNaN(an)) return 1;
        if (Number.isNaN(bn)) return -1;
        return (an - bn) * dir;
      }
      return key(a.raw).localeCompare(key(b.raw), undefined, { numeric: true }) * dir;
    });
    return list;
    // nonce re-runs the shuffle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tokens, unique, caseSensitive, mode, order, nonce]);

  const text = rows.map(r => r.raw).join(JOINERS[join]);
  const removed = tokens.length - rows.length;

  const copy = async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  const paste = async () => {
    try {
      setInput(await navigator.clipboard.readText());
    } catch {
      /* permission denied: the keyboard still works */
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "sorted-words.txt";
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

  const reset = () => {
    setUnit("words");
    setMode("alphabetic");
    setOrder("asc");
    setCaseSensitive(false);
    setUnique(true);
    setKeepPunctuation(false);
    setJoin("newline");
    setView("chips");
  };

  const noun = unit === "lines" ? "line" : "word";

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Sort">
          <Seg
            label="Sort what"
            value={unit}
            onChange={setUnit}
            options={[
              { value: "words", label: "Words" },
              { value: "lines", label: "Whole lines" },
            ]}
          />
        </Block>

        <Block title="Sort by">
          <div className={styles.rgChips}>
            {(
              [
                ["alphabetic", "A → Z"],
                ["length", "Length"],
                ["numeric", "Number value"],
                ["shuffle", "Shuffle"],
              ] as Array<[Mode, string]>
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                aria-pressed={mode === value}
                onClick={() => {
                  setMode(value);
                  if (value === "shuffle") setNonce(n => n + 1);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          {mode !== "shuffle" && (
            <Seg
              label="Direction"
              value={order}
              onChange={setOrder}
              options={[
                { value: "asc", label: mode === "alphabetic" ? "A → Z" : "Smallest first" },
                { value: "desc", label: mode === "alphabetic" ? "Z → A" : "Largest first" },
              ]}
            />
          )}
        </Block>

        <Block title="Clean up">
          <Switch label="Remove duplicates" checked={unique} onChange={setUnique} />
          <Switch label="Treat Apple and apple differently" checked={caseSensitive} onChange={setCaseSensitive} />
          {unit === "words" && <Switch label="Keep punctuation (word,)" checked={keepPunctuation} onChange={setKeepPunctuation} />}
        </Block>

        <Block title="Join result with">
          <Seg
            label="Join"
            value={join}
            onChange={setJoin}
            options={[
              { value: "newline", label: "Lines" },
              { value: "comma", label: "Comma" },
              { value: "space", label: "Space" },
              { value: "semicolon", label: ";" },
            ]}
          />
        </Block>

        <div className={styles.ccFoot}>
          {mode === "shuffle" ? (
            <button type="button" className={styles.lrShuffle} onClick={() => setNonce(n => n + 1)}>
              Shuffle again
            </button>
          ) : (
            <button type="button" className={styles.lrShuffle} onClick={() => setInput(SAMPLE)}>
              Try a sample
            </button>
          )}
          <button type="button" className={styles.lrReset} onClick={reset}>
            Reset
          </button>
        </div>
      </aside>

      <section className={styles.tcPane}>
        <header className={styles.tcHead}>
          <label htmlFor="sw-input">Your text</label>
          <div className={styles.tcActions}>
            <input type="file" accept=".txt,text/plain" ref={fileRef} onChange={onFile} hidden />
            <button type="button" onClick={() => fileRef.current?.click()}>
              Upload
            </button>
            <button type="button" onClick={paste}>
              Paste
            </button>
            <button type="button" onClick={() => setInput("")} disabled={!input}>
              Clear
            </button>
          </div>
        </header>
        <textarea id="sw-input" className={styles.stIn} value={input} onChange={e => setInput(e.target.value)} placeholder="Paste or type words — they are sorted as you type" spellCheck={false} />

        <header className={`${styles.tcHead} ${styles.stHead}`} data-out="true">
          <label>Sorted</label>
          <div className={styles.tcActions}>
            <div className={styles.cxSegment} role="group" aria-label="View">
              <button type="button" aria-pressed={view === "chips"} onClick={() => setView("chips")}>
                Chips
              </button>
              <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>
                List
              </button>
            </div>
            <button type="button" onClick={download} disabled={!text}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={() => copy(text, "all")} disabled={!text}>
              {copied === "all" ? "Copied ✓" : "Copy all"}
            </button>
          </div>
        </header>
        <div className={`${styles.stChips} ${styles.scrollbar}`} data-list={view === "list"} style={{ height: 214 }}>
          {rows.map((r, i) => (
            <button key={`${r.raw}-${i}`} type="button" title="Click to copy" onClick={() => copy(r.raw, `w${i}`)}>
              {view === "list" && <em>{i + 1}</em>}
              {copied === `w${i}` ? "Copied ✓" : r.raw}
              {unique && r.n > 1 && <sup>×{r.n}</sup>}
            </button>
          ))}
          {!rows.length && <p className={styles.jgNote}>{input.trim() ? `No ${noun}s found.` : `Sorted ${noun}s show up here.`}</p>}
        </div>

        <div className={styles.tcStatus}>
          <span>
            <b>{rows.length}</b> {rows.length === 1 ? noun : `${noun}s`}
          </span>
          {removed > 0 && (
            <span>
              <b>{removed}</b> duplicate{removed === 1 ? "" : "s"} merged
            </span>
          )}
          {unique && rows.some(r => r.n > 1) && <span>×N shows how often a word appeared</span>}
        </div>
      </section>
    </div>
  );
};

export default SortWords;
