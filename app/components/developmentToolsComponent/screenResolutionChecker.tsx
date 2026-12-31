"use client";
import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BugOutlined, CheckOutlined, CopyOutlined } from "@ant-design/icons";
import { Extension_URL, PATHS } from "../../libs/constants";
import { detectBrowser } from "../../libs/helpers";
import { trackEvent, PAGE_TYPE, getRuntimePlatform } from "../../libs/analytics";
import { detectEnvironment } from "../../libs/bugReport";
import { ScreenInfo, readScreen, screenSummary } from "../../libs/screenInfo";

const BUTTON = "h-11 px-5 rounded-xl text-sm font-bold transition-colors disabled:opacity-40";

const ScreenResolutionChecker = () => {
  // null until the browser has been read, so the static page shows placeholders
  const [info, setInfo] = useState<ScreenInfo | null>(null);
  // key of the thing that was just copied
  const [copied, setCopied] = useState("");
  const [browser, setBrowser] = useState("chrome");

  useEffect(() => {
    setBrowser(detectBrowser());

    let ratio: MediaQueryList | null = null;
    const update = () => {
      setInfo(readScreen());
      // pixel ratio changes (zoom, another monitor) do not always fire resize
      ratio?.removeEventListener("change", update);
      ratio = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
      ratio.addEventListener("change", update);
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
      ratio?.removeEventListener("change", update);
    };
  }, []);

  const copy = async (text: string, key: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(""), 2000);
  };

  const tiles = [
    { label: "Screen size in CSS pixels", value: info && `${info.cssWidth} × ${info.cssHeight}`, hint: "What websites see" },
    { label: "Device pixel ratio", value: info && String(info.ratio), hint: "Real pixels per CSS pixel" },
    { label: "Browser window (viewport)", value: info && `${info.viewportWidth} × ${info.viewportHeight}`, hint: "The part that shows the page" },
    { label: "Aspect ratio", value: info?.aspect, hint: "Width to height" },
    { label: "Color depth", value: info && `${info.colorDepth}-bit`, hint: "Bits per pixel" },
    { label: "Orientation", value: info?.orientation, hint: "Updates when you rotate" },
    { label: "Breakpoint", value: info?.breakpoint, hint: "From the window width" },
  ];

  // the drawing keeps the screen's shape, and the window inside keeps its share of it
  const shape = info ? info.cssWidth / info.cssHeight : 16 / 9;
  // phones and rotated monitors get a narrower drawing without a desktop stand
  const portrait = shape < 1;
  const share = (part: number, whole: number) => `${Math.min(100, Math.round((part / whole) * 100))}%`;

  return (
    <div className="md:mt-8 mt-4 text-white">
      <div className="w-full bg-[#FFFFFF1A] rounded-2xl shadow-lg p-4 md:p-8">
        <div className="md:w-[850px] max-w-full mx-auto space-y-6">
          {/* The screen, drawn to scale */}
          <div className="flex flex-col items-center">
            <div
              className={`relative w-full border-[6px] border-white/20 bg-black/40 overflow-hidden ${portrait ? "rounded-[28px]" : "rounded-2xl"}`}
              style={{ aspectRatio: shape, maxWidth: portrait ? 230 : 620, minHeight: 220 }}
            >
              {info && (
                <div
                  aria-hidden="true"
                  className="absolute left-0 top-0 rounded-br-lg border-r-2 border-b-2 border-dashed border-primary/60 bg-primary/5 transition-all duration-300"
                  style={{
                    width: share(info.viewportWidth, info.cssWidth),
                    height: share(info.viewportHeight, info.cssHeight),
                  }}
                >
                  <span className="absolute bottom-1 right-2 text-[11px] text-primary">browser window</span>
                </div>
              )}
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 p-3 text-center">
                <div className="text-xs uppercase tracking-widest text-white/60">Your screen resolution</div>
                <div className={`text-3xl font-bold tabular-nums ${portrait ? "" : "sm:text-5xl"}`} aria-live="polite">
                  {info ? `${info.width} × ${info.height}` : "… × …"}
                </div>
                <div className="text-xs text-white/60">real device pixels</div>
              </div>
            </div>
            {!portrait && (
              <>
                <div className="h-5 w-16 bg-white/10" />
                <div className="h-2 w-40 rounded-full bg-white/10" />
              </>
            )}
          </div>

          <p className="text-center text-xs text-white/60">
            Using more than one monitor? This shows the screen this browser window is on. Move the window to check another screen.
          </p>
          {info?.zoomed && (
            <p className="text-center text-xs text-[#d97706]">
              Your pixel ratio of {info.ratio} is unusual, so browser zoom may not be at 100%. Reset it (Ctrl+0 or Cmd+0) for a true reading.
            </p>
          )}

          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={!info}
              onClick={() => info && copy(screenSummary(info), "all")}
              className={`${BUTTON} bg-primary hover:bg-primary/80 text-black`}
            >
              <span className="mr-2">{copied === "all" ? <CheckOutlined /> : <CopyOutlined />}</span>
              {copied === "all" ? "Copied!" : "Copy all"}
            </button>
            <button
              type="button"
              disabled={!info}
              onClick={() => info && copy(screenSummary(info, detectEnvironment()), "bug")}
              className={`${BUTTON} border border-primary text-primary`}
            >
              <span className="mr-2">{copied === "bug" ? <CheckOutlined /> : <BugOutlined />}</span>
              {copied === "bug" ? "Copied!" : "Copy for bug report"}
            </button>
          </div>

          {/* Every other value; click a tile to copy it */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {tiles.map((tile) => (
              <button
                key={tile.label}
                type="button"
                disabled={!info}
                onClick={() => copy(String(tile.value), tile.label)}
                title={`Copy ${tile.label.toLowerCase()}`}
                className="group flex flex-col items-start gap-1 rounded-xl border border-white/10 bg-black/20 p-4 text-left transition-all hover:-translate-y-0.5 hover:border-primary"
              >
                <span className="flex w-full items-start justify-between gap-2 text-xs text-white/60">
                  {tile.label}
                  <span className="text-white/50 group-hover:text-primary">
                    {copied === tile.label ? <CheckOutlined /> : <CopyOutlined />}
                  </span>
                </span>
                <span className="text-xl font-semibold tabular-nums">{tile.value ?? "…"}</span>
                <span className="text-xs text-white/50">{tile.hint}</span>
              </button>
            ))}
            <Link
              href={PATHS.WHATS_MY_BROWSER_SIZE}
              className="flex items-center justify-center rounded-xl border border-dashed border-white/20 p-4 text-center text-sm text-primary transition-colors hover:border-primary"
            >
              More on What&apos;s My Browser Size
            </Link>
          </div>

          <p className="text-center text-sm text-white/70">
            Layout broken on one screen size? BetterBugs attaches your screen size, browser and OS to every bug report automatically.{" "}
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
  );
};

export default ScreenResolutionChecker;
