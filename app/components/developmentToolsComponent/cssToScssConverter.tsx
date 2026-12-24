"use client";

import React, { useEffect, useRef, useState } from "react";
import Editor, { type BeforeMount } from "@monaco-editor/react";
import { useTheme } from "@/app/contexts/themeContext";
import styles from "../../developmentToolsStyles.module.scss";
import { MONACO_THEME_COLORS } from "../../libs/brandColors";

type VarMap = Record<string, string>;

const extractCssVariables = (css: string): VarMap => {
  const map: VarMap = {};
  const rootMatch = css.match(/:root\s*\{([\s\S]*?)\}/);
  if (!rootMatch) return map;
  const body = rootMatch[1];
  const varRegex = /--([A-Za-z0-9_-]+)\s*:\s*([^;]+);/g;
  let m: RegExpExecArray | null;
  while ((m = varRegex.exec(body)) !== null) {
    map[m[1]] = m[2].trim();
  }
  return map;
};

const replaceVarUsages = (css: string, vars: VarMap): string => {
  return css
    .replace(/:root\s*\{[\s\S]*?\}/, "")
    .replace(/var\(\s*--([A-Za-z0-9_-]+)\s*\)/g, (_, name: string) => `$${name}`)
    .trim();
};

const buildScssVariables = (vars: VarMap): string => {
  const lines = Object.entries(vars).map(([k, v]) => `$${k}: ${v};`);
  return lines.join("\n");
};

const convertCssToScss = (css: string): string => {
  const vars = extractCssVariables(css);
  const varBlock = buildScssVariables(vars);
  const body = replaceVarUsages(css, vars);

  // Naive rule parser: extracts selector and declarations
  type Rule = { selector: string; decls: string };
  const rules: Rule[] = [];
  const ruleRegex = /([^{}]+)\{([^{}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = ruleRegex.exec(body)) !== null) {
    const selector = m[1].trim();
    const decls = m[2].trim();
    if (!selector || !decls) continue;
    rules.push({ selector, decls });
  }

  // Build simple nesting: only for single descendant like "A B" (no commas, no combinators)
  type Node = { name: string; decls: string; children: Node[] };
  const nodesByName = new Map<string, Node>();
  const childrenAttached = new Set<string>();

  const getNode = (name: string): Node => {
    let n = nodesByName.get(name);
    if (!n) { n = { name, decls: "", children: [] }; nodesByName.set(name, n); }
    return n;
  };

  // First pass: create nodes and assign decls for exact selectors
  for (const r of rules) {
    const node = getNode(r.selector);
    node.decls = r.decls;
  }

  // Second pass: attempt to attach simple descendant children
  for (const r of rules) {
    if (/,|>|\+|~/.test(r.selector)) continue; // skip complex selectors
    const parts = r.selector.split(/\s+/).filter(Boolean);
    if (parts.length === 2) {
      const [parentSel, childSel] = parts;
      const parent = nodesByName.get(parentSel);
      const child = nodesByName.get(r.selector); // child node keeps full selector decls
      if (parent && child && parentSel !== r.selector) {
        // Create child node with childSel as nested name
        const nestedChild: Node = { name: childSel, decls: child.decls, children: [] };
        parent.children.push(nestedChild);
        childrenAttached.add(r.selector);
      }
    }
  }

  // Emit SCSS: top-level nodes excluding those that were attached as children via simple descendant
  const lines: string[] = [];
  const isAttached = (selector: string) => childrenAttached.has(selector);
  for (const [selector, node] of Array.from(nodesByName.entries())) {
    if (isAttached(selector)) { continue; }
    // Skip empty decls without children
    if (!node.decls && node.children.length === 0) { continue; }
    lines.push(`${selector} {`);
    if (node.decls) {
      const declLines = node.decls.split(/;\s*/).filter(Boolean).map((d: string) => `  ${d.trim()};`);
      lines.push(...declLines);
    }
    for (const child of node.children) {
      lines.push("");
      lines.push(`  ${child.name} {`);
      if (child.decls) {
        const cDeclLines = child.decls.split(/;\s*/).filter(Boolean).map((d: string) => `    ${d.trim()};`);
        lines.push(...cDeclLines);
      }
      lines.push("  }");
    }
    lines.push("}");
    lines.push("");
  }

  const nestedScss = lines.join("\n").trim();
  return [varBlock, nestedScss].filter(Boolean).join("\n\n");
};

const ArrowRight = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

// Transparent editor background, so the editors sit flat on the tool surface.
const defineThemes: BeforeMount = (monaco) => {
  monaco.editor.defineTheme("bb-dark", { base: "vs-dark", inherit: true, rules: [], colors: MONACO_THEME_COLORS.dark });
  monaco.editor.defineTheme("bb-light", { base: "vs", inherit: true, rules: [], colors: MONACO_THEME_COLORS.light });
};

const Loading = () => <div className={styles.cxLoading}>Loading editor…</div>;

const SAMPLE = `:root {
  --primary: teal;
}
.card {
  color: var(--primary);
}
.card .title {
  font-weight: 700;
}`;

const sizeOf = (text: string) => ({ lines: text ? text.split("\n").length : 0, chars: text.length });

const CSSToSCSSConverter = () => {
  const { isLightTheme } = useTheme();
  const [css, setCss] = useState("");
  const [scss, setScss] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const run = (text: string) => {
    if (!text.trim()) {
      setScss("");
      setError(null);
      return;
    }
    try {
      setScss(convertCssToScss(text));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't convert this input.");
    }
  };

  // Live mode: the result follows the input as you type.
  useEffect(() => {
    const t = window.setTimeout(() => run(css), 250);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [css]);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(scss);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };
  const onDownload = () => {
    const blob = new Blob([scss], { type: "text/x-scss;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "styles.scss";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  const onClear = () => {
    setCss("");
    setScss("");
    setError(null);
  };
  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = ""; // lets the same file be chosen again
    if (!f) return;
    const reader = new FileReader();
    reader.onload = (ev) => setCss(String(ev.target?.result ?? ""));
    reader.readAsText(f);
  };

  const inSize = sizeOf(css);
  const outSize = sizeOf(scss);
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

  return (
    <div className={styles.tcTool} data-bleed="true">
      <section className={styles.tcPane}>
        <header className={styles.tcHead}>
          <label>CSS input</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={() => fileRef.current?.click()}>
              Upload
            </button>
            <input ref={fileRef} type="file" accept=".css,text/css,text/plain" onChange={onFileChange} className={styles.cxHidden} tabIndex={-1} />
            <button type="button" onClick={() => setCss(SAMPLE)}>
              Sample
            </button>
            <button type="button" onClick={onClear} disabled={!css && !scss}>
              Clear
            </button>
            <button type="button" className={styles.tcPrimary} onClick={() => run(css)} disabled={!css}>
              Convert
            </button>
          </div>
        </header>
        <div className={styles.cxEditor}>
          <Editor height="100%" language="css" value={css} onChange={(value) => setCss(value ?? "")} theme={theme} beforeMount={defineThemes} loading={<Loading />} options={editorOptions} />
        </div>
        <div className={styles.tcStatus}>
          <span>
            <b>{inSize.lines}</b> {inSize.lines === 1 ? "line" : "lines"}
          </span>
          <span>
            <b>{inSize.chars}</b> {inSize.chars === 1 ? "char" : "chars"}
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
          <label>SCSS output</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={onDownload} disabled={!scss}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={onCopy} disabled={!scss}>
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>
        </header>
        <div className={styles.cxEditor}>
          <Editor height="100%" language="scss" value={scss} theme={theme} beforeMount={defineThemes} loading={<Loading />} options={{ ...editorOptions, readOnly: true, domReadOnly: true }} />
        </div>
        <div className={styles.tcStatus}>
          <span>
            <b>{outSize.lines}</b> {outSize.lines === 1 ? "line" : "lines"}
          </span>
          <span>
            <b>{outSize.chars}</b> {outSize.chars === 1 ? "char" : "chars"}
          </span>
        </div>
      </section>
    </div>
  );
};

export default CSSToSCSSConverter;
