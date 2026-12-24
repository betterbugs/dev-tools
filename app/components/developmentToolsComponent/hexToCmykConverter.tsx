"use client";
import React, { useCallback, useEffect, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";
import gd from "./css/toolsGroupD.module.scss";
import { Block, CMYK, HSV, Picker, RGB, Swatch, ValueRow, hsvToRgb, parseHex, rgbToCmyk, rgbToHex, rgbToHsv, useCopy } from "./colorToolParts";

const HexToCmykConverter: React.FC = () => {
  const [input, setInput] = useState("#FF5733");
  const [error, setError] = useState("");
  const [cmyk, setCmyk] = useState<CMYK>({ c: 0, m: 0, y: 0, k: 0 });
  const [rgb, setRgb] = useState<RGB>({ r: 255, g: 87, b: 51 });
  const [hsv, setHsv] = useState<HSV>({ h: 0, s: 0, v: 0 });
  const fromPicker = useRef(false);
  const { copied, copy } = useCopy();

  useEffect(() => {
    // the picker already set every value itself; re-parsing the rounded hex would nudge the handle
    if (fromPicker.current) {
      fromPicker.current = false;
      return;
    }
    if (!input.trim()) {
      setError("");
      return;
    }
    const parsed = parseHex(input);
    if (!parsed) {
      setError("Invalid HEX format. Please use #RRGGBB or #RGB format.");
      return;
    }
    setError("");
    setRgb(parsed);
    setCmyk(rgbToCmyk(parsed));
    const next = rgbToHsv(parsed.r, parsed.g, parsed.b);
    // greys have no hue of their own, so keep the one the user picked
    setHsv(prev => (next.s === 0 || next.v === 0 ? { ...next, h: prev.h } : next));
  }, [input]);

  const onPick = useCallback((next: HSV) => {
    const nextRgb = hsvToRgb(next.h, next.s, next.v);
    fromPicker.current = true;
    setHsv(next);
    setRgb(nextRgb);
    setCmyk(rgbToCmyk(nextRgb));
    setInput(rgbToHex(nextRgb.r, nextRgb.g, nextRgb.b));
    setError("");
  }, []);

  const onHexChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // only 0-9, A-F and a single leading #
    let value = e.target.value.replace(/[^#0-9A-Fa-f]/g, "");
    if (value.includes("#") && !value.startsWith("#")) value = "#" + value.replace(/#/g, "");
    setInput(value.slice(0, value.startsWith("#") ? 7 : 6));
  };

  const clear = () => {
    setInput("");
    setError("");
    setCmyk({ c: 0, m: 0, y: 0, k: 0 });
    setRgb({ r: 0, g: 0, b: 0 });
    setHsv({ h: 0, s: 0, v: 0 });
  };

  const rgbText = `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`;
  const cmykText = `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`;

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="HEX color" hint="#RRGGBB or #RGB">
          <input
            className={styles.ocField}
            value={input}
            onChange={onHexChange}
            placeholder="#FF5733 or FF5733"
            maxLength={7}
            spellCheck={false}
            aria-label="HEX color"
          />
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
          <ValueRow label="HEX" value={input || "—"} copied={copied === "hex"} onCopy={() => copy(input, "hex")} />
          <ValueRow label="RGB" value={rgbText} copied={copied === "rgb"} onCopy={() => copy(rgbText, "rgb")} />
          <ValueRow label="CMYK" value={cmykText} copied={copied === "cmyk"} onCopy={() => copy(cmykText, "cmyk")} />
        </div>
      </section>
    </div>
  );
};

export default HexToCmykConverter;
