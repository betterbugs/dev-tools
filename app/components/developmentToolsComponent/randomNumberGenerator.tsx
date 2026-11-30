"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

type Kind = "integer" | "decimal" | "percentage" | "currency";
type Parity = "any" | "even" | "odd";
type Separator = "newline" | "comma" | "space" | "tab";
type Wrap = "none" | "json";

const MAX_COUNT = 10000;
const COUNT_PRESETS = [5, 10, 50, 100, 1000];
const BINS = 18;
const ENUMERATE_LIMIT = 200_000;
const CURRENCIES = ["USD", "EUR", "GBP", "INR", "JPY"];

// secure randomness
const randFloat = () => {
  const buf = new Uint32Array(2);
  crypto.getRandomValues(buf);
  return (buf[0] * 2 ** 21 + (buf[1] >>> 11)) / 2 ** 53;
};
const randInt = (n: number) => Math.floor(randFloat() * n);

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

const RandomNumberGenerator = () => {
  const [kind, setKind] = useState<Kind>("integer");
  const [minStr, setMinStr] = useState("1");
  const [maxStr, setMaxStr] = useState("100");
  const [count, setCount] = useState(10);
  const [places, setPlaces] = useState(2);
  const [parity, setParity] = useState<Parity>("any");
  const [stepStr, setStepStr] = useState("1");
  const [currency, setCurrency] = useState("USD");
  const [unique, setUnique] = useState(false);
  const [sorted, setSorted] = useState(false);
  const [grouping, setGrouping] = useState(false);
  const [separator, setSeparator] = useState<Separator>("newline");
  const [wrap, setWrap] = useState<Wrap>("none");
  const [nonce, setNonce] = useState(0);
  const [numbers, setNumbers] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const chooseKind = (next: Kind) => {
    setKind(next);
    if (next === "percentage") {
      setMinStr("0");
      setMaxStr("100");
    } else if (next === "integer" && (minStr === "0" && maxStr === "100")) {
      setMinStr("1");
    }
  };

  // Random, so generated after mount and whenever a setting that changes the numbers changes.
  useEffect(() => {
    const min = Number(minStr);
    const max = Number(maxStr);
    const step = Math.max(1, Math.floor(Number(stepStr) || 1));
    if (minStr.trim() === "" || maxStr.trim() === "" || Number.isNaN(min) || Number.isNaN(max)) {
      setError("Enter a minimum and a maximum.");
      setNumbers([]);
      return;
    }
    if (min > max || (kind !== "integer" && min === max)) {
      setError("The minimum must be less than the maximum.");
      setNumbers([]);
      return;
    }

    const out: number[] = [];
    let message = "";

    if (kind === "integer") {
      const lo = Math.ceil(min);
      const hi = Math.floor(max);
      const ok = (v: number) => v % step === 0 && (parity === "any" || (parity === "even" ? v % 2 === 0 : Math.abs(v % 2) === 1));
      if (hi - lo + 1 <= ENUMERATE_LIMIT) {
        const pool: number[] = [];
        for (let v = lo; v <= hi; v++) if (ok(v)) pool.push(v);
        if (!pool.length) message = "No whole number fits those rules in this range.";
        else if (unique) {
          const take = Math.min(count, pool.length);
          for (let i = 0; i < take; i++) {
            const j = i + randInt(pool.length - i);
            [pool[i], pool[j]] = [pool[j], pool[i]];
            out.push(pool[i]);
          }
          if (take < count) message = `Only ${take} different numbers fit this range and these rules.`;
        } else for (let i = 0; i < count; i++) out.push(pool[randInt(pool.length)]);
      } else {
        const seen = new Set<number>();
        let tries = 0;
        while (out.length < count && tries < count * 200) {
          tries++;
          const v = lo + randInt(hi - lo + 1);
          if (!ok(v) || (unique && seen.has(v))) continue;
          seen.add(v);
          out.push(v);
        }
        if (out.length < count) message = "Couldn't find enough numbers with those rules. Widen the range.";
      }
    } else {
      const digits = kind === "currency" ? (currency === "JPY" ? 0 : 2) : places;
      const seen = new Set<number>();
      let tries = 0;
      while (out.length < count && tries < count * 200 + 200) {
        tries++;
        const v = Number((randFloat() * (max - min) + min).toFixed(digits));
        if (unique && seen.has(v)) continue;
        seen.add(v);
        out.push(v);
      }
      if (out.length < count) message = `Only ${out.length} different values fit this range at ${digits} decimal places.`;
    }

    setError(message);
    setNumbers(out);
  }, [kind, minStr, maxStr, count, places, parity, stepStr, currency, unique, nonce]);

  const ordered = useMemo(() => (sorted ? [...numbers].sort((a, b) => a - b) : numbers), [numbers, sorted]);

  const fmt = useMemo(() => {
    const group = grouping ? undefined : false;
    return (n: number) => {
      if (kind === "currency") return new Intl.NumberFormat("en-US", { style: "currency", currency, useGrouping: grouping }).format(n);
      if (kind === "percentage") return `${n.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places, useGrouping: grouping })}%`;
      if (kind === "decimal") return n.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places, useGrouping: group });
      return n.toLocaleString("en-US", { useGrouping: grouping });
    };
  }, [kind, currency, places, grouping]);

  const output = useMemo(() => {
    const items = ordered.map(fmt);
    if (wrap === "json") return separator === "newline" ? `[\n  ${ordered.join(",\n  ")}\n]` : `[${ordered.join(", ")}]`;
    return items.join({ newline: "\n", comma: ", ", space: " ", tab: "\t" }[separator]);
  }, [ordered, fmt, wrap, separator]);

  const stats = useMemo(() => {
    if (!numbers.length) return null;
    const all = [...numbers].sort((a, b) => a - b);
    const sum = numbers.reduce((s, n) => s + n, 0);
    const mean = sum / numbers.length;
    const mid = Math.floor(all.length / 2);
    const median = all.length % 2 ? all[mid] : (all[mid - 1] + all[mid]) / 2;
    const lo = all[0];
    const hi = all[all.length - 1];
    const bins = Array(BINS).fill(0) as number[];
    numbers.forEach(n => {
      bins[hi === lo ? 0 : Math.min(BINS - 1, Math.floor(((n - lo) / (hi - lo)) * BINS))]++;
    });
    return { lo, hi, mean, median, sum, bins, peak: Math.max(...bins) };
  }, [numbers]);

  const show = (n: number) => (Math.abs(n) >= 1e9 ? n.toExponential(3) : Number(n.toFixed(4)).toLocaleString("en-US", { maximumFractionDigits: 4 }));

  const setCountSafe = (n: number) => !Number.isNaN(n) && setCount(Math.min(MAX_COUNT, Math.max(1, Math.round(n))));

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
    a.download = wrap === "json" ? "random-numbers.json" : "random-numbers.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setKind("integer");
    setMinStr("1");
    setMaxStr("100");
    setCount(10);
    setPlaces(2);
    setParity("any");
    setStepStr("1");
    setCurrency("USD");
    setUnique(false);
    setSorted(false);
    setGrouping(false);
    setSeparator("newline");
    setWrap("none");
    setNonce(n => n + 1);
  };

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Type of number">
          <Seg
            label="Number type"
            value={kind}
            onChange={chooseKind}
            options={[
              { value: "integer", label: "Whole" },
              { value: "decimal", label: "Decimal" },
              { value: "percentage", label: "%" },
              { value: "currency", label: "Money" },
            ]}
          />
        </Block>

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
          <div className={styles.lrAmount}>
            <button type="button" onClick={() => setCountSafe(count - 1)} disabled={count <= 1} aria-label="Fewer">
              −
            </button>
            <input
              type="text"
              inputMode="numeric"
              aria-label="How many numbers"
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
            {COUNT_PRESETS.map(n => (
              <button key={n} type="button" aria-pressed={count === n} onClick={() => setCountSafe(n)}>
                {n.toLocaleString()}
              </button>
            ))}
          </div>
        </Block>

        {kind === "integer" && (
          <Block title="Only" hint={parity === "any" && stepStr === "1" ? "no filter" : "filtered"}>
            <Seg
              label="Even or odd"
              value={parity}
              onChange={setParity}
              options={[
                { value: "any", label: "Any" },
                { value: "even", label: "Even" },
                { value: "odd", label: "Odd" },
              ]}
            />
            <label className={styles.rgLabeled}>
              <span>Multiples of</span>
              <input className={styles.ocField} inputMode="numeric" value={stepStr} onChange={e => setStepStr(e.target.value.replace(/\D/g, ""))} />
            </label>
          </Block>
        )}

        {(kind === "decimal" || kind === "percentage") && (
          <Block title="Decimal places" hint={`${places}`}>
            <input className={styles.lrRange} type="range" min={0} max={10} value={places} aria-label="Decimal places" onChange={e => setPlaces(Number(e.target.value))} />
          </Block>
        )}

        {kind === "currency" && (
          <Block title="Currency">
            <Seg label="Currency" value={currency} onChange={setCurrency} options={CURRENCIES.map(c => ({ value: c, label: c }))} />
          </Block>
        )}

        <Block title="Rules">
          <div className={styles.ccTwo}>
            <Switch label="No repeats" checked={unique} onChange={setUnique} />
            <Switch label="Sorted" checked={sorted} onChange={setSorted} />
          </div>
          <Switch label="Group thousands (1,000)" checked={grouping} onChange={setGrouping} />
        </Block>

        <Block title="Output">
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
            ]}
          />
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
          <label>Random numbers</label>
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
                <dd>{show(stats.lo)}</dd>
              </div>
              <div>
                <dt>Max</dt>
                <dd>{show(stats.hi)}</dd>
              </div>
              <div>
                <dt>Mean</dt>
                <dd>{show(stats.mean)}</dd>
              </div>
              <div>
                <dt>Median</dt>
                <dd>{show(stats.median)}</dd>
              </div>
              <div>
                <dt>Sum</dt>
                <dd>{show(stats.sum)}</dd>
              </div>
            </dl>
          </div>
        )}

        <div className={styles.tcStatus}>
          <span>
            <b>{numbers.length.toLocaleString()}</b> {numbers.length === 1 ? "number" : "numbers"}
          </span>
          <span className={styles.cxSaved} style={{ marginLeft: 0 }}>Secure randomness, made in your browser</span>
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

export default RandomNumberGenerator;
