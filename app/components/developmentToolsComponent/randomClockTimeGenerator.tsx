"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

type Clock = "24" | "12";
type Precision = "minutes" | "seconds" | "millis";
type Step = "1" | "5" | "15" | "30";
type Separator = "newline" | "comma" | "space";

const MAX_COUNT = 500;
const COUNT_PRESETS = [1, 5, 10, 25, 100];
const DAY_MS = 86_400_000;

const WINDOWS: Array<{ label: string; from: string; to: string }> = [
  { label: "All day", from: "00:00", to: "23:59" },
  { label: "Work hours", from: "09:00", to: "17:00" },
  { label: "Morning", from: "06:00", to: "11:59" },
  { label: "Evening", from: "17:00", to: "22:00" },
  { label: "Night", from: "22:00", to: "23:59" },
];

const pad = (n: number, w = 2) => String(n).padStart(w, "0");
const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

// ms since midnight -> text
const render = (ms: number, clock: Clock, precision: Precision): string => {
  const h = Math.floor(ms / 3_600_000);
  const m = Math.floor((ms % 3_600_000) / 60_000);
  const s = Math.floor((ms % 60_000) / 1000);
  const milli = ms % 1000;
  const tail = precision === "minutes" ? "" : `:${pad(s)}${precision === "millis" ? `.${pad(milli, 3)}` : ""}`;
  if (clock === "24") return `${pad(h)}:${pad(m)}${tail}`;
  return `${pad(h % 12 || 12)}:${pad(m)}${tail} ${h < 12 ? "AM" : "PM"}`;
};

const periodOf = (ms: number) => {
  const h = Math.floor(ms / 3_600_000);
  if (h < 5) return { key: "night", label: "Night" };
  if (h < 12) return { key: "morning", label: "Morning" };
  if (h < 17) return { key: "afternoon", label: "Afternoon" };
  if (h < 21) return { key: "evening", label: "Evening" };
  return { key: "night", label: "Night" };
};

const Analog = ({ ms, seconds }: { ms: number; seconds: boolean }) => {
  const h = (ms / 3_600_000) % 12;
  const m = (ms / 60_000) % 60;
  const sec = (ms / 1000) % 60;
  return (
    <svg className={styles.clFace} viewBox="0 0 100 100" role="img" aria-label="Analog clock">
      <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1="50" y1="8" x2="50" y2={i % 3 === 0 ? 15 : 12} stroke="currentColor" strokeOpacity={i % 3 === 0 ? 0.8 : 0.35} strokeWidth={i % 3 === 0 ? 2.4 : 1.4} strokeLinecap="round" transform={`rotate(${i * 30} 50 50)`} />
      ))}
      <line x1="50" y1="50" x2="50" y2="28" stroke="currentColor" strokeWidth="4" strokeLinecap="round" transform={`rotate(${h * 30} 50 50)`} />
      <line x1="50" y1="50" x2="50" y2="17" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" transform={`rotate(${m * 6} 50 50)`} />
      {seconds && <line x1="50" y1="56" x2="50" y2="14" stroke="var(--green, var(--color-brand-green))" strokeWidth="1.4" strokeLinecap="round" transform={`rotate(${sec * 6} 50 50)`} />}
      <circle cx="50" cy="50" r="3.2" fill="var(--green, var(--color-brand-green))" />
    </svg>
  );
};

const ROW = 36;
const VISIBLE = 8;

// Styled replacement for the browser's time popup: hour, minute and AM/PM columns.
const TimePicker = ({ value, onChange, clock, label }: { value: string; onChange: (v: string) => void; clock: Clock; label: string }) => {
  const [open, setOpen] = useState(false);
  const [box, setBox] = useState({ top: 0, left: 0 });
  const btn = useRef<HTMLButtonElement>(null);
  const pop = useRef<HTMLDivElement>(null);
  const [h, m] = value.split(":").map(Number);

  const text = clock === "24" ? `${pad(h)}:${pad(m)}` : `${h % 12 || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}`;

  const show = () => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const height = ROW * VISIBLE + 16;
    const up = window.innerHeight - r.bottom < height + 8 && r.top > height;
    setBox({ top: up ? r.top - height - 4 : r.bottom + 4, left: Math.min(r.left, window.innerWidth - 236) });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!pop.current?.contains(t) && !btn.current?.contains(t)) setOpen(false);
    };
    const onMove = (e: Event) => {
      if (!pop.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [open]);

  // bring the chosen hour and minute into view when it opens
  useEffect(() => {
    if (!open) return;
    pop.current?.querySelectorAll<HTMLElement>('[aria-selected="true"]').forEach(el => {
      const col = el.parentElement;
      if (col) col.scrollTop = el.offsetTop - col.clientHeight / 2 + el.clientHeight / 2;
    });
  }, [open]);

  const set = (nh: number, nm: number) => onChange(`${pad(nh)}:${pad(nm)}`);
  const hours = clock === "24" ? Array.from({ length: 24 }, (_, i) => i) : Array.from({ length: 12 }, (_, i) => i + 1);
  const hourSelected = (n: number) => (clock === "24" ? n === h : n === (h % 12 || 12));
  const pickHour = (n: number) => set(clock === "24" ? n : (n % 12) + (h >= 12 ? 12 : 0), m);

  return (
    <>
      <button ref={btn} type="button" className={styles.tpBtn} aria-label={label} aria-haspopup="dialog" aria-expanded={open} onClick={() => (open ? setOpen(false) : show())}>
        <span>{text}</span>
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      </button>
      {open && (
        <div ref={pop} role="dialog" aria-label={label} className={styles.tpPop} style={{ top: box.top, left: box.left }}>
          <div className={`${styles.tpCol} ${styles.scrollbar}`} role="listbox" aria-label="Hour">
            {hours.map(n => (
              <button key={n} type="button" role="option" aria-selected={hourSelected(n)} onClick={() => pickHour(n)}>
                {pad(n)}
              </button>
            ))}
          </div>
          <div className={`${styles.tpCol} ${styles.scrollbar}`} role="listbox" aria-label="Minute">
            {Array.from({ length: 60 }, (_, i) => i).map(n => (
              <button key={n} type="button" role="option" aria-selected={n === m} onClick={() => set(h, n)}>
                {pad(n)}
              </button>
            ))}
          </div>
          {clock === "12" && (
            <div className={styles.tpPeriod} role="listbox" aria-label="AM or PM">
              {["AM", "PM"].map(p => (
                <button key={p} type="button" role="option" aria-selected={(h < 12 ? "AM" : "PM") === p} onClick={() => set((h % 12) + (p === "PM" ? 12 : 0), m)}>
                  {p}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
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

const RandomClockTimeGenerator = () => {
  const [count, setCount] = useState(10);
  const [clock, setClock] = useState<Clock>("24");
  const [precision, setPrecision] = useState<Precision>("minutes");
  const [from, setFrom] = useState("00:00");
  const [to, setTo] = useState("23:59");
  const [step, setStep] = useState<Step>("1");
  const [sorted, setSorted] = useState(false);
  const [unique, setUnique] = useState(false);
  const [separator, setSeparator] = useState<Separator>("newline");
  const [nonce, setNonce] = useState(0);
  const [stamps, setStamps] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [view, setView] = useState<"tiles" | "list">("tiles");
  const [picked, setPicked] = useState(0);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Random, so generated after mount and when a setting that changes the times changes.
  useEffect(() => {
    const lo = toMinutes(from);
    const hi = toMinutes(to);
    if (!from || !to || Number.isNaN(lo) || Number.isNaN(hi)) {
      setError("Pick a start and an end time.");
      setStamps([]);
      return;
    }
    if (lo > hi) {
      setError("The start time must be before the end time.");
      setStamps([]);
      return;
    }
    const size = Number(step);
    const slots = Math.floor((hi - lo) / size) + 1;
    const out: number[] = [];
    const seen = new Set<number>();
    let tries = 0;
    while (out.length < count && tries < count * 60 + 300) {
      tries++;
      const minute = lo + Math.floor(Math.random() * slots) * size;
      const sec = precision === "minutes" || size > 1 ? 0 : Math.floor(Math.random() * 60);
      const secs = precision === "minutes" ? 0 : size > 1 ? 0 : sec;
      const milli = precision === "millis" ? Math.floor(Math.random() * 1000) : 0;
      const t = ((minute * 60 + secs) * 1000 + milli) % DAY_MS;
      if (unique && seen.has(t)) continue;
      seen.add(t);
      out.push(t);
    }
    setError(out.length < count ? `Only ${out.length} different times fit this window. Widen it, use a finer step or allow repeats.` : "");
    setStamps(out);
  }, [from, to, step, precision, count, unique, nonce]);

  const ordered = useMemo(() => (sorted ? [...stamps].sort((a, b) => a - b) : stamps), [stamps, sorted]);
  const output = useMemo(() => ordered.map(t => render(t, clock, precision)).join({ newline: "\n", comma: ", ", space: " " }[separator]), [ordered, clock, precision, separator]);

  const setAmount = (n: number) => !Number.isNaN(n) && setCount(Math.min(MAX_COUNT, Math.max(1, Math.round(n))));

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
    a.download = "random-times.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setCount(10);
    setClock("24");
    setPrecision("minutes");
    setFrom("00:00");
    setTo("23:59");
    setStep("1");
    setSorted(false);
    setUnique(false);
    setSeparator("newline");
    setNonce(n => n + 1);
  };

  const activeWindow = WINDOWS.find(w => w.from === from && w.to === to)?.label;
  const current = ordered[Math.min(picked, Math.max(0, ordered.length - 1))] ?? 0;
  const period = periodOf(current);

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Time window" hint={activeWindow}>
          <div className={styles.rgTwo}>
            <label className={styles.rgLabeled}>
              <span>From</span>
              <TimePicker value={from} onChange={setFrom} clock={clock} label="From time" />
            </label>
            <label className={styles.rgLabeled}>
              <span>To</span>
              <TimePicker value={to} onChange={setTo} clock={clock} label="To time" />
            </label>
          </div>
          <div className={styles.lrPresets}>
            {WINDOWS.map(w => (
              <button
                key={w.label}
                type="button"
                aria-pressed={w.from === from && w.to === to}
                onClick={() => {
                  setFrom(w.from);
                  setTo(w.to);
                }}
              >
                {w.label}
              </button>
            ))}
          </div>
        </Block>

        <Block title="How many" hint={`max ${MAX_COUNT}`}>
          <div className={styles.lrAmount}>
            <button type="button" onClick={() => setAmount(count - 1)} disabled={count <= 1} aria-label="Fewer">
              −
            </button>
            <input
              type="text"
              inputMode="numeric"
              aria-label="How many times"
              value={count}
              onChange={e => {
                const d = e.target.value.replace(/\D/g, "");
                if (d) setAmount(Number(d));
              }}
            />
            <button type="button" onClick={() => setAmount(count + 1)} disabled={count >= MAX_COUNT} aria-label="More">
              +
            </button>
          </div>
          <div className={styles.lrPresets}>
            {COUNT_PRESETS.map(n => (
              <button key={n} type="button" aria-pressed={count === n} onClick={() => setAmount(n)}>
                {n}
              </button>
            ))}
          </div>
        </Block>

        <Block title="Format">
          <Seg
            label="Clock"
            value={clock}
            onChange={setClock}
            options={[
              { value: "24", label: "24-hour" },
              { value: "12", label: "12-hour" },
            ]}
          />
          <Seg
            label="Precision"
            value={precision}
            onChange={setPrecision}
            options={[
              { value: "minutes", label: "Minutes" },
              { value: "seconds", label: "Seconds" },
              { value: "millis", label: "Millis" },
            ]}
          />
          <Seg
            label="Round to"
            value={step}
            onChange={setStep}
            options={[
              { value: "1", label: "Any" },
              { value: "5", label: "5 min" },
              { value: "15", label: "15 min" },
              { value: "30", label: "30 min" },
            ]}
          />
        </Block>

        <Block title="Rules">
          <div className={styles.ccTwo}>
            <Switch label="Earliest first" checked={sorted} onChange={setSorted} />
            <Switch label="No repeats" checked={unique} onChange={setUnique} />
          </div>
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
          <label>Random times</label>
          <div className={styles.tcActions}>
            <div className={styles.cxSegment} role="group" aria-label="View">
              <button type="button" aria-pressed={view === "tiles"} onClick={() => setView("tiles")}>
                Tiles
              </button>
              <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>
                List
              </button>
            </div>
            <button type="button" onClick={download} disabled={!output}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={copy} disabled={!output}>
              {copied ? "Copied ✓" : "Copy all"}
            </button>
          </div>
        </header>

        {view === "tiles" ? (
          <>
            {ordered.length > 0 && (
              <div className={styles.clHero}>
                <Analog ms={current} seconds={precision !== "minutes" && Number(step) === 1} />
                <div className={styles.clBig}>
                  <b>{render(current, clock, precision)}</b>
                  <span data-period={period.key}>
                    <i />
                    {period.label}
                  </span>
                  <small>Pick any time below to see it on the clock</small>
                </div>
              </div>
            )}
            <div className={`${styles.clTimes} ${styles.scrollbar}`}>
              {ordered.map((t, i) => (
                <button key={`${t}-${i}`} type="button" className={styles.clTime} data-period={periodOf(t).key} aria-pressed={i === Math.min(picked, ordered.length - 1)} onClick={() => setPicked(i)}>
                  <i />
                  {render(t, clock, precision)}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <div className={`${styles.lrText} ${styles.lrCode} ${styles.rgOut} ${styles.scrollbar}`} style={{ maxHeight: 360 }}>
              <pre>{output}</pre>
            </div>
            <div className={styles.clSep}>
              <span>Separator</span>
              <Seg
                label="Separator"
                value={separator}
                onChange={setSeparator}
                options={[
                  { value: "newline", label: "Lines" },
                  { value: "comma", label: "Comma" },
                  { value: "space", label: "Space" },
                ]}
              />
            </div>
          </>
        )}

        <div className={styles.tcStatus}>
          <span>
            <b>{stamps.length}</b> {stamps.length === 1 ? "time" : "times"}
          </span>
          <span>{clock === "24" ? "24-hour" : "12-hour"}</span>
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

export default RandomClockTimeGenerator;
