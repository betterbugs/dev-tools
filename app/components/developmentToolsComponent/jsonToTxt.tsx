"use client";

import React, { useEffect, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

type Mode = "json-lines" | "keys" | "values" | "key=value" | "path=value";

const SAMPLE = `{
  "name": "Alice",
  "age": 30,
  "skills": ["ts", "react"],
  "address": { "city": "Pune", "zip": "411001" }
}`;

const MODES: Array<{ value: Mode; label: string }> = [
  { value: "json-lines", label: "JSON Lines" },
  { value: "keys", label: "Keys (paths)" },
  { value: "values", label: "Values" },
  { value: "key=value", label: "key=value" },
  { value: "path=value", label: "path: value" },
];

const flattenJson = (
  data: any,
  prefix = ""
): Array<{ path: string; value: any }> => {
  const rows: Array<{ path: string; value: any }> = [];
  const isObject = (v: any) => v && typeof v === "object" && !Array.isArray(v);
  if (Array.isArray(data)) {
    data.forEach((v, i) => {
      const p = prefix ? `${prefix}[${i}]` : `[${i}]`;
      if (isObject(v) || Array.isArray(v)) rows.push(...flattenJson(v, p));
      else rows.push({ path: p, value: v });
    });
  } else if (isObject(data)) {
    Object.keys(data).forEach((k) => {
      const p = prefix ? `${prefix}.${k}` : k;
      const v = (data as any)[k];
      if (isObject(v) || Array.isArray(v)) rows.push(...flattenJson(v, p));
      else rows.push({ path: p, value: v });
    });
  } else {
    rows.push({ path: prefix || "", value: data });
  }
  return rows;
};

const toText = (data: any, mode: Mode, pretty: boolean): string => {
  try {
    const parsed = typeof data === "string" ? JSON.parse(data) : data;
    switch (mode) {
      case "json-lines": {
        if (Array.isArray(parsed)) {
          return parsed.map((x) => JSON.stringify(x)).join("\n");
        }
        return JSON.stringify(parsed, null, pretty ? 2 : undefined);
      }
      case "keys": {
        const rows = flattenJson(parsed);
        return rows.map((r) => r.path).join("\n");
      }
      case "values": {
        const rows = flattenJson(parsed);
        return rows.map((r) => String(r.value)).join("\n");
      }
      case "key=value": {
        const rows = flattenJson(parsed);
        return rows.map((r) => `${r.path}=${r.value}`).join("\n");
      }
      case "path=value": {
        const rows = flattenJson(parsed);
        return rows
          .map((r) => `${r.path}: ${JSON.stringify(r.value)}`)
          .join("\n");
      }
      default:
        return "";
    }
  } catch (e: any) {
    return `Error: ${e?.message || "Invalid JSON"}`;
  }
};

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

const JsonToTxt: React.FC = () => {
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [autoUpdate, setAutoUpdate] = useState(false);
  const [mode, setMode] = useState<Mode>("json-lines");
  const [pretty, setPretty] = useState(true);
  const [uniqueOnly, setUniqueOnly] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const convert = () => {
    let text = toText(input, mode, pretty);
    if (uniqueOnly && !text.startsWith("Error:")) {
      const lines = text.split(/\r?\n/);
      text = Array.from(new Set(lines)).join("\n");
    }
    setOutput(text);
  };

  useEffect(() => {
    if (autoUpdate) convert();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input, autoUpdate, mode, pretty, uniqueOnly]);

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

  const onDownload = () => {
    const blob = new Blob([output], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "json-to-txt.txt";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const onClear = () => {
    setInput("");
    setOutput("");
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const reader = new FileReader();
    reader.onload = (ev) => setInput(String(ev.target?.result ?? ""));
    reader.readAsText(f);
  };

  const isError = output.startsWith("Error:");
  const outLines = output ? output.split("\n").length : 0;

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Turn it into">
          <div className={styles.rgChips}>
            {MODES.map((m) => (
              <button key={m.value} type="button" aria-pressed={mode === m.value} onClick={() => setMode(m.value)}>
                {m.label}
              </button>
            ))}
          </div>
        </Block>

        <Block title="Options">
          <Switch label="Auto update" checked={autoUpdate} onChange={setAutoUpdate} />
          <Switch label="Pretty JSON" checked={pretty} onChange={setPretty} />
          <Switch label="Unique lines only" checked={uniqueOnly} onChange={setUniqueOnly} />
        </Block>

        <div className={styles.ccFoot}>
          <button type="button" className={styles.lrShuffle} onClick={() => setInput(SAMPLE)}>
            Try a sample
          </button>
          <button
            type="button"
            className={styles.lrReset}
            onClick={() => {
              onClear();
              setMode("json-lines");
              setAutoUpdate(false);
              setPretty(true);
              setUniqueOnly(false);
            }}
          >
            Reset
          </button>
        </div>
      </aside>

      <section className={styles.tcPane}>
        <header className={styles.tcHead}>
          <label htmlFor="jt-input">Input (JSON)</label>
          <div className={styles.tcActions}>
            <input type="file" accept=".json,application/json,.txt,text/plain" ref={fileRef} onChange={onFileChange} hidden />
            <button type="button" onClick={() => fileRef.current?.click()}>
              Upload
            </button>
            <button type="button" onClick={onClear} disabled={!input && !output}>
              Clear
            </button>
            <button type="button" className={styles.tcPrimary} onClick={convert} disabled={!input.trim()}>
              Convert
            </button>
          </div>
        </header>
        <textarea
          id="jt-input"
          className={styles.stIn}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder='{"name":"Alice","age":30,"skills":["ts","react"]}'
          spellCheck={false}
          wrap="off"
          style={{ height: 214 }}
        />

        <header className={`${styles.tcHead} ${styles.stHead}`} data-out="true">
          <label>Output</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={onDownload} disabled={!output}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={copy} disabled={!output}>
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>
        </header>
        <div className={`${styles.lrText} ${styles.lrCode} ${styles.rgOut} ${styles.scrollbar}`} style={{ height: 214, minHeight: 0, maxHeight: 214 }}>
          {output ? <pre style={isError ? { color: "var(--color-error)" } : undefined}>{output}</pre> : <p className={styles.jgNote}>The converted text appears here after you press Convert.</p>}
        </div>

        <div className={styles.tcStatus}>
          <span>
            <b>{outLines}</b> {outLines === 1 ? "line" : "lines"}
          </span>
          <span>
            <b>{output.length}</b> {output.length === 1 ? "char" : "chars"}
          </span>
        </div>
      </section>
    </div>
  );
};

export default JsonToTxt;
