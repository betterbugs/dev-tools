"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

type Mode = "phone" | "number";
type Format = "raw" | "digits" | "intl";

const SAMPLE = "Contact us at (415) 555-2671, +1-212-555-0198 or 020 7946 0958 ext.123.\nBackup line: +91 98765 43210. Sydney office: +61 2 9374 4000.\nInvoice 2024-05-01 for 1250 units, order #884512.";

const COUNTRIES: Record<string, string> = {
  "1": "US / CA",
  "7": "RU / KZ",
  "27": "South Africa",
  "33": "France",
  "34": "Spain",
  "39": "Italy",
  "44": "United Kingdom",
  "49": "Germany",
  "52": "Mexico",
  "55": "Brazil",
  "61": "Australia",
  "65": "Singapore",
  "81": "Japan",
  "86": "China",
  "91": "India",
  "92": "Pakistan",
  "234": "Nigeria",
  "880": "Bangladesh",
  "971": "UAE",
};

const PHONE_RE = /(?:\+|\b00)?\(?\d[\d ().\t-]{5,18}\d(?:[ \t]*(?:x|ext)\.?[ \t]*\d{1,5})?/gi;

type Hit = { shown: string; original: string; digits: number; country: string; ext: string };

const countryOf = (value: string) => {
  const v = value.trim();
  const plain = v.startsWith("00") ? `+${v.slice(2)}` : v;
  if (!plain.startsWith("+")) return "";
  const d = plain.replace(/\D/g, "");
  for (const len of [3, 2, 1]) {
    const hit = COUNTRIES[d.slice(0, len)];
    if (hit) return hit;
  }
  return "";
};

const findPhones = (text: string): string[] =>
  (text.match(PHONE_RE) ?? [])
    .map(m => m.trim())
    .filter(m => {
      const digits = m.replace(/\s*(?:x|ext)\.?\s*\d{1,5}$/i, "").replace(/\D/g, "");
      if (digits.length < 7 || digits.length > 15) return false;
      return !/^\d{4}[-./]\d{2}[-./]\d{2}$/.test(m); // a date, not a phone
    });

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

const PhoneNumberExtractor = () => {
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<Mode>("phone");
  const [format, setFormat] = useState<Format>("raw");
  const [unique, setUnique] = useState(true);
  const [keepExt, setKeepExt] = useState(true);
  const [code, setCode] = useState("");
  const [minDigits, setMinDigits] = useState(2);
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const hits = useMemo<Hit[]>(() => {
    const prefix = code.replace(/\D/g, "");
    const list: Hit[] = [];
    const seen = new Set<string>();

    if (mode === "number") {
      for (const m of input.match(/\d+/g) ?? []) {
        if (m.length < minDigits) continue;
        if (unique && seen.has(m)) continue;
        seen.add(m);
        list.push({ shown: m, original: m, digits: m.length, country: "", ext: "" });
      }
      return list;
    }

    for (const original of findPhones(input)) {
      const extMatch = original.match(/\s*(?:x|ext)\.?\s*(\d{1,5})$/i);
      const ext = extMatch ? extMatch[1] : "";
      const main = extMatch ? original.slice(0, extMatch.index).trim() : original;
      const digitsOnly = main.replace(/\D/g, "");
      const country = countryOf(main);
      const hasPlus = main.startsWith("+") || main.startsWith("00");

      let shown = main;
      if (format === "digits") shown = digitsOnly;
      if (format === "intl") {
        if (hasPlus) shown = `+${main.startsWith("00") ? digitsOnly.slice(2) : digitsOnly}`;
        else shown = prefix ? `+${prefix}${digitsOnly.replace(/^0+/, "")}` : digitsOnly;
      }
      if (keepExt && ext) shown += format === "raw" ? ` ext. ${ext}` : ` x${ext}`;

      const key = format === "raw" ? shown : shown.replace(/\D/g, "");
      if (unique && seen.has(key)) continue;
      seen.add(key);
      list.push({ shown, original, digits: digitsOnly.length, country, ext });
    }
    return list;
  }, [input, mode, format, unique, keepExt, code, minDigits]);

  const text = hits.map(h => h.shown).join("\n");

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
    a.download = mode === "phone" ? "phone-numbers.txt" : "numbers.txt";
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
    setMode("phone");
    setFormat("raw");
    setUnique(true);
    setKeepExt(true);
    setCode("");
    setMinDigits(2);
  };

  const countries = new Set(hits.map(h => h.country).filter(Boolean)).size;

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Find">
          <Seg
            label="Find"
            value={mode}
            onChange={setMode}
            options={[
              { value: "phone", label: "Phone numbers" },
              { value: "number", label: "Any numbers" },
            ]}
          />
        </Block>

        {mode === "phone" ? (
          <>
            <Block title="Write them as">
              <Seg
                label="Format"
                value={format}
                onChange={setFormat}
                options={[
                  { value: "raw", label: "As written" },
                  { value: "digits", label: "Digits" },
                  { value: "intl", label: "+ Intl" },
                ]}
              />
            </Block>

            {format === "intl" && (
              <Block title="Country code" hint="for numbers without +">
                <input className={styles.ocField} value={code} placeholder="e.g. +1, +44, +91" spellCheck={false} onChange={e => setCode(e.target.value.replace(/[^\d+]/g, ""))} />
              </Block>
            )}

            <Block title="Options">
              <Switch label="Keep extensions (ext. 123)" checked={keepExt} onChange={setKeepExt} />
              <Switch label="Remove duplicates" checked={unique} onChange={setUnique} />
            </Block>
          </>
        ) : (
          <>
            <Block title="At least" hint={`${minDigits} digit${minDigits === 1 ? "" : "s"} long`}>
              <input className={styles.lrRange} type="range" min={1} max={12} value={minDigits} aria-label="Minimum digits" onChange={e => setMinDigits(Number(e.target.value))} />
            </Block>
            <Block title="Options">
              <Switch label="Remove duplicates" checked={unique} onChange={setUnique} />
            </Block>
          </>
        )}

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
          <label htmlFor="pe-input">Your text</label>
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
        <textarea id="pe-input" className={styles.stIn} value={input} onChange={e => setInput(e.target.value)} placeholder="Paste any text, an email or a web page — numbers are picked out as you type" spellCheck={false} />

        <header className={`${styles.tcHead} ${styles.stHead}`} data-out="true">
          <label>Found</label>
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
          {hits.map((h, i) => (
            <button key={`${h.shown}-${i}`} type="button" title="Click to copy" onClick={() => copy(h.shown, `p${i}`)}>
              <span className={styles.stRow}>
                {copied === `p${i}` ? "Copied ✓" : h.shown}
                {mode === "phone" && <i>{h.country ? `${h.country} · ${h.digits} digits` : `${h.digits} digits`}</i>}
              </span>
            </button>
          ))}
          {!hits.length && <p className={styles.jgNote}>{input.trim() ? (mode === "phone" ? "No phone numbers found in this text." : "No numbers found in this text.") : "Found numbers show up here."}</p>}
        </div>

        <div className={styles.tcStatus}>
          <span>
            <b>{hits.length}</b> {hits.length === 1 ? "number" : "numbers"} found
          </span>
          {countries > 0 && (
            <span>
              <b>{countries}</b> {countries === 1 ? "country" : "countries"}
            </span>
          )}
        </div>
      </section>
    </div>
  );
};

export default PhoneNumberExtractor;
