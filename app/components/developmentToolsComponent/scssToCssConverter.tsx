"use client";

import React, { useEffect, useRef, useState } from "react";
import Editor, { type BeforeMount } from "@monaco-editor/react";
import { useTheme } from "@/app/contexts/themeContext";
import styles from "../../developmentToolsStyles.module.scss";
import { MONACO_THEME_COLORS } from "../../libs/brandColors";

type VarMap = Record<string, string>;

// Extract $variables (simple: `$name: value;`) ignoring those inside braces as a best-effort heuristic
const extractScssVariables = (scss: string): VarMap => {
  const map: VarMap = {};
  const varRegex = /\$([A-Za-z0-9_-]+)\s*:\s*([^;]+);/g;
  let m: RegExpExecArray | null;
  while ((m = varRegex.exec(scss)) !== null) {
    const name = m[1];
    const value = m[2].trim();
    if (!(name in map)) map[name] = value;
  }
  return map;
};

const replaceVars = (scss: string, vars: VarMap): string => {
  let out = scss;
  // remove variable declarations themselves
  out = out.replace(/\$[A-Za-z0-9_-]+\s*:[^;]+;\s*/g, "");
  for (const key of Object.keys(vars)) {
    const re = new RegExp(`\\$${key}(?![A-Za-z0-9_-])`, "g");
    out = out.replace(re, vars[key]);
  }
  return out;
};

// Comments are swapped for word-only placeholders (__CMT0__ ...) before parsing, so braces or
// semicolons inside them cannot confuse the parser, then put back in the output.
// "// line" comments are written as "/* line */" because CSS has no line comments.
const CMT = /^__CMT\d+__$/;
const isComment = (s: string) => CMT.test(s.trim());

const protectComments = (src: string): { text: string; comments: string[] } => {
  const comments: string[] = [];
  let out = "";
  let i = 0;
  let quote = "";
  let paren = 0;
  const lastSignificant = () => out.replace(/\s+$/, "").slice(-1);
  const stash = (text: string) => `__CMT${comments.push(text) - 1}__`;

  while (i < src.length) {
    const ch = src[i];
    const nx = src[i + 1];
    if (quote) {
      out += ch;
      if (ch === "\\") {
        out += nx ?? "";
        i += 2;
        continue;
      }
      if (ch === quote) quote = "";
      i++;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      out += ch;
      i++;
      continue;
    }
    if (ch === "(") paren++;
    else if (ch === ")") paren = Math.max(0, paren - 1);

    if (ch === "/" && nx === "*") {
      const end = src.indexOf("*/", i + 2);
      const stop = end === -1 ? src.length : end + 2;
      const text = src.slice(i, stop);
      const prev = lastSignificant();
      // a comment on its own (after ; { } or at the start) is a separate item; one inside a value stays inline
      if (paren === 0 && (prev === "" || prev === ";" || prev === "{" || prev === "}")) out += `${stash(text)};`;
      else out += stash(text);
      i = stop;
      continue;
    }
    if (ch === "/" && nx === "/" && paren === 0) {
      const end = src.indexOf("\n", i);
      const stop = end === -1 ? src.length : end;
      const body = src.slice(i + 2, stop).trim().replace(/\*\//g, "* /");
      const prev = lastSignificant();
      const lead = prev === "" || prev === ";" || prev === "{" || prev === "}" ? "" : ";";
      out += `${lead}${stash(`/* ${body} */`)};`;
      i = stop;
      continue;
    }
    out += ch;
    i++;
  }
  return { text: out, comments };
};

// Split on ";" but not inside quotes or parentheses (e.g. url(data:image/png;base64,...)).
const splitTopLevel = (s: string): string[] => {
  const parts: string[] = [];
  let buf = "";
  let quote = "";
  let paren = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quote) {
      buf += ch;
      if (ch === "\\") {
        buf += s[i + 1] ?? "";
        i++;
      } else if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(") paren++;
    else if (ch === ")") paren = Math.max(0, paren - 1);
    if (ch === ";" && paren === 0) {
      parts.push(buf);
      buf = "";
    } else buf += ch;
  }
  parts.push(buf);
  return parts;
};

// Very small SCSS flattener: nested selectors, & parent reference, @media-style blocks
const flattenNesting = (scss: string): string => {
  type Node = { selector: string; leading: string[]; decls: string[]; children: Node[] };

  const tokens: string[] = [];
  // Tokenize braces to help parsing (braces inside strings / url() are left alone)
  let buf = "";
  let quote = "";
  let paren = 0;
  for (let i = 0; i < scss.length; i++) {
    const ch = scss[i];
    if (quote) {
      buf += ch;
      if (ch === "\\") {
        buf += scss[i + 1] ?? "";
        i++;
      } else if (ch === quote) quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(") paren++;
    else if (ch === ")") paren = Math.max(0, paren - 1);
    if ((ch === "{" || ch === "}") && paren === 0) {
      if (buf.trim().length) tokens.push(buf);
      tokens.push(ch);
      buf = "";
    } else {
      buf += ch;
    }
  }
  if (buf.trim().length) tokens.push(buf);

  const root: Node = { selector: "", leading: [], decls: [], children: [] };
  const stack: Node[] = [root];

  const trimSelector = (s: string) => s.replace(/\s+/g, " ").trim();
  const cleanDecls = (parts: string[]) => parts.map((p) => p.trim()).filter(Boolean);

  let i = 0;
  while (i < tokens.length) {
    const tok = tokens[i++];
    if (tok === "}") {
      if (stack.length > 1) stack.pop();
      continue;
    }
    if (tok === "{") continue;
    const current = stack[stack.length - 1];
    const parts = splitTopLevel(tok);
    if (tokens[i] === "{") {
      // Text before "{": the last piece is the new selector, comments right before it belong to
      // that rule, and anything earlier is declarations of the current block (they followed a nested rule).
      const selector = parts.pop() ?? "";
      const leading: string[] = [];
      while (parts.length && isComment(parts[parts.length - 1])) leading.unshift(parts.pop()!.trim());
      current.decls.push(...cleanDecls(parts));
      const node: Node = { selector: trimSelector(selector), leading, decls: [], children: [] };
      current.children.push(node);
      stack.push(node);
      i++; // consume '{'
    } else {
      current.decls.push(...cleanDecls(parts));
    }
  }

  const indent = (ls: string[]) => ls.map((l) => (l ? `  ${l}` : l));
  const declLines = (n: Node) => n.decls.map((d) => (isComment(d) ? `  ${d}` : `  ${d};`));
  const trimEnd = (ls: string[]) => {
    const copy = [...ls];
    while (copy.length && copy[copy.length - 1] === "") copy.pop();
    return copy;
  };
  // @keyframes / @font-face etc.: print as written, no selector merging
  const emitRaw = (n: Node): string[] => [
    ...n.leading,
    `${n.selector} {`,
    ...declLines(n),
    ...trimEnd(n.children.flatMap((c) => indent(emitRaw(c)))),
    "}",
    "",
  ];

  const emit = (node: Node, parents: string[]): string[] => {
    const out: string[] = [];
    const parentPath = parents.filter(Boolean).join(" ");
    for (const child of node.children) {
      const rawSel = child.selector;

      if (rawSel.startsWith("@")) {
        const name = rawSel.slice(1).split(/[\s(]/)[0].toLowerCase();
        if (["media", "supports", "container", "layer"].includes(name)) {
          const inner: string[] = [];
          if (child.decls.length && parentPath) inner.push(`${parentPath} {`, ...declLines(child), "}", "");
          inner.push(...emit(child, parents));
          out.push(...child.leading, `${rawSel} {`, ...indent(trimEnd(inner)), "}", "");
        } else {
          out.push(...emitRaw(child));
        }
        continue;
      }

      const fullSelector = rawSel.indexOf("&") >= 0
        ? rawSel.replace(/&/g, parentPath)
        : (parentPath ? `${parentPath} ${rawSel}` : rawSel);

      out.push(...child.leading);
      if (child.decls.length) {
        out.push(`${fullSelector} {`, ...declLines(child), "}", "");
      }
      out.push(...emit(child, [fullSelector]));
    }
    return out;
  };

  const lines = emit(root, []);
  // comments at the very end of the file (or outside any rule)
  const loose = root.decls.filter(isComment);
  if (loose.length) lines.push(...loose);
  return lines.join("\n").trim();
};

const transpileScssToCss = (scss: string): string => {
  const { text, comments } = protectComments(scss);
  const vars = extractScssVariables(text);
  const replaced = replaceVars(text, vars);
  const css = flattenNesting(replaced);
  return css.replace(/__CMT(\d+)__/g, (_, n) => comments[Number(n)] ?? "");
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

const SAMPLE = `$primary: teal;
header {
  color: $primary;
  nav { display: flex; }
}
.button {
  &--primary { color: $primary; }
}`;

const sizeOf = (text: string) => ({ lines: text ? text.split("\n").length : 0, chars: text.length });

const ScssToCssConverter = () => {
  const { isLightTheme } = useTheme();
  const [scss, setScss] = useState("");
  const [css, setCss] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const run = (text: string) => {
    if (!text.trim()) {
      setCss("");
      setError(null);
      return;
    }
    try {
      setCss(transpileScssToCss(text));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't convert this input.");
    }
  };

  // Live mode: the result follows the input as you type.
  useEffect(() => {
    const t = window.setTimeout(() => run(scss), 250);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scss]);

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(css);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };
  const onDownload = () => {
    const blob = new Blob([css], { type: "text/css;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "styles.css";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };
  const onClear = () => {
    setScss("");
    setCss("");
    setError(null);
  };
  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = ""; // lets the same file be chosen again
    if (!f) return;
    const reader = new FileReader();
    reader.onload = (ev) => setScss(String(ev.target?.result ?? ""));
    reader.readAsText(f);
  };

  const inSize = sizeOf(scss);
  const outSize = sizeOf(css);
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
          <label>SCSS input</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={() => fileRef.current?.click()}>
              Upload
            </button>
            <input ref={fileRef} type="file" accept=".scss,text/x-scss,text/plain" onChange={onFileChange} className={styles.cxHidden} tabIndex={-1} />
            <button type="button" onClick={() => setScss(SAMPLE)}>
              Sample
            </button>
            <button type="button" onClick={onClear} disabled={!scss && !css}>
              Clear
            </button>
            <button type="button" className={styles.tcPrimary} onClick={() => run(scss)} disabled={!scss}>
              Convert
            </button>
          </div>
        </header>
        <div className={styles.cxEditor}>
          <Editor height="100%" language="scss" value={scss} onChange={(value) => setScss(value ?? "")} theme={theme} beforeMount={defineThemes} loading={<Loading />} options={editorOptions} />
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
          <label>CSS output</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={onDownload} disabled={!css}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={onCopy} disabled={!css}>
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>
        </header>
        <div className={styles.cxEditor}>
          <Editor height="100%" language="css" value={css} theme={theme} beforeMount={defineThemes} loading={<Loading />} options={{ ...editorOptions, readOnly: true, domReadOnly: true }} />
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

export default ScssToCssConverter;
