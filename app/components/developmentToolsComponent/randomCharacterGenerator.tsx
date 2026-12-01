"use client";
import React, { useEffect, useRef, useState } from "react";
import styles from "../../developmentToolsStyles.module.scss";
import gb from "./css/toolsGroupB.module.scss";

type CharacterType = "letters" | "numbers" | "symbols" | "mixed" | "custom";
type CaseType = "lowercase" | "uppercase" | "mixed" | "title";

const TYPES: Array<{ value: CharacterType; label: string }> = [
  { value: "mixed", label: "Letters + numbers + symbols" },
  { value: "letters", label: "Letters" },
  { value: "numbers", label: "Numbers" },
  { value: "symbols", label: "Symbols" },
  { value: "custom", label: "Custom" },
];

const CASES: Array<{ value: CaseType; label: string }> = [
  { value: "mixed", label: "Mixed" },
  { value: "lowercase", label: "lower" },
  { value: "uppercase", label: "UPPER" },
  { value: "title", label: "Title" },
];

const characterSets = {
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  numbers: "0123456789",
  symbols: "!@#$%^&*()_+-=[]{}|;:,.<>?/~`",
  letters: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ",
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

const RandomCharacterGenerator = () => {
  const [characterType, setCharacterType] = useState<CharacterType>("mixed");
  const [caseType, setCaseType] = useState<CaseType>("mixed");
  const [customChars, setCustomChars] = useState<string>("");
  const [excludeChars, setExcludeChars] = useState<string>("");
  const [output, setOutput] = useState<string>("S");
  const [error, setError] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const getCharacterSet = (type: CharacterType): string => {
    switch (type) {
      case "letters":
        return characterSets.letters;
      case "numbers":
        return characterSets.numbers;
      case "symbols":
        return characterSets.symbols;
      case "mixed":
        return characterSets.letters + characterSets.numbers + characterSets.symbols;
      case "custom":
        return customChars || characterSets.letters + characterSets.numbers;
      default:
        return characterSets.letters + characterSets.numbers;
    }
  };

  const applyCase = (str: string, caseStyle: CaseType): string => {
    switch (caseStyle) {
      case "lowercase":
        return str.toLowerCase();
      case "uppercase":
        return str.toUpperCase();
      case "title":
        return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
      case "mixed":
        return str
          .split("")
          .map((char) => (Math.random() > 0.5 ? char.toUpperCase() : char.toLowerCase()))
          .join("");
      default:
        return str;
    }
  };

  const generateRandomCharacter = (charSet: string): string => {
    const filteredSet = charSet
      .split("")
      .filter((char) => !excludeChars.includes(char))
      .join("");
    if (filteredSet.length === 0) return "";
    return filteredSet[Math.floor(Math.random() * filteredSet.length)];
  };

  const generate = () => {
    setError("");

    if (characterType === "custom" && !customChars.trim()) {
      setError("Please enter custom characters");
      return;
    }

    const charSet = getCharacterSet(characterType);
    if (charSet.length === 0) {
      setError("No characters available after exclusions");
      return;
    }

    const randomChar = generateRandomCharacter(charSet);
    if (randomChar) {
      setOutput(applyCase(randomChar, caseType));
    } else {
      setError("No characters available after exclusions");
    }
  };

  const clearAll = () => {
    setOutput("");
    setError("");
  };

  const reset = () => {
    setCharacterType("mixed");
    setCaseType("mixed");
    setCustomChars("");
    setExcludeChars("");
    setOutput("S");
    setError("");
  };

  const copyAll = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy text: ", err);
    }
  };

  const code = output ? output.codePointAt(0) ?? 0 : 0;

  return (
    <div className={`${styles.lrTool} ${styles.rgTool}`} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide} ${styles.rgSide}`}>
        <Block title="Character type">
          <div className={styles.rgChips}>
            {TYPES.map((t) => (
              <button key={t.value} type="button" aria-pressed={characterType === t.value} onClick={() => setCharacterType(t.value)}>
                {t.label}
              </button>
            ))}
          </div>
        </Block>

        {characterType === "custom" && (
          <Block title="Custom characters" hint="pick from these">
            <input className={styles.ocField} value={customChars} placeholder="abcdef123!@#" spellCheck={false} onChange={(e) => setCustomChars(e.target.value)} />
          </Block>
        )}

        <Block title="Case style">
          <div className={styles.rgChips}>
            {CASES.map((c) => (
              <button key={c.value} type="button" aria-pressed={caseType === c.value} onClick={() => setCaseType(c.value)}>
                {c.label}
              </button>
            ))}
          </div>
        </Block>

        <Block title="Exclude characters" hint="optional">
          <input className={styles.ocField} value={excludeChars} placeholder="01lIO" spellCheck={false} onChange={(e) => setExcludeChars(e.target.value)} />
        </Block>

        <div className={styles.ccFoot}>
          <button type="button" className={styles.lrShuffle} onClick={generate}>
            Generate character
          </button>
          <button type="button" className={styles.lrReset} onClick={reset}>
            Reset
          </button>
        </div>
      </aside>

      <section className={styles.tcPane} data-out="true">
        <header className={styles.tcHead}>
          <label>Character</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={clearAll} disabled={!output}>
              Clear
            </button>
            <button type="button" className={styles.tcPrimary} onClick={copyAll} disabled={!output}>
              {copied ? "Copied ✓" : "Copy"}
            </button>
          </div>
        </header>

        <div className={gb.gbStage}>
          {output ? (
            <button type="button" className={gb.gbTile} onClick={generate} title="Click for another" aria-label={`Generated character ${output}. Click to generate another`}>
              {output}
            </button>
          ) : (
            <p className={gb.gbEmpty}>Press “Generate character” to get one.</p>
          )}
        </div>

        {output && (
          <div className={gb.gbCodes}>
            <span>
              Unicode <b>U+{code.toString(16).toUpperCase().padStart(4, "0")}</b>
            </span>
            <span>
              Decimal <b>{code}</b>
            </span>
          </div>
        )}

        <div className={styles.tcStatus}>
          <span>
            <b>{output ? 1 : 0}</b> {output ? "character" : "characters"}
          </span>
          {error && <span className={styles.cxError}>⚠ {error}</span>}
        </div>
      </section>
    </div>
  );
};

export default RandomCharacterGenerator;
