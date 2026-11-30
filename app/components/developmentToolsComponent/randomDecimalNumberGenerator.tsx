"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

type Separator = "newline" | "comma" | "space" | "tab";
type Notation = "standard" | "scientific" | "engineering";
type Wrap = "none" | "json" | "quoted";
type Dist = "uniform" | "normal";

const MAX_COUNT = 10000;
const MAX_PLACES = 15;
const COUNT_PRESETS = [5, 10, 50, 100, 1000];
const BINS = 18;

const formatNumber = (n: number, notation: Notation, places: number): string => {
  if (notation === "scientific") return n.toExponential(places);
  if (notation === "engineering") {
    if (n === 0) return `${(0).toFixed(places)}e0`;
    const exp = Math.floor(Math.log10(Math.abs(n)));
    const eng = Math.floor(exp / 3) * 3;
    return `${(n / Math.pow(10, eng)).toFixed(places)}e${eng}`;
  }
  return n.toFixed(places);
};

// Box–Muller: a bell curve centred in the range, clamped to it
const normal = (min: number, max: number) => {
  const u = 1 - Math.random();
  const v = Math.random();
  const z = Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  return Math.min(max, Math.max(min, (min + max) / 2 + (z * (max - min)) / 6));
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

const Stepper = ({ id, value, min, max, onChange, label }: { id: string; value: number; min: number; max: number; onChange: (n: number) => void; label: string }) => (
  <div className={styles.lrAmount}>
    <button type="button" onClick={() => onChange(Math.max(min, value - 1))} disabled={value <= min} aria-label={`Decrease ${label}`}>
      −
    </button>
    <input
      id={id}
      type="text"
      inputMode="numeric"
      aria-label={label}
      value={value}
      onChange={e => {
        const d = e.target.value.replace(/\D/g, "");
        if (d) onChange(Math.min(max, Math.max(min, Number(d))));
      }}
    />
    <button type="button" onClick={() => onChange(Math.min(max, value + 1))} disabled={value >= max} aria-label={`Increase ${label}`}>
      +
    </button>
  </div>
);

const RandomDecimalNumberGenerator = () => {
  const [minStr, setMinStr] = useState("0");
  const [maxStr, setMaxStr] = useState("100");
  const [count, setCount] = useState(10);
  const [places, setPlaces] = useState(2);
  const [dist, setDist] = useState<Dist>("uniform");
  const [notation, setNotation] = useState<Notation>("standard");
  const [separator, setSeparator] = useState<Separator>("newline");
  const [wrap, setWrap] = useState<Wrap>("none");
  const [unique, setUnique] = useState(false);
  const [sorted, setSorted] = useState(false);
  const [negatives, setNegatives] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [numbers, setNumbers] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Random, so generated after mount and whenever a setting that changes the numbers changes.
  useEffect(() => {
    const min = Number(minStr);
    const max = Number(maxStr);
    if (minStr.trim() === "" || maxStr.trim() === "" || Number.isNaN(min) || Number.isNaN(max)) {
      setError("Enter a minimum and a maximum.");
      setNumbers([]);
      return;
    }
    if (min >= max) {
      setError("The minimum must be less than the maximum.");
      setNumbers([]);
      return;
    }
    const make = () => {
      const raw = dist === "normal" ? normal(min, max) : Math.random() * (max - min) + min;
      return Number((negatives && Math.random() < 0.5 ? -raw : raw).toFixed(places));
    };
    const out: number[] = [];
    if (unique) {
      const seen = new Set<number>();
      let tries = 0;
      while (out.length < count && tries < count * 200) {
        const n = make();
        if (!seen.has(n)) {
          seen.add(n);
          out.push(n);
        }
        tries++;
      }
      if (out.length < count) {
        setError(`Only ${out.length} unique values fit this range at ${places} decimal places. Widen the range, add decimals or allow repeats.`);
      } else setError("");
    } else {
      for (let i = 0; i < count; i++) out.push(make());
      setError("");
    }
    setNumbers(out);
  }, [minStr, maxStr, count, places, dist, negatives, unique, nonce]);

  const ordered = useMemo(() => (sorted ? [...numbers].sort((a, b) => a - b) : numbers), [numbers, sorted]);

  const output = useMemo(() => {
    const items = ordered.map(n => formatNumber(n, notation, places));
    if (wrap === "json") {
      return separator === "newline" ? `[\n  ${items.join(",\n  ")}\n]` : `[${items.join(", ")}]`;
    }
    const parts = wrap === "quoted" ? items.map(i => `"${i}"`) : items;
    return parts.join({ newline: "\n", comma: ", ", space: " ", tab: "\t" }[separator]);
  }, [ordered, notation, places, wrap, separator]);

  const stats = useMemo(() => {
    if (!numbers.length) return null;
    const sortedAll = [...numbers].sort((a, b) => a - b);
    const sum = numbers.reduce((s, n) => s + n, 0);
    const mean = sum / numbers.length;
    const mid = Math.floor(sortedAll.length / 2);
    const median = sortedAll.length % 2 ? sortedAll[mid] : (sortedAll[mid - 1] + sortedAll[mid]) / 2;
    const sd = Math.sqrt(numbers.reduce((s, n) => s + (n - mean) ** 2, 0) / numbers.length);
    const lo = sortedAll[0];
    const hi = sortedAll[sortedAll.length - 1];
    const bins = Array(BINS).fill(0) as number[];
    numbers.forEach(n => {
      bins[hi === lo ? 0 : Math.min(BINS - 1, Math.floor(((n - lo) / (hi - lo)) * BINS))]++;
    });
    return { lo, hi, mean, median, sum, sd, bins, peak: Math.max(...bins) };
  }, [numbers]);

  const fmt = (n: number) => (Math.abs(n) >= 1e9 || (n !== 0 && Math.abs(n) < 1e-4) ? n.toExponential(3) : Number(n.toFixed(Math.min(places + 2, 6))).toLocaleString(undefined, { maximumFractionDigits: 6 }));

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

  const download = () => {
    const url = URL.createObjectURL(new Blob([output], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = wrap === "json" ? "random-decimals.json" : "random-decimals.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setMinStr("0");
    setMaxStr("100");
    setCount(10);
    setPlaces(2);
    setDist("uniform");
    setNotation("standard");
    setSeparator("newline");
    setWrap("none");
    setUnique(false);
    setSorted(false);
    setNegatives(false);
    setNonce(n => n + 1);
  };

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Range">
          <div className={styles.rgTwo}>
            <label className={styles.rgLabeled}>
              <span>Minimum</span>
              <input className={styles.ocField} inputMode="decimal" value={minStr} spellCheck={false} onChange={e => setMinStr(e.target.value)} />
            </label>
            <label className={styles.rgLabeled}>
              <span>Maximum</span>
              <input className={styles.ocField} inputMode="decimal" value={maxStr} spellCheck={false} onChange={e => setMaxStr(e.target.value)} />
            </label>
          </div>
        </Block>

        <Block title="How many" hint={`max ${MAX_COUNT.toLocaleString()}`}>
          <Stepper id="dec-count" value={count} min={1} max={MAX_COUNT} onChange={setCount} label="How many numbers" />
          <div className={styles.lrPresets}>
            {COUNT_PRESETS.map(n => (
              <button key={n} type="button" aria-pressed={count === n} onClick={() => setCount(n)}>
                {n.toLocaleString()}
              </button>
            ))}
          </div>
        </Block>

        <Block title="Decimal places" hint={`${places}`}>
          <input className={styles.lrRange} type="range" min={0} max={MAX_PLACES} value={places} aria-label="Decimal places" onChange={e => setPlaces(Number(e.target.value))} />
        </Block>

        <Block title="Distribution" hint={dist === "normal" ? "clusters around the middle" : "evenly spread"}>
          <Seg
            label="Distribution"
            value={dist}
            onChange={setDist}
            options={[
              { value: "uniform", label: "Uniform" },
              { value: "normal", label: "Bell curve" },
            ]}
          />
        </Block>

        <Block title="Format">
          <Seg
            label="Notation"
            value={notation}
            onChange={setNotation}
            options={[
              { value: "standard", label: "1.23" },
              { value: "scientific", label: "1.2e+2" },
              { value: "engineering", label: "123e0" },
            ]}
          />
          <Seg
            label="Separator"
            value={separator}
            onChange={setSeparator}
            options={[
              { value: "newline", label: "Lines" },
              { value: "comma", label: "Comma" },
              { value: "space", label: "Space" },
              { value: "tab", label: "Tab" },
            ]}
          />
          <Seg
            label="Wrap"
            value={wrap}
            onChange={setWrap}
            options={[
              { value: "none", label: "Plain" },
              { value: "json", label: "JSON array" },
              { value: "quoted", label: "Quoted" },
            ]}
          />
        </Block>

        <Block title="Rules">
          <div className={styles.ccTwo}>
            <Switch label="Unique" checked={unique} onChange={setUnique} />
            <Switch label="Sorted" checked={sorted} onChange={setSorted} />
          </div>
          <Switch label="Allow negatives" checked={negatives} onChange={setNegatives} />
        </Block>

        <div className={styles.ccFoot}>
          <button type="button" className={styles.lrShuffle} onClick={() => setNonce(n => n + 1)}>
            Generate again
          </button>
          <button type="button" className={styles.lrReset} onClick={reset}>
            Reset
          </button>
        </div>
      </aside>

      <section className={styles.tcPane} data-out="true">
        <header className={styles.tcHead}>
          <label>Decimal numbers</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={download} disabled={!output}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={copy} disabled={!output}>
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>
        </header>
        <div className={`${styles.lrText} ${styles.lrCode} ${styles.rgOut} ${styles.scrollbar}`}>
          <pre>{output}</pre>
        </div>

        {stats && (
          <div className={styles.rgStats}>
            <div className={styles.rgHist} aria-hidden="true">
              {stats.bins.map((b, i) => (
                <i key={i} style={{ height: `${Math.max(6, (b / stats.peak) * 100)}%` }} />
              ))}
            </div>
            <dl>
              <div>
                <dt>Min</dt>
                <dd>{fmt(stats.lo)}</dd>
              </div>
              <div>
                <dt>Max</dt>
                <dd>{fmt(stats.hi)}</dd>
              </div>
              <div>
                <dt>Mean</dt>
                <dd>{fmt(stats.mean)}</dd>
              </div>
              <div>
                <dt>Median</dt>
                <dd>{fmt(stats.median)}</dd>
              </div>
              <div>
                <dt>Sum</dt>
                <dd>{fmt(stats.sum)}</dd>
              </div>
              <div>
                <dt>Std dev</dt>
                <dd>{fmt(stats.sd)}</dd>
              </div>
            </dl>
          </div>
        )}

        <div className={styles.tcStatus}>
          <span>
            <b>{numbers.length.toLocaleString()}</b> {numbers.length === 1 ? "number" : "numbers"}
          </span>
          <span>
            <b>{places}</b> decimal {places === 1 ? "place" : "places"}
          </span>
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

export default RandomDecimalNumberGenerator;
