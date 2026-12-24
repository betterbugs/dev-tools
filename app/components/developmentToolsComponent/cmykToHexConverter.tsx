"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";
import gd from "./css/toolsGroupD.module.scss";
import { Block, CMYK, HSV, Picker, RGB, Swatch, ValueRow, cmykToRgb, hsvToRgb, rgbToCmyk, rgbToHex, rgbToHsv, useCopy } from "./colorToolParts";

const FIELDS: Array<{ key: keyof CMYK; label: string }> = [
  { key: "c", label: "Cyan" },
  { key: "m", label: "Magenta" },
  { key: "y", label: "Yellow" },
  { key: "k", label: "Black (Key)" },
];

const CmykToHexConverter: React.FC = () => {
  const [cmyk, setCmyk] = useState<CMYK>({ c: 0, m: 37, y: 37, k: 10 });
  const [rgb, setRgb] = useState<RGB>({ r: 229, g: 144, b: 144 });
  const [hsv, setHsv] = useState<HSV>({ h: 0, s: 0, v: 0 });
  const [hex, setHex] = useState("#e59090");
  const [error, setError] = useState("");
  const fromPicker = useRef(false);
  const { copied, copy } = useCopy();

  useEffect(() => {
    // the picker already set every value itself; recomputing from rounded CMYK would nudge the handle
    if (fromPicker.current) {
      fromPicker.current = false;
      return;
    }
    const { c, m, y, k } = cmyk;
    if ([c, m, y, k].some(v => v < 0 || v > 100)) {
      setError("CMYK values must be between 0 and 100");
      return;
    }
    setError("");
    const next = cmykToRgb(cmyk);
    const nextHsv = rgbToHsv(next.r, next.g, next.b);
    setRgb(next);
    // greys have no hue of their own, so keep the one the user picked
    setHsv(prev => (nextHsv.s === 0 || nextHsv.v === 0 ? { ...nextHsv, h: prev.h } : nextHsv));
    setHex(rgbToHex(next.r, next.g, next.b));
  }, [cmyk]);

  const onPick = useCallback((next: HSV) => {
    const nextRgb = hsvToRgb(next.h, next.s, next.v);
    fromPicker.current = true;
    setHsv(next);
    setRgb(nextRgb);
    setHex(rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b));
    setCmyk(rgbToCmyk(nextRgb));
    setError("");
  }, []);

  const setChannel = (key: keyof CMYK, value: number) => setCmyk(prev => ({ ...prev, [key]: Math.max(0, Math.min(100, value)) }));

  const clear = () => {
    setCmyk({ c: 0, m: 0, y: 0, k: 0 });
    setRgb({ r: 0, g: 0, b: 0 });
    setHsv({ h: 0, s: 0, v: 0 });
    setHex("#000000");
    setError("");
  };

  const cmykText = `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`;
  const rgbText = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="CMYK values" hint="0 – 100 %">
          <div className={gd.gdFields}>
            {FIELDS.map(f => (
              <label key={f.key}>
                {f.label}
                <input
                  className={styles.ocField}
                  type="number"
                  min={0}
                  max={100}
                  value={cmyk[f.key]}
                  onChange={e => setChannel(f.key, Number(e.target.value))}
                />
              </label>
            ))}
          </div>
          {error && <p className={styles.cxError}>{error}</p>}
        </Block>

        <div className={styles.ccFoot}>
          <button type="button" className={styles.lrReset} onClick={clear}>
            Clear
          </button>
        </div>
      </aside>

      <section className={gd.gdPane}>
        <div className={gd.gdStage}>
          <div>
            <div className={gd.gdCaption}>Preview</div>
            <Swatch color={`rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`} />
          </div>
          <div>
            <div className={gd.gdCaption}>Pick a color</div>
            <Picker hsv={hsv} onChange={onPick} />
          </div>
        </div>

        <div className={gd.gdValues}>
          <ValueRow label="HEX" value={hex} copied={copied === "hex"} onCopy={() => copy(hex, "hex")} />
          <ValueRow label="RGB" value={rgbText} copied={copied === "rgb"} onCopy={() => copy(rgbText, "rgb")} />
          <ValueRow label="CMYK" value={cmykText} copied={copied === "cmyk"} onCopy={() => copy(cmykText, "cmyk")} />
        </div>
      </section>
    </div>
  );
};

export default CmykToHexConverter;
