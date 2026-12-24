"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";
import ga from "./css/toolsGroupA.module.scss";

type Issue = { type: "error" | "warning"; message: string; selector?: string };

const SAMPLE =
  "<!doctype html>\n<html lang=\"en\"><head><meta charset=\"utf-8\"><title>Sample</title></head><body><h1>Hello</h1><img src=\"image.png\"><a href=\"#\">Link</a></body></html>";

const ArrowRight = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const runValidation = (html: string): Issue[] => {
  const issues: Issue[] = [];
  if (!html.trim()) return issues;

  // 1) Check doctype
  if (!/^\s*<!doctype\s+html/i.test(html)) {
    issues.push({ type: "warning", message: "Missing <!doctype html> at the top" });
  }

  // 2) Parse using DOMParser
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, "text/html");

  // 3) Find images without alt
  doc.querySelectorAll("img").forEach((img, i) => {
    if (!img.hasAttribute("alt")) {
      issues.push({ type: "warning", message: "<img> missing alt attribute", selector: `img:nth-of-type(${i + 1})` });
    }
  });

  // 4) Links with empty href
  doc.querySelectorAll("a").forEach((a, i) => {
    const href = a.getAttribute("href");
    if (!href || href.trim() === "#") {
      issues.push({ type: "warning", message: "<a> has empty or placeholder href", selector: `a:nth-of-type(${i + 1})` });
    }
  });

  // 5) Elements with duplicated IDs
  const ids: Record<string, number> = {};
  doc.querySelectorAll("[id]").forEach((el) => {
    const id = el.getAttribute("id") || "";
    ids[id] = (ids[id] || 0) + 1;
  });
  Object.entries(ids).forEach(([id, count]) => {
    if (count > 1) issues.push({ type: "error", message: `Duplicate id="${id}" found ${count} times` });
  });

  // 6) Deprecated tags
  const deprecated = ["center", "font", "marquee", "bgsound"];
  deprecated.forEach((tag) => {
    const found = doc.getElementsByTagName(tag);
    if (found.length) issues.push({ type: "warning", message: `Deprecated <${tag}> tag used (${found.length} times)` });
  });

  return issues;
};

const HTMLValidator: React.FC = () => {
  const [html, setHtml] = useState<string>(SAMPLE);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [validated, setValidated] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const summary = useMemo(() => {
    const errors = issues.filter((i) => i.type === "error").length;
    const warnings = issues.filter((i) => i.type === "warning").length;
    return { errors, warnings };
  }, [issues]);

  const reportText = () =>
    issues.map((i) => `${i.type.toUpperCase()}: ${i.message}${i.selector ? ` (${i.selector})` : ""}`).join("\n");

  const onValidate = () => {
    setIssues(runValidation(html));
    setValidated(true);
  };

  const onUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setHtml(String(reader.result || ""));
    reader.readAsText(file);
    e.currentTarget.value = "";
  };

  const copyReport = async () => {
    try {
      await navigator.clipboard.writeText(reportText() || "No issues found");
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1200);
    } catch {
      /* clipboard unavailable */
    }
  };

  const downloadReport = () => {
    const blob = new Blob([reportText()], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "html-validation-report.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const lineCount = html ? html.split("\n").length : 0;

  return (
    <div className={styles.tcTool} data-bleed="true">
      <section className={styles.tcPane}>
        <header className={styles.tcHead}>
          <label htmlFor="hv-input">HTML</label>
          <div className={styles.tcActions}>
            <input ref={fileRef} type="file" accept=".html,.htm,.txt" onChange={onUpload} className={styles.cxHidden} tabIndex={-1} />
            <button type="button" onClick={() => fileRef.current?.click()}>
              Upload
            </button>
            <button type="button" onClick={() => setHtml(SAMPLE)}>
              Sample
            </button>
            <button
              type="button"
              onClick={() => {
                setHtml("");
                setIssues([]);
                setValidated(false);
              }}
              disabled={!html && !validated}
            >
              Clear
            </button>
            <button type="button" className={styles.tcPrimary} onClick={onValidate} disabled={!html.trim()}>
              Validate
            </button>
          </div>
        </header>
        <textarea
          id="hv-input"
          className={ga.gaCode}
          value={html}
          onChange={(e) => setHtml(e.target.value)}
          placeholder="Paste HTML to validate..."
          spellCheck={false}
          wrap="off"
        />
        <div className={styles.tcStatus}>
          <span>
            <b>{lineCount}</b> {lineCount === 1 ? "line" : "lines"}
          </span>
          <span>
            <b>{html.length}</b> {html.length === 1 ? "char" : "chars"}
          </span>
        </div>
      </section>

      <div className={styles.tcDivider} aria-hidden="true">
        <span>
          <ArrowRight />
        </span>
      </div>

      <section className={styles.tcPane} data-out="true">
        <header className={styles.tcHead}>
          <label>Results</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={downloadReport} disabled={!validated}>
              Download report
            </button>
            <button type="button" className={styles.tcPrimary} onClick={copyReport} disabled={!validated}>
              {copied ? "Copied ✓" : "Copy report"}
            </button>
          </div>
        </header>
        <div className={`${ga.gaBody} ${styles.scrollbar}`}>
          <div className={ga.gaChips}>
            <span className={ga.gaChip} data-kind="error">
              Errors: {summary.errors}
            </span>
            <span className={ga.gaChip} data-kind="warning">
              Warnings: {summary.warnings}
            </span>
          </div>
          {issues.length ? (
            <ul className={ga.gaList}>
              {issues.map((i, idx) => (
                <li key={idx} className={ga.gaIssue} data-kind={i.type}>
                  <b>{i.type}</b>
                  <span>{i.message}</span>
                  {i.selector && <small>{i.selector}</small>}
                </li>
              ))}
            </ul>
          ) : validated ? (
            <div className={ga.gaVerdict} data-ok="true">
              No issues found
            </div>
          ) : (
            <p className={ga.gaEmpty}>No issues found yet. Paste HTML and run Validate.</p>
          )}
        </div>
        <div className={styles.tcStatus}>
          <span>
            <b>{issues.length}</b> {issues.length === 1 ? "issue" : "issues"}
          </span>
        </div>
      </section>
    </div>
  );
};

export default HTMLValidator;
