"use client";
import React, { useMemo, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";
import gd from "./css/toolsGroupD.module.scss";
import { Block, Swatch, parseHex, rgbToHex, useCopy } from "./colorToolParts";

type Pantone = { name: string; r: number; g: number; b: number };

// Minimal Pantone swatch subset for demo. Expand as needed.
const PANTONE_SWATCHES: Pantone[] = [
  { name: "Pantone 100 C", r: 244, g: 237, b: 124 },
  { name: "Pantone 101 C", r: 244, g: 237, b: 71 },
  { name: "Pantone 102 C", r: 245, g: 230, b: 0 },
  { name: "Pantone 107 C", r: 249, g: 224, b: 22 },
  { name: "Pantone 186 C", r: 200, g: 16, b: 46 },
  { name: "Pantone 300 C", r: 0, g: 94, b: 184 },
  { name: "Pantone 354 C", r: 0, g: 175, b: 91 },
  { name: "Pantone 424 C", r: 109, g: 110, b: 112 },
  { name: "Pantone Black C", r: 45, g: 41, b: 38 },
  { name: "Pantone Cool Gray 6 C", r: 190, g: 192, b: 194 },
];

// 1: Manhattan, 2: Euclidean, 3+: stronger emphasis on the biggest difference
const DISTANCES: Array<{ value: number; label: string }> = [
  { value: 1, label: "1" },
  { value: 2, label: "2" },
  { value: 3, label: "3" },
  { value: 4, label: "4" },
];

const HexToPantone: React.FC = () => {
  const [hex, setHex] = useState("#FF00FF");
  const [distancePower, setDistancePower] = useState(2);
  const { copied, copy } = useCopy();

  const rgb = useMemo(() => parseHex(hex), [hex]);
  const error = rgb ? "" : "Enter HEX like #RRGGBB or #RGB";

  const ranked = useMemo(() => {
    if (!rgb) return [] as Array<{ pantone: Pantone; metric: number }>;
    return PANTONE_SWATCHES.map(p => ({
      pantone: p,
      metric: Math.abs(rgb.r - p.r) ** distancePower + Math.abs(rgb.g - p.g) ** distancePower + Math.abs(rgb.b - p.b) ** distancePower,
    }))
      .sort((a, b) => a.metric - b.metric)
      .slice(0, 24);
  }, [rgb, distancePower]);

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Your color" hint="#RRGGBB or #RGB">
          <div className={gd.gdHexInput}>
            <input type="color" value={rgb ? rgbToHex(rgb.r, rgb.g, rgb.b) : "#000000"} onChange={e => setHex(e.target.value)} aria-label="Color picker" />
            <input className={styles.ocField} value={hex} onChange={e => setHex(e.target.value)} placeholder="#RRGGBB or #RGB" spellCheck={false} aria-label="HEX color" />
          </div>
          {error && <p className={styles.cxError}>{error}</p>}
          <button type="button" className={styles.lrReset} onClick={() => copy(hex.toUpperCase(), "hex")}>
            {copied === "hex" ? "Copied ✓" : "Copy HEX"}
          </button>
        </Block>

        <Block title="Distance" hint="how strictly to compare">
          <div className={styles.rgChips}>
            {DISTANCES.map(d => (
              <button key={d.value} type="button" aria-pressed={distancePower === d.value} onClick={() => setDistancePower(d.value)}>
                {d.label}
              </button>
            ))}
          </div>
        </Block>
      </aside>

      <section className={gd.gdPane}>
        <div>
          <div className={gd.gdCaption}>Your color</div>
          <Swatch color={rgb ? `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})` : "transparent"} />
        </div>

        <div>
          <div className={gd.gdCaption}>Closest Pantone matches</div>
          <div className={gd.gdMatches}>
            {ranked.map((it, i) => (
              <button
                key={it.pantone.name}
                type="button"
                className={gd.gdMatch}
                data-best={i === 0}
                title="Click to copy the name"
                onClick={() => copy(it.pantone.name, it.pantone.name)}
              >
                {i === 0 && <b className={gd.gdBest}>Closest</b>}
                <i style={{ backgroundColor: `rgb(${it.pantone.r}, ${it.pantone.g}, ${it.pantone.b})` }} />
                <span>
                  {it.pantone.name}
                  <em>{copied === it.pantone.name ? "Copied ✓" : rgbToHex(it.pantone.r, it.pantone.g, it.pantone.b).toUpperCase()}</em>
                </span>
              </button>
            ))}
            {!ranked.length && <p className={styles.jgNote}>Enter a valid HEX color to see matches.</p>}
          </div>
        </div>
      </section>
    </div>
  );
};

export default HexToPantone;
