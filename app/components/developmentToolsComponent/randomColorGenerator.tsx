"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";

type Style = "any" | "vivid" | "pastel" | "dark" | "warm" | "cool" | "mono";
type Harmony = "random" | "analogous" | "complementary" | "triadic" | "split" | "tetradic" | "shades";
type Format = "hex" | "rgb" | "hsl" | "css";
type View = "stripes" | "tiles" | "list";

interface Swatch {
  hex: string;
  locked: boolean;
}

const MAX_COUNT = 200;
const STRIPE_MAX = 10;
const COUNT_PRESETS = [3, 5, 8, 12, 24];
const DEFAULT_BASE = "#00da92";

const STYLES: Array<{ value: Style; label: string }> = [
  { value: "any", label: "Any" },
  { value: "vivid", label: "Vivid" },
  { value: "pastel", label: "Pastel" },
  { value: "dark", label: "Dark" },
  { value: "warm", label: "Warm" },
  { value: "cool", label: "Cool" },
  { value: "mono", label: "Mono" },
];

const HARMONIES: Array<{ value: Harmony; label: string; hint: string }> = [
  { value: "random", label: "Random", hint: "surprise me" },
  { value: "analogous", label: "Analogous", hint: "neighbours on the wheel" },
  { value: "complementary", label: "Complementary", hint: "opposites" },
  { value: "triadic", label: "Triadic", hint: "three, evenly spaced" },
  { value: "split", label: "Split", hint: "split-complementary" },
  { value: "tetradic", label: "Tetradic", hint: "four, a rectangle" },
  { value: "shades", label: "Shades", hint: "one hue, light to dark" },
];

// nearest-name lookup
const NAMED: Array<[string, string]> = [
  ["Black", "#000000"], ["White", "#ffffff"], ["Gray", "#808080"], ["Silver", "#c0c0c0"], ["Charcoal", "#36454f"],
  ["Red", "#ff0000"], ["Crimson", "#dc143c"], ["Tomato", "#ff6347"], ["Coral", "#ff7f50"], ["Salmon", "#fa8072"],
  ["Orange", "#ffa500"], ["Amber", "#ffbf00"], ["Gold", "#ffd700"], ["Yellow", "#ffff00"], ["Khaki", "#f0e68c"],
  ["Lime", "#00ff00"], ["Green", "#008000"], ["Forest", "#228b22"], ["Olive", "#808000"], ["Mint", "#98ff98"],
  ["Teal", "#008080"], ["Turquoise", "#40e0d0"], ["Cyan", "#00ffff"], ["Sky blue", "#87ceeb"], ["Azure", "#007fff"],
  ["Blue", "#0000ff"], ["Royal blue", "#4169e1"], ["Navy", "#000080"], ["Indigo", "#4b0082"], ["Violet", "#8a2be2"],
  ["Purple", "#800080"], ["Lavender", "#e6e6fa"], ["Orchid", "#da70d6"], ["Magenta", "#ff00ff"], ["Pink", "#ffc0cb"],
  ["Hot pink", "#ff69b4"], ["Rose", "#ff007f"], ["Maroon", "#800000"], ["Brown", "#a52a2a"], ["Chocolate", "#d2691e"],
  ["Tan", "#d2b48c"], ["Beige", "#f5f5dc"], ["Ivory", "#fffff0"], ["Sand", "#c2b280"],
];

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));
const between = (lo: number, hi: number) => lo + Math.random() * (hi - lo);

const hexToRgb = (hex: string): [number, number, number] => [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
const rgbToHex = (r: number, g: number, b: number) => `#${[r, g, b].map(v => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, "0")).join("")}`;

const hslToHex = (h: number, s: number, l: number) => {
  const sat = s / 100;
  const lig = l / 100;
  const k = (n: number) => (n + (((h % 360) + 360) % 360) / 30) % 12;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n: number) => lig - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return rgbToHex(f(0) * 255, f(8) * 255, f(4) * 255);
};

const hexToHsl = (hex: string): [number, number, number] => {
  const [r8, g8, b8] = hexToRgb(hex);
  const r = r8 / 255;
  const g = g8 / 255;
  const b = b8 / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h /= 6;
  }
  return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
};

const make = (style: Style): string => {
  switch (style) {
    case "vivid":
      return hslToHex(between(0, 360), between(75, 100), between(45, 58));
    case "pastel":
      return hslToHex(between(0, 360), between(60, 90), between(78, 90));
    case "dark":
      return hslToHex(between(0, 360), between(30, 80), between(10, 28));
    case "warm":
      return hslToHex(between(-30, 60), between(60, 100), between(40, 65));
    case "cool":
      return hslToHex(between(160, 270), between(50, 95), between(35, 65));
    case "mono": {
      const v = between(0, 255);
      return rgbToHex(v, v, v);
    }
    default:
      return rgbToHex(Math.random() * 256, Math.random() * 256, Math.random() * 256);
  }
};

// a palette built around a picked colour
const OFFSETS: Record<Exclude<Harmony, "random" | "analogous" | "shades">, number[]> = {
  complementary: [0, 180],
  triadic: [0, 120, 240],
  split: [0, 150, 210],
  tetradic: [0, 90, 180, 270],
};

const palette = (n: number, harmony: Harmony, base: string, style: Style): string[] => {
  if (harmony === "random") return Array.from({ length: n }, () => make(style));
  const [h, s, l] = hexToHsl(base);
  if (harmony === "shades") return Array.from({ length: n }, (_, i) => (n === 1 ? base : hslToHex(h, s, 12 + (78 * i) / (n - 1))));
  return Array.from({ length: n }, (_, i) => {
    if (harmony === "analogous") {
      const slot = i - Math.floor((n - 1) / 2);
      return slot === 0 ? base : hslToHex(h + slot * 30, clamp(s + between(-8, 8), 15, 100), clamp(l + between(-8, 8), 8, 94));
    }
    const offsets = OFFSETS[harmony];
    const round = Math.floor(i / offsets.length);
    const hue = h + offsets[i % offsets.length];
    if (round === 0 && i === 0) return base;
    const shift = round === 0 ? between(-6, 6) : (round % 2 ? 1 : -1) * Math.ceil(round / 2) * 10 + between(-4, 4);
    return hslToHex(hue, clamp(s + between(-8, 8), 15, 100), clamp(l + shift, 8, 94));
  });
};

const nameOf = (hex: string) => {
  const [r, g, b] = hexToRgb(hex);
  let best = NAMED[0][0];
  let bestD = Infinity;
  for (const [name, h] of NAMED) {
    const [r2, g2, b2] = hexToRgb(h);
    const d = 2 * (r - r2) ** 2 + 4 * (g - g2) ** 2 + 3 * (b - b2) ** 2;
    if (d < bestD) {
      bestD = d;
      best = name;
    }
  }
  return best;
};

const luminance = (hex: string) => {
  const [r, g, b] = hexToRgb(hex).map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const INK_DARK = "#0b0d0c";
const INK_LIGHT = "#ffffff";

// the text colour that reads best, and how well it reads
const readable = (hex: string) => {
  const l = luminance(hex);
  const light = (1.05) / (l + 0.05);
  const dark = (l + 0.05) / (luminance(INK_DARK) + 0.05);
  const ink = dark >= light ? INK_DARK : INK_LIGHT;
  const ratio = Math.max(dark, light);
  return { ink, ratio, grade: ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "AA large" : "Low" };
};

const asText = (hex: string, format: Format, index: number) => {
  if (format === "rgb") return `rgb(${hexToRgb(hex).join(", ")})`;
  if (format === "hsl") {
    const [h, s, l] = hexToHsl(hex);
    return `hsl(${h}, ${s}%, ${l}%)`;
  }
  if (format === "css") return `--color-${index + 1}: ${hex};`;
  return hex;
};

const shown = (hex: string, format: Format, index: number) => asText(hex, format, index).replace(/^--color-\d+: /, "").replace(/;$/, "");

const normaliseHex = (v: string): string | null => {
  const t = v.trim().replace(/^#?/, "#").toLowerCase();
  if (/^#[0-9a-f]{6}$/.test(t)) return t;
  if (/^#[0-9a-f]{3}$/.test(t)) return `#${t[1]}${t[1]}${t[2]}${t[2]}${t[3]}${t[3]}`;
  return null;
};

const Switch = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) => (
  <button type="button" role="switch" aria-checked={checked} className={styles.cxSwitch} onClick={() => onChange(!checked)}>
    <i />
    {label}
  </button>
);

function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: Array<{ value: T; label: string }>; onChange: (v: T) => void; label: string }) {
  return (
    <div className={styles.rgSeg} role="group" aria-label={label}>
      {options.map(o => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

const Block = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
  <div className={styles.ccBlock}>
    <div className={styles.ccBlockHead}>
      <span className={styles.lrLabel}>{title}</span>
      {hint && <em>{hint}</em>}
    </div>
    {children}
  </div>
);

const Lock = ({ locked }: { locked: boolean }) => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="5" y="11" width="14" height="9" rx="2" fill={locked ? "currentColor" : "none"} />
    <path d={locked ? "M8 11V8a4 4 0 0 1 8 0v3" : "M8 11V8a4 4 0 0 1 7.5-2"} />
  </svg>
);

const Pencil = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 20l1-4L16 5a2.1 2.1 0 0 1 3 3L8 19l-4 1z" />
  </svg>
);

const Dropper = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="m14 7 3 3M5 19l1-4 8-8a2.1 2.1 0 0 1 3 0l1 1a2.1 2.1 0 0 1 0 3l-8 8-5 1z" />
    <path d="M18 3l3 3" />
  </svg>
);

type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };

const RandomColorGenerator = () => {
  const [count, setCount] = useState(6);
  const [harmony, setHarmony] = useState<Harmony>("random");
  const [style, setStyle] = useState<Style>("any");
  const [base, setBase] = useState(DEFAULT_BASE);
  const [baseText, setBaseText] = useState(DEFAULT_BASE);
  const [format, setFormat] = useState<Format>("hex");
  const [view, setView] = useState<View>("stripes");
  const [names, setNames] = useState(false);
  const [contrast, setContrast] = useState(true);
  const [nonce, setNonce] = useState(0);
  const [colors, setColors] = useState<Swatch[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const [canDrop, setCanDrop] = useState(false);
  const timer = useRef<number>(0);

  useEffect(() => {
    setCanDrop(typeof window !== "undefined" && "EyeDropper" in window);
    return () => window.clearTimeout(timer.current);
  }, []);

  // Random, so made after mount. Locked and hand-edited colours survive a regenerate.
  useEffect(() => {
    const fresh = palette(count, harmony, base, style);
    setColors(prev => fresh.map((hex, i) => (prev[i]?.locked ? prev[i] : { hex, locked: false })));
  }, [count, harmony, base, style, nonce]);

  const setAmount = (n: number) => !Number.isNaN(n) && setCount(clamp(Math.round(n), 1, MAX_COUNT));

  const pickBase = (hex: string) => {
    setBase(hex);
    setBaseText(hex);
    if (harmony === "random") setHarmony("analogous");
  };

  const eyedrop = async () => {
    try {
      const Ctor = (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper;
      if (!Ctor) return;
      const { sRGBHex } = await new Ctor().open();
      const hex = normaliseHex(sRGBHex);
      if (hex) pickBase(hex);
    } catch {
      /* picking was cancelled */
    }
  };

  const copyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  const lines = useMemo(() => colors.map((c, i) => `${asText(c.hex, format, i)}${names ? ` /* ${nameOf(c.hex)} */` : ""}`), [colors, format, names]);
  const all = format === "css" ? `:root {\n${lines.map(l => `  ${l}`).join("\n")}\n}` : lines.join("\n");

  const download = () => {
    const url = URL.createObjectURL(new Blob([all], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = format === "css" ? "colors.css" : "colors.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleLock = (i: number) => setColors(prev => prev.map((c, j) => (j === i ? { ...c, locked: !c.locked } : c)));
  const editColor = (i: number, hex: string) => setColors(prev => prev.map((c, j) => (j === i ? { hex, locked: true } : c)));
  const lockedCount = colors.filter(c => c.locked).length;
  const useStripes = view === "stripes" && colors.length <= STRIPE_MAX;

  const reset = () => {
    setCount(6);
    setHarmony("random");
    setStyle("any");
    setBase(DEFAULT_BASE);
    setBaseText(DEFAULT_BASE);
    setFormat("hex");
    setView("stripes");
    setNames(false);
    setContrast(true);
    setColors([]);
    setNonce(n => n + 1);
  };

  const cell = (c: Swatch, i: number) => {
    const { ink, ratio, grade } = readable(c.hex);
    return (
      <>
        <div className={styles.clTools} style={{ color: ink }}>
          <button type="button" data-locked={c.locked} aria-pressed={c.locked} aria-label={c.locked ? "Unlock color" : "Lock color"} title={c.locked ? "Unlock" : "Lock"} onClick={() => toggleLock(i)}>
            <Lock locked={c.locked} />
          </button>
          <label title="Change this color" aria-label="Change this color">
            <Pencil />
            <input type="color" value={c.hex} onChange={e => editColor(i, e.target.value)} />
          </label>
        </div>
        <button type="button" className={styles.clCopy} style={{ color: ink }} onClick={() => copyText(asText(c.hex, format, i), `c${i}`)} title="Click to copy">
          <b>{copied === `c${i}` ? "Copied ✓" : shown(c.hex, format, i)}</b>
          {names && <small>{nameOf(c.hex)}</small>}
          {contrast && (
            <small>
              {ratio.toFixed(1)} · {grade}
            </small>
          )}
        </button>
      </>
    );
  };

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Palette" hint={HARMONIES.find(h => h.value === harmony)?.hint}>
          <div className={styles.rgChips}>
            {HARMONIES.map(h => (
              <button key={h.value} type="button" aria-pressed={harmony === h.value} onClick={() => setHarmony(h.value)}>
                {h.label}
              </button>
            ))}
          </div>
        </Block>

        {harmony === "random" ? (
          <Block title="Style" hint={STYLES.find(s => s.value === style)?.label}>
            <div className={styles.rgChips}>
              {STYLES.map(s => (
                <button key={s.value} type="button" aria-pressed={style === s.value} onClick={() => setStyle(s.value)}>
                  {s.label}
                </button>
              ))}
            </div>
          </Block>
        ) : (
          <Block title="Base color" hint="the palette is built around it">
            <div className={styles.clBase}>
              <label className={styles.clPick} style={{ background: base }} aria-label="Pick a base color">
                <input type="color" value={base} onChange={e => pickBase(e.target.value)} />
              </label>
              <input
                className={styles.ocField}
                value={baseText}
                spellCheck={false}
                aria-label="Base color hex"
                onChange={e => {
                  setBaseText(e.target.value);
                  const hex = normaliseHex(e.target.value);
                  if (hex) setBase(hex);
                }}
              />
              {canDrop && (
                <button type="button" className={styles.clIcon} onClick={eyedrop} title="Pick a color from anywhere on your screen" aria-label="Pick from screen">
                  <Dropper />
                </button>
              )}
              <button type="button" className={styles.clIcon} onClick={() => pickBase(make("vivid"))} title="Random base color" aria-label="Random base color">
                ↻
              </button>
            </div>
          </Block>
        )}

        <Block title="How many" hint={`max ${MAX_COUNT}`}>
          <div className={styles.lrAmount}>
            <button type="button" onClick={() => setAmount(count - 1)} disabled={count <= 1} aria-label="Fewer">
              −
            </button>
            <input
              type="text"
              inputMode="numeric"
              aria-label="How many colors"
              value={count}
              onChange={e => {
                const d = e.target.value.replace(/\D/g, "");
                if (d) setAmount(Number(d));
              }}
            />
            <button type="button" onClick={() => setAmount(count + 1)} disabled={count >= MAX_COUNT} aria-label="More">
              +
            </button>
          </div>
          <div className={styles.lrPresets}>
            {COUNT_PRESETS.map(n => (
              <button key={n} type="button" aria-pressed={count === n} onClick={() => setAmount(n)}>
                {n}
              </button>
            ))}
          </div>
        </Block>

        <Block title="Copy as">
          <Seg
            label="Format"
            value={format}
            onChange={setFormat}
            options={[
              { value: "hex", label: "HEX" },
              { value: "rgb", label: "RGB" },
              { value: "hsl", label: "HSL" },
              { value: "css", label: "CSS vars" },
            ]}
          />
        </Block>

        <Block title="Show">
          <div className={styles.ccTwo}>
            <Switch label="Names" checked={names} onChange={setNames} />
            <Switch label="Contrast" checked={contrast} onChange={setContrast} />
          </div>
          <p className={styles.jgNote}>Hover a color to lock it or change it. Locked colors stay when you generate again.</p>
        </Block>

        <div className={styles.ccFoot}>
          <button type="button" className={styles.lrShuffle} onClick={() => setNonce(n => n + 1)}>
            Generate again
          </button>
          <button type="button" className={styles.lrReset} onClick={reset}>
            Reset
          </button>
        </div>
      </aside>

      <section className={styles.tcPane} data-out="true">
        <header className={styles.tcHead}>
          <label>Palette</label>
          <div className={styles.tcActions}>
            <div className={styles.cxSegment} role="group" aria-label="View">
              <button type="button" aria-pressed={view === "stripes"} onClick={() => setView("stripes")}>
                Stripes
              </button>
              <button type="button" aria-pressed={view === "tiles"} onClick={() => setView("tiles")}>
                Tiles
              </button>
              <button type="button" aria-pressed={view === "list"} onClick={() => setView("list")}>
                List
              </button>
            </div>
            <button type="button" onClick={download} disabled={!colors.length}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={() => copyText(all, "all")} disabled={!colors.length}>
              {copied === "all" ? "Copied ✓" : "Copy all"}
            </button>
          </div>
        </header>

        {view === "list" ? (
          <div className={`${styles.lrText} ${styles.lrCode} ${styles.rgOut} ${styles.scrollbar}`} style={{ maxHeight: 360 }}>
            <pre>{all}</pre>
          </div>
        ) : useStripes ? (
          <div className={styles.clStripes}>
            {colors.map((c, i) => (
              <div key={i} className={styles.clStripe} style={{ background: c.hex }} data-locked={c.locked}>
                {cell(c, i)}
              </div>
            ))}
          </div>
        ) : (
          <div className={`${styles.clGrid} ${styles.scrollbar}`} style={{ maxHeight: 360 }}>
            {colors.map((c, i) => (
              <div key={i} className={styles.clSwatch} style={{ background: c.hex }}>
                {cell(c, i)}
              </div>
            ))}
          </div>
        )}

        <div className={styles.tcStatus}>
          <span>
            <b>{colors.length}</b> {colors.length === 1 ? "color" : "colors"}
          </span>
          {lockedCount > 0 && (
            <span>
              <b>{lockedCount}</b> locked
            </span>
          )}
          {view === "stripes" && colors.length > STRIPE_MAX && <span>Stripes show up to {STRIPE_MAX} colors, so this is tiled</span>}
          <span className={styles.cxSaved}>Click a color to copy it</span>
        </div>
      </section>
    </div>
  );
};

export default RandomColorGenerator;
