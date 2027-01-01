"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CheckOutlined, CopyOutlined, DownloadOutlined, ExportOutlined } from "@ant-design/icons";
import { Extension_URL } from "../../libs/constants";
import { detectBrowser } from "../../libs/helpers";
import { trackEvent, PAGE_TYPE, getRuntimePlatform } from "../../libs/analytics";
import { MAX_LIMIT_BYTES, SizeUnit, clearScratch, toBytes } from "../../libs/testFileGenerator";
import {
  MAX_PDF_PAGES,
  Orientation,
  PAPERS,
  Paper,
  PdfContent,
  PdfSettings,
  buildDummyPdf,
  smallestPdf,
} from "../../libs/pdfMaker";
import FILES from "../../libs/samplePdfFiles.json";

const FOLDER = `${process.env.NEXT_ENV === "PRODUCTION" ? "/development-tools" : ""}/sample-pdfs`;
const INPUT = "h-10 px-3 bg-black/90 border border-white/20 rounded-lg text-white text-sm";
const BUTTON =
  "h-11 px-5 rounded-xl text-sm font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed";
const CARD = "rounded-xl border border-white/10 bg-black/20 transition-all hover:-translate-y-0.5 hover:border-primary";
const chip = (active: boolean) =>
  `rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors ${
    active ? "border-primary bg-primary/15 text-primary" : "border-white/10 bg-black/20 text-white/70 hover:border-white/20"
  }`;

const TABS = ["By size", "By pages", "Edge cases"] as const;
const SIZES: { size: number; unit: SizeUnit; pages: number }[] = [
  { size: 100, unit: "KB", pages: 1 },
  { size: 1, unit: "MB", pages: 5 },
  { size: 5, unit: "MB", pages: 10 },
  { size: 10, unit: "MB", pages: 5 },
  { size: 25, unit: "MB", pages: 20 },
  { size: 50, unit: "MB", pages: 50 },
  { size: 100, unit: "MB", pages: 100 },
];
const PAGE_COUNTS = [1, 10, 50, 100, 500, 1000];
const EDGES: { key: keyof typeof FILES.files; title: string; checks: string; mark: string }[] = [
  { key: "blank", title: "Blank PDF", checks: "Previews with nothing to show", mark: "□" },
  { key: "password", title: "Password-protected", checks: "Does your app ask, reject or crash?", mark: "✱✱" },
  { key: "form", title: "Fillable form fields", checks: "Fields survive upload and flattening", mark: "▭✓" },
  { key: "scanned", title: "Scanned (image only)", checks: "Text search returns nothing", mark: "▦" },
  { key: "mixed", title: "Mixed page sizes", checks: "Viewer layout, printing, thumbnails", mark: "▯▭" },
  { key: "corrupt", title: "Corrupt (truncated)", checks: "A clear error, not a blank screen", mark: "✂" },
  { key: "extension", title: "Wrong extension", checks: "A PNG saved as .pdf", mark: "PNG" },
  { key: "longName", title: "Long file name", checks: "Spaces and accents in paths and links", mark: "é ñ" },
];
const CONTENTS: { value: PdfContent; label: string }[] = [
  { value: "text", label: "Numbered pages with text" },
  { value: "blank", label: "Blank pages" },
  { value: "mixed", label: "Text and images" },
];
const UNITS: { value: SizeUnit; label: string }[] = [
  { value: "B", label: "Bytes" },
  { value: "KB", label: "KB" },
  { value: "MB", label: "MB" },
  { value: "KiB", label: "KiB" },
  { value: "MiB", label: "MiB" },
];
const QUICK = [1, 5, 10, 25, 50, 100];

const number = (value: number) => value.toLocaleString("en-US");

const save = (url: string, name: string) => {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="space-y-2">
    <div className="text-xs font-semibold uppercase tracking-wider text-white/50">{label}</div>
    {children}
  </div>
);

// a sheet of paper with a folded corner
const Sheet = ({ label, stack = false }: { label: string; stack?: boolean }) => (
  <span aria-hidden="true" className="relative inline-block h-16 w-12">
    {stack && <span className="absolute -right-1.5 top-1.5 h-full w-full rounded-md border border-white/20 bg-white/5" />}
    <span className="absolute inset-0 flex items-end justify-center rounded-md rounded-tr-xl border-2 border-primary bg-black/90 pb-1.5 text-[11px] font-bold text-primary">
      {label}
    </span>
  </span>
);

// page one of the file being set up, in the chosen shape
const Preview = ({ settings, target }: { settings: PdfSettings; target: number | null }) => {
  const { width, height } = PAPERS[settings.paper];
  const landscape = settings.orientation === "landscape";
  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-white/10 bg-black/40 p-6">
      <div
        role="img"
        aria-label={`${PAPERS[settings.paper].label} ${settings.orientation} page preview`}
        className="relative transition-all"
        style={{ width: landscape ? 260 : 190, aspectRatio: landscape ? height / width : width / height }}
      >
        {settings.pages > 1 && <div className="absolute inset-0 translate-x-2 translate-y-2 rounded bg-[#cbd5d1]" />}
        {settings.pages > 10 && <div className="absolute inset-0 translate-x-4 translate-y-4 rounded bg-[#94a39d]" />}
        <div className="absolute inset-0 flex flex-col gap-1.5 overflow-hidden rounded bg-[#FFFFFF] p-4 shadow-xl">
          {settings.content !== "blank" && (
            <>
              <div className="text-[10px] font-bold text-[#111111]">Dummy PDF - page 1 of {number(settings.pages)}</div>
              {settings.content === "mixed" && (
                <div className="h-2/5 shrink-0 rounded-sm bg-gradient-to-br from-[#00da92] to-[#ff6b9a]" />
              )}
              {[92, 100, 84, 96, 70, 90, 98, 62].map((part, i) => (
                <div key={i} className="h-1 shrink-0 rounded-full bg-[#d1d5db]" style={{ width: `${part}%` }} />
              ))}
            </>
          )}
        </div>
      </div>
      <div className="text-center text-sm">
        <div className="text-2xl font-bold tabular-nums">{target ? `${number(target)} bytes` : "Smallest file"}</div>
        <div className="text-xs text-white/60">
          {number(settings.pages)} {settings.pages === 1 ? "page" : "pages"} · {PAPERS[settings.paper].label} · {settings.orientation}
        </div>
      </div>
    </div>
  );
};

interface Output {
  url: string;
  name: string;
  size: number;
  pages: number;
  pageSize: string;
  note: string;
}

const DummyPdfFile = () => {
  const [tab, setTab] = useState<(typeof TABS)[number]>("By size");
  // the ready-made file being built
  const [preparing, setPreparing] = useState("");
  const [copied, setCopied] = useState(false);

  const [pages, setPages] = useState("5");
  const [paper, setPaper] = useState<Paper>("a4");
  const [orientation, setOrientation] = useState<Orientation>("portrait");
  const [content, setContent] = useState<PdfContent>("text");
  const [size, setSize] = useState("10");
  const [unit, setUnit] = useState<SizeUnit>("MB");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [output, setOutput] = useState<Output | null>(null);
  const [error, setError] = useState("");
  const [browser, setBrowser] = useState("chrome");
  // bumped by Clear so a slow build cannot come back afterwards
  const run = useRef(0);

  useEffect(() => {
    setBrowser(detectBrowser());
    return () => void clearScratch();
  }, []);

  useEffect(() => () => {
    if (output) URL.revokeObjectURL(output.url);
  }, [output]);

  const count = Math.min(MAX_PDF_PAGES, Math.max(1, Math.floor(Number(pages)) || 1));
  const settings: PdfSettings = { pages: count, paper, orientation, content };
  const wanted = Number(size) > 0 ? toBytes(Number(size), unit) : null;
  const target = wanted && Math.min(MAX_LIMIT_BYTES, wanted);
  const sizeLabel = target ? `${size}${unit}` : "";
  const defaultName = `sample-${sizeLabel ? `${sizeLabel}-` : ""}${count}page${count === 1 ? "" : "s"}.pdf`;

  const pageFiles = useMemo(
    () =>
      PAGE_COUNTS.map((value) => ({
        pages: value,
        bytes: smallestPdf({ pages: value, paper: "a4", orientation: "portrait", content: "text" }),
      })),
    []
  );

  const download = async (id: string, fileName: string, filePages: number, bytes: number | null) => {
    setPreparing(id);
    setError("");
    try {
      const { blob } = await buildDummyPdf(
        { pages: filePages, paper: "a4", orientation: "portrait", content: "text" },
        bytes
      );
      const url = URL.createObjectURL(blob);
      save(url, fileName);
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      setError("The file could not be made. Your browser may be low on memory or disk space.");
    }
    setPreparing("");
  };

  const create = async () => {
    const id = ++run.current;
    setPages(String(count));
    setError("");
    setOutput(null);
    setBusy(true);
    try {
      await clearScratch();
      const { blob, note } = await buildDummyPdf(settings, target);
      if (id !== run.current) return;
      const typed = name.trim().replace(/[\\/:*?"<>|]/g, "-");
      const fileName = typed ? `${typed.replace(/\.pdf$/i, "")}.pdf` : defaultName;
      setOutput({
        url: URL.createObjectURL(blob),
        name: fileName,
        size: blob.size,
        pages: count,
        pageSize: `${PAPERS[paper].label}, ${orientation}`,
        note:
          wanted && wanted > MAX_LIMIT_BYTES
            ? `The largest PDF here is ${number(MAX_LIMIT_BYTES)} bytes, so that is what was created.`
            : note,
      });
    } catch {
      if (id === run.current) {
        setError("The file could not be made. Try a smaller size, your browser may be low on memory.");
      }
    }
    if (id === run.current) setBusy(false);
  };

  const clear = () => {
    run.current++;
    setBusy(false);
    setOutput(null);
    setError("");
    setName("");
  };

  const copyPassword = async () => {
    await navigator.clipboard.writeText(FILES.password);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="md:mt-8 mt-4 text-white">
      <div className="w-full bg-[#FFFFFF1A] rounded-2xl shadow-lg p-4 md:p-8">
        <div className="md:w-[850px] max-w-full mx-auto space-y-8">
          {/* Part A: ready-made files */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xl font-semibold">Ready-made downloads</div>
              <div role="tablist" className="flex gap-1 rounded-xl border border-white/10 bg-black/20 p-1">
                {TABS.map((item) => (
                  <button
                    key={item}
                    type="button"
                    role="tab"
                    aria-selected={tab === item}
                    onClick={() => setTab(item)}
                    className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${tab === item ? "bg-primary text-black" : "text-white/70"}`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </div>

            {tab === "By size" && (
              <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
                {SIZES.map((item) => {
                  const id = `${item.size}${item.unit}`;
                  const bytes = toBytes(item.size, item.unit);
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        disabled={!!preparing}
                        onClick={() => download(id, `sample-${id}-${item.pages}page${item.pages === 1 ? "" : "s"}.pdf`, item.pages, bytes)}
                        className={`${CARD} flex w-full flex-col items-center gap-2 p-4 disabled:cursor-wait`}
                      >
                        <Sheet label="PDF" />
                        <span className="text-lg font-bold">{item.size} {item.unit}</span>
                        <span className="text-xs text-white/60 tabular-nums">{number(bytes)} bytes · {item.pages} {item.pages === 1 ? "page" : "pages"}</span>
                        <span className="text-sm font-semibold text-primary">
                          <DownloadOutlined className="mr-1.5" />
                          {preparing === id ? "Preparing…" : "Download"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {tab === "By pages" && (
              <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
                {pageFiles.map((item) => {
                  const id = `pages-${item.pages}`;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        disabled={!!preparing}
                        onClick={() => download(id, `sample-${item.pages}page${item.pages === 1 ? "" : "s"}.pdf`, item.pages, null)}
                        className={`${CARD} flex w-full flex-col items-center gap-2 p-4 disabled:cursor-wait`}
                      >
                        <Sheet label={number(item.pages)} stack={item.pages > 1} />
                        <span className="text-lg font-bold">{number(item.pages)} {item.pages === 1 ? "page" : "pages"}</span>
                        <span className="text-xs text-white/60 tabular-nums">A4 · {number(item.bytes)} bytes</span>
                        <span className="text-sm font-semibold text-primary">
                          <DownloadOutlined className="mr-1.5" />
                          {preparing === id ? "Preparing…" : "Download"}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {tab === "Edge cases" && (
              <ul className="grid gap-3 sm:grid-cols-2">
                {EDGES.map((edge) => {
                  const file = FILES.files[edge.key];
                  return (
                    <li key={edge.key} className={`${CARD} flex items-center gap-3 p-3`}>
                      <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-sm font-bold text-primary">
                        {edge.mark}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="font-semibold">{edge.title}</div>
                        <div className="text-xs text-white/60">{edge.checks} · {number(file.bytes)} bytes</div>
                        {edge.key === "password" && (
                          <button type="button" onClick={copyPassword} title="Copy password" className="mt-1 text-xs text-white/70">
                            Password: <code className="font-bold text-primary">{FILES.password}</code>{" "}
                            {copied ? <CheckOutlined /> : <CopyOutlined />}
                          </button>
                        )}
                      </div>
                      <a
                        href={`${FOLDER}/${encodeURIComponent(file.name)}`}
                        download={file.name}
                        aria-label={`Download ${edge.title}`}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/20 text-primary hover:border-primary"
                      >
                        <DownloadOutlined />
                      </a>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {/* Part B: make your own */}
          <div className="border-t border-white/10 pt-6 space-y-5">
            <div className="text-xl font-semibold">Make your own dummy PDF</div>

            <div className="grid gap-6 md:grid-cols-[320px_1fr]">
              <Preview settings={settings} target={target} />

              <div className="space-y-5">
                <Field label={`Number of pages (1–${number(MAX_PDF_PAGES)})`}>
                  <input type="number" min={1} max={MAX_PDF_PAGES} aria-label="Number of pages" value={pages} onChange={(e) => setPages(e.target.value)} className={`${INPUT} w-32`} />
                </Field>
                <Field label="Page size and orientation">
                  <div className="flex flex-wrap gap-2">
                    {(Object.keys(PAPERS) as Paper[]).map((value) => (
                      <button key={value} type="button" aria-pressed={paper === value} onClick={() => setPaper(value)} className={chip(paper === value)}>
                        {PAPERS[value].label}
                      </button>
                    ))}
                    <span aria-hidden="true" className="mx-1 w-px self-stretch bg-white/10" />
                    {(["portrait", "landscape"] as Orientation[]).map((value) => (
                      <button key={value} type="button" aria-pressed={orientation === value} onClick={() => setOrientation(value)} className={`${chip(orientation === value)} capitalize`}>
                        {value}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="Content">
                  <div className="flex flex-wrap gap-2">
                    {CONTENTS.map((item) => (
                      <button key={item.value} type="button" aria-pressed={content === item.value} onClick={() => setContent(item.value)} className={chip(content === item.value)}>
                        {item.label}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="File size (leave empty for the smallest file)">
                  <div className="flex gap-2">
                    <input type="number" min={0} aria-label="File size" placeholder="Smallest" value={size} onChange={(e) => setSize(e.target.value)} className={`${INPUT} w-32`} />
                    <div className="flex flex-wrap gap-1">
                      {UNITS.map((item) => (
                        <button key={item.value} type="button" aria-pressed={unit === item.value} onClick={() => setUnit(item.value)} className={chip(unit === item.value)}>
                          {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {QUICK.map((value) => (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          setSize(String(value));
                          setUnit("MB");
                        }}
                        className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/70 hover:border-primary"
                      >
                        {value} MB
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="File name">
                  <input type="text" aria-label="File name" placeholder={defaultName} value={name} onChange={(e) => setName(e.target.value)} className={`${INPUT} w-full`} />
                </Field>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button type="button" onClick={create} disabled={busy} className={`${BUTTON} bg-primary hover:bg-primary/80 text-black`}>
                {busy ? "Creating…" : "Create PDF"}
              </button>
              <button type="button" disabled={!output} onClick={() => output && save(output.url, output.name)} className={`${BUTTON} border border-primary text-primary`}>
                <DownloadOutlined className="mr-2" />
                Download
              </button>
              <button type="button" disabled={!output} onClick={() => output && window.open(output.url, "_blank")} className={`${BUTTON} border border-white/20 text-white/70`}>
                <ExportOutlined className="mr-2" />
                Open in new tab
              </button>
              <button type="button" onClick={clear} disabled={!busy && !output && !error} className={`${BUTTON} text-white/70`}>
                Clear
              </button>
            </div>
            <p className="text-center text-xs text-white/60">Made in your browser. Nothing is uploaded.</p>

            {error && <p role="alert" className="text-center text-sm text-[#d97706]">{error}</p>}
            {output && (
              <div aria-live="polite" className="rounded-xl border border-primary bg-primary/5 p-4">
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                  {[
                    ["File name", output.name],
                    ["Size", `${number(output.size)} bytes`],
                    ["Pages", number(output.pages)],
                    ["Page size", output.pageSize],
                  ].map(([term, value]) => (
                    <React.Fragment key={term}>
                      <dt className="text-white/60">{term}</dt>
                      <dd className="break-all">{value}</dd>
                    </React.Fragment>
                  ))}
                </dl>
                {output.note && <p className="mt-3 text-xs text-[#d97706]">{output.note}</p>}
              </div>
            )}

            <p className="text-center text-sm text-white/70">
              PDF upload failing? BetterBugs records your screen with the failed request and the console error, so your developer sees exactly what broke.{" "}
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
      </div>
    </div>
  );
};

export default DummyPdfFile;
