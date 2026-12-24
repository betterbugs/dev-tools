"use client";
import React, { useEffect, useState } from "react";
import DevelopmentToolsStyles from "../../developmentToolsStyles.module.scss";
import {
  EDGE_CASES,
  FILE_KINDS,
  MAX_BYTES,
  MAX_PAGES,
  MAX_VIDEO_SECONDS,
  SIZE_PRESETS,
  SIZE_UNITS,
  VIDEO_SIZES,
  EdgeCase,
  FileKind,
  Fill,
  ImageFormat,
  PaperSize,
  SizeUnit,
  generateFile,
  toBytes,
} from "../../libs/testFileGenerator";

const INPUT =
  "w-full h-12 bg-black border border-[#222222] rounded-lg px-4 text-white";
const LABEL = "block text-sm font-medium mb-2 text-white/80";

interface Result {
  url: string;
  name: string;
  size: number;
  type: string;
  head: string;
  note?: string;
  preview: boolean;
}

const clamp = (value: string, min: number, max: number) =>
  Math.min(max, Math.max(min, parseInt(value, 10) || min));

const Field = ({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) => (
  <label className="block">
    <span className={LABEL}>{label}</span>
    {children}
  </label>
);

const TestFileGenerator = () => {
  const [kind, setKind] = useState<FileKind>("pdf");
  const [size, setSize] = useState<string>("1");
  const [unit, setUnit] = useState<SizeUnit>("MB");
  const [pages, setPages] = useState<string>("1");
  const [paper, setPaper] = useState<PaperSize>("a4");
  const [imageFormat, setImageFormat] = useState<ImageFormat>("png");
  const [width, setWidth] = useState<string>("800");
  const [height, setHeight] = useState<string>("600");
  const [videoSize, setVideoSize] = useState<string>(VIDEO_SIZES[1].value);
  const [seconds, setSeconds] = useState<string>("5");
  const [extension, setExtension] = useState<string>("bin");
  const [fill, setFill] = useState<Fill>("random");
  const [edgeCase, setEdgeCase] = useState<EdgeCase>("empty");
  const [fileName, setFileName] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string>("");
  const [result, setResult] = useState<Result | null>(null);

  // free the previous file when a new one replaces it or the page closes
  useEffect(() => {
    if (!result) return;
    return () => URL.revokeObjectURL(result.url);
  }, [result]);

  const hasSize = kind !== "video" && kind !== "edge";
  const bytes = toBytes(Number(size) || 0, unit);

  const create = async () => {
    setError("");
    setResult(null);
    if (hasSize && (bytes < 1 || bytes > MAX_BYTES[kind])) {
      setError(`Enter a size between 1 byte and ${MAX_BYTES[kind] / 1e6} MB.`);
      return;
    }
    setBusy(true);
    try {
      // let the busy state paint before the heavy work starts
      await new Promise((resolve) => setTimeout(resolve, 30));
      const file = await generateFile({
        kind,
        bytes,
        pages: clamp(pages, 1, MAX_PAGES),
        paper,
        imageFormat,
        width: clamp(width, 1, 4000),
        height: clamp(height, 1, 4000),
        videoSize,
        seconds: clamp(seconds, 1, MAX_VIDEO_SECONDS),
        extension,
        fill,
        edgeCase,
        fileName,
      });
      const first = new Uint8Array(await file.blob.slice(0, 8).arrayBuffer());
      setResult({
        url: URL.createObjectURL(file.blob),
        name: file.name,
        size: file.blob.size,
        type: file.blob.type || "unknown",
        head: Array.from(first, (b) => b.toString(16).padStart(2, "0")).join(
          " ",
        ),
        note: file.note,
        // broken and huge files are not previewed, they can freeze the tab
        preview: kind !== "edge",
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not create the file.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section>
      <div className="md:mt-8 mt-4">
        <div className="w-full bg-[#FFFFFF1A] rounded-2xl shadow-lg p-5 md:p-8">
          <div className="md:w-[1050px] max-w-full mx-auto flex flex-col gap-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
              <Field label="File type">
                <select
                  value={kind}
                  onChange={(e) => {
                    setKind(e.target.value as FileKind);
                    setError("");
                    setResult(null);
                  }}
                  className={INPUT}
                >
                  {FILE_KINDS.map((k) => (
                    <option key={k.value} value={k.value}>
                      {k.label}
                    </option>
                  ))}
                </select>
              </Field>

              {hasSize && (
                <Field label="File size">
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={size}
                      onChange={(e) => setSize(e.target.value)}
                      className={INPUT}
                    />
                    <select
                      aria-label="Size unit"
                      value={unit}
                      onChange={(e) => setUnit(e.target.value as SizeUnit)}
                      className={`${INPUT} !w-28`}
                    >
                      {SIZE_UNITS.map((u) => (
                        <option key={u.value} value={u.value}>
                          {u.value === "B" ? "bytes" : u.value}
                        </option>
                      ))}
                    </select>
                  </div>
                </Field>
              )}

              {kind === "edge" && (
                <Field label="Which problem">
                  <select
                    value={edgeCase}
                    onChange={(e) => setEdgeCase(e.target.value as EdgeCase)}
                    className={INPUT}
                  >
                    {EDGE_CASES.map((c) => (
                      <option key={c.value} value={c.value}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </Field>
              )}

              {kind === "video" && (
                <>
                  <Field label="Resolution">
                    <select
                      value={videoSize}
                      onChange={(e) => setVideoSize(e.target.value)}
                      className={INPUT}
                    >
                      {VIDEO_SIZES.map((v) => (
                        <option key={v.value} value={v.value}>
                          {v.label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label={`Length in seconds (max ${MAX_VIDEO_SECONDS})`}>
                    <input
                      type="number"
                      min={1}
                      max={MAX_VIDEO_SECONDS}
                      value={seconds}
                      onChange={(e) => setSeconds(e.target.value)}
                      className={INPUT}
                    />
                  </Field>
                </>
              )}

              {kind !== "edge" && (
                <Field label="File name (optional)">
                  <input
                    type="text"
                    value={fileName}
                    onChange={(e) => setFileName(e.target.value)}
                    placeholder={`test-${kind}`}
                    className={INPUT}
                  />
                </Field>
              )}

              {kind === "pdf" && (
                <>
                  <Field label="Pages">
                    <input
                      type="number"
                      min={1}
                      max={MAX_PAGES}
                      value={pages}
                      onChange={(e) => setPages(e.target.value)}
                      className={INPUT}
                    />
                  </Field>
                  <Field label="Page size">
                    <select
                      value={paper}
                      onChange={(e) => setPaper(e.target.value as PaperSize)}
                      className={INPUT}
                    >
                      <option value="a4">A4</option>
                      <option value="letter">US Letter</option>
                    </select>
                  </Field>
                </>
              )}

              {kind === "image" && (
                <>
                  <Field label="Format">
                    <select
                      value={imageFormat}
                      onChange={(e) =>
                        setImageFormat(e.target.value as ImageFormat)
                      }
                      className={INPUT}
                    >
                      <option value="png">PNG</option>
                      <option value="jpg">JPG</option>
                    </select>
                  </Field>
                  <Field label="Width x height (pixels)">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        aria-label="Width"
                        value={width}
                        onChange={(e) => setWidth(e.target.value)}
                        className={INPUT}
                      />
                      <span className="text-white/60">x</span>
                      <input
                        type="number"
                        aria-label="Height"
                        value={height}
                        onChange={(e) => setHeight(e.target.value)}
                        className={INPUT}
                      />
                    </div>
                  </Field>
                </>
              )}

              {kind === "any" && (
                <>
                  <Field label="Extension">
                    <input
                      type="text"
                      value={extension}
                      onChange={(e) => setExtension(e.target.value)}
                      placeholder="bin, zip, mp4"
                      className={INPUT}
                    />
                  </Field>
                  <Field label="Content">
                    <select
                      value={fill}
                      onChange={(e) => setFill(e.target.value as Fill)}
                      className={INPUT}
                    >
                      <option value="random">
                        Random bytes (does not compress)
                      </option>
                      <option value="zeros">Zeros</option>
                      <option value="text">Repeated text</option>
                    </select>
                  </Field>
                </>
              )}
            </div>

            {hasSize && (
              <div className="flex flex-wrap items-center gap-2">
                {SIZE_PRESETS.map((p) => {
                  const active = Number(size) === p.size && unit === p.unit;
                  const tooBig = toBytes(p.size, p.unit) > MAX_BYTES[kind];
                  return (
                    <button
                      key={p.label}
                      type="button"
                      disabled={tooBig}
                      aria-pressed={active}
                      onClick={() => {
                        setSize(String(p.size));
                        setUnit(p.unit);
                      }}
                      className={`h-9 px-4 rounded-full text-sm border disabled:opacity-40 ${
                        active
                          ? "border-primary text-primary"
                          : "border-[#222222] bg-black text-white/80"
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
                <span className="text-xs text-white/60">
                  = {bytes.toLocaleString("en-US")} bytes
                </span>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={create}
                disabled={busy}
                className={`${DevelopmentToolsStyles.converterButton} h-12 px-8 rounded-lg text-sm font-bold text-black disabled:opacity-60`}
              >
                {busy ? "Creating..." : "Create file"}
              </button>
              <span className="text-sm text-white/60">
                {kind === "video"
                  ? "Recording takes as long as the video. Keep this tab open."
                  : "Made in your browser. Nothing is uploaded."}
              </span>
            </div>

            <div aria-live="polite">
              {error && <div className="text-sm text-[#fcd34d]">{error}</div>}
              {result && (
                <div className="rounded-lg border border-[#222222] bg-black p-4 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-white font-medium break-all">
                        {result.name}
                      </div>
                      <div className="text-sm text-white/60">
                        {result.size.toLocaleString("en-US")} bytes,{" "}
                        {result.type}
                        {result.head && `, starts with ${result.head}`}
                      </div>
                    </div>
                    <a
                      href={result.url}
                      download={result.name}
                      className="inline-flex items-center h-12 px-6 rounded-lg text-sm font-bold bg-primary text-black"
                    >
                      Download
                    </a>
                  </div>
                  {result.note && (
                    <div className="text-sm text-[#fcd34d]">{result.note}</div>
                  )}
                  {result.preview && result.type.startsWith("image/") && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={result.url}
                      alt="Preview of the created file"
                      className="max-h-60 w-auto self-start"
                    />
                  )}
                  {result.preview && result.type.startsWith("audio/") && (
                    <audio controls src={result.url} className="w-full" />
                  )}
                  {result.preview && result.type.startsWith("video/") && (
                    <video
                      controls
                      src={result.url}
                      className="max-h-60 self-start"
                    />
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TestFileGenerator;
