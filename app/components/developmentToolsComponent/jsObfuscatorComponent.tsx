"use client";
import React, { useEffect, useRef, useState } from "react";
import Editor, { type BeforeMount } from "@monaco-editor/react";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { useTheme } from "@/app/contexts/themeContext";
import styles from "../../developmentToolsStyles.module.scss";

const SAMPLE = `// Try me: a tiny licence check
function checkLicense(key) {
  const secret = "BB-2026-PRO";
  const attempts = [1, 2, 3];
  for (const n of attempts) {
    console.log("Attempt number", n);
    if (key === secret) {
      return { valid: true, plan: "pro" };
    }
  }
  return { valid: false, plan: "free" };
}

console.log(checkLicense("BB-2026-PRO"));`;

type Encoding = "none" | "base64" | "rc4";
type Names = "hexadecimal" | "mangled";
type Preset = "low" | "medium" | "high" | "custom";

interface Opts {
  compact: boolean;
  simplify: boolean;
  stringArray: boolean;
  encoding: Encoding;
  names: Names;
  controlFlow: boolean;
  deadCode: boolean;
  numbers: boolean;
  split: boolean;
  objectKeys: boolean;
  unicode: boolean;
  renameGlobals: boolean;
  selfDefending: boolean;
  noConsole: boolean;
}

const BASE: Opts = {
  compact: true,
  simplify: true,
  stringArray: true,
  encoding: "none",
  names: "hexadecimal",
  controlFlow: false,
  deadCode: false,
  numbers: false,
  split: false,
  objectKeys: false,
  unicode: false,
  renameGlobals: false,
  selfDefending: false,
  noConsole: false,
};

const PRESETS: Record<Exclude<Preset, "custom">, { label: string; hint: string; opts: Opts }> = {
  low: { label: "Low", hint: "Fast, small output", opts: BASE },
  medium: {
    label: "Medium",
    hint: "Balanced (recommended)",
    opts: { ...BASE, encoding: "base64", controlFlow: true, numbers: true, split: true, objectKeys: true },
  },
  high: {
    label: "High",
    hint: "Slowest, hardest to read",
    opts: {
      ...BASE,
      encoding: "rc4",
      controlFlow: true,
      deadCode: true,
      numbers: true,
      split: true,
      objectKeys: true,
      selfDefending: true,
    },
  },
};

const toLibraryOptions = (o: Opts, preset: Preset, seed: string) => ({
  compact: o.compact,
  simplify: o.simplify,
  stringArray: o.stringArray,
  stringArrayEncoding: o.encoding === "none" ? [] : [o.encoding],
  stringArrayThreshold: 0.75,
  identifierNamesGenerator: o.names,
  controlFlowFlattening: o.controlFlow,
  controlFlowFlatteningThreshold: preset === "high" ? 1 : 0.75,
  deadCodeInjection: o.deadCode,
  deadCodeInjectionThreshold: preset === "high" ? 0.8 : 0.4,
  numbersToExpressions: o.numbers,
  splitStrings: o.split,
  splitStringsChunkLength: 8,
  transformObjectKeys: o.objectKeys,
  unicodeEscapeSequence: o.unicode,
  renameGlobals: o.renameGlobals,
  selfDefending: o.selfDefending,
  disableConsoleOutput: o.noConsole,
  ...(seed.trim() ? { seed: /^\d+$/.test(seed.trim()) ? Number(seed.trim()) : seed.trim() } : {}),
});

const OptionSwitch = ({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) => (
  <button type="button" role="switch" aria-checked={checked} className={styles.cxSwitch} onClick={() => onChange(!checked)}>
    <i />
    {label}
  </button>
);

const Segment = <T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) => (
  <div className={styles.cxGroup} role="group" aria-label={label}>
    <span>{label}</span>
    <div className={styles.cxSegment}>
      {options.map(o => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  </div>
);

const ArrowRight = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

// Transparent editor background, so the editors sit flat on the tool surface.
const defineThemes: BeforeMount = monaco => {
  monaco.editor.defineTheme("bb-dark", {
    base: "vs-dark",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#00000000",
      "editorGutter.background": "#00000000",
      "editor.lineHighlightBackground": "#ffffff08",
      "editorLineNumber.foreground": "#ffffff55",
      "editorLineNumber.activeForeground": "#00da92",
      "editorCursor.foreground": "#00da92",
      "scrollbarSlider.background": "#ffffff22",
    },
  });
  monaco.editor.defineTheme("bb-light", {
    base: "vs",
    inherit: true,
    rules: [],
    colors: {
      "editor.background": "#00000000",
      "editorGutter.background": "#00000000",
      "editor.lineHighlightBackground": "#11182708",
      "editorLineNumber.foreground": "#6b7280",
      "editorLineNumber.activeForeground": "#059669",
      "editorCursor.foreground": "#059669",
    },
  });
};

const Loading = () => <div className={styles.cxLoading}>Loading editor…</div>;

const sizeOf = (text: string) => ({
  lines: text ? text.split("\n").length : 0,
  chars: text.length,
});

const kb = (n: number) => (n < 1024 ? `${n} B` : `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB`);

/**
 * Split view: your code on the left, the obfuscated result on the right.
 * Obfuscation is heavy and randomised, so it runs on demand; "Obfuscate again" rolls a new result
 * (set a seed in Options to make it repeatable).
 */
const JsObfuscatorComponent = () => {
  const { isLightTheme } = useTheme();
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [preset, setPreset] = useState<Preset>("medium");
  const [opts, setOpts] = useState<Opts>(PRESETS.medium.opts);
  const [seed, setSeed] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ms, setMs] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const timer = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // close the options dropdown on an outside click or Escape
  useEffect(() => {
    if (!optionsOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest("[data-options]")) setOptionsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOptionsOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [optionsOpen]);

  const choosePreset = (next: Exclude<Preset, "custom">) => {
    setPreset(next);
    setOpts(PRESETS[next].opts);
  };

  const patch = (change: Partial<Opts>) => {
    setPreset("custom");
    setOpts(o => ({ ...o, ...change }));
  };

  const run = async () => {
    if (!input.trim()) {
      toast.error("Add some JavaScript to obfuscate first.");
      return;
    }
    setRunning(true);
    setError(null);
    const started = performance.now();
    try {
      const { default: JavaScriptObfuscator } = await import("javascript-obfuscator");
      const result = JavaScriptObfuscator.obfuscate(input, toLibraryOptions(opts, preset, seed)).getObfuscatedCode();
      setOutput(result);
      setMs(Math.round(performance.now() - started));
      toast.success("Code obfuscated!");
    } catch (e) {
      setOutput("");
      setMs(null);
      const message = e instanceof Error ? e.message : "Could not obfuscate this code.";
      setError(message);
      toast.error("Could not obfuscate. Check the code for syntax errors.");
    } finally {
      setRunning(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable: nothing to do */
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([output], { type: "application/javascript" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "obfuscated.js";
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!["js", "mjs", "cjs"].includes(ext)) {
      toast.error("Only JavaScript (.js, .mjs, .cjs) files are allowed!");
      return;
    }
    const reader = new FileReader();
    reader.onload = ev => {
      const content = String(ev.target?.result ?? "");
      if (!content.trim()) {
        toast.error("The uploaded JavaScript file is empty!");
        return;
      }
      setInput(content);
      toast.success("File uploaded successfully!");
    };
    reader.onerror = () => toast.error("An error occurred while reading the file.");
    reader.readAsText(file);
  };

  const inSize = sizeOf(input);
  const outSize = sizeOf(output);
  const ratio = input.length > 0 && output.length > 0 ? output.length / input.length : 0;

  const theme = isLightTheme ? "bb-light" : "bb-dark";
  const editorOptions = {
    minimap: { enabled: false },
    fontSize: 14,
    lineHeight: 22,
    scrollBeyondLastLine: false,
    wordWrap: "on" as const,
    automaticLayout: true,
    padding: { top: 12, bottom: 12 },
    overviewRulerLanes: 0,
    renderLineHighlight: "none" as const,
    scrollbar: { vertical: "auto" as const, horizontal: "auto" as const },
  };

  const section = (title: string, children: React.ReactNode) => (
    <div className={styles.cxSection}>
      <h5>{title}</h5>
      {children}
    </div>
  );

  return (
    <div className={styles.tcTool} data-bleed="true">
      <section className={styles.tcPane}>
        <header className={styles.tcHead}>
          <label>JavaScript</label>
          <div className={styles.tcActions}>
            <button
              type="button"
              data-options
              aria-expanded={optionsOpen}
              className={styles.cxOptionsBtn}
              onClick={() => setOptionsOpen(o => !o)}
            >
              Options
              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M2 3.5 5 6.5 8 3.5" />
              </svg>
            </button>
            <button type="button" onClick={() => fileRef.current?.click()}>
              Upload
            </button>
            <input ref={fileRef} type="file" accept=".js,.mjs,.cjs" onChange={onFile} className={styles.cxHidden} tabIndex={-1} />
            <button type="button" onClick={() => setInput(SAMPLE)}>
              Sample
            </button>
            <button
              type="button"
              onClick={() => {
                setInput("");
                setOutput("");
                setError(null);
                setMs(null);
              }}
              disabled={!input && !output}
            >
              Clear
            </button>
            <button type="button" className={styles.tcPrimary} onClick={run} disabled={!input || running}>
              {running ? "Working…" : output ? "Obfuscate again" : "Obfuscate"}
            </button>
          </div>
        </header>

        {optionsOpen && (
          <div className={styles.cxPopover} data-options role="dialog" aria-label="Obfuscation options">
            {section(
              "Protection level",
              <div className={styles.ocPresets} role="group" aria-label="Protection level">
                {(Object.keys(PRESETS) as Array<keyof typeof PRESETS>).map(key => (
                  <button key={key} type="button" aria-pressed={preset === key} onClick={() => choosePreset(key)}>
                    <b>{PRESETS[key].label}</b>
                    <small>{PRESETS[key].hint}</small>
                  </button>
                ))}
              </div>
            )}
            {section(
              "Scramble",
              <div className={styles.cxGrid}>
                <OptionSwitch label="Control flow" checked={opts.controlFlow} onChange={v => patch({ controlFlow: v })} />
                <OptionSwitch label="Dead code" checked={opts.deadCode} onChange={v => patch({ deadCode: v })} />
                <OptionSwitch label="Numbers → maths" checked={opts.numbers} onChange={v => patch({ numbers: v })} />
                <OptionSwitch label="Split strings" checked={opts.split} onChange={v => patch({ split: v })} />
                <OptionSwitch label="Object keys" checked={opts.objectKeys} onChange={v => patch({ objectKeys: v })} />
                <OptionSwitch label="Unicode escapes" checked={opts.unicode} onChange={v => patch({ unicode: v })} />
              </div>
            )}
            {section(
              "Strings & names",
              <>
                <OptionSwitch label="Move strings to an array" checked={opts.stringArray} onChange={v => patch({ stringArray: v })} />
                <Segment
                  label="String encoding"
                  value={opts.encoding}
                  options={[
                    { value: "none", label: "None" },
                    { value: "base64", label: "Base64" },
                    { value: "rc4", label: "RC4" },
                  ]}
                  onChange={v => patch({ encoding: v })}
                />
                <Segment
                  label="Variable names"
                  value={opts.names}
                  options={[
                    { value: "hexadecimal", label: "_0x1a2b" },
                    { value: "mangled", label: "a, b, c" },
                  ]}
                  onChange={v => patch({ names: v })}
                />
              </>
            )}
            {section(
              "Safety & output",
              <>
                <div className={styles.cxGrid}>
                  <OptionSwitch label="Compact" checked={opts.compact} onChange={v => patch({ compact: v })} />
                  <OptionSwitch label="Simplify" checked={opts.simplify} onChange={v => patch({ simplify: v })} />
                  <OptionSwitch label="Rename globals" checked={opts.renameGlobals} onChange={v => patch({ renameGlobals: v })} />
                  <OptionSwitch label="Self-defending" checked={opts.selfDefending} onChange={v => patch({ selfDefending: v })} />
                  <OptionSwitch label="Silence console" checked={opts.noConsole} onChange={v => patch({ noConsole: v })} />
                </div>
                <label className={styles.ocSeed}>
                  <span>Seed (optional, repeatable output)</span>
                  <input
                    type="text"
                    value={seed}
                    placeholder="random"
                    onChange={e => setSeed(e.target.value)}
                    spellCheck={false}
                  />
                </label>
              </>
            )}
          </div>
        )}

        <div className={styles.cxEditor}>
          <Editor
            height="100%"
            language="javascript"
            value={input}
            onChange={value => setInput(value ?? "")}
            theme={theme}
            beforeMount={defineThemes}
            loading={<Loading />}
            options={editorOptions}
          />
        </div>
        <div className={styles.tcStatus}>
          <span>
            <b>{inSize.lines}</b> {inSize.lines === 1 ? "line" : "lines"}
          </span>
          <span>
            <b>{kb(inSize.chars)}</b>
          </span>
          {error && (
            <span className={styles.cxError} title={error}>
              ⚠ {error}
            </span>
          )}
        </div>
      </section>

      <div className={styles.tcDivider} aria-hidden="true">
        <span>
          <ArrowRight />
        </span>
      </div>

      <section className={styles.tcPane} data-out="true">
        <header className={styles.tcHead}>
          <label>Obfuscated</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={download} disabled={!output}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={copy} disabled={!output}>
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>
        </header>
        <div className={styles.cxEditor}>
          <Editor
            height="100%"
            language="javascript"
            value={output}
            theme={theme}
            beforeMount={defineThemes}
            loading={<Loading />}
            options={{ ...editorOptions, readOnly: true, domReadOnly: true }}
          />
        </div>
        <div className={styles.tcStatus}>
          <span>
            <b>{outSize.lines}</b> {outSize.lines === 1 ? "line" : "lines"}
          </span>
          <span>
            <b>{kb(outSize.chars)}</b>
          </span>
          {ratio > 0 && <span>{ratio >= 1 ? `×${ratio.toFixed(1)} larger` : `${Math.round((1 - ratio) * 100)}% smaller`}</span>}
          {ms !== null && <span className={styles.cxSaved}>{ms} ms</span>}
        </div>
      </section>

    </div>
  );
};

export default JsObfuscatorComponent;
