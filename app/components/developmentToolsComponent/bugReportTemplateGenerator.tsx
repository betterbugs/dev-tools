"use client";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AimOutlined,
  ApiOutlined,
  CheckCircleFilled,
  CloseOutlined,
  CopyOutlined,
  DownloadOutlined,
  GlobalOutlined,
  MobileOutlined,
  PlusOutlined,
  ThunderboltOutlined,
} from "@ant-design/icons";
import { Extension_URL } from "../../libs/constants";
import { detectBrowser } from "../../libs/helpers";
import { trackEvent, PAGE_TYPE, getRuntimePlatform } from "../../libs/analytics";
import {
  ENVIRONMENT_FIELDS,
  FREQUENCIES,
  OUTPUTS,
  PRIORITIES,
  SEVERITIES,
  TEMPLATES,
  BugReport,
  OutputType,
  TemplateType,
  buildDocx,
  buildXlsx,
  checkReport,
  detectEnvironment,
  emptyReport,
  exampleReport,
  formatReport,
  githubTemplateFile,
} from "../../libs/bugReport";

const FIELD =
  "w-full px-3 bg-black/90 border border-white/20 rounded-lg text-white text-sm transition-colors focus:border-primary focus:outline-none";
const INPUT = `${FIELD} h-10`;
const AREA = `${FIELD} py-2 min-h-[104px] resize-y`;
const GHOST =
  "h-9 px-3 rounded-lg border border-white/20 text-white text-sm font-semibold transition-colors hover:border-primary";
const CARD = "rounded-2xl border border-white/10 bg-black/20 p-4 md:p-5 space-y-3";
// thin rounded scrollbar without the arrow buttons
const SCROLL =
  "[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-primary/50";

const TEMPLATE_ICONS: Record<TemplateType, React.ReactNode> = {
  web: <GlobalOutlined />,
  mobile: <MobileOutlined />,
  api: <ApiOutlined />,
  minimal: <ThunderboltOutlined />,
};

const SEVERITY_COLORS: Record<string, string> = {
  Critical: "#ef4444",
  Major: "#f97316",
  Minor: "#eab308",
  Trivial: "#94a3b8",
};

// which field fixes each message of the report check
const FIX_TARGETS: Record<string, string> = {
  "No steps to reproduce": "brt-step-0",
  "Actual result is empty": "brt-actual",
  "Actual result has no error message": "brt-actual",
  "Expected result is empty": "brt-expected",
  "Environment is empty": "brt-environment",
  "Title is empty": "brt-title",
};
const CHECKS = 5;

type View = "preview" | OutputType;

const save = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
};

// a row of pills; clicking the selected one clears it
const Pills = ({
  label,
  values,
  value,
  onChange,
  colors,
}: {
  label: string;
  values: string[];
  value: string;
  onChange: (value: string) => void;
  colors?: Record<string, string>;
}) => (
  <div className="space-y-1" role="group" aria-label={label}>
    <div className="text-sm">{label}</div>
    <div className="flex flex-wrap gap-2">
      {values.map((v) => {
        const active = value === v;
        const color = colors?.[v];
        return (
          <button
            key={v}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(active ? "" : v)}
            style={active && color ? { backgroundColor: color, borderColor: color } : undefined}
            className={`h-9 px-3 rounded-full border text-sm transition-all ${
              active
                ? "border-primary bg-primary text-black font-bold"
                : "border-white/20 text-white/70 hover:border-primary"
            }`}
          >
            {color && !active && (
              <span className="inline-block h-2 w-2 rounded-full mr-2" style={{ backgroundColor: color }} />
            )}
            {v}
          </button>
        );
      })}
    </div>
  </div>
);

const SectionTitle = ({ number, title, children }: { number: number; title: string; children?: React.ReactNode }) => (
  <div className="flex flex-wrap items-center justify-between gap-2">
    <div className="flex items-center gap-3">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-primary text-sm font-bold text-black">
        {number}
      </span>
      <span className="text-base font-semibold">{title}</span>
    </div>
    {children}
  </div>
);

// the report drawn the way it will look as a ticket
const Ticket = ({ report }: { report: BugReport }) => {
  const minimal = report.template === "minimal";
  const color = (!minimal && SEVERITY_COLORS[report.severity]) || "#00da92";
  const steps = report.steps.map((s) => s.trim()).filter(Boolean);
  const chips = ENVIRONMENT_FIELDS[report.template].filter((f) => report.environment[f.key]?.trim());
  const empty = <span className="text-white/50 italic">Not filled in yet</span>;
  const heading = "text-xs font-semibold uppercase tracking-wider text-white/50";
  const tags = minimal ? [] : [report.severity, report.priority, report.frequency].filter(Boolean);
  const extras = [
    { label: "Attachments", text: minimal ? "" : report.attachments.trim() },
    { label: "Notes", text: report.notes.trim() },
  ].filter((extra) => extra.text);

  return (
    <div className="rounded-xl border border-white/10 overflow-hidden">
      <div className="h-1.5 transition-colors" style={{ backgroundColor: color }} />
      <div className="p-4 space-y-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="font-mono text-white/50">BUG</span>
            {tags.map((tag) => (
              <span key={tag} className="rounded-full border border-white/20 px-2 py-0.5 text-white/80">
                {tag}
              </span>
            ))}
          </div>
          <div className="text-lg font-semibold leading-snug break-words">
            {report.title.trim() || <span className="text-white/50">Your bug title appears here</span>}
          </div>
          {chips.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {chips.map((f) => (
                <span key={f.key} title={f.label} className="max-w-full truncate rounded-md bg-white/10 px-2 py-1 text-xs text-white/80">
                  {report.environment[f.key]}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <div className={heading}>Steps to reproduce</div>
          {steps.length ? (
            <ol>
              {steps.map((step, i) => (
                <li key={i} className="relative flex gap-3 pb-3 last:pb-0">
                  {i < steps.length - 1 && <span className="absolute left-[9px] top-5 bottom-0 w-px bg-primary/40" />}
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-primary text-[11px] text-primary">
                    {i + 1}
                  </span>
                  <span className="min-w-0 text-sm break-words">{step}</span>
                </li>
              ))}
            </ol>
          ) : (
            <div className="text-sm">{empty}</div>
          )}
        </div>

        {[
          { label: "Expected result", text: report.expected.trim(), accent: "#00da92" },
          { label: "Actual result", text: report.actual.trim(), accent: "#ef4444" },
        ].map((result) => (
          <div key={result.label} className="rounded-lg bg-black/20 border-l-4 p-3 space-y-1" style={{ borderLeftColor: result.accent }}>
            <div className={heading}>{result.label}</div>
            <div className="text-sm whitespace-pre-wrap break-words">{result.text || empty}</div>
          </div>
        ))}

        {extras.map((extra) => (
          <div key={extra.label} className="space-y-1">
            <div className={heading}>{extra.label}</div>
            <div className="text-sm whitespace-pre-wrap break-words text-white/80">{extra.text}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

const BugReportTemplateGenerator = () => {
  const [report, setReport] = useState<BugReport>(() => emptyReport());
  const [view, setView] = useState<View>("preview");
  const [copied, setCopied] = useState(false);
  const [browser, setBrowser] = useState("chrome");
  const stepInputs = useRef<(HTMLInputElement | null)[]>([]);
  // index of the step that should take focus after it is added
  const [focusStep, setFocusStep] = useState<number | null>(null);

  useEffect(() => {
    setBrowser(detectBrowser());
  }, []);

  useEffect(() => {
    if (focusStep === null) return;
    stepInputs.current[focusStep]?.focus();
    setFocusStep(null);
  }, [focusStep]);

  const missing = checkReport(report);
  const score = Math.round(((CHECKS - missing.length) / CHECKS) * 100);
  const scoreColor = score === 100 ? "#00da92" : score >= 60 ? "#eab308" : "#f97316";
  // the ticket preview copies as Markdown
  const output: OutputType = view === "preview" ? "markdown" : view;
  const text = formatReport(report, output);
  const minimal = report.template === "minimal";
  const outputName = view === "preview" ? "as Markdown" : OUTPUTS.find((o) => o.value === view)?.label;

  const update = <K extends keyof BugReport>(key: K, value: BugReport[K]) =>
    setReport((r) => ({ ...r, [key]: value }));
  const setEnvironment = (values: Record<string, string>) =>
    setReport((r) => ({ ...r, environment: { ...r.environment, ...values } }));

  const goTo = (item: string) => {
    const target =
      FIX_TARGETS[item] === "brt-environment"
        ? `brt-env-${ENVIRONMENT_FIELDS[report.template][0].key}`
        : FIX_TARGETS[item];
    const field = document.getElementById(target);
    field?.scrollIntoView({ behavior: "smooth", block: "center" });
    field?.focus({ preventScroll: true });
  };

  const addStep = (after: number) => {
    update("steps", [...report.steps.slice(0, after + 1), "", ...report.steps.slice(after + 1)]);
    setFocusStep(after + 1);
  };

  const detect = () => {
    const found = detectEnvironment();
    if (report.template === "minimal") {
      setEnvironment({ summary: [found.browser, found.os, found.screen, found.url].filter(Boolean).join(", ") });
      return;
    }
    // only fill the fields this template shows
    const shown = ENVIRONMENT_FIELDS[report.template].map((f) => f.key);
    setEnvironment(Object.fromEntries(Object.entries(found).filter(([name]) => shown.includes(name))));
  };

  const copy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const downloadMarkdown = () => {
    const isGithub = output === "github";
    const body = isGithub ? githubTemplateFile(report) : formatReport(report, "markdown");
    save(new Blob([body], { type: "text/markdown;charset=utf-8" }), isGithub ? "bug_report.md" : "bug-report.md");
  };

  const textarea = (
    id: string,
    label: string,
    name: "expected" | "actual" | "attachments" | "notes",
    placeholder: string,
    accent?: string
  ) => (
    <div className="space-y-1">
      <label htmlFor={id} className="text-sm">
        {accent && <span className="inline-block h-2 w-2 rounded-full mr-2" style={{ backgroundColor: accent }} />}
        {label}
      </label>
      <textarea id={id} value={report[name]} onChange={(e) => update(name, e.target.value)} placeholder={placeholder} className={AREA} />
    </div>
  );

  return (
    <div className="md:mt-8 mt-4 text-white">
      <div className="w-full bg-[#FFFFFF1A] rounded-2xl shadow-lg p-4 md:p-6 space-y-5">
        {/* Template tiles and quick actions */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="grid grid-cols-2 sm:flex gap-2 w-full sm:w-auto" role="group" aria-label="Template type">
            {TEMPLATES.map((t) => (
              <button
                key={t.value}
                type="button"
                aria-pressed={report.template === t.value}
                onClick={() => update("template", t.value)}
                className={`h-11 px-4 rounded-xl border text-sm flex items-center justify-center gap-2 transition-all ${
                  report.template === t.value
                    ? "border-primary bg-primary text-black font-bold"
                    : "border-white/20 text-white/70 hover:border-primary"
                }`}
              >
                <span className="text-lg leading-none">{TEMPLATE_ICONS[t.value]}</span>
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => setReport(exampleReport())} className={GHOST}>
              Load example
            </button>
            <button type="button" onClick={() => setReport(emptyReport(report.template))} className={`${GHOST} hover:!border-red`}>
              Clear
            </button>
          </div>
        </div>

        {/* Report check as a strength meter */}
        <div className="rounded-2xl border border-white/10 bg-black/20 p-4 space-y-3" aria-live="polite">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold">Report check</span>
            <span className="font-bold tabular-nums" style={{ color: scoreColor }}>
              {score}%
            </span>
          </div>
          <div
            className="h-2 rounded-full bg-white/10 overflow-hidden"
            role="progressbar"
            aria-label="Report completeness"
            aria-valuenow={score}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${score}%`, backgroundColor: scoreColor }} />
          </div>
          {missing.length ? (
            <div className="flex flex-wrap gap-2">
              {missing.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => goTo(item)}
                  title="Go to this field"
                  className="rounded-full border border-[#d97706] px-3 py-1 text-xs text-[#d97706] transition-transform hover:-translate-y-0.5"
                >
                  <AimOutlined className="mr-1.5" />
                  {item}
                </button>
              ))}
            </div>
          ) : (
            <p className="text-sm text-primary">
              <CheckCircleFilled className="mr-2" />
              Nothing missing. Ready to copy.
            </p>
          )}
        </div>

        <div className="grid lg:grid-cols-2 gap-5 items-start">
          {/* Form */}
          <div className="space-y-4 min-w-0">
            <div className={CARD}>
              <SectionTitle number={1} title="What broke" />
              <div className="space-y-1">
                <label htmlFor="brt-title" className="text-sm">Title</label>
                <input id="brt-title" value={report.title} onChange={(e) => update("title", e.target.value)} placeholder="Checkout button does nothing on Safari 17" className={INPUT} />
              </div>
              {!minimal && (
                <>
                  <Pills label="Severity" values={SEVERITIES} value={report.severity} onChange={(v) => update("severity", v)} colors={SEVERITY_COLORS} />
                  <Pills label="Priority" values={PRIORITIES} value={report.priority} onChange={(v) => update("priority", v)} />
                  <Pills label="How often" values={FREQUENCIES} value={report.frequency} onChange={(v) => update("frequency", v)} />
                </>
              )}
            </div>

            <div className={CARD}>
              <SectionTitle number={2} title="Environment">
                {report.template !== "api" && (
                  <button type="button" onClick={detect} className={GHOST}>
                    Detect my environment
                  </button>
                )}
              </SectionTitle>
              <div className={`grid gap-3 ${minimal ? "" : "sm:grid-cols-2"}`}>
                {ENVIRONMENT_FIELDS[report.template].map((field) => {
                  const id = `brt-env-${field.key}`;
                  return (
                    <div key={`${report.template}-${field.key}`} className={`space-y-1 ${field.multiline ? "sm:col-span-2" : ""}`}>
                      <label htmlFor={id} className="text-sm">{field.label}</label>
                      {field.multiline ? (
                        <textarea id={id} value={report.environment[field.key] ?? ""} onChange={(e) => setEnvironment({ [field.key]: e.target.value })} placeholder={field.placeholder} className={`${AREA} font-mono`} />
                      ) : (
                        <input id={id} value={report.environment[field.key] ?? ""} onChange={(e) => setEnvironment({ [field.key]: e.target.value })} placeholder={field.placeholder} className={INPUT} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className={CARD}>
              <SectionTitle number={3} title="Steps to reproduce" />
              <ol>
                {report.steps.map((step, i) => (
                  <li key={i} className="relative flex items-center gap-2 pb-2">
                    {i < report.steps.length - 1 && <span className="absolute left-[11px] top-8 -bottom-2 w-px bg-primary/40" />}
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-primary text-xs text-primary">
                      {i + 1}
                    </span>
                    <input
                      id={`brt-step-${i}`}
                      ref={(el) => {
                        stepInputs.current[i] = el;
                      }}
                      value={step}
                      aria-label={`Step ${i + 1}`}
                      placeholder={i === 0 ? "Go to /cart" : "Next action"}
                      onChange={(e) => update("steps", report.steps.map((s, at) => (at === i ? e.target.value : s)))}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          addStep(i);
                        }
                      }}
                      className={`${INPUT} min-w-0`}
                    />
                    <button
                      type="button"
                      aria-label={`Remove step ${i + 1}`}
                      disabled={report.steps.length === 1}
                      onClick={() => update("steps", report.steps.filter((_, at) => at !== i))}
                      className="h-8 w-8 shrink-0 rounded-md text-white/50 hover:text-red disabled:opacity-20"
                    >
                      <CloseOutlined />
                    </button>
                  </li>
                ))}
              </ol>
              <button type="button" onClick={() => addStep(report.steps.length - 1)} className="w-full h-9 rounded-lg border border-dashed border-white/20 text-sm text-white/70 transition-colors hover:border-primary">
                <PlusOutlined className="mr-2" />
                Add step (or press Enter)
              </button>
            </div>

            <div className={CARD}>
              <SectionTitle number={4} title="Results and evidence" />
              {textarea("brt-expected", "Expected result", "expected", "What should happen", "#00da92")}
              {textarea("brt-actual", "Actual result", "actual", "What happened instead. Include the exact error message", "#ef4444")}
              {!minimal && textarea("brt-attachments", "Attachments", "attachments", "Links to screenshots, recordings or logs")}
              {textarea("brt-notes", "Notes", "notes", "Anything else: workaround, first seen, related tickets")}
            </div>
          </div>

          {/* Live ticket, stays in view while typing */}
          <div className="lg:sticky lg:top-24 min-w-0 rounded-2xl border border-white/10 bg-black/20 p-4 space-y-3">
            <div className="flex flex-wrap gap-1" role="tablist" aria-label="Output format">
              {[{ value: "preview" as View, label: "Preview" }, ...OUTPUTS].map((o) => (
                <button
                  key={o.value}
                  type="button"
                  role="tab"
                  aria-selected={view === o.value}
                  onClick={() => setView(o.value)}
                  className={`h-9 px-3 rounded-lg text-sm transition-colors ${
                    view === o.value ? "bg-white/10 text-white font-semibold" : "text-white/60 hover:text-primary"
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>

            <div className={`max-h-[min(560px,60vh)] overflow-auto ${SCROLL}`}>
              {view === "preview" ? (
                <Ticket report={report} />
              ) : (
                <pre className="min-h-[240px] whitespace-pre-wrap break-words rounded-xl border border-white/10 p-4 text-sm font-mono">
                  {text}
                </pre>
              )}
            </div>

            <button type="button" onClick={copy} className="w-full h-11 rounded-xl bg-primary hover:bg-primary/80 text-black font-bold transition-colors">
              <CopyOutlined className="mr-2" />
              {copied ? "Copied!" : `Copy ${outputName}`}
            </button>
            <div className="grid grid-cols-3 gap-2">
              <button type="button" onClick={downloadMarkdown} className={GHOST}>
                <DownloadOutlined className="mr-1.5" />.md
              </button>
              <button type="button" onClick={async () => save(await buildDocx(report), "bug-report.docx")} className={GHOST}>
                <DownloadOutlined className="mr-1.5" />.docx
              </button>
              <button type="button" onClick={async () => save(await buildXlsx(report), "bug-report.xlsx")} className={GHOST}>
                <DownloadOutlined className="mr-1.5" />.xlsx
              </button>
            </div>
            {view === "github" && (
              <p className="text-xs text-white/50">.md saves bug_report.md for .github/ISSUE_TEMPLATE</p>
            )}
          </div>
        </div>

        <p className="text-center text-sm text-white/70">
          Skip the template. BetterBugs fills in the steps, console errors, network requests and device info in one click, then sends the report to Jira.{" "}
          <Link
            target="_blank"
            href={Extension_URL}
            onClick={() =>
              trackEvent("add_to_chrome_click", {
                page_type: PAGE_TYPE,
                platform: getRuntimePlatform(),
                section_name: "Tool Output CTA",
                cta_text: browser === "edge" ? "Add to Edge" : "Add to Chrome",
              })
            }
            className="text-primary font-semibold hover:underline"
          >
            {browser === "edge" ? "Add to Edge" : "Add to Chrome"} – Free
          </Link>
        </p>
      </div>
    </div>
  );
};

export default BugReportTemplateGenerator;
