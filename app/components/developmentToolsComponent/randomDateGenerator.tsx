"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

type Format = "iso" | "locale" | "unix" | "unixms" | "rfc" | "custom";
type Order = "none" | "asc" | "desc";
type Separator = "newline" | "comma";

const DAY = 86_400_000;
const MAX_COUNT = 5000;
const COUNT_PRESETS = [1, 5, 10, 50, 100];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const FORMATS: Array<{ value: Format; label: string; example: string }> = [
  { value: "iso", label: "ISO 8601", example: "2026-03-14T09:26:53Z" },
  { value: "locale", label: "Locale", example: "your region's style" },
  { value: "unix", label: "Unix (s)", example: "1773480413" },
  { value: "unixms", label: "Unix (ms)", example: "1773480413000" },
  { value: "rfc", label: "RFC 2822", example: "Sat, 14 Mar 2026 09:26:53 GMT" },
  { value: "custom", label: "Custom", example: "pattern" },
];

const pad = (n: number, w = 2) => String(n).padStart(w, "0");
const day = (d: Date) => d.toISOString().slice(0, 10);

// YYYY MM DD HH mm ss, month and weekday names, 12-hour clock: all in UTC
const formatPattern = (d: Date, pattern: string) =>
  pattern.replace(/YYYY|YY|MMMM|MMM|MM|DD|dddd|ddd|HH|hh|mm|ss|A/g, token => {
    switch (token) {
      case "YYYY":
        return String(d.getUTCFullYear());
      case "YY":
        return String(d.getUTCFullYear()).slice(2);
      case "MMMM":
        return MONTHS[d.getUTCMonth()];
      case "MMM":
        return MONTHS[d.getUTCMonth()].slice(0, 3);
      case "MM":
        return pad(d.getUTCMonth() + 1);
      case "DD":
        return pad(d.getUTCDate());
      case "dddd":
        return DAYS[d.getUTCDay()];
      case "ddd":
        return DAYS[d.getUTCDay()].slice(0, 3);
      case "HH":
        return pad(d.getUTCHours());
      case "hh":
        return pad(d.getUTCHours() % 12 || 12);
      case "mm":
        return pad(d.getUTCMinutes());
      case "ss":
        return pad(d.getUTCSeconds());
      default:
        return d.getUTCHours() < 12 ? "AM" : "PM";
    }
  });

const render = (ms: number, format: Format, withTime: boolean, pattern: string): string => {
  const d = new Date(ms);
  switch (format) {
    case "iso":
      return withTime ? d.toISOString() : day(d);
    case "locale":
      return withTime ? d.toLocaleString() : d.toLocaleDateString(undefined, { timeZone: "UTC" });
    case "unix":
      return String(Math.floor(ms / 1000));
    case "unixms":
      return String(ms);
    case "rfc":
      return d.toUTCString();
    default:
      return formatPattern(d, pattern || "YYYY-MM-DD");
  }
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

const RandomDateGenerator = () => {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [count, setCount] = useState(5);
  const [format, setFormat] = useState<Format>("iso");
  const [pattern, setPattern] = useState("ddd, DD MMM YYYY");
  const [withTime, setWithTime] = useState(false);
  const [weekdays, setWeekdays] = useState(false);
  const [unique, setUnique] = useState(false);
  const [order, setOrder] = useState<Order>("none");
  const [separator, setSeparator] = useState<Separator>("newline");
  const [nonce, setNonce] = useState(0);
  const [stamps, setStamps] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Default range: the last year (set after mount so the server render stays identical)
  useEffect(() => {
    const now = new Date();
    setEndDate(day(now));
    setStartDate(day(new Date(now.getTime() - 365 * DAY)));
  }, []);

  const setRange = (days: number | "year") => {
    const now = new Date();
    setEndDate(day(now));
    setStartDate(days === "year" ? `${now.getUTCFullYear()}-01-01` : day(new Date(now.getTime() - days * DAY)));
  };

  // The stamps are random, so they are only rebuilt when something that changes them changes.
  useEffect(() => {
    if (!startDate || !endDate) return;
    const startMs = Date.parse(`${startDate}T00:00:00Z`);
    const endDay = Date.parse(`${endDate}T00:00:00Z`);
    if (Number.isNaN(startMs) || Number.isNaN(endDay)) {
      setError("Pick a start and an end date.");
      setStamps([]);
      return;
    }
    if (startMs > endDay) {
      setError("The start date must be on or before the end date.");
      setStamps([]);
      return;
    }
    const endMs = endDay + DAY - 1;
    const spanDays = Math.round((endDay - startMs) / DAY) + 1;
    const draw = () => {
      for (let tries = 0; tries < 60; tries++) {
        let ms = startMs + Math.floor(Math.random() * (endMs - startMs + 1));
        if (!withTime) ms = Math.floor(ms / DAY) * DAY;
        const dow = new Date(ms).getUTCDay();
        if (!weekdays || (dow !== 0 && dow !== 6)) return ms;
      }
      return null;
    };
    const out: number[] = [];
    const seen = new Set<number>();
    let tries = 0;
    while (out.length < count && tries < count * 40 + 200) {
      tries++;
      const ms = draw();
      if (ms === null) break;
      const key = Math.floor(ms / DAY);
      if (unique && seen.has(key)) continue;
      seen.add(key);
      out.push(ms);
    }
    if (out.length < count) {
      setError(
        unique
          ? `Only ${out.length} different days fit${weekdays ? " (weekdays only)" : ""} in this ${spanDays}-day range. Widen the range or allow repeated days.`
          : "No weekday falls inside this range. Widen it or allow weekends."
      );
    } else setError("");
    setStamps(out);
  }, [startDate, endDate, count, withTime, weekdays, unique, nonce]);

  const ordered = useMemo(() => (order === "none" ? stamps : [...stamps].sort((a, b) => (order === "asc" ? a - b : b - a))), [stamps, order]);
  const output = useMemo(() => ordered.map(ms => render(ms, format, withTime, pattern)).join(separator === "newline" ? "\n" : ", "), [ordered, format, withTime, pattern, separator]);

  const range = useMemo(() => {
    if (!stamps.length || !startDate || !endDate) return null;
    const lo = Math.min(...stamps);
    const hi = Math.max(...stamps);
    const total = Date.parse(`${endDate}T00:00:00Z`) + DAY - Date.parse(`${startDate}T00:00:00Z`);
    return {
      earliest: new Date(lo).toISOString().slice(0, 10),
      latest: new Date(hi).toISOString().slice(0, 10),
      span: Math.round((hi - lo) / DAY),
      days: Math.round(total / DAY),
      dots: stamps.slice(0, 250).map(ms => ((ms - Date.parse(`${startDate}T00:00:00Z`)) / total) * 100),
    };
  }, [stamps, startDate, endDate]);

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
    a.download = "random-dates.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const reset = () => {
    setRange("year");
    setStartDate(day(new Date(Date.now() - 365 * DAY)));
    setCount(5);
    setFormat("iso");
    setWithTime(false);
    setWeekdays(false);
    setUnique(false);
    setOrder("none");
    setSeparator("newline");
    setNonce(n => n + 1);
  };

  const preview = formatPattern(new Date(Date.UTC(2026, 2, 14, 15, 4, 9)), pattern || "YYYY-MM-DD");
  const setAmount = (n: number) => !Number.isNaN(n) && setCount(Math.min(MAX_COUNT, Math.max(1, Math.round(n))));

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Date range" hint={range ? `${range.days.toLocaleString()} days` : undefined}>
          <div className={styles.rgTwo}>
            <label className={styles.rgLabeled}>
              <span>From</span>
              <input className={styles.ocField} type="date" value={startDate} max={endDate || undefined} onChange={e => setStartDate(e.target.value)} />
            </label>
            <label className={styles.rgLabeled}>
              <span>To</span>
              <input className={styles.ocField} type="date" value={endDate} min={startDate || undefined} onChange={e => setEndDate(e.target.value)} />
            </label>
          </div>
          <div className={styles.lrPresets}>
            <button type="button" onClick={() => setRange(7)}>
              7 days
            </button>
            <button type="button" onClick={() => setRange(30)}>
              30 days
            </button>
            <button type="button" onClick={() => setRange(365)}>
              1 year
            </button>
            <button type="button" onClick={() => setRange(365 * 5)}>
              5 years
            </button>
            <button type="button" onClick={() => setRange("year")}>
              This year
            </button>
          </div>
        </Block>

        <Block title="How many" hint={`max ${MAX_COUNT.toLocaleString()}`}>
          <div className={styles.lrAmount}>
            <button type="button" onClick={() => setAmount(count - 1)} disabled={count <= 1} aria-label="Fewer">
              −
            </button>
            <input
              type="text"
              inputMode="numeric"
              aria-label="How many dates"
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

        <Block title="Format" hint={FORMATS.find(f => f.value === format)?.example}>
          <div className={styles.rgChips}>
            {FORMATS.map(f => (
              <button key={f.value} type="button" aria-pressed={format === f.value} onClick={() => setFormat(f.value)}>
                {f.label}
              </button>
            ))}
          </div>
          {format === "custom" && (
            <label className={styles.rgLabeled}>
              <span>
                Pattern <small>YYYY MM DD HH mm ss MMM ddd</small>
              </span>
              <input className={styles.ocField} value={pattern} spellCheck={false} onChange={e => setPattern(e.target.value)} />
              <small className={styles.rgPreview}>{preview}</small>
            </label>
          )}
        </Block>

        <Block title="Rules">
          <div className={styles.ccTwo}>
            <Switch label="Include time" checked={withTime} onChange={setWithTime} />
            <Switch label="Weekdays" checked={weekdays} onChange={setWeekdays} />
          </div>
          <Switch label="Different days only" checked={unique} onChange={setUnique} />
        </Block>

        <Block title="Order & layout">
          <Seg
            label="Order"
            value={order}
            onChange={setOrder}
            options={[
              { value: "none", label: "Random" },
              { value: "asc", label: "Oldest first" },
              { value: "desc", label: "Newest first" },
            ]}
          />
          <Seg
            label="Separator"
            value={separator}
            onChange={setSeparator}
            options={[
              { value: "newline", label: "One per line" },
              { value: "comma", label: "Comma list" },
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
          <label>Random dates</label>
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

        {range && (
          <div className={styles.rgStats}>
            <div className={styles.rgTimeline} aria-hidden="true">
              <span />
              {range.dots.map((left, i) => (
                <i key={i} style={{ left: `${left}%` }} />
              ))}
            </div>
            <div className={styles.rgTimelineLabels}>
              <span>{startDate}</span>
              <span>{endDate}</span>
            </div>
            <dl>
              <div>
                <dt>Earliest</dt>
                <dd>{range.earliest}</dd>
              </div>
              <div>
                <dt>Latest</dt>
                <dd>{range.latest}</dd>
              </div>
              <div>
                <dt>Spread</dt>
                <dd>{range.span.toLocaleString()} days</dd>
              </div>
            </dl>
          </div>
        )}

        <div className={styles.tcStatus}>
          <span>
            <b>{stamps.length.toLocaleString()}</b> {stamps.length === 1 ? "date" : "dates"}
          </span>
          <span>{withTime ? "with time (UTC)" : "dates only"}</span>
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

export default RandomDateGenerator;
