"use client";
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Select } from "antd";
import { CheckOutlined, CopyOutlined, ReloadOutlined } from "@ant-design/icons";
import ToolSelectTheme from "./toolSelectTheme";
import { Extension_URL, PATHS } from "../../libs/constants";
import { detectBrowser } from "../../libs/helpers";
import { trackEvent, PAGE_TYPE, getRuntimePlatform } from "../../libs/analytics";
import {
  GENDERS,
  MAX_NAMES,
  NAME_COUNTRIES,
  NAME_EXPORTS,
  NAME_PARTS,
  SCRIPTS,
  Gender,
  NameCountryChoice,
  NameExport,
  NameParts,
  Script,
  exportNames,
  generateNames,
} from "../../libs/fakeNameGenerator";

const DEFAULT_COUNT = 20;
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

const FakeNameGenerator = () => {
  const [country, setCountry] = useState<NameCountryChoice>("MIXED");
  const [gender, setGender] = useState<Gender>("any");
  const [parts, setParts] = useState<NameParts>("full");
  const [script, setScript] = useState<Script>("latin");
  const [edgeCases, setEdgeCases] = useState(false);
  const [countInput, setCountInput] = useState(String(DEFAULT_COUNT));
  const [exportType, setExportType] = useState<NameExport>("list");
  const [seed, setSeed] = useState(DEFAULT_SEED);
  const [cleared, setCleared] = useState(false);
  // "all" for the whole export, or the row index of a single name
  const [copied, setCopied] = useState<"all" | number | null>(null);
  const [browser, setBrowser] = useState("chrome");

  useEffect(() => {
    setBrowser(detectBrowser());
  }, []);

  const count = Math.min(MAX_NAMES, Math.max(1, parseInt(countInput, 10) || 1));

  const names = useMemo(
    () => (cleared ? [] : generateNames({ seed, country, gender, parts, script, edgeCases, count })),
    [cleared, seed, country, gender, parts, script, edgeCases, count]
  );
  const repeats = names.length - new Set(names.map((n) => n.name)).size;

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
    const { extension, mime } = NAME_EXPORTS.find((e) => e.value === exportType)!;
    const blob = new Blob([exportNames(names, exportType)], { type: `${mime};charset=utf-8` });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `test-names-${seed || "seed"}.${extension}`;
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
              <div className="space-y-1">
                <label htmlFor="fng-country" className="text-sm">Country</label>
                <Select id="fng-country" value={country} onChange={change(setCountry)} options={NAME_COUNTRIES} listHeight={360} className="w-full" />
              </div>
              <div className="space-y-1">
                <label htmlFor="fng-gender" className="text-sm">Gender</label>
                <Select id="fng-gender" value={gender} onChange={change(setGender)} options={GENDERS} className="w-full" />
              </div>
              <div className="space-y-1">
                <label htmlFor="fng-parts" className="text-sm">Name parts</label>
                <Select id="fng-parts" value={parts} onChange={change(setParts)} options={NAME_PARTS} popupMatchSelectWidth={false} className="w-full" />
              </div>
              <div className="space-y-1">
                <label htmlFor="fng-count" className="text-sm">How many</label>
                <input
                  id="fng-count"
                  type="number"
                  min={1}
                  max={MAX_NAMES}
                  value={countInput}
                  onChange={(e) => change(setCountInput)(e.target.value)}
                  onBlur={() => setCountInput(String(count))}
                  className={INPUT}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="fng-script" className="text-sm">Script</label>
                <Select id="fng-script" value={script} onChange={change(setScript)} options={SCRIPTS} popupMatchSelectWidth={false} className="w-full" />
              </div>
              <div className="space-y-1">
                <label htmlFor="fng-export" className="text-sm">Export</label>
                <Select
                  id="fng-export"
                  value={exportType}
                  onChange={setExportType}
                  options={NAME_EXPORTS.map(({ value, label }) => ({ value, label }))}
                  className="w-full"
                />
              </div>
              <div className="space-y-1 col-span-2">
                <label htmlFor="fng-seed" className="text-sm">Seed (same seed = same names)</label>
                <input id="fng-seed" type="text" value={seed} onChange={(e) => change(setSeed)(e.target.value)} className={INPUT} />
              </div>
            </div>

            <div className="space-y-1">
              <label className="flex items-center gap-2 text-sm cursor-pointer w-fit">
                <input type="checkbox" checked={edgeCases} onChange={(e) => change(setEdgeCases)(e.target.checked)} className="h-4 w-4 accent-primary" />
                Include edge cases
                <span className="hidden sm:inline text-white/50">(O&apos;Brien, José Nguyễn, single and 60-character names)</span>
              </label>
              {script === "native" && country !== "JP" && country !== "IN" && (
                <p className="text-xs text-[#d97706]">
                  {country === "MIXED"
                    ? "Native script applies to Japan and India. Other countries stay in Latin."
                    : "Native script is available for Japan and India only, so these names stay in Latin."}
                </p>
              )}
            </div>

            {/* Output, with every action in one bar above the list */}
            <div className="border-t border-white/10 pt-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xl font-semibold">Generated Names</div>
                  <p className="text-xs text-white/60" aria-live="polite">
                    {names.length
                      ? `${names.length} ${names.length === 1 ? "name" : "names"}. Click a row to copy it.`
                      : "No names yet"}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={generate} className={PRIMARY}>
                    <ReloadOutlined className="mr-2" />
                    Generate
                  </button>
                  <button type="button" onClick={() => copy(exportNames(names, exportType), "all")} disabled={!names.length} className={PRIMARY}>
                    {copied === "all" ? "Copied!" : "Copy"}
                  </button>
                  <button type="button" onClick={download} disabled={!names.length} className={PRIMARY}>
                    Download
                  </button>
                  <button type="button" onClick={() => setCleared(true)} disabled={!names.length} className={`${BUTTON} bg-red hover:bg-red/80`}>
                    Clear
                  </button>
                </div>
              </div>

              <div className="rounded-lg border border-white/20 bg-black/20 overflow-hidden">
                {names.length > 0 ? (
                  <ul className={`max-h-[360px] overflow-y-auto ${SCROLL}`}>
                    {names.map((n, i) => (
                      <li key={i} className="border-b border-white/10 last:border-b-0">
                        <button type="button" onClick={() => copy(n.name, i)} title="Copy this name" className="group flex w-full items-center gap-3 px-4 py-2.5 text-left">
                          <span className="flex-1 min-w-0 sm:flex sm:items-center sm:gap-3">
                            <span className="block sm:flex-1 text-sm break-words group-hover:text-primary">{n.name}</span>
                            <span className={`block sm:w-56 shrink-0 text-xs ${n.gender ? "text-white/50" : "text-[#d97706]"}`}>
                              {n.gender ? `${n.country} · usually ${n.gender}` : n.country}
                            </span>
                          </span>
                          <span className="shrink-0 w-6 text-center text-white/70 group-hover:text-primary">
                            {copied === i ? <CheckOutlined /> : <CopyOutlined />}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="p-10 text-center text-sm text-white/50">Click Generate to create test names.</p>
                )}
              </div>

              {repeats > 0 && (
                <p className="text-xs text-[#d97706]">
                  {repeats} {repeats === 1 ? "name repeats" : "names repeat"}: the list for this choice is small.
                </p>
              )}
              <p className="text-xs text-white/60">
                Testing only. Each name is a random mix of common first and last names, not a real person. Use them in your own test data and demos, not to sign up elsewhere.
              </p>
              <p className="text-sm text-white/70">
                Need emails, phones and addresses too? Use the{" "}
                <Link href={PATHS.TEST_DATA_GENERATOR} className="text-primary hover:underline">
                  Test Data Generator
                </Link>
                .
              </p>
            </div>

            <p className="text-center text-sm text-white/70">
              A name broke your form? BetterBugs captures the screen, the input and the console error in one bug report.{" "}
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

export default FakeNameGenerator;
