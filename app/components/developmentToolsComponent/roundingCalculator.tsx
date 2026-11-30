"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

type Mode = "half-up" | "half-down" | "half-even" | "ceil" | "floor" | "truncate";

const SAMPLE = "Prices: 3.14159, 2.5, 1,249.995, -7.45, 0.125 and 99.5.\nTotal due: 1234.5678";

const MODES: Array<{ value: Mode; label: string; hint: string }> = [
  { value: "half-up", label: "Nearest", hint: "2.5 → 3 (halves go up)" },
  { value: "half-down", label: "Half down", hint: "2.5 → 2 (halves go down)" },
  { value: "half-even", label: "Banker's", hint: "2.5 → 2, 3.5 → 4 (halves go to even)" },
  { value: "ceil", label: "Round up", hint: "always toward +∞" },
  { value: "floor", label: "Round down", hint: "always toward −∞" },
  { value: "truncate", label: "Cut off", hint: "drop the extra digits" },
];

const parseNumbers = (text: string): number[] =>
  (text.match(/-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|-?\d+(?:\.\d+)?/g) ?? []).map(m => Number(m.replace(/,/g, ""))).filter(n => Number.isFinite(n));

const apply = (x: number, mode: Mode): number => {
  switch (mode) {
    case "ceil":
      return Math.ceil(x);
    case "floor":
      return Math.floor(x);
    case "truncate":
      return Math.trunc(x);
    case "half-down": {
      const f = Math.abs(x) % 1;
      return Math.abs(f - 0.5) < 1e-9 ? Math.trunc(x) : Math.round(x);
    }
    case "half-even": {
      const f = Math.abs(x) % 1;
      if (Math.abs(f - 0.5) < 1e-9) {
        const base = Math.trunc(x);
        return base % 2 === 0 ? base : base + Math.sign(x);
      }
      return Math.round(x);
    }
    default: {
      // half up, away from zero for negatives too (-2.5 → -3)
      return Math.sign(x) * Math.round(Math.abs(x) + 1e-12);
    }
  }
};

// shift the decimal point exactly (1249.995 → 124999.5, not 124999.49999…)
const shift = (n: number, by: number): number => {
  const s = String(n);
  return s.includes("e") ? n * 10 ** by : Number(`${s}e${by}`);
};

const roundNumber = (value: number, decimals: number, mode: Mode, step: number): number => {
  const out = step > 0 ? apply(value / step, mode) * step : shift(apply(shift(value, decimals), mode), -decimals);
  return Number(out.toFixed(10));
};

const fmt = (n: number, thousands: boolean) => (thousands ? n.toLocaleString("en-US", { maximumFractionDigits: 10 }) : String(n));

const Switch = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <button type="button" role="switch" aria-checked={checked} className={styles.cxSwitch} onClick={() => onChange(!checked)}>
    <i />
    {label}
  </button>
);

const Block = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
  <div className={styles.ccBlock}>
    <div className={styles.ccBlockHead}>
      <span className={styles.lrLabel}>{title}</span>
      {hint && <em>{hint}</em>}
    </div>
    {children}
  </div>
);

const RoundingCalculator = () => {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<Mode>("half-up");
  const [decimals, setDecimals] = useState(2);
  const [step, setStep] = useState("");
  const [thousands, setThousands] = useState(false);
  const [unique, setUnique] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const stepValue = Number(step) > 0 ? Number(step) : 0;

  const pairs = useMemo(() => {
    const all = parseNumbers(input).map(n => ({ from: n, to: roundNumber(n, decimals, mode, stepValue) }));
    if (!unique) return all;
    const seen = new Set<number>();
    return all.filter(p => (seen.has(p.to) ? false : (seen.add(p.to), true)));
  }, [input, mode, decimals, stepValue, unique]);

  const text = pairs.map(p => fmt(p.to, thousands)).join("\n");
  const before = pairs.reduce((s, p) => s + p.from, 0);
  const after = pairs.reduce((s, p) => s + p.to, 0);
  const current = MODES.find(m => m.value === mode)!;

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
      /* permission denied */
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "rounded-numbers.txt";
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
    setMode("half-up");
    setDecimals(2);
    setStep("");
    setThousands(false);
    setUnique(false);
  };

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="How to round" hint={current.hint}>
          <div className={styles.rgChips}>
            {MODES.map(m => (
              <button key={m.value} type="button" aria-pressed={mode === m.value} onClick={() => setMode(m.value)}>
                {m.label}
              </button>
            ))}
          </div>
        </Block>

        <Block title="Decimal places" hint={stepValue ? "ignored while a step is set" : undefined}>
          <div className={styles.lrAmount}>
            <button type="button" onClick={() => setDecimals(d => Math.max(0, d - 1))} disabled={decimals <= 0} aria-label="Fewer">
              −
            </button>
            <input
              type="text"
              inputMode="numeric"
              aria-label="Decimal places"
              value={decimals}
              onChange={e => {
                const d = e.target.value.replace(/\D/g, "");
                if (d) setDecimals(Math.min(10, Number(d)));
              }}
            />
            <button type="button" onClick={() => setDecimals(d => Math.min(10, d + 1))} disabled={decimals >= 10} aria-label="More">
              +
            </button>
          </div>
        </Block>

        <Block title="Round to a multiple of" hint="optional">
          <input className={styles.ocField} value={step} inputMode="decimal" placeholder="e.g. 0.05, 0.5, 5, 100" spellCheck={false} onChange={e => setStep(e.target.value.replace(/[^\d.]/g, ""))} />
          <div className={styles.lrPresets}>
            {["0.05", "0.5", "5", "10", "100"].map(s => (
              <button key={s} type="button" aria-pressed={step === s} onClick={() => setStep(step === s ? "" : s)}>
                {s}
              </button>
            ))}
          </div>
        </Block>

        <Block title="Output">
          <Switch label="Thousands separator (1,234)" checked={thousands} onChange={setThousands} />
          <Switch label="Skip repeated results" checked={unique} onChange={setUnique} />
        </Block>

        <div className={styles.ccFoot}>
          <button type="button" className={styles.lrShuffle} onClick={() => setInput(SAMPLE)}>
            Try a sample
          </button>
          <button type="button" className={styles.lrReset} onClick={reset}>
            Reset
          </button>
        </div>
      </aside>

      <section className={styles.tcPane}>
        <header className={styles.tcHead}>
          <label htmlFor="rc-input">Text with numbers</label>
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
        <textarea id="rc-input" className={styles.stIn} value={input} onChange={e => setInput(e.target.value)} placeholder="Paste numbers or any text — every number in it gets rounded" spellCheck={false} />

        <header className={`${styles.tcHead} ${styles.stHead}`} data-out="true">
          <label>Rounded</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={download} disabled={!text}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={() => copy(text, "all")} disabled={!text}>
              {copied === "all" ? "Copied ✓" : "Copy all"}
            </button>
          </div>
        </header>
        <div className={`${styles.stChips} ${styles.scrollbar}`} data-list="rows" style={{ height: 190 }}>
          {pairs.map((p, i) => (
            <button key={`${p.from}-${i}`} type="button" title="Click to copy the rounded value" onClick={() => copy(fmt(p.to, thousands), `r${i}`)}>
              <span className={styles.stRow}>
                <span style={{ opacity: 0.5, minWidth: 110 }}>{fmt(p.from, false)}</span>
                <span style={{ opacity: 0.5 }}>→</span>
                <b>{copied === `r${i}` ? "Copied ✓" : fmt(p.to, thousands)}</b>
              </span>
            </button>
          ))}
          {!pairs.length && <p className={styles.jgNote}>{input.trim() ? "No numbers found in this text." : "Rounded numbers show up here."}</p>}
        </div>

        <div className={styles.tcStatus}>
          <span>
            <b>{pairs.length}</b> {pairs.length === 1 ? "number" : "numbers"}
          </span>
          {pairs.length > 0 && (
            <span>
              sum <b>{fmt(Number(before.toFixed(10)), false)}</b> → <b>{fmt(Number(after.toFixed(10)), false)}</b>
            </span>
          )}
        </div>
      </section>
    </div>
  );
};

export default RoundingCalculator;
