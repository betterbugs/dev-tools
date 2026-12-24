"use client";
import React, { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { faker } from "@faker-js/faker";
import styles from "../../developmentToolsStyles.module.scss";

type BrandKey = "visa" | "mastercard" | "amex" | "discover" | "jcb" | "diners" | "unionpay";
type Pick = BrandKey | "mixed";
type Expiry = "valid" | "expired";

interface Brand {
  label: string;
  length: number;
  cvv: number;
  groups: number[];
  prefix: () => string;
}

const randomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const sample = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

const BRANDS: Record<BrandKey, Brand> = {
  visa: { label: "Visa", length: 16, cvv: 3, groups: [4, 4, 4, 4], prefix: () => "4" },
  mastercard: {
    label: "Mastercard",
    length: 16,
    cvv: 3,
    groups: [4, 4, 4, 4],
    prefix: () => sample([String(randomInt(51, 55)), String(randomInt(2221, 2720))]),
  },
  amex: { label: "American Express", length: 15, cvv: 4, groups: [4, 6, 5], prefix: () => sample(["34", "37"]) },
  discover: {
    label: "Discover",
    length: 16,
    cvv: 3,
    groups: [4, 4, 4, 4],
    prefix: () => sample(["6011", "65", String(randomInt(644, 649))]),
  },
  jcb: { label: "JCB", length: 16, cvv: 3, groups: [4, 4, 4, 4], prefix: () => String(randomInt(3528, 3589)) },
  diners: { label: "Diners Club", length: 14, cvv: 3, groups: [4, 6, 4], prefix: () => sample(["36", "38", "39"]) },
  unionpay: { label: "UnionPay", length: 16, cvv: 3, groups: [4, 4, 4, 4], prefix: () => "62" },
};

const SHORT: Record<BrandKey, string> = { visa: "VISA", mastercard: "MC", amex: "AMEX", discover: "DISC", jcb: "JCB", diners: "DC", unionpay: "UP" };
const BRAND_KEYS = Object.keys(BRANDS) as BrandKey[];
const MAX_CARDS = 50;
const PRESETS = [1, 5, 10, 25, 50];

// The digit that makes a number pass the Luhn check.
const checkDigit = (partial: string) => {
  let sum = 0;
  let double = true;
  for (let i = partial.length - 1; i >= 0; i--) {
    let n = Number(partial[i]);
    if (double) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    double = !double;
  }
  return (10 - (sum % 10)) % 10;
};

const group = (digits: string, groups: number[], spaced: boolean) => {
  if (!spaced) return digits;
  const parts: string[] = [];
  let at = 0;
  for (const size of groups) {
    if (at >= digits.length) break;
    parts.push(digits.slice(at, at + size));
    at += size;
  }
  return parts.join(" ");
};

interface Card {
  id: number;
  brand: BrandKey;
  digits: string;
  expiry: string;
  cvv: string;
  holder: string;
}

const makeCard = (id: number, pick: Pick, expiry: Expiry, binOverride: string): Card => {
  const brand: BrandKey = pick === "mixed" ? sample(BRAND_KEYS) : pick;
  const spec = BRANDS[brand];
  let digits = (binOverride || spec.prefix()).slice(0, spec.length - 1);
  while (digits.length < spec.length - 1) digits += String(randomInt(0, 9));
  digits += String(checkDigit(digits));

  const now = new Date();
  let year: number;
  const month = randomInt(1, 12);
  if (expiry === "valid") {
    year = now.getFullYear() + randomInt(1, 5);
  } else {
    year = now.getFullYear() - randomInt(1, 4);
  }
  const cvv = String(randomInt(0, 10 ** spec.cvv - 1)).padStart(spec.cvv, "0");
  return {
    id,
    brand,
    digits,
    expiry: `${String(month).padStart(2, "0")}/${String(year).slice(2)}`,
    cvv,
    holder: `${faker.person.firstName()} ${faker.person.lastName()}`.toUpperCase(),
  };
};

const download = (name: string, text: string, type: string) => {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
};

const Switch = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) => (
  <button type="button" role="switch" aria-checked={checked} className={styles.cxSwitch} onClick={() => onChange(!checked)}>
    <i />
    {label}
  </button>
);

// Network marks, drawn inline so each card looks like the real thing.
const Logo = ({ brand }: { brand: BrandKey }) => {
  const common = { className: styles.ccLogo, viewBox: "0 0 120 44", "aria-label": BRANDS[brand].label, role: "img" } as const;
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
    default:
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
  }
};

const CreditCardGeneratorComponent = () => {
  const [pick, setPick] = useState<Pick>("mixed");
  const [count, setCount] = useState(6);
  const [expiry, setExpiry] = useState<Expiry>("valid");
  const [bin, setBin] = useState("");
  const [spaced, setSpaced] = useState(true);
  const [withHolder, setWithHolder] = useState(true);
  const [nonce, setNonce] = useState(0);
  const [cards, setCards] = useState<Card[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const [flipped, setFlipped] = useState<number[]>([]);
  const timer = useRef<number>(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Random, so generated after mount (never part of the server render)
  useEffect(() => {
    const prefix = bin.replace(/\D/g, "");
    setFlipped([]);
    setCards(Array.from({ length: count }, (_, i) => makeCard(i, pick, expiry, prefix)));
  }, [pick, count, expiry, bin, nonce]);

  const setAmount = (value: number) => {
    if (Number.isNaN(value)) return;
    setCount(Math.min(MAX_CARDS, Math.max(1, Math.round(value))));
  };

  const copy = async (text: string, key: string, label = "Copied") => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      toast.success(`${label}!`, { autoClose: 1200 });
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(null), 1500);
    } catch {
      toast.error("Clipboard is not available here.");
    }
  };

  const numberOf = (c: Card) => group(c.digits, BRANDS[c.brand].groups, spaced);

  const toCsv = () =>
    ["brand,number,expiry,cvv,holder", ...cards.map(c => [BRANDS[c.brand].label, c.digits, c.expiry, c.cvv, withHolder ? c.holder : ""].join(","))].join("\n");

  const toJson = () =>
    JSON.stringify(
      cards.map(c => ({
        brand: BRANDS[c.brand].label,
        number: c.digits,
        expiry: c.expiry,
        cvv: c.cvv,
        ...(withHolder ? { holder: c.holder } : {}),
      })),
      null,
      2
    );

  const reset = () => {
    setPick("mixed");
    setCount(6);
    setExpiry("valid");
    setBin("");
    setSpaced(true);
    setWithHolder(true);
    setNonce(n => n + 1);
  };

  const brandsUsed = Array.from(new Set(cards.map(c => BRANDS[c.brand].label)));

  return (
    <div className={styles.lrTool} data-bleed="true">
      <aside className={`${styles.lrControls} ${styles.ccSide}`}>
        <div className={styles.ccBlock} role="group" aria-label="Card brand">
          <div className={styles.ccBlockHead}>
            <span className={styles.lrLabel}>Network</span>
            <em>{pick === "mixed" ? "Random mix" : BRANDS[pick].label}</em>
          </div>
          <div className={styles.ccSwatches}>
            <button type="button" aria-pressed={pick === "mixed"} data-brand="mixed" onClick={() => setPick("mixed")} title="Mixed">
              <span>
                <i />
                <i />
                <i />
                <i />
              </span>
              <small>Mix</small>
            </button>
            {BRAND_KEYS.map(key => (
              <button key={key} type="button" aria-pressed={pick === key} data-brand={key} onClick={() => setPick(key)} title={BRANDS[key].label}>
                <span>{SHORT[key]}</span>
                <small>{BRANDS[key].label.split(" ")[0]}</small>
              </button>
            ))}
          </div>
        </div>

        <div className={styles.ccBlock}>
          <div className={styles.ccBlockHead}>
            <label className={styles.lrLabel} htmlFor="cc-amount">
              How many
            </label>
            <em>max {MAX_CARDS}</em>
          </div>
          <div className={styles.lrAmount}>
            <button type="button" onClick={() => setAmount(count - 1)} disabled={count <= 1} aria-label="Fewer">
              −
            </button>
            <input
              id="cc-amount"
              type="text"
              inputMode="numeric"
              value={count}
              onChange={e => {
                const digits = e.target.value.replace(/\D/g, "");
                if (digits) setAmount(Number(digits));
              }}
            />
            <button type="button" onClick={() => setAmount(count + 1)} disabled={count >= MAX_CARDS} aria-label="More">
              +
            </button>
          </div>
          <div className={styles.lrPresets}>
            {PRESETS.map(n => (
              <button key={n} type="button" aria-pressed={count === n} onClick={() => setAmount(n)}>
                {n}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.ccBlock}>
          <div className={styles.ccBlockHead}>
            <span className={styles.lrLabel}>Expiry</span>
            <em>{expiry === "expired" ? "for decline tests" : "1–5 years ahead"}</em>
          </div>
          <div className={`${styles.lrSeg} ${styles.ccSeg2}`} role="group" aria-label="Expiry date">
            <button type="button" aria-pressed={expiry === "valid"} onClick={() => setExpiry("valid")}>
              Valid
            </button>
            <button type="button" aria-pressed={expiry === "expired"} onClick={() => setExpiry("expired")}>
              Expired
            </button>
          </div>
        </div>

        <div className={styles.ccBlock}>
          <div className={styles.ccBlockHead}>
            <label className={styles.lrLabel} htmlFor="cc-bin">
              Custom BIN
            </label>
            <em>optional</em>
          </div>
          <input
            id="cc-bin"
            className={styles.ocField}
            type="text"
            inputMode="numeric"
            placeholder="First digits, e.g. 424242"
            value={bin}
            maxLength={8}
            spellCheck={false}
            onChange={e => setBin(e.target.value.replace(/\D/g, ""))}
          />
        </div>

        <div className={styles.ccBlock}>
          <div className={styles.ccTwo}>
            <Switch label="Group digits" checked={spaced} onChange={setSpaced} />
            <Switch label="Holder name" checked={withHolder} onChange={setWithHolder} />
          </div>
        </div>

        <div className={styles.ccFoot}>
          <button type="button" className={styles.lrShuffle} onClick={() => setNonce(n => n + 1)}>
            Generate new cards
          </button>
          <button type="button" className={styles.lrReset} onClick={reset}>
            Reset
          </button>
        </div>
      </aside>

      <section className={styles.tcPane} data-out="true">
        <header className={styles.tcHead}>
          <label>Test cards</label>
          <div className={styles.tcActions}>
            <button type="button" onClick={() => copy(cards.map(numberOf).join("\n"), "all", "Numbers copied")} disabled={!cards.length}>
              {copied === "all" ? "Copied ✓" : "Copy numbers"}
            </button>
            <button type="button" onClick={() => download("test-cards.csv", toCsv(), "text/csv;charset=utf-8")} disabled={!cards.length}>
              CSV
            </button>
            <button type="button" className={styles.tcPrimary} onClick={() => download("test-cards.json", toJson(), "application/json")} disabled={!cards.length}>
              JSON
            </button>
          </div>
        </header>

        <div className={`${styles.ccBody} ${styles.scrollbar}`}>
          {cards.map(card => {
            const isFlipped = flipped.includes(card.id);
            const spec = BRANDS[card.brand];
            return (
              <div key={card.id} className={styles.ccItem}>
                <div className={styles.ccFlip} data-flipped={isFlipped}>
                  <article className={`${styles.ccFace} ${styles.ccFront}`} data-brand={card.brand} aria-hidden={isFlipped}>
                    <div className={styles.ccTop}>
                      <span className={styles.ccBank}>Test Bank</span>
                      <svg className={styles.ccTap} width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
                        <path d="M8 6.5a8 8 0 0 1 0 11M12 4a12 12 0 0 1 0 16M16 1.5a16 16 0 0 1 0 21" />
                      </svg>
                    </div>
                    <span className={styles.ccChip} aria-hidden="true">
                      <i />
                      <i />
                      <i />
                    </span>
                    <button type="button" tabIndex={isFlipped ? -1 : 0} className={styles.ccNumber} onClick={() => copy(numberOf(card), `n${card.id}`, "Number copied")} title="Click to copy">
                      {numberOf(card)}
                    </button>
                    <div className={styles.ccBottom}>
                      <div className={styles.ccInfo}>
                        <span>
                          <small>{expiry === "expired" ? "Expired" : "Valid thru"}</small>
                          {card.expiry}
                        </span>
                        {withHolder && <span className={styles.ccName}>{card.holder}</span>}
                      </div>
                      <Logo brand={card.brand} />
                    </div>
                  </article>

                  <article className={`${styles.ccFace} ${styles.ccBack}`} data-brand={card.brand} aria-hidden={!isFlipped}>
                    <div className={styles.ccStripe} />
                    <div className={styles.ccSign}>
                      <span>{withHolder ? card.holder : "Authorized signature"}</span>
                      <b>{card.cvv}</b>
                    </div>
                    <p>
                      {spec.cvv === 4 ? "CID" : "CVV"} · Test card for development only. Not a real account.
                    </p>
                    <Logo brand={card.brand} />
                  </article>
                </div>

                <div className={styles.ccTools}>
                  <button type="button" onClick={() => copy(numberOf(card), `n${card.id}`, "Number copied")}>
                    {copied === `n${card.id}` ? "Copied ✓" : "Number"}
                  </button>
                  <button type="button" onClick={() => copy(card.expiry, `e${card.id}`, "Expiry copied")}>
                    {copied === `e${card.id}` ? "Copied ✓" : "Expiry"}
                  </button>
                  <button type="button" onClick={() => copy(card.cvv, `c${card.id}`, "CVV copied")}>
                    {copied === `c${card.id}` ? "Copied ✓" : spec.cvv === 4 ? "CID" : "CVV"}
                  </button>
                  <button
                    type="button"
                    className={styles.ccFlipBtn}
                    onClick={() => setFlipped(f => (f.includes(card.id) ? f.filter(x => x !== card.id) : [...f, card.id]))}
                  >
                    {isFlipped ? "Front" : "Flip"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className={styles.tcStatus}>
          <span>
            <b>{cards.length}</b> {cards.length === 1 ? "card" : "cards"}
          </span>
          <span>
            <b>100%</b> pass Luhn
          </span>
          {brandsUsed.length > 0 && <span>{brandsUsed.join(", ")}</span>}
          <span className={styles.cxSaved}>Test data only — not real accounts</span>
        </div>
      </section>

    </div>
  );
};

export default CreditCardGeneratorComponent;
