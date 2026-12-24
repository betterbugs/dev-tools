"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";
import gd from "./css/toolsGroupD.module.scss";

export type RGB = { r: number; g: number; b: number };
export type HSV = { h: number; s: number; v: number };
export type CMYK = { c: number; m: number; y: number; k: number };

export const parseHex = (hex: string): RGB | null => {
  let h = hex.trim().replace(/^#/, "");
  if (![3, 6].includes(h.length) || !/^[0-9a-f]+$/i.test(h)) return null;
  if (h.length === 3) h = h.split("").map(c => c + c).join("");
  const n = parseInt(h, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
};

export const rgbToHex = (r: number, g: number, b: number): string =>
  `#${[r, g, b].map(n => Math.round(n).toString(16).padStart(2, "0")).join("")}`;

export const rgbToHsv = (r: number, g: number, b: number): HSV => {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const max = Math.max(R, G, B);
  const diff = max - Math.min(R, G, B);
  let h = 0;
  if (diff !== 0) {
    if (max === R) h = ((G - B) / diff) % 6;
    else if (max === G) h = (B - R) / diff + 2;
    else h = (R - G) / diff + 4;
  }
  h = Math.round(h * 60);
  if (h < 0) h += 360;
  return { h, s: max === 0 ? 0 : diff / max, v: max };
};

export const hsvToRgb = (h: number, s: number, v: number): RGB => {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return { r: Math.round((r + m) * 255), g: Math.round((g + m) * 255), b: Math.round((b + m) * 255) };
};

// CMYK as 0-100 percentages
export const cmykToRgb = ({ c, m, y, k }: CMYK): RGB => ({
  r: Math.round(255 * (1 - c / 100) * (1 - k / 100)),
  g: Math.round(255 * (1 - m / 100) * (1 - k / 100)),
  b: Math.round(255 * (1 - y / 100) * (1 - k / 100)),
});

export const rgbToCmyk = ({ r, g, b }: RGB): CMYK => {
  const R = r / 255;
  const G = g / 255;
  const B = b / 255;
  const k = 1 - Math.max(R, G, B);
  if (k >= 1) return { c: 0, m: 0, y: 0, k: 100 };
  return {
    c: Math.round(((1 - R - k) / (1 - k)) * 100),
    m: Math.round(((1 - G - k) / (1 - k)) * 100),
    y: Math.round(((1 - B - k) / (1 - k)) * 100),
    k: Math.round(k * 100),
  };
};

export const Block = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
  <div className={styles.ccBlock}>
    <div className={styles.ccBlockHead}>
      <span className={styles.lrLabel}>{title}</span>
      {hint && <em>{hint}</em>}
    </div>
    {children}
  </div>
);

// one "Copied ✓" flag at a time, cleared after a moment
export const useCopy = () => {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number>(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = useCallback(async (value: string, key: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard unavailable */
    }
  }, []);
  return { copied, copy };
};

// Big swatch of the computed color. `color` is the user's color (data), so it is set inline.
export const Swatch = ({ color, label }: { color: string; label?: string }) => (
  <div className={gd.gdSwatch} style={{ background: color }} role="img" aria-label={label ?? "Color preview"} />
);

// Saturation/value square plus hue strip. Pointer events so it also works by touch.
export const Picker = ({ hsv, onChange }: { hsv: HSV; onChange: (next: HSV) => void }) => {
  const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

  const drag = (apply: (e: React.PointerEvent<HTMLDivElement>, rect: DOMRect) => void) => ({
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      apply(e, e.currentTarget.getBoundingClientRect());
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) apply(e, e.currentTarget.getBoundingClientRect());
    },
  });

  const sv = drag((e, rect) =>
    onChange({
      ...hsv,
      s: clamp((e.clientX - rect.left) / rect.width, 0, 1),
      v: clamp(1 - (e.clientY - rect.top) / rect.height, 0, 1),
    })
  );
  const hue = drag((e, rect) => onChange({ ...hsv, h: clamp(((e.clientX - rect.left) / rect.width) * 360, 0, 359.99) }));

  return (
    <div className={gd.gdPicker}>
      <div
        className={gd.gdSV}
        {...sv}
        role="slider"
        aria-label="Saturation and brightness"
        aria-valuetext={`Saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`}
        aria-valuenow={Math.round(hsv.s * 100)}
        tabIndex={0}
        onKeyDown={e => {
          const step = e.shiftKey ? 0.1 : 0.02;
          const d = { ArrowRight: [step, 0], ArrowLeft: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key];
          if (!d) return;
          e.preventDefault();
          onChange({ ...hsv, s: clamp(hsv.s + d[0], 0, 1), v: clamp(hsv.v + d[1], 0, 1) });
        }}
        style={{ background: `linear-gradient(to top, hsl(0 0% 0%), transparent), linear-gradient(to right, hsl(0 0% 100%), hsl(${hsv.h} 100% 50%))` }}
      >
        <i className={gd.gdThumb} style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }} />
      </div>
      <div
        className={gd.gdHue}
        {...hue}
        role="slider"
        aria-label="Hue"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(hsv.h)}
        tabIndex={0}
        onKeyDown={e => {
          const step = e.shiftKey ? 20 : 5;
          if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
          e.preventDefault();
          onChange({ ...hsv, h: clamp(hsv.h + (e.key === "ArrowRight" ? step : -step), 0, 359.99) });
        }}
        style={{ background: "linear-gradient(to right, hsl(0 100% 50%), hsl(60 100% 50%), hsl(120 100% 50%), hsl(180 100% 50%), hsl(240 100% 50%), hsl(300 100% 50%), hsl(360 100% 50%))" }}
      >
        <i className={gd.gdThumb} style={{ left: `${(hsv.h / 360) * 100}%`, top: "50%" }} />
      </div>
    </div>
  );
};

export const ValueRow = ({ label, value, copied, onCopy }: { label: string; value: string; copied: boolean; onCopy: () => void }) => (
  <div className={gd.gdRow}>
    <span>{label}</span>
    <code>{value}</code>
    <button type="button" onClick={onCopy}>
      {copied ? "Copied ✓" : "Copy"}
    </button>
  </div>
);
