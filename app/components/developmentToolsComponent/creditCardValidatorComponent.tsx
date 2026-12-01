"use client";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import styles from "../../developmentToolsStyles.module.scss";

interface Network {
  key: string;
  label: string;
  match: RegExp;
  lengths: number[];
  cvv: number;
  groups: number[];
}

// Order matters: the first prefix that matches wins.
const NETWORKS: Network[] = [
  { key: "amex", label: "American Express", match: /^3[47]/, lengths: [15], cvv: 4, groups: [4, 6, 5] },
  { key: "diners", label: "Diners Club", match: /^(30[0-5]|36|38|39)/, lengths: [14, 15, 16, 17, 18, 19], cvv: 3, groups: [4, 6, 4] },
  { key: "jcb", label: "JCB", match: /^35(2[89]|[3-8])/, lengths: [16, 17, 18, 19], cvv: 3, groups: [4, 4, 4, 4] },
  { key: "visa", label: "Visa", match: /^4/, lengths: [13, 16, 19], cvv: 3, groups: [4, 4, 4, 4] },
  { key: "mastercard", label: "Mastercard", match: /^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/, lengths: [16], cvv: 3, groups: [4, 4, 4, 4] },
  { key: "mir", label: "Mir", match: /^220[0-4]/, lengths: [16, 17, 18, 19], cvv: 3, groups: [4, 4, 4, 4] },
  { key: "discover", label: "Discover", match: /^(6011|65|64[4-9]|622(12[6-9]|1[3-9]\d|[2-8]\d{2}|9[01]\d|92[0-5]))/, lengths: [16, 17, 18, 19], cvv: 3, groups: [4, 4, 4, 4] },
  { key: "unionpay", label: "UnionPay", match: /^62/, lengths: [16, 17, 18, 19], cvv: 3, groups: [4, 4, 4, 4] },
  { key: "maestro", label: "Maestro", match: /^(50|5[6-9]|6[0-9])/, lengths: [12, 13, 14, 15, 16, 17, 18, 19], cvv: 3, groups: [4, 4, 4, 4] },
];

const detect = (digits: string) => NETWORKS.find(n => n.match.test(digits)) ?? null;

const luhn = (digits: string) => {
  let sum = 0;
  let double = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Number(digits[i]);
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return sum % 10 === 0;
};

// the check digit that would have made this number pass
const expectedCheckDigit = (digits: string) => {
  const body = digits.slice(0, -1);
  for (let d = 0; d <= 9; d++) if (luhn(body + d)) return d;
  return 0;
};

const format = (digits: string, groups: number[]) => {
  const parts: string[] = [];
  let at = 0;
  for (const size of groups) {
    if (at >= digits.length) break;
    parts.push(digits.slice(at, at + size));
    at += size;
  }
  if (at < digits.length) parts.push(digits.slice(at));
  return parts.join(" ");
};

interface Analysis {
  digits: string;
  network: Network | null;
  luhnOk: boolean;
  lengthOk: boolean;
  status: "idle" | "short" | "valid" | "invalid";
  headline: string;
  detail: string;
}

const analyse = (raw: string): Analysis => {
  const digits = raw.replace(/\D/g, "");
  const network = detect(digits);
  const luhnOk = digits.length > 1 && luhn(digits);
  const lengthOk = network ? network.lengths.includes(digits.length) : digits.length >= 12 && digits.length <= 19;

  if (!digits) {
    return { digits, network, luhnOk: false, lengthOk: false, status: "idle", headline: "Waiting for a number", detail: "Type or paste a card number to check it." };
  }
  if (digits.length < 12) {
    return {
      digits,
      network,
      luhnOk,
      lengthOk: false,
      status: "short",
      headline: "Keep typing",
      detail: `${digits.length} of at least 12 digits${network ? ` — looks like ${network.label}` : ""}.`,
    };
  }
  if (luhnOk && lengthOk) {
    return {
      digits,
      network,
      luhnOk,
      lengthOk,
      status: "valid",
      headline: "Valid number",
      detail: network ? `Passes the Luhn check and is the right length for ${network.label}.` : "Passes the Luhn check, but the prefix is not a known network.",
    };
  }
  if (!luhnOk) {
    return {
      digits,
      network,
      luhnOk,
      lengthOk,
      status: "invalid",
      headline: "Not valid",
      detail: `Fails the Luhn check — the last digit should be ${expectedCheckDigit(digits)}, not ${digits.slice(-1)}.`,
    };
  }
  return {
    digits,
    network,
    luhnOk,
    lengthOk,
    status: "invalid",
    headline: "Not valid",
    detail: network ? `${network.label} numbers are ${network.lengths.join(" or ")} digits, this one has ${digits.length}.` : "The length is not valid for any network.",
  };
};

const SAMPLES: Array<{ label: string; number: string }> = [
  { label: "Visa", number: "4242424242424242" },
  { label: "Mastercard", number: "5555555555554444" },
  { label: "Amex", number: "378282246310005" },
  { label: "Discover", number: "6011111111111117" },
  { label: "JCB", number: "3530111333300000" },
  { label: "Diners", number: "30569309025904" },
  { label: "Bad checksum", number: "4242424242424241" },
];

// Network marks, drawn inline so each card looks like the real thing.
const Logo = ({ brand, label }: { brand: string; label: string }) => {
  const common = { className: styles.ccLogo, viewBox: "0 0 120 44", "aria-label": label, role: "img" } as const;
  switch (brand) {
    case "visa":
      return (
        <svg {...common}>
          <text x="60" y="34" textAnchor="middle" fontStyle="italic" fontWeight="900" fontSize="38" fontFamily="Arial, Helvetica, sans-serif" letterSpacing="-1.5" fill="currentColor">
            VISA
          </text>
        </svg>
      );
    case "mastercard":
      return (
        <svg {...common}>
          <circle cx="46" cy="20" r="18" fill="#eb001b" />
          <circle cx="74" cy="20" r="18" fill="#f79e1b" />
          <path d="M60 6.4a18 18 0 0 1 0 27.2 18 18 0 0 1 0-27.2z" fill="#ff5f00" />
          <text x="60" y="43" textAnchor="middle" fontWeight="600" fontSize="7.5" fontFamily="Arial, Helvetica, sans-serif" fill="currentColor">
            mastercard
          </text>
        </svg>
      );
    case "amex":
      return (
        <svg {...common}>
          <rect x="22" y="4" width="76" height="36" rx="3" fill="var(--color-white)" />
          <text x="60" y="20" textAnchor="middle" fontWeight="800" fontSize="12.5" fontFamily="Arial, Helvetica, sans-serif" fill="#016fd0">
            AMERICAN
          </text>
          <text x="60" y="34" textAnchor="middle" fontWeight="800" fontSize="12.5" fontFamily="Arial, Helvetica, sans-serif" fill="#016fd0">
            EXPRESS
          </text>
        </svg>
      );
    case "discover":
      return (
        <svg {...common}>
          <text x="4" y="30" fontWeight="800" fontSize="19" fontFamily="Arial, Helvetica, sans-serif" fill="currentColor">
            DISC
          </text>
          <circle cx="64" cy="22" r="9" fill="#f58220" />
          <text x="76" y="30" fontWeight="800" fontSize="19" fontFamily="Arial, Helvetica, sans-serif" fill="currentColor">
            VER
          </text>
        </svg>
      );
    case "jcb":
      return (
        <svg {...common}>
          {[
            { x: 22, c: "#0e4c96", t: "J" },
            { x: 49, c: "#d8232a", t: "C" },
            { x: 76, c: "#007940", t: "B" },
          ].map(b => (
            <g key={b.t}>
              <rect x={b.x} y="3" width="23" height="38" rx="6" fill={b.c} />
              <text x={b.x + 11.5} y="29" textAnchor="middle" fontWeight="800" fontSize="20" fontFamily="Arial, Helvetica, sans-serif" fill="var(--color-white)">
                {b.t}
              </text>
            </g>
          ))}
        </svg>
      );
    case "diners":
      return (
        <svg {...common}>
          <circle cx="60" cy="19" r="17" fill="#0079be" />
          <circle cx="60" cy="19" r="12" fill="var(--color-white)" />
          <path d="M55 8.5v21a11.5 11.5 0 0 1 0-21zM65 8.5a11.5 11.5 0 0 1 0 21z" fill="#0079be" />
          <text x="60" y="42" textAnchor="middle" fontWeight="700" fontSize="7.5" fontFamily="Arial, Helvetica, sans-serif" fill="currentColor">
            Diners Club
          </text>
        </svg>
      );
    case "unionpay":
      return (
        <svg {...common}>
          <polygon points="30,4 52,4 42,34 20,34" fill="#e21836" />
          <polygon points="50,4 72,4 62,34 40,34" fill="#00447c" />
          <polygon points="70,4 92,4 82,34 60,34" fill="#007b84" />
          <text x="60" y="43" textAnchor="middle" fontWeight="700" fontSize="8" fontFamily="Arial, Helvetica, sans-serif" fill="currentColor">
            UnionPay
          </text>
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <text x="60" y="28" textAnchor="middle" fontWeight="800" fontSize="17" fontFamily="Arial, Helvetica, sans-serif" fill="currentColor">
            {label}
          </text>
        </svg>
      );
  }
};

const Icon = {
  ok: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m5 12 5 5 9-10" />
    </svg>
  ),
  no: (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  ),
};

const CreditCardValidatorComponent = () => {
  const [mode, setMode] = useState<"single" | "bulk">("single");
  const [value, setValue] = useState("");
  const [bulk, setBulk] = useState("");
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const result = useMemo(() => analyse(value), [value]);
  const groups = result.network?.groups ?? [4, 4, 4, 4];

  const rows = useMemo(() => {
    if (mode !== "bulk") return [];
    return bulk
      .split(/\r?\n/)
      .map(line => line.trim())
      .filter(Boolean)
      .slice(0, 500)
      .map((line, i) => ({ i, line, ...analyse(line) }));
  }, [bulk, mode]);

  const validRows = rows.filter(r => r.status === "valid");

  const copy = async (text: string, key: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      toast.success(message, { autoClose: 1200 });
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(null), 1500);
    } catch {
      toast.error("Clipboard is not available here.");
    }
  };

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (mode === "bulk") setBulk(text);
      else setValue(text.replace(/\D/g, "").slice(0, 19));
    } catch {
      toast.error("Allow clipboard access to paste, or press Ctrl+V in the box.");
    }
  };

  // Luhn walkthrough: every second digit from the right is doubled
  const steps = useMemo(() => {
    const d = result.digits;
    return d.split("").map((ch, i) => {
      const fromRight = d.length - 1 - i;
      const doubled = fromRight % 2 === 1;
      const n = Number(ch);
      const out = doubled ? (n * 2 > 9 ? n * 2 - 9 : n * 2) : n;
      return { ch, doubled, out };
    });
  }, [result.digits]);
  const total = steps.reduce((sum, s) => sum + s.out, 0);

  const checks: Array<{ label: string; ok: boolean | null; note: string }> = [
    {
      label: "Digits only",
      ok: result.digits ? true : null,
      note: result.digits ? `${result.digits.length} digits` : "—",
    },
    {
      label: "Known network",
      ok: result.digits.length >= 1 ? !!result.network : null,
      note: result.network ? result.network.label : result.digits ? "Unknown prefix" : "—",
    },
    {
      label: "Length matches network",
      ok: result.digits.length >= 12 ? result.lengthOk : null,
      note: result.network ? `${result.network.lengths.join(" / ")} digits` : "12–19 digits",
    },
    {
      label: "Luhn checksum",
      ok: result.digits.length >= 12 ? result.luhnOk : null,
      note: result.digits.length >= 12 ? `sum ${total} ${total % 10 === 0 ? "÷ 10 ✓" : "not ÷ 10"}` : "—",
    },
  ];

  return (
    <div className={mode === "single" ? styles.cvOne : styles.cvTool} data-bleed="true">
      <section className={styles.tcPane}>
        <header className={styles.tcHead}>
          <label>Card number</label>
          <div className={styles.tcActions}>
            <div className={styles.cxSegment} role="group" aria-label="Mode">
              <button type="button" aria-pressed={mode === "single"} onClick={() => setMode("single")}>
                Single
              </button>
              <button type="button" aria-pressed={mode === "bulk"} onClick={() => setMode("bulk")}>
                Bulk
              </button>
            </div>
            <button type="button" onClick={paste}>
              Paste
            </button>
            <button
              type="button"
              onClick={() => (mode === "bulk" ? setBulk("") : setValue(""))}
              disabled={mode === "bulk" ? !bulk : !value}
            >
              Clear
            </button>
          </div>
        </header>

        {mode === "single" ? (
          <>
            <div className={styles.cvHero}>
              <div className={styles.cvStage} data-state={result.status}>
                <article className={`${styles.ccFace} ${styles.cvCard}`} data-brand={result.network?.key ?? "none"}>
                  <div className={styles.ccTop}>
                    <span className={styles.ccBank}>Card preview</span>
                    <svg className={styles.ccTap} width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                      <path d="M8 6.5a8 8 0 0 1 0 11M12 4a12 12 0 0 1 0 16M16 1.5a16 16 0 0 1 0 21" />
                    </svg>
                  </div>
                  <span className={styles.ccChip} aria-hidden="true">
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className={styles.ccNumber} data-empty={!result.digits}>
                    {format(result.digits.padEnd(result.network?.lengths.includes(16) ? 16 : (result.network?.lengths[0] ?? 16), "•"), groups)}
                  </span>
                  <div className={styles.ccBottom}>
                    <div className={styles.ccInfo}>
                      <span>
                        <small>Valid thru</small>
                        MM/YY
                      </span>
                      <span className={styles.ccName}>{result.network ? result.network.label : "Card number"}</span>
                    </div>
                    {result.network && <Logo brand={result.network.key} label={result.network.label} />}
                  </div>
                </article>
                <span className={styles.cvStamp} data-state={result.status} aria-hidden="true">
                  {result.status === "valid" ? "Valid" : result.status === "invalid" ? "Invalid" : ""}
                </span>
              </div>
              <div className={`${styles.cvInput} ${styles.cvRight}`}>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="cc-number"
                spellCheck={false}
                placeholder="Type or paste a card number"
                aria-label="Card number"
                aria-invalid={result.status === "invalid"}
                data-state={result.status}
                value={format(result.digits, groups)}
                onChange={e => setValue(e.target.value.replace(/\D/g, "").slice(0, 19))}
              />
              <div className={styles.cvSamples}>
                <span>Try</span>
                {SAMPLES.map(s => (
                  <button key={s.label} type="button" onClick={() => setValue(s.number)}>
                    {s.label}
                  </button>
                ))}
              </div>
                <div className={styles.cvVerdict} data-state={result.status}>
                  <span className={styles.cvBadge} data-state={result.status} aria-hidden="true">
                    {result.status === "valid" ? Icon.ok : result.status === "invalid" ? Icon.no : <i />}
                  </span>
                  <div role="status" aria-live="polite">
                    <h3>{result.headline}</h3>
                    <p>{result.detail}</p>
                  </div>
                </div>
                <ul className={styles.cvPills}>
                  {checks.map(c => (
                    <li key={c.label} data-ok={c.ok === null ? "idle" : String(c.ok)}>
                      <span>{c.ok === null ? <i /> : c.ok ? Icon.ok : Icon.no}</span>
                      {c.label}
                      <em>{c.note}</em>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className={styles.cvStrip}>
              <div className={styles.cvLuhn}>
                <h4>Luhn walkthrough</h4>
                {result.digits.length >= 2 ? (
                  <>
                    <div className={styles.cvDigits}>
                      {steps.map((st, i) => (
                        <span key={i} data-doubled={st.doubled}>
                          {st.doubled && <small>{st.ch}×2</small>}
                          {st.out}
                        </span>
                      ))}
                    </div>
                    <p>
                      Every second digit from the right is doubled (minus 9 if it passes 9). The digits add up to <b>{total}</b>
                      {total % 10 === 0 ? ", a multiple of 10, so it passes." : ", which is not a multiple of 10."}
                    </p>
                  </>
                ) : (
                  <p>Enter a number to see the checksum worked out digit by digit.</p>
                )}
              </div>
              <div className={styles.cvStripSide}>
                <dl className={styles.cvFacts}>
                  <div>
                    <dt>BIN / IIN</dt>
                    <dd>{result.digits.length >= 6 ? result.digits.slice(0, result.digits.length >= 8 ? 8 : 6) : "—"}</dd>
                  </div>
                  <div>
                    <dt>Security code</dt>
                    <dd>{result.network ? `${result.network.cvv} digits` : "—"}</dd>
                  </div>
                  <div>
                    <dt>Check digit</dt>
                    <dd>{result.digits.length >= 12 ? `${result.digits.slice(-1)} (expected ${expectedCheckDigit(result.digits)})` : "—"}</dd>
                  </div>
                  <div>
                    <dt>Network</dt>
                    <dd>{result.network ? result.network.label : "—"}</dd>
                  </div>
                </dl>
                <button type="button" className={styles.cvCopy} disabled={!result.digits} onClick={() => copy(result.digits, "digits", "Digits copied")}>
                  {copied === "digits" ? "Copied ✓" : "Copy digits"}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className={styles.cvBulk}>
            <textarea
              value={bulk}
              onChange={e => setBulk(e.target.value)}
              placeholder={"One card number per line\n4242 4242 4242 4242\n5555 5555 5555 4444"}
              spellCheck={false}
              aria-label="Card numbers, one per line"
            />
            <div className={styles.cvBulkList + " " + styles.scrollbar}>
              {rows.map(r => (
                <div key={r.i} data-state={r.status}>
                  <span className={styles.cvBadge} data-state={r.status}>
                    {r.status === "valid" ? Icon.ok : Icon.no}
                  </span>
                  <code>{format(r.digits, r.network?.groups ?? [4, 4, 4, 4]) || r.line}</code>
                  <em>{r.network ? r.network.label : "Unknown"}</em>
                </div>
              ))}
              {!rows.length && <p className={styles.cvEmpty}>Results appear here as you add numbers.</p>}
            </div>
          </div>
        )}

        <div className={styles.tcStatus}>
          {mode === "single" ? (
            <>
              <span>
                <b>{result.digits.length}</b> digits
              </span>
              {result.network && <span>{result.network.label}</span>}
              <span className={styles.cxSaved}>Checked in your browser — the number never leaves this page</span>
            </>
          ) : (
            <>
              <span>
                <b>{rows.length}</b> checked
              </span>
              <span>
                <b>{validRows.length}</b> valid
              </span>
              <span>
                <b>{rows.length - validRows.length}</b> not valid
              </span>
            </>
          )}
        </div>
      </section>

      {mode === "bulk" && (
        <aside className={styles.cvSide} data-state="idle">
          <>
            <div className={styles.cvVerdict} data-state={rows.length ? (validRows.length === rows.length ? "valid" : "invalid") : "idle"}>
              <span className={styles.cvBadge} data-state={rows.length ? (validRows.length === rows.length ? "valid" : "invalid") : "idle"} aria-hidden="true">
                {rows.length ? validRows.length === rows.length ? Icon.ok : Icon.no : <i />}
              </span>
              <div>
                <h3>{rows.length ? `${validRows.length} of ${rows.length} valid` : "Bulk check"}</h3>
                <p>{rows.length ? "Each line is checked for network, length and Luhn." : "Paste a list, up to 500 lines."}</p>
              </div>
            </div>
            <div className={styles.cvFacts}>
              {Array.from(new Set(rows.map(r => r.network?.label ?? "Unknown"))).map(label => (
                <div key={label}>
                  <dt>{label}</dt>
                  <dd>{rows.filter(r => (r.network?.label ?? "Unknown") === label).length}</dd>
                </div>
              ))}
            </div>
            <button
              type="button"
              className={styles.cvCopy}
              disabled={!validRows.length}
              onClick={() => copy(validRows.map(r => r.digits).join("\n"), "valid", "Valid numbers copied")}
            >
              {copied === "valid" ? "Copied ✓" : "Copy valid numbers"}
            </button>
            <button
              type="button"
              className={styles.cvGhost}
              disabled={validRows.length === rows.length}
              onClick={() =>
                copy(
                  rows
                    .filter(r => r.status !== "valid")
                    .map(r => r.line)
                    .join("\n"),
                  "bad",
                  "Invalid numbers copied"
                )
              }
            >
              {copied === "bad" ? "Copied ✓" : "Copy invalid numbers"}
            </button>
          </>
        </aside>
      )}

    </div>
  );
};

export default CreditCardValidatorComponent;
