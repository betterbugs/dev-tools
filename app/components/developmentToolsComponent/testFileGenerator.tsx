"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Select } from "antd";
import ToolSelectTheme from "./toolSelectTheme";
import { Extension_URL } from "../../libs/constants";
import { detectBrowser } from "../../libs/helpers";
import { trackEvent, PAGE_TYPE, getRuntimePlatform } from "../../libs/analytics";
import {
  EDGE_CASES,
  FILE_TYPES,
  MAX_BYTES,
  MAX_FILES,
  MAX_LIMIT_BYTES,
  MAX_PAGES,
  QUICK_SIZES,
  SIZE_UNITS,
  EdgeCase,
  FileType,
  Fill,
  PaperSize,
  SizeUnit,
  buildEdgeCase,
  buildFile,
  buildZip,
  cleanName,
  clearScratch,
  toBytes,
} from "../../libs/testFileGenerator";

const INPUT =
  "w-full h-10 px-3 bg-black/90 border border-white/20 rounded text-white text-sm";
const SECTION = "border-t border-white/10 pt-6 space-y-3";
const HEADING = "text-xl font-semibold";
const BUTTON =
  "px-4 py-2 rounded-lg transition-colors text-black font-bold disabled:opacity-40 disabled:cursor-not-allowed";
const PRIMARY = `${BUTTON} bg-primary hover:bg-primary/80`;

interface Result {
  url: string;
  name: string;
  size: number;
  mime: string;
  head: string;
  note?: string;
}

const clamp = (value: string, max: number) =>
  Math.min(max, Math.max(1, parseInt(value, 10) || 1));

const toResult = async (blob: Blob, name: string, note?: string): Promise<Result> => {
  const first = new Uint8Array(await blob.slice(0, 8).arrayBuffer());
  return {
    url: URL.createObjectURL(blob),
    name,
    size: blob.size,
    mime: blob.type || "none",
    head: Array.from(first, (b) => b.toString(16).padStart(2, "0")).join(" "),
    note,
  };
};

const Field = ({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) => (
  <div className="space-y-1">
    <label htmlFor={id} className="text-sm">{label}</label>
    {children}
  </div>
);

const TestFileGenerator = () => {
  const params = useSearchParams();
  const [type, setType] = useState<FileType>("pdf");
  const [extension, setExtension] = useState("dat");
  const [size, setSize] = useState("10");
  const [unit, setUnit] = useState<SizeUnit>("MB");
  const [fill, setFill] = useState<Fill>("random");
  const [count, setCount] = useState("1");
  const [fileName, setFileName] = useState("");
  const [paper, setPaper] = useState<PaperSize>("a4");
  const [pages, setPages] = useState("1");
  const [edgeCase, setEdgeCase] = useState<EdgeCase | "none">("none");
  const [limit, setLimit] = useState("5");
  const [limitUnit, setLimitUnit] = useState<SizeUnit>("MB");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [browser, setBrowser] = useState("chrome");

  useEffect(() => {
    setBrowser(detectBrowser());
  }, []);

  // ?size=10MB&type=pdf, used by the size table further down the page
  useEffect(() => {
    const wantedSize = params.get("size")?.match(/^(\d+(?:\.\d+)?)([a-z]+)$/i);
    const wantedUnit = SIZE_UNITS.find(
      (u) => u.value.toLowerCase() === wantedSize?.[2].toLowerCase()
    );
    if (wantedSize && wantedUnit) {
      setSize(wantedSize[1]);
      setUnit(wantedUnit.value);
    }
    const wantedType = FILE_TYPES.find((t) => t.value === params.get("type")?.toLowerCase());
    if (wantedType) setType(wantedType.value);
  }, [params]);

  // free the previous files when new ones replace them or the page closes
  useEffect(
    () => () => results.forEach((r) => URL.revokeObjectURL(r.url)),
    [results]
  );

  const bytes = toBytes(Number(size) || 0, unit);
  const suffix = type === "custom" ? extension.replace(/[^a-z0-9]/gi, "") : type;
  const dotted = suffix ? `.${suffix}` : "";
  const defaultName = `test-file-${size || 0}${unit}`;
  const typedName = cleanName(fileName);
  const baseName = typedName.toLowerCase().endsWith(dotted.toLowerCase())
    ? typedName.slice(0, typedName.length - dotted.length)
    : typedName;
  const name = baseName || defaultName;

  const run = async (job: () => Promise<Result[]>) => {
    setError("");
    setResults([]);
    setBusy(true);
    try {
      // let the busy state paint before the heavy work starts
      await new Promise((resolve) => setTimeout(resolve, 30));
      await clearScratch();
      // browsers can drop part of a very large file while moving it to disk, and
      // a second attempt usually succeeds
      const unreadable = (e: unknown) => e instanceof Error && e.name === "NotReadableError";
      setResults(
        await job().catch((e) => {
          if (unreadable(e)) return job();
          throw e;
        })
      );
    } catch (e) {
      const message = e instanceof Error ? e.message : "Could not create the file.";
      setError(
        e instanceof Error && e.name === "NotReadableError"
          ? "The browser ran out of room for this file. Free some disk space, close other tabs or try a smaller size."
          : message
      );
    } finally {
      setBusy(false);
    }
  };

  const options = (target: number) => ({
    type,
    bytes: target,
    fill,
    paper,
    pages: clamp(pages, MAX_PAGES),
  });

  const generate = () => {
    if (edgeCase !== "none") {
      return run(async () => {
        const file = await buildEdgeCase(edgeCase);
        return [await toResult(file.blob, file.name, file.note)];
      });
    }
    const files = clamp(count, MAX_FILES);
    if (bytes < 1 || bytes * files > MAX_BYTES) {
      setResults([]);
      setError(
        files > 1
          ? "All files together must be between 1 byte and 1 GiB."
          : "Enter a size between 1 byte and 1 GiB."
      );
      return;
    }
    run(async () => {
      if (files === 1) {
        const file = await buildFile(options(bytes));
        return [await toResult(file.blob, `${name}${dotted}`, file.note)];
      }
      const entries: { name: string; data: Blob }[] = [];
      let note: string | undefined;
      for (let i = 1; i <= files; i++) {
        const file = await buildFile(options(bytes));
        note = file.note;
        entries.push({ name: `${name}-${i}${dotted}`, data: file.blob });
      }
      return [await toResult(await buildZip(entries), `${name}.zip`, note)];
    });
  };

  const testLimit = () => {
    const target = toBytes(Number(limit) || 0, limitUnit);
    if (target < 2 || target > MAX_LIMIT_BYTES) {
      setResults([]);
      setError("Enter a limit between 2 bytes and 500 MiB.");
      return;
    }
    run(async () => {
      const files: Result[] = [];
      for (const [label, offset] of [["under", -1], ["at", 0], ["over", 1]] as const) {
        const file = await buildFile(options(target + offset));
        files.push(
          await toResult(file.blob, `test-file-${limit}${limitUnit}-${label}${dotted}`, file.note)
        );
      }
      return files;
    });
  };

  const unitOptions = SIZE_UNITS.map(({ value, label }) => ({ value, label }));
  const isEdge = edgeCase !== "none";

  return (
    <ToolSelectTheme>
      <div className="md:mt-8 mt-4 text-white">
        <div className="w-full bg-[#FFFFFF1A] rounded-2xl shadow-lg p-5 md:p-8">
          <div className="md:w-[850px] max-w-full mx-auto space-y-6">
            {/* Quick sizes */}
            <div className="space-y-3">
              <div className={HEADING}>Quick sizes</div>
              <div className="flex flex-wrap gap-2">
                {QUICK_SIZES.map((q) => {
                  const active = Number(size) === q.size && unit === q.unit;
                  return (
                    <button
                      key={q.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSize(String(q.size));
                        setUnit(q.unit);
                        setEdgeCase("none");
                      }}
                      className={`px-3 py-1.5 rounded-md border text-sm transition-colors ${
                        active
                          ? "bg-primary/15 border-primary text-primary font-semibold"
                          : "border-white/15 text-white/70 hover:border-white/40"
                      }`}
                    >
                      {q.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Options */}
            <div className={SECTION}>
              <div className={HEADING}>Options</div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <Field id="tfg-type" label="File type">
                  <Select
                    id="tfg-type"
                    value={type}
                    onChange={setType}
                    disabled={isEdge}
                    listHeight={320}
                    options={FILE_TYPES.map(({ value, label }) => ({ value, label }))}
                    className="w-full"
                  />
                </Field>
                <Field id="tfg-size" label="Custom size">
                  <div className="flex gap-2">
                    <input
                      id="tfg-size"
                      type="number"
                      min={0}
                      step="any"
                      value={size}
                      disabled={isEdge}
                      onChange={(e) => setSize(e.target.value)}
                      className={`${INPUT} disabled:opacity-40`}
                    />
                    <Select
                      aria-label="Size unit"
                      value={unit}
                      onChange={setUnit}
                      disabled={isEdge}
                      options={unitOptions}
                      className="!w-28 shrink-0"
                    />
                  </div>
                  <span className="text-xs text-white/50">
                    = {bytes.toLocaleString("en-US")} bytes
                  </span>
                </Field>
                <Field id="tfg-count" label={`Number of files (1–${MAX_FILES})`}>
                  <input
                    id="tfg-count"
                    type="number"
                    min={1}
                    max={MAX_FILES}
                    value={count}
                    disabled={isEdge}
                    onChange={(e) => setCount(e.target.value)}
                    onBlur={() => setCount(String(clamp(count, MAX_FILES)))}
                    className={`${INPUT} disabled:opacity-40`}
                  />
                </Field>
                <Field id="tfg-name" label="File name">
                  <input
                    id="tfg-name"
                    type="text"
                    value={fileName}
                    disabled={isEdge}
                    placeholder={`${defaultName}${dotted}`}
                    onChange={(e) => setFileName(e.target.value)}
                    className={`${INPUT} disabled:opacity-40`}
                  />
                </Field>
                {type === "custom" && (
                  <Field id="tfg-extension" label="Extension">
                    <input
                      id="tfg-extension"
                      type="text"
                      value={extension}
                      onChange={(e) => setExtension(e.target.value)}
                      className={INPUT}
                    />
                  </Field>
                )}
                {type !== "csv" && type !== "json" && (
                  <Field id="tfg-fill" label="Content">
                    <Select
                      id="tfg-fill"
                      value={fill}
                      onChange={setFill}
                      disabled={isEdge}
                      options={[
                        { value: "random", label: "Random bytes" },
                        { value: "zeros", label: "Zeros" },
                        { value: "text", label: "Readable text" },
                      ]}
                      className="w-full"
                    />
                  </Field>
                )}
                {type === "pdf" && (
                  <>
                    <Field id="tfg-paper" label="Page size">
                      <Select
                        id="tfg-paper"
                        value={paper}
                        onChange={setPaper}
                        disabled={isEdge}
                        options={[
                          { value: "a4", label: "A4" },
                          { value: "letter", label: "US Letter" },
                        ]}
                        className="w-full"
                      />
                    </Field>
                    <Field id="tfg-pages" label="Number of pages">
                      <input
                        id="tfg-pages"
                        type="number"
                        min={1}
                        max={MAX_PAGES}
                        value={pages}
                        disabled={isEdge}
                        onChange={(e) => setPages(e.target.value)}
                        onBlur={() => setPages(String(clamp(pages, MAX_PAGES)))}
                        className={`${INPUT} disabled:opacity-40`}
                      />
                    </Field>
                  </>
                )}
                <Field id="tfg-edge" label="Edge-case files">
                  <Select
                    id="tfg-edge"
                    value={edgeCase}
                    onChange={setEdgeCase}
                    listHeight={320}
                    options={[{ value: "none", label: "None" }, ...EDGE_CASES]}
                    className="w-full"
                  />
                </Field>
              </div>
            </div>

            {/* Test my limit */}
            <div className={SECTION}>
              <div className={HEADING}>Test my limit</div>
              <label htmlFor="tfg-limit" className="block text-sm text-white/70">
                Enter your upload limit and get three files of the type above: one byte under, exactly at and one byte over.
              </label>
              <div className="flex flex-wrap gap-2">
                <input
                  id="tfg-limit"
                  type="number"
                  min={0}
                  step="any"
                  value={limit}
                  onChange={(e) => setLimit(e.target.value)}
                  className={`${INPUT} !w-32`}
                />
                <Select
                  aria-label="Limit unit"
                  value={limitUnit}
                  onChange={setLimitUnit}
                  options={unitOptions}
                  className="!w-28"
                />
                <button type="button" onClick={testLimit} disabled={busy || isEdge} className={PRIMARY}>
                  Create three files
                </button>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <button type="button" onClick={generate} disabled={busy} className={`${PRIMARY} px-8 py-3`}>
                {busy ? "Creating..." : "Generate"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setResults([]);
                  setError("");
                  clearScratch();
                }}
                disabled={busy || (!results.length && !error)}
                className={`${BUTTON} px-6 py-3 bg-red hover:bg-red/80`}
              >
                Clear
              </button>
            </div>

            {/* Output */}
            <div className={SECTION}>
              <div className={HEADING}>Generated file</div>
              <div aria-live="polite" className="space-y-2">
                {error && <p className="text-sm text-[#fcd34d]">{error}</p>}
                {!results.length && !error && (
                  <p className="rounded-lg border border-dashed border-white/20 bg-black/20 p-6 text-center text-sm text-white/50">
                    {busy
                      ? "Creating your file. Large files take a little while, so keep this tab open."
                      : "Click Generate. Files are made in your browser and nothing is uploaded."}
                  </p>
                )}
                {results.map((r) => (
                  <div key={r.url} className="rounded-lg border border-white/20 bg-black/20 p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="font-medium break-all">{r.name}</div>
                        <dl className="mt-1 flex flex-wrap gap-x-4 text-xs text-white/60 font-mono">
                          <div>{r.size.toLocaleString("en-US")} bytes</div>
                          <div className="break-all">{r.mime}</div>
                          {r.head && <div>first bytes: {r.head}</div>}
                        </dl>
                      </div>
                      <a href={r.url} download={r.name} className={PRIMARY}>
                        Download
                      </a>
                    </div>
                    {r.note && <p className="text-xs text-[#fcd34d]">{r.note}</p>}
                  </div>
                ))}
              </div>
              <p className="text-center text-sm text-white/70 pt-3">
                Upload failing on large files? BetterBugs records your screen with every network request, so your developer sees the exact error, like a 413, in one report.{" "}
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
    </ToolSelectTheme>
  );
};

export default TestFileGenerator;
