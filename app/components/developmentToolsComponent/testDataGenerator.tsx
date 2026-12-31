"use client";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Select } from "antd";
import ToolSelectTheme from "./toolSelectTheme";
import { Extension_URL } from "../../libs/constants";
import { detectBrowser } from "../../libs/helpers";
import { trackEvent, PAGE_TYPE, getRuntimePlatform } from "../../libs/analytics";
import {
  COLUMNS,
  COLUMN_GROUPS,
  COUNTRY_OPTIONS,
  EXPORT_FORMATS,
  MAX_ROWS,
  PRESETS,
  ColumnKey,
  CountryOption,
  ExportFormat,
  formatRecords,
  generateRecords,
} from "../../libs/testDataGenerator";

const DEFAULT_ROWS = 10;
// fixed starting seed so the static HTML and the first client render match
const DEFAULT_SEED = "1024";
const DEFAULT_TABLE = "test_users";

const INPUT =
  "w-full h-10 px-3 bg-black/90 border border-white/20 rounded text-white text-sm";
const SECTION = "border-t border-white/10 pt-6 space-y-3";
const HEADING = "text-xl font-semibold";
const BUTTON =
  "px-4 py-2 rounded-lg transition-colors text-black font-bold disabled:opacity-40 disabled:cursor-not-allowed";
const PRIMARY = `${BUTTON} bg-primary hover:bg-primary/80`;
const SMALL =
  "px-3 py-1 bg-primary hover:bg-primary/80 rounded text-sm transition-colors text-black font-bold whitespace-nowrap";
const STAT = "bg-black/20 px-3 py-1 rounded text-xs text-gray-300";

const TestDataGenerator = () => {
  const [country, setCountry] = useState<CountryOption>("MIXED");
  const [rowsInput, setRowsInput] = useState(String(DEFAULT_ROWS));
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [edgeCases, setEdgeCases] = useState(false);
  const [tableName, setTableName] = useState(DEFAULT_TABLE);
  const [columns, setColumns] = useState<ColumnKey[]>(PRESETS[0].columns);
  const [headers, setHeaders] = useState<Partial<Record<ColumnKey, string>>>({});
  const [format, setFormat] = useState<ExportFormat>("csv");
  const [showFields, setShowFields] = useState(false);
  const [dragged, setDragged] = useState<ColumnKey | null>(null);
  const [copied, setCopied] = useState(false);
  // settings of the last "Generate"; null after "Clear"
  const [generated, setGenerated] = useState<{
    seed: string;
    country: CountryOption;
    rows: number;
    edgeCases: boolean;
  } | null>({
    seed: DEFAULT_SEED,
    country: "MIXED",
    rows: DEFAULT_ROWS,
    edgeCases: false,
  });

  const [browser, setBrowser] = useState("chrome");
  useEffect(() => {
    setBrowser(detectBrowser());
  }, []);

  const rowCount = Math.min(MAX_ROWS, Math.max(1, parseInt(rowsInput, 10) || 1));

  const records = useMemo(
    () =>
      generated
        ? generateRecords(generated.seed, generated.country, generated.rows, generated.edgeCases)
        : [],
    [generated]
  );
  const output = useMemo(
    () =>
      records.length
        ? formatRecords(records, columns, format, tableName, headers)
        : "",
    [records, columns, format, tableName, headers]
  );

  const preset = PRESETS.find((p) => p.columns.join() === columns.join());
  const hasUnreservedPhone =
    columns.some((c) => c === "phone" || c === "phoneE164") &&
    records.some((r) => !r.phoneReserved);

  const generate = (nextSeed = seed) => {
    setRowsInput(String(rowCount));
    setGenerated({ seed: nextSeed, country, rows: rowCount, edgeCases });
  };

  const newSeed = () => {
    const next = String(Math.floor(Math.random() * 1000000));
    setSeed(next);
    generate(next);
  };

  const toggleColumn = (key: ColumnKey) =>
    setColumns((current) => {
      if (!current.includes(key)) return [...current, key];
      return current.length > 1 ? current.filter((c) => c !== key) : current;
    });

  const moveColumn = (key: ColumnKey, to: number) =>
    setColumns((current) => {
      if (to < 0 || to >= current.length) return current;
      const next = current.filter((c) => c !== key);
      next.splice(to, 0, key);
      return next;
    });

  const copy = async () => {
    await navigator.clipboard.writeText(output);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const download = () => {
    const { extension, mime } = EXPORT_FORMATS.find((f) => f.value === format)!;
    const blob = new Blob([output], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `test-data-${generated?.seed || "seed"}.${extension}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ToolSelectTheme>
      <div className="md:mt-8 mt-4 text-white">
        <div className="w-full bg-[#FFFFFF1A] rounded-2xl shadow-lg p-5 md:p-8">
          <div className="md:w-[850px] max-w-full mx-auto space-y-6">
            {/* Options */}
            <div className="space-y-3">
              <div className={HEADING}>Options</div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label htmlFor="tdg-preset" className="text-sm">Choose a preset</label>
                  <Select
                    id="tdg-preset"
                    value={preset?.label ?? "Custom"}
                    onChange={(label) => {
                      const next = PRESETS.find((p) => p.label === label);
                      if (next) setColumns(next.columns);
                      else setShowFields(true);
                    }}
                    options={[...PRESETS.map((p) => p.label), "Custom"].map((label) => ({ value: label, label }))}
                    className="w-full"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="tdg-country" className="text-sm">Country</label>
                  <Select
                    id="tdg-country"
                    value={country}
                    onChange={setCountry}
                    options={COUNTRY_OPTIONS}
                    className="w-full"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="tdg-rows" className="text-sm">
                    Number of rows (1–{MAX_ROWS.toLocaleString("en-US")})
                  </label>
                  <input
                    id="tdg-rows"
                    type="number"
                    min={1}
                    max={MAX_ROWS}
                    value={rowsInput}
                    onChange={(e) => setRowsInput(e.target.value)}
                    onBlur={() => setRowsInput(String(rowCount))}
                    className={INPUT}
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="tdg-format" className="text-sm">Output format</label>
                  <Select
                    id="tdg-format"
                    value={format}
                    onChange={setFormat}
                    options={EXPORT_FORMATS.map(({ value, label }) => ({ value, label }))}
                    className="w-full"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="tdg-seed" className="text-sm">Seed (same seed = same data)</label>
                  <div className="flex gap-2">
                    <input
                      id="tdg-seed"
                      type="text"
                      value={seed}
                      onChange={(e) => setSeed(e.target.value)}
                      className={INPUT}
                    />
                    <button type="button" onClick={newSeed} className={SMALL}>
                      New seed
                    </button>
                  </div>
                </div>
                {format === "sql" && (
                  <div className="space-y-1">
                    <label htmlFor="tdg-table" className="text-sm">Table name</label>
                    <input
                      id="tdg-table"
                      type="text"
                      value={tableName}
                      onChange={(e) => setTableName(e.target.value)}
                      placeholder={DEFAULT_TABLE}
                      className={INPUT}
                    />
                  </div>
                )}
              </div>
              <label className="flex items-center gap-2 text-sm cursor-pointer w-fit">
                <input
                  type="checkbox"
                  checked={edgeCases}
                  onChange={(e) => setEdgeCases(e.target.checked)}
                  className="accent-primary"
                />
                Include edge cases
              </label>
            </div>

            {/* Fields */}
            <div className={SECTION}>
              <div className="flex items-center justify-between gap-3">
                <div className={HEADING}>Fields</div>
                <button
                  type="button"
                  onClick={() => setShowFields((open) => !open)}
                  aria-expanded={showFields}
                  className={SMALL}
                >
                  {showFields ? "Done" : "Select fields"}
                </button>
              </div>

              {!showFields && (
                <div className="flex flex-wrap gap-2">
                  {columns.map((key) => (
                    <span key={key} className="px-3 py-1 rounded-full bg-black/40 border border-white/10 text-xs">
                      {headers[key]?.trim() || COLUMNS.find((c) => c.key === key)!.header}
                    </span>
                  ))}
                </div>
              )}

              {showFields && (
                <>
                  <div className="rounded-lg border border-white/10 bg-black/20 divide-y divide-white/10">
                    {COLUMN_GROUPS.map((g) => (
                      <div key={g.group} className="grid sm:grid-cols-[110px_1fr] gap-2 px-3 py-2.5">
                        <span className="text-xs uppercase tracking-wide text-white/50 pt-1.5">{g.group}</span>
                        <div className="flex flex-wrap gap-1.5">
                          {g.fields.map(([key, label]) => {
                            const on = columns.includes(key);
                            return (
                              <button
                                key={key}
                                type="button"
                                aria-pressed={on}
                                onClick={() => toggleColumn(key)}
                                className={`px-2.5 py-1 rounded-md border text-xs transition-colors ${
                                  on
                                    ? "bg-primary/15 border-primary text-primary font-semibold"
                                    : "border-white/10 text-white/70 hover:border-white/40"
                                }`}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-baseline justify-between gap-2 pt-2">
                    <div className="text-sm font-semibold">Column order and names</div>
                    <span className="text-xs text-white/50">Drag a number to reorder. Click a name to rename it.</span>
                  </div>
                  <ol className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-2">
                    {columns.map((key, index) => {
                      const column = COLUMNS.find((c) => c.key === key)!;
                      return (
                        <li
                          key={key}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => {
                            if (dragged) moveColumn(dragged, index);
                            setDragged(null);
                          }}
                          className={`flex items-center h-9 rounded-md border bg-black/40 focus-within:border-primary ${
                            dragged === key ? "border-primary opacity-60" : "border-white/10"
                          }`}
                        >
                          {/* only the number drags, so text in the input stays selectable; arrow keys move it too */}
                          <button
                            type="button"
                            draggable
                            onDragStart={(e) => {
                              e.dataTransfer.setData("text/plain", key);
                              setDragged(key);
                            }}
                            onDragEnd={() => setDragged(null)}
                            onKeyDown={(e) => {
                              const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
                              if (!step) return;
                              e.preventDefault();
                              moveColumn(key, index + step);
                            }}
                            aria-label={`Reorder ${column.label}, position ${index + 1}. Use arrow keys.`}
                            className="h-full min-w-8 px-2 text-xs text-white/50 border-r border-white/10 cursor-grab select-none hover:text-primary"
                          >
                            {index + 1}
                          </button>
                          <input
                            type="text"
                            aria-label={`Header for ${column.label}`}
                            value={headers[key] ?? column.header}
                            onChange={(e) => setHeaders((h) => ({ ...h, [key]: e.target.value }))}
                            className="min-w-0 flex-1 h-full px-2 bg-transparent text-white text-xs font-mono outline-none"
                          />
                          {/* touch screens cannot drag, so small screens get a button to move a column earlier */}
                          <button type="button" aria-label={`Move ${column.label} earlier`} disabled={index === 0} onClick={() => moveColumn(key, index - 1)} className="md:hidden px-2 text-white/60 disabled:opacity-30">↑</button>
                          <button type="button" aria-label={`Remove ${column.label}`} disabled={columns.length === 1} onClick={() => toggleColumn(key)} className="px-2 text-white/40 hover:text-primary disabled:opacity-30">×</button>
                        </li>
                      );
                    })}
                  </ol>
                </>
              )}
            </div>

            <div className="flex justify-center">
              <button type="button" onClick={() => generate()} className={`${PRIMARY} px-8 py-3`}>
                Generate
              </button>
            </div>

            {/* Output */}
            <div className={SECTION}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="tdg-output" className={HEADING}>Generated Data:</label>
                <div className="flex gap-2" aria-live="polite">
                  <span className={STAT}>
                    <span className="font-semibold text-primary">{records.length}</span> rows
                  </span>
                  <span className={STAT}>
                    <span className="font-semibold text-primary">{columns.length}</span> columns
                  </span>
                </div>
              </div>
              <textarea
                id="tdg-output"
                readOnly
                wrap="off"
                value={output}
                placeholder="Click Generate to create test data."
                className="w-full h-72 p-4 bg-black/20 border border-white/20 rounded-lg text-white placeholder-gray-400 font-mono text-sm resize-y focus:outline-none focus:border-primary"
              />
              {hasUnreservedPhone && (
                <p className="text-xs text-[#fcd34d]">
                  Indian phone numbers are not from a reserved range and may belong to real people. Do not call or text them.
                </p>
              )}
            </div>

            {/* Actions */}
            <div className={SECTION}>
              <div className="flex flex-wrap justify-center gap-3">
                <button type="button" onClick={copy} disabled={!output} className={PRIMARY}>
                  {copied ? "Copied!" : "Copy"}
                </button>
                <button type="button" onClick={download} disabled={!output} className={PRIMARY}>
                  Download
                </button>
                <button type="button" onClick={() => setGenerated(null)} disabled={!output} className={`${BUTTON} bg-red hover:bg-red/80`}>
                  Clear
                </button>
              </div>
              <p className="text-center text-sm text-white/70">
                Found a bug while testing with this data? BetterBugs captures the screen, console logs and network requests in one click.{" "}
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

export default TestDataGenerator;
