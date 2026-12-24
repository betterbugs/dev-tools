"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";
import gc from "./css/toolsGroupC.module.scss";

type AngleUnit = "deg" | "rad" | "turn" | "grad";

const UNITS: AngleUnit[] = ["deg", "rad", "turn", "grad"];

const unitToDeg = (value: number, unit: AngleUnit): number => {
  switch (unit) {
    case "deg": return value;
    case "rad": return (value * 180) / Math.PI;
    case "turn": return value * 360;
    case "grad": return value * 0.9; // 400 grad = 360 deg
  }
};

const degToUnit = (deg: number, unit: AngleUnit): number => {
  switch (unit) {
    case "deg": return deg;
    case "rad": return (deg * Math.PI) / 180;
    case "turn": return deg / 360;
    case "grad": return deg / 0.9;
  }
};

const normalizeDeg = (deg: number): number => {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
};

const Block = ({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) => (
  <div className={styles.ccBlock}>
    <div className={styles.ccBlockHead}>
      <span className={styles.lrLabel}>{title}</span>
      {hint && <em>{hint}</em>}
    </div>
    {children}
  </div>
);

// point on the dial: 0° at the top, turning clockwise
const point = (deg: number, r: number) => {
  const a = (deg * Math.PI) / 180;
  return { x: 50 + r * Math.sin(a), y: 50 - r * Math.cos(a) };
};

const RotationCalculatorComponent: React.FC = () => {
  const [inputAngle, setInputAngle] = useState<number>(45);
  const [inputUnit, setInputUnit] = useState<AngleUnit>("deg");
  const [rotationDelta, setRotationDelta] = useState<number>(90);
  const [deltaUnit, setDeltaUnit] = useState<AngleUnit>("deg");
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const baseDeg = useMemo(() => unitToDeg(inputAngle, inputUnit), [inputAngle, inputUnit]);
  const deltaDeg = useMemo(() => unitToDeg(rotationDelta, deltaUnit), [rotationDelta, deltaUnit]);
  const resultDeg = useMemo(() => normalizeDeg(baseDeg + deltaDeg), [baseDeg, deltaDeg]);

  const result = useMemo(() => ({
    deg: resultDeg,
    rad: degToUnit(resultDeg, "rad"),
    turn: degToUnit(resultDeg, "turn"),
    grad: degToUnit(resultDeg, "grad"),
  }), [resultDeg]);

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  const clear = () => {
    setInputAngle(0);
    setInputUnit("deg");
    setRotationDelta(0);
    setDeltaUnit("deg");
  };

  const sample = () => {
    setInputAngle(45);
    setInputUnit("deg");
    setRotationDelta(90);
    setDeltaUnit("deg");
  };

  const rows: Array<{ key: keyof typeof result; label: string }> = [
    { key: "deg", label: "Degrees" },
    { key: "rad", label: "Radians" },
    { key: "turn", label: "Turns" },
    { key: "grad", label: "Gradians" },
  ];

  const base = point(normalizeDeg(baseDeg), 38);
  const end = point(resultDeg, 38);

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Base angle">
          <input className={styles.ocField} type="number" step="any" aria-label="Base angle" value={inputAngle} onChange={e => setInputAngle(Number(e.target.value))} />
          <div className={styles.rgChips}>
            {UNITS.map(u => (
              <button key={u} type="button" aria-pressed={inputUnit === u} onClick={() => setInputUnit(u)}>
                {u}
              </button>
            ))}
          </div>
        </Block>

        <Block title="Rotate by" hint="negative turns the other way">
          <input className={styles.ocField} type="number" step="any" aria-label="Rotation delta" value={rotationDelta} onChange={e => setRotationDelta(Number(e.target.value))} />
          <div className={styles.rgChips}>
            {UNITS.map(u => (
              <button key={u} type="button" aria-pressed={deltaUnit === u} onClick={() => setDeltaUnit(u)}>
                {u}
              </button>
            ))}
          </div>
        </Block>

        <div className={styles.ccFoot}>
          <button type="button" className={styles.lrShuffle} onClick={sample}>
            Try a sample
          </button>
          <button type="button" className={styles.lrReset} onClick={clear}>
            Clear
          </button>
        </div>
      </aside>

      <section className={styles.tcPane}>
        <header className={styles.tcHead}>
          <label>Resulting angle</label>
          <div className={styles.tcActions}>
            <button type="button" className={styles.tcPrimary} onClick={() => copy(result.deg.toFixed(6), "deg-all")}>
              {copied === "deg-all" ? "Copied ✓" : "Copy degrees"}
            </button>
          </div>
        </header>

        <div className={gc.gcDial} aria-hidden="true">
          <svg viewBox="0 0 100 100">
            <circle className={gc.gcDialRing} cx="50" cy="50" r="42" />
            {[0, 90, 180, 270].map(t => {
              const a = point(t, 42);
              const b = point(t, 46);
              return <line key={t} className={gc.gcDialTick} x1={a.x} y1={a.y} x2={b.x} y2={b.y} />;
            })}
            <text className={gc.gcDialLabel} x="50" y="-1">0°</text>
            <line className={gc.gcDialBase} x1="50" y1="50" x2={base.x} y2={base.y} />
            <line className={gc.gcDialResult} x1="50" y1="50" x2={end.x} y2={end.y} />
            <circle className={gc.gcDialDot} cx={end.x} cy={end.y} r="3" />
          </svg>
        </div>

        <div className={gc.gcResults}>
          {rows.map(r => (
            <div key={r.key} className={gc.gcRow} data-main={r.key === "deg"}>
              <span>{r.label}</span>
              <output>{result[r.key]}</output>
              <button type="button" onClick={() => copy(result[r.key].toFixed(6), r.key)}>
                {copied === r.key ? "Copied ✓" : "Copy"}
              </button>
            </div>
          ))}
        </div>

        <div className={styles.tcStatus}>
          <span>
            <b>{Number(normalizeDeg(baseDeg).toFixed(6))}°</b> + <b>{Number(deltaDeg.toFixed(6))}°</b> → <b>{Number(resultDeg.toFixed(6))}°</b>
          </span>
        </div>
      </section>
    </div>
  );
};

export default RotationCalculatorComponent;
