"use client";
import React, { useMemo, useState } from "react";
import DevelopmentToolsStyles from "../../developmentToolsStyles.module.scss";
import {
  COLUMNS,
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

const DEFAULT_ROWS = 25;
// fixed starting seed so the static HTML and the first client render match
const DEFAULT_SEED = "1024";
const DEFAULT_TABLE = "test_users";

const INPUT =
  "w-full h-12 bg-black border border-[#222222] rounded-lg px-4 text-white";
const LABEL = "block text-sm font-medium mb-2 text-white/80";
const BUTTON = "h-12 px-6 rounded-lg text-sm font-bold";

const TestDataGenerator = () => {
  const [country, setCountry] = useState<CountryOption>("MIXED");
  const [rowsInput, setRowsInput] = useState<string>(String(DEFAULT_ROWS));
  const [seed, setSeed] = useState<string>(DEFAULT_SEED);
  const [tableName, setTableName] = useState<string>(DEFAULT_TABLE);
  const [columns, setColumns] = useState<ColumnKey[]>(PRESETS[0].columns);
  const [format, setFormat] = useState<ExportFormat>("csv");
  const [showOptions, setShowOptions] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);

  const rowCount = Math.min(MAX_ROWS, Math.max(1, parseInt(rowsInput, 10) || 1));

  const records = useMemo(
    () => generateRecords(seed, country, rowCount),
    [seed, country, rowCount]
  );

  const selected = COLUMNS.filter((c) => columns.includes(c.key));
  const preset = PRESETS.find(
    (p) =>
      p.columns.length === columns.length &&
      p.columns.every((c) => columns.includes(c))
  );
  const hasUnreservedPhone =
    columns.some((c) => c === "phone" || c === "phoneE164") &&
    records.some((r) => !r.phoneReserved);

  const toggleColumn = (key: ColumnKey) =>
    setColumns((current) => {
      if (!current.includes(key)) return [...current, key];
      return current.length > 1 ? current.filter((c) => c !== key) : current;
    });

  const getOutput = () => formatRecords(records, columns, format, tableName);

  const copy = async () => {
    await navigator.clipboard.writeText(getOutput());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const download = () => {
    const { extension, mime } = EXPORT_FORMATS.find((f) => f.value === format)!;
    const blob = new Blob([getOutput()], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `test-data-${seed || "seed"}.${extension}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section>
      <div className="md:mt-8 mt-4">
        <div className="w-full bg-[#FFFFFF1A] rounded-2xl shadow-lg p-5 md:p-8">
          <div className="md:w-[1050px] max-w-full mx-auto flex flex-col gap-6">
            {/* the three choices most people need */}
            <div className="grid grid-cols-1 md:grid-cols-[1fr_1fr_1fr_auto] gap-3 items-end">
              <div>
                <label htmlFor="tdg-country" className={LABEL}>Country</label>
                <select
                  id="tdg-country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value as CountryOption)}
                  className={INPUT}
                >
                  {COUNTRY_OPTIONS.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="tdg-type" className={LABEL}>Data type</label>
                <select
                  id="tdg-type"
                  value={preset?.label ?? "Custom"}
                  onChange={(e) => {
                    const next = PRESETS.find((p) => p.label === e.target.value);
                    if (next) setColumns(next.columns);
                  }}
                  className={INPUT}
                >
                  {PRESETS.map((p) => (
                    <option key={p.label} value={p.label}>{p.label}</option>
                  ))}
                  {!preset && <option value="Custom">Custom</option>}
                </select>
              </div>
              <div>
                <label htmlFor="tdg-rows" className={LABEL}>How many rows</label>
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
              <button
                type="button"
                onClick={() => setSeed(String(Math.floor(Math.random() * 1000000)))}
                className={`${BUTTON} bg-primary text-black`}
              >
                Generate new data
              </button>
            </div>

            <div>
              <button
                type="button"
                onClick={() => setShowOptions((open) => !open)}
                aria-expanded={showOptions}
                className="text-sm font-medium text-primary"
              >
                {showOptions ? "Hide options" : "More options"}
              </button>
              {showOptions && (
                <div className="mt-4 flex flex-col gap-4">
                  <div>
                    <div className={LABEL}>Columns</div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                      {COLUMNS.map((c) => (
                        <label key={c.key} className="flex items-center gap-2 text-sm text-white/80 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={columns.includes(c.key)}
                            onChange={() => toggleColumn(c.key)}
                            className="accent-[#00da92]"
                          />
                          {c.label}
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="tdg-seed" className={LABEL}>
                        Seed (same seed gives the same data)
                      </label>
                      <input
                        id="tdg-seed"
                        type="text"
                        value={seed}
                        onChange={(e) => setSeed(e.target.value)}
                        className={INPUT}
                      />
                    </div>
                    <div>
                      <label htmlFor="tdg-table" className={LABEL}>Table name (for SQL)</label>
                      <input
                        id="tdg-table"
                        type="text"
                        value={tableName}
                        onChange={(e) => setTableName(e.target.value)}
                        placeholder={DEFAULT_TABLE}
                        className={INPUT}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="overflow-auto max-h-[360px] rounded-lg border border-[#222222]">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr>
                      {selected.map((c) => (
                        <th key={c.key} className="sticky top-0 bg-black px-3 py-2 text-white whitespace-nowrap">
                          {c.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((r) => (
                      <tr key={String(r.id)} className="odd:bg-black/30">
                        {selected.map((c) => (
                          <td key={c.key} className="px-3 py-2 text-white whitespace-nowrap">
                            {String(r[c.key])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {hasUnreservedPhone && (
                <div className="mt-2 text-xs text-[#fcd34d]">
                  Indian phone numbers may belong to real people. Do not call or text them.
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <div className="mr-auto text-sm text-white/80" aria-live="polite">
                {records.length} {records.length === 1 ? "row" : "rows"} ready
              </div>
              <select
                aria-label="Export format"
                value={format}
                onChange={(e) => setFormat(e.target.value as ExportFormat)}
                className={`${INPUT} !w-auto`}
              >
                {EXPORT_FORMATS.map((f) => (
                  <option key={f.value} value={f.value}>{f.label}</option>
                ))}
              </select>
              <button type="button" onClick={copy} className={`${BUTTON} bg-black border border-primary text-primary`}>
                {copied ? "Copied!" : "Copy"}
              </button>
              <button
                type="button"
                onClick={download}
                className={`${DevelopmentToolsStyles.converterButton} ${BUTTON} text-black`}
              >
                Download
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default TestDataGenerator;
