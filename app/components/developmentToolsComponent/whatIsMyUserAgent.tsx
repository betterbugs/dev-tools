"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";
import gc from "./css/toolsGroupC.module.scss";

type ParsedUA = {
  browser: string;
  version: string;
  os: string;
  device: string;
};

function parseUserAgent(ua: string): ParsedUA {
  const lower = ua.toLowerCase();

  // Browser + Version
  let browser = "Unknown";
  let version = "";
  const matchers: Array<[RegExp, string]> = [
    [/edg\/(\d+\.\d+)/, "Edge"],
    [/chrome\/(\d+\.\d+)/, "Chrome"],
    [/firefox\/(\d+\.\d+)/, "Firefox"],
    [/version\/(\d+\.\d+).*safari/, "Safari"],
    [/safari\/(\d+\.\d+)/, "Safari"],
    [/opr\/(\d+\.\d+)/, "Opera"],
  ];
  for (const [re, name] of matchers) {
    const m = lower.match(re);
    if (m) {
      browser = name;
      version = m[1];
      break;
    }
  }

  // OS
  let os = "Unknown";
  if (lower.includes("windows nt 10")) os = "Windows 10/11";
  else if (lower.includes("windows nt 6.3")) os = "Windows 8.1";
  else if (lower.includes("windows nt 6.1")) os = "Windows 7";
  else if (lower.includes("mac os x")) os = "macOS";
  else if (lower.includes("android")) os = "Android";
  else if (lower.includes("iphone") || lower.includes("ipad")) os = "iOS";
  else if (lower.includes("linux")) os = "Linux";

  // Device
  const device = /mobile|iphone|ipad|android/i.test(ua) ? "Mobile" : "Desktop";

  return { browser, version, os, device };
}

const WhatIsMyUserAgent: React.FC = () => {
  const [ua, setUa] = useState<string>("");
  const [platform, setPlatform] = useState<string>("");
  const [copied, setCopied] = useState<boolean>(false);
  const timer = useRef<number>(0);

  useEffect(() => {
    setUa(navigator.userAgent);
    setPlatform(navigator.platform || "");
    return () => window.clearTimeout(timer.current);
  }, []);

  const parsed = useMemo(() => parseUserAgent(ua), [ua]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(ua);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1200);
    } catch {
      /* clipboard unavailable */
    }
  };

  const download = () => {
    const blob = new Blob([ua], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "user-agent.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const facts: Array<[string, string]> = [
    ["Browser", `${parsed.browser}${parsed.version ? ` (${parsed.version})` : ""}`],
    ["Operating system", parsed.os],
    ["Device type", parsed.device],
    ["Platform", platform || "Unknown"],
  ];

  return (
    <div data-bleed="true">
      <section className={styles.tcPane}>
        <header className={styles.tcHead}>
          <label htmlFor="ua-input">User agent string</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={() => setUa(navigator.userAgent)}>
              Reset to current UA
            </button>
            <button type="button" onClick={download} disabled={!ua}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={copy} disabled={!ua}>
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>
        </header>
        <textarea id="ua-input" className={gc.gcUa} value={ua} onChange={e => setUa(e.target.value)} spellCheck={false} placeholder="Paste any user agent string to read it" />

        <header className={`${styles.tcHead} ${styles.stHead}`} data-out="true">
          <label>What it says</label>
        </header>
        <div className={gc.gcFacts}>
          {facts.map(([label, value]) => (
            <div key={label} className={gc.gcFact}>
              <span>{label}</span>
              <b>{value}</b>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default WhatIsMyUserAgent;
