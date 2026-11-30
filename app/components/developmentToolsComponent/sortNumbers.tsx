"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

type Order = "asc" | "desc" | "shuffle";
type Join = "newline" | "comma" | "space" | "semicolon";
type View = "chips" | "list";

const SAMPLE = "Scores: 42, 7, -3, 3.14, 1,250, 7, 99 and 0.5.\nOrder #1008 shipped 12 items for 249.99 on 2024-05-01.";
const JOINERS: Record<Join, string> = { newline: "\n", comma: ", ", space: " ", semicolon: "; " };

const extractNumbers = (text: string, decimals: boolean, negatives: boolean, thousands: boolean): number[] => {
  const sign = negatives ? "(?:(?<![\\w.])-)?" : "";
  const fraction = decimals ? "(?:\\.\\d+)?" : "";
  const body = thousands ? `\\d{1,3}(?:,\\d{3})+${fraction}|\\d+${fraction}` : `\\d+${fraction}`;
  const matches = text.match(new RegExp(`${sign}(?:${body})`, "g")) ?? [];
  return matches.map(m => Number(m.replace(/,/g, ""))).filter(n => Number.isFinite(n));
};

const shuffle = <T,>(items: T[]): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

const fmt = (n: number) => (Number.isInteger(n) ? n.toLocaleString("en-US") : n.toLocaleString("en-US", { maximumFractionDigits: 6 }));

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

const SortNumbers = () => {
  const [input, setInput] = useState("");
  const [order, setOrder] = useState<Order>("asc");
  const [unique, setUnique] = useState(true);
  const [decimals, setDecimals] = useState(true);
  const [negatives, setNegatives] = useState(true);
  const [thousands, setThousands] = useState(true);
  const [join, setJoin] = useState<Join>("newline");
  const [view, setView] = useState<View>("chips");
  const [nonce, setNonce] = useState(0);
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const found = useMemo(() => extractNumbers(input, decimals, negatives, thousands), [input, decimals, negatives, thousands]);

  const sorted = useMemo(() => {
    const list = unique ? Array.from(new Set(found)) : [...found];
    if (order === "shuffle") return shuffle(list);
    return list.sort((a, b) => (order === "asc" ? a - b : b - a));
    // nonce re-runs the shuffle
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [found, unique, order, nonce]);

  const stats = useMemo(() => {
    if (!sorted.length) return null;
    const asc = [...sorted].sort((a, b) => a - b);
    const sum = asc.reduce((s, n) => s + n, 0);
    const mid = Math.floor(asc.length / 2);
    const median = asc.length % 2 ? asc[mid] : (asc[mid - 1] + asc[mid]) / 2;
    return { min: asc[0], max: asc[asc.length - 1], sum, avg: sum / asc.length, median };
  }, [sorted]);

  const text = sorted.map(n => String(n)).join(JOINERS[join]);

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
    a.download = "sorted-numbers.txt";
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
    setOrder("asc");
    setUnique(true);
    setDecimals(true);
    setNegatives(true);
    setThousands(true);
    setJoin("newline");
    setView("chips");
  };

  const removed = found.length - sorted.length;

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Order">
          <Seg
            label="Order"
            value={order}
            onChange={v => {
              setOrder(v);
              if (v === "shuffle") setNonce(n => n + 1);
            }}
            options={[
              { value: "asc", label: "Low → High" },
              { value: "desc", label: "High → Low" },
              { value: "shuffle", label: "Shuffle" },
            ]}
          />
        </Block>

        <Block title="Pick up" hint="what counts as a number">
          <Switch label="Decimals (3.14)" checked={decimals} onChange={setDecimals} />
          <Switch label="Negatives (-3)" checked={negatives} onChange={setNegatives} />
          <Switch label="Thousands (1,250)" checked={thousands} onChange={setThousands} />
        </Block>

        <Block title="Clean up">
          <Switch label="Remove duplicates" checked={unique} onChange={setUnique} />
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
          {order === "shuffle" ? (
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
          <label htmlFor="sn-input">Text with numbers</label>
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
        <textarea id="sn-input" className={styles.stIn} value={input} onChange={e => setInput(e.target.value)} placeholder="Paste anything — numbers are picked out of the text and sorted as you type" spellCheck={false} />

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
        <div className={`${styles.stChips} ${styles.scrollbar}`} data-list={view === "list"}>
          {sorted.map((n, i) => (
            <button key={`${n}-${i}`} type="button" title="Click to copy" onClick={() => copy(String(n), `n${i}`)}>
              {view === "list" && <em>{i + 1}</em>}
              {copied === `n${i}` ? "Copied ✓" : fmt(n)}
            </button>
          ))}
          {!sorted.length && <p className={styles.jgNote}>{input.trim() ? "No numbers found in this text." : "Sorted numbers show up here."}</p>}
        </div>

        {stats && (
          <div className={styles.rgStats} style={{ padding: "10px 24px 12px" }}>
            <dl>
              <div>
                <dt>Smallest</dt>
                <dd>{fmt(stats.min)}</dd>
              </div>
              <div>
                <dt>Largest</dt>
                <dd>{fmt(stats.max)}</dd>
              </div>
              <div>
                <dt>Sum</dt>
                <dd>{fmt(stats.sum)}</dd>
              </div>
              <div>
                <dt>Average</dt>
                <dd>{fmt(stats.avg)}</dd>
              </div>
              <div>
                <dt>Median</dt>
                <dd>{fmt(stats.median)}</dd>
              </div>
            </dl>
          </div>
        )}

        <div className={styles.tcStatus}>
          <span>
            <b>{sorted.length}</b> {sorted.length === 1 ? "number" : "numbers"}
          </span>
          {removed > 0 && (
            <span>
              <b>{removed}</b> duplicate{removed === 1 ? "" : "s"} removed
            </span>
          )}
        </div>
      </section>
    </div>
  );
};

export default SortNumbers;
