"use client";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Select } from "antd";
import type { DefaultOptionType } from "antd/es/select";
import { CheckOutlined, CopyOutlined, ReloadOutlined } from "@ant-design/icons";
import ToolSelectTheme from "./toolSelectTheme";
import { Extension_URL } from "../../libs/constants";
import { detectBrowser } from "../../libs/helpers";
import { trackEvent, PAGE_TYPE, getRuntimePlatform } from "../../libs/analytics";
import {
  COUNTRIES,
  EXPORTS,
  FORMATS,
  MAX_NUMBERS,
  NUMBER_TYPES,
  RESERVED_COUNTRIES,
  CountryChoice,
  ExportType,
  NumberFormat,
  NumberType,
  exportNumbers,
  formatNumber,
  generateNumbers,
} from "../../libs/phoneNumberGenerator";

type World = typeof import("../../libs/phoneNumberWorld");

const DEFAULT_COUNT = 10;
// fixed starting seed so the static HTML and the first client render match
const DEFAULT_SEED = "1024";

const INPUT =
  "w-full h-10 px-3 bg-black/90 border border-white/20 rounded-md text-white text-sm focus:border-primary focus:outline-none";
const BUTTON =
  "h-10 px-4 rounded-lg transition-colors text-black text-sm font-bold disabled:opacity-40 disabled:cursor-not-allowed";
const PRIMARY = `${BUTTON} bg-primary hover:bg-primary/80`;
// thin rounded scrollbar without the arrow buttons
const SCROLL =
  "[&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-primary/50";

const BASE_NAMES: Record<string, string> = Object.fromEntries(
  COUNTRIES.map((c) => [c.value, c.label])
);

const RandomPhoneNumberGenerator = () => {
  const [country, setCountry] = useState<CountryChoice>("MIXED");
  const [type, setType] = useState<NumberType>("any");
  const [safe, setSafe] = useState(true);
  const [countInput, setCountInput] = useState(String(DEFAULT_COUNT));
  const [format, setFormat] = useState<NumberFormat>("national");
  const [exportType, setExportType] = useState<ExportType>("list");
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [cleared, setCleared] = useState(false);
  const [world, setWorld] = useState<World | null>(null);
  // "all" for the whole export, or the row index of a single number
  const [copied, setCopied] = useState<"all" | number | null>(null);
  const [browser, setBrowser] = useState("chrome");

  useEffect(() => {
    setBrowser(detectBrowser());
    import("../../libs/phoneNumberWorld").then(setWorld);
  }, []);

  const count = Math.min(MAX_NUMBERS, Math.max(1, parseInt(countInput, 10) || 1));

  const numbers = useMemo(
    () =>
      cleared
        ? []
        : generateNumbers(
            seed,
            country,
            type,
            safe,
            count,
            world
              ? { codes: world.WORLD_COUNTRIES.map((c) => c.value), build: world.buildWorldNumber }
              : undefined
          ),
    [cleared, seed, country, type, safe, count, world]
  );
  const repeats = numbers.length - new Set(numbers.map((n) => n.international)).size;
  const formatOnly = numbers.filter((n) => !n.reserved).length;

  // plain entries before the world data loads, grouped ones after
  const countryOptions: DefaultOptionType[] = world
    ? [
        {
          label: "Quick picks",
          options: [
            { value: "MIXED", label: "Mixed (popular countries)" },
            { value: "ALL", label: "Random (all countries)" },
          ],
        },
        { label: "All countries", options: world.WORLD_COUNTRIES },
      ]
    : COUNTRIES;

  const nameOf = (code: string) => BASE_NAMES[code] ?? world?.countryName(code) ?? code;

  // changing an option updates the list straight away
  const change =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      setCleared(false);
    };

  const generate = () => {
    setCountInput(String(count));
    change(setSeed)(String(Math.floor(Math.random() * 1000000)));
  };

  const copy = async (text: string, key: "all" | number) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const download = () => {
    const { extension, mime } = EXPORTS.find((e) => e.value === exportType)!;
    const blob = new Blob([exportNumbers(numbers, format, exportType)], {
      type: `${mime};charset=utf-8`,
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `test-phone-numbers-${seed || "seed"}.${extension}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <ToolSelectTheme>
      <div className="md:mt-8 mt-4 text-white">
        <div className="w-full bg-[#FFFFFF1A] rounded-2xl shadow-lg p-4 md:p-8">
          <div className="md:w-[850px] max-w-full mx-auto space-y-6">
            {/* Options */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="space-y-1 col-span-2">
                <label htmlFor="rpn-country" className="text-sm">Country</label>
                <Select
                  id="rpn-country"
                  value={country}
                  onChange={change(setCountry)}
                  options={countryOptions}
                  showSearch={{ optionFilterProp: "label" }}
                  listHeight={320}
                  className="w-full"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="rpn-type" className="text-sm">Number type</label>
                <Select id="rpn-type" value={type} onChange={change(setType)} options={NUMBER_TYPES} className="w-full" />
              </div>
              <div className="space-y-1">
                <label htmlFor="rpn-count" className="text-sm">How many</label>
                <input
                  id="rpn-count"
                  type="number"
                  min={1}
                  max={MAX_NUMBERS}
                  value={countInput}
                  onChange={(e) => change(setCountInput)(e.target.value)}
                  onBlur={() => setCountInput(String(count))}
                  className={INPUT}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="rpn-format" className="text-sm">Format</label>
                <Select id="rpn-format" value={format} onChange={setFormat} options={FORMATS} className="w-full" />
              </div>
              <div className="space-y-1">
                <label htmlFor="rpn-export" className="text-sm">Export</label>
                <Select
                  id="rpn-export"
                  value={exportType}
                  onChange={setExportType}
                  options={EXPORTS.map(({ value, label }) => ({ value, label }))}
                  className="w-full"
                />
              </div>
              <div className="space-y-1 col-span-2">
                <label htmlFor="rpn-seed" className="text-sm">Seed (same seed = same numbers)</label>
                <input
                  id="rpn-seed"
                  type="text"
                  value={seed}
                  onChange={(e) => change(setSeed)(e.target.value)}
                  className={INPUT}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="flex items-center gap-2 text-sm cursor-pointer w-fit">
                <input type="checkbox" checked={safe} onChange={(e) => change(setSafe)(e.target.checked)} className="h-4 w-4 accent-primary" />
                Safe numbers only
                <span className="hidden sm:inline text-white/50">(reserved fictional ranges where the country has one)</span>
              </label>
              {safe && !RESERVED_COUNTRIES.includes(country) && (
                <p className="text-xs text-[#d97706]">
                  {country === "MIXED"
                    ? 'India has no reserved range, so Indian numbers cannot be reserved. They are marked "Format only".'
                    : country === "ALL"
                      ? 'Most countries have no reserved range. Only US, Canada, UK, Australia, Germany and France numbers can be reserved; the rest are marked "Format only".'
                      : `${nameOf(country)} has no reserved range, so its numbers cannot be reserved. They are marked "Format only".`}
                </p>
              )}
              {!safe && (
                <p className="text-xs text-[#d97706]">
                  Safe mode is off. These numbers may belong to real people, so do not call or text them.
                </p>
              )}
            </div>

            {/* Output, with every action in one bar above the list */}
            <div className="border-t border-white/10 pt-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xl font-semibold">Generated Numbers</div>
                  <p className="text-xs text-white/60" aria-live="polite">
                    {numbers.length
                      ? `${numbers.length} ${numbers.length === 1 ? "number" : "numbers"}: ${numbers.length - formatOnly} reserved, ${formatOnly} format only. Click a row to copy it.`
                      : "No numbers yet"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={generate} className={PRIMARY}>
                    <ReloadOutlined className="mr-2" />
                    Generate
                  </button>
                  <button
                    type="button"
                    onClick={() => copy(exportNumbers(numbers, format, exportType), "all")}
                    disabled={!numbers.length}
                    className={PRIMARY}
                  >
                    {copied === "all" ? "Copied!" : "Copy"}
                  </button>
                  <button type="button" onClick={download} disabled={!numbers.length} className={PRIMARY}>
                    Download
                  </button>
                  <button type="button" onClick={() => setCleared(true)} disabled={!numbers.length} className={`${BUTTON} bg-red hover:bg-red/80`}>
                    Clear
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-white/20 bg-black/20 overflow-hidden">
                {numbers.length > 0 ? (
                  <ul className={`max-h-[360px] overflow-y-auto ${SCROLL}`}>
                    {numbers.map((n, i) => (
                      <li key={i} className="border-b border-white/10 last:border-b-0">
                        <button
                          type="button"
                          onClick={() => copy(formatNumber(n, format), i)}
                          title="Copy this number"
                          className="group flex w-full items-center gap-3 px-4 py-2.5 text-left"
                        >
                          <span className="flex-1 min-w-0 sm:flex sm:items-center sm:gap-3">
                            <span className="block sm:flex-1 font-mono text-sm break-words group-hover:text-primary">
                              {formatNumber(n, format)}
                            </span>
                            <span className="block sm:w-56 shrink-0 truncate text-xs text-white/50">
                              {nameOf(n.country)} · {n.type}
                            </span>
                          </span>
                          <span
                            className={`shrink-0 sm:w-24 text-center whitespace-nowrap rounded-full border px-2 py-0.5 text-xs ${
                              n.reserved ? "border-primary text-primary" : "border-[#d97706] text-[#d97706]"
                            }`}
                          >
                            {n.reserved ? "Reserved" : "Format only"}
                          </span>
                          <span className="shrink-0 w-6 text-center text-white/70 group-hover:text-primary">
                            {copied === i ? <CheckOutlined /> : <CopyOutlined />}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="p-10 text-center text-sm text-white/50">
                    {cleared ? "Click Generate to create test numbers." : "Loading country data…"}
                  </p>
                )}
              </div>

              {repeats > 0 && (
                <p className="text-xs text-[#d97706]">
                  {repeats} {repeats === 1 ? "number repeats" : "numbers repeat"}: the pool for this choice is small.
                </p>
              )}
              <p className="text-xs text-white/60">
                {formatOnly === 0
                  ? "Testing only. None of these numbers is connected to a phone, so none can take a call, a text or a verification code. To test SMS, use your provider's test mode."
                  : "Testing only. Reserved numbers are not connected to any phone. Format only numbers could belong to real people, so do not call or text them. To test SMS, use your provider's test mode."}
              </p>
            </div>

            <p className="text-center text-sm text-white/70">
                Phone field broke on a number? BetterBugs captures the screen, the input and the failing request in one bug report.{" "}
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
    </ToolSelectTheme>
  );
};

export default RandomPhoneNumberGenerator;
