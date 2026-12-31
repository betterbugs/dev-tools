// Seeded test phone numbers. By default they come from the reserved ranges in
// phoneNumberRanges.ts; India has no such range, so its numbers are format only.

import { RANGES } from "./phoneNumberRanges";
import { createRandom, hashSeed } from "./testDataGenerator";

// countries with their own builder below; the rest come from phoneNumberWorld.ts
export type PhoneCountry = "US" | "CA" | "GB" | "IN" | "AU" | "DE" | "FR";
// "MIXED", "ALL" or a two letter country code
export type CountryChoice = string;
export type NumberType = "any" | "mobile" | "landline";
export type NumberFormat = "national" | "international" | "e164" | "digits" | "tel";
export type ExportType = "list" | "csv" | "json" | "sql";

export const MAX_NUMBERS = 1000;

export const COUNTRIES: { value: CountryChoice; label: string }[] = [
  { value: "MIXED", label: "Mixed" },
  { value: "US", label: "United States" },
  { value: "CA", label: "Canada" },
  { value: "GB", label: "United Kingdom" },
  { value: "IN", label: "India" },
  { value: "AU", label: "Australia" },
  { value: "DE", label: "Germany" },
  { value: "FR", label: "France" },
];

export const NUMBER_TYPES: { value: NumberType; label: string }[] = [
  { value: "any", label: "Any" },
  { value: "mobile", label: "Mobile" },
  { value: "landline", label: "Landline" },
];

export const FORMATS: { value: NumberFormat; label: string }[] = [
  { value: "national", label: "National" },
  { value: "international", label: "International" },
  { value: "e164", label: "E.164" },
  { value: "digits", label: "Digits only" },
  { value: "tel", label: "tel: link" },
];

export const EXPORTS: { value: ExportType; label: string; extension: string; mime: string }[] = [
  { value: "list", label: "Copy list", extension: "txt", mime: "text/plain" },
  { value: "csv", label: "CSV", extension: "csv", mime: "text/csv" },
  { value: "json", label: "JSON", extension: "json", mime: "application/json" },
  { value: "sql", label: "SQL INSERT", extension: "sql", mime: "application/sql" },
];

export const RESERVED_COUNTRIES = ["US", "CA", "GB", "AU", "DE", "FR"];

export interface WorldNumbers {
  codes: string[];
  build: (
    code: string,
    mobile: boolean,
    int: (min: number, max: number) => number,
  ) => Omit<PhoneNumber, "country">;
}

export interface PhoneNumber {
  country: string;
  type: "mobile" | "landline";
  national: string;
  international: string;
  reserved: boolean;
}

type Random = {
  digits: (length: number) => string;
  pick: <T>(list: T[]) => T;
  int: (min: number, max: number) => number;
};

type Parts = { national: string; international: string; reserved: boolean };

const nanp = (areaCodes: string[], safe: boolean, r: Random): Parts => {
  const area = r.pick(areaCodes);
  // outside safe mode, any exchange from 200 to 999
  const exchange = safe ? "555" : String(r.int(200, 999));
  const line = safe ? `01${r.digits(2)}` : r.digits(4);
  return {
    national: `(${area}) ${exchange}-${line}`,
    international: `+1 ${area}-${exchange}-${line}`,
    reserved: safe,
  };
};

// national numbers start with a 0 that is dropped after the country code
const trunk = (code: string, national: string, reserved: boolean): Parts => ({
  national,
  international: `+${code} ${national.replace(/[()]/g, "").replace(/^0/, "")}`,
  reserved,
});

const pairs = (digits: string) => digits.match(/\d\d/g)!.join(" ");

const BUILDERS: Record<
  PhoneCountry,
  (mobile: boolean, safe: boolean, r: Random) => Parts
> = {
  US: (_, safe, r) => nanp(RANGES.nanp.usAreaCodes, safe, r),
  CA: (_, safe, r) => nanp(RANGES.nanp.canadaAreaCodes, safe, r),
  GB: (mobile, safe, r) => {
    if (mobile) {
      const number = safe
        ? `${RANGES.uk.mobilePrefix}${r.digits(3)}`
        : `07${r.int(100, 999)} ${r.digits(6)}`;
      return trunk("44", number, safe);
    }
    const [area, block] = r.pick(RANGES.uk.landlineBlocks);
    const rest = safe ? `${block}${r.digits(3)}` : `${r.int(200, 999)} ${r.digits(4)}`;
    return trunk("44", `${area} ${rest}`, safe);
  },
  // no reserved range exists, so these are never marked reserved
  IN: (mobile, _, r) => {
    if (mobile) {
      return trunk("91", `${r.int(6, 9)}${r.digits(4)} ${r.digits(5)}`, false);
    }
    const area = r.pick(["011", "022", "033", "044", "080"]);
    return trunk("91", `${area} ${r.int(2, 6)}${r.digits(3)} ${r.digits(4)}`, false);
  },
  AU: (mobile, safe, r) => {
    const { mobiles, areaCodes, landlineBlocks } = RANGES.australia;
    if (mobile) {
      const tail = safe ? r.pick(mobiles) : `${r.int(0, 9)}${r.digits(5)}`;
      const lead = safe ? "0491" : "04" + r.digits(2);
      return trunk("61", `${lead} ${tail.slice(0, 3)} ${tail.slice(3)}`, safe);
    }
    const area = r.pick(areaCodes);
    const block = safe ? r.pick(landlineBlocks) : String(r.int(8000, 9999));
    return trunk("61", `(0${area}) ${block} ${r.digits(4)}`, safe);
  },
  DE: (mobile, safe, r) => {
    const { landlineBlocks, mobiles, mobileBlocks } = RANGES.germany;
    if (mobile) {
      if (!safe) {
        return trunk("49", `${r.pick(["0151", "0160", "0170", "0175"])} ${r.digits(8)}`, false);
      }
      // every listed number is equally likely: ten singles and two blocks of 100
      const index = r.int(0, mobiles.length + mobileBlocks.length * 100 - 1);
      if (index < mobiles.length) return trunk("49", mobiles[index].join(" "), true);
      const [prefix, block] = mobileBlocks[Math.floor((index - mobiles.length) / 100)];
      return trunk("49", `${prefix} ${block}${r.digits(2)}`, true);
    }
    const [area, block] = r.pick(landlineBlocks);
    return trunk("49", safe ? `${area} ${block}${r.digits(3)}` : `${area} ${r.int(1, 9)}${r.digits(7)}`, safe);
  },
  FR: (mobile, safe, r) => {
    const { landlineRoots, mobileRoot, mobileCountryCode } = RANGES.france;
    if (mobile) {
      return safe
        ? trunk(mobileCountryCode, pairs(mobileRoot + r.digits(4)), true)
        : trunk("33", pairs(`06${r.digits(8)}`), false);
    }
    const root = safe ? r.pick(landlineRoots) : `0${r.int(1, 5)}${r.digits(4)}`;
    return trunk("33", pairs(root + r.digits(4)), safe);
  },
};

export const generateNumbers = (
  seed: string,
  country: CountryChoice,
  type: NumberType,
  safe: boolean,
  count: number,
  world?: WorldNumbers,
): PhoneNumber[] => {
  // any other country needs the world data, which loads after the page
  const needsWorld = country !== "MIXED" && !(country in BUILDERS);
  if (needsWorld && !world) return [];
  const random = createRandom(hashSeed(`${seed}|${country}|${type}|${safe}`));
  const int = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
  const r: Random = {
    int,
    pick: (list) => list[int(0, list.length - 1)],
    digits: (length) => Array.from({ length }, () => int(0, 9)).join(""),
  };
  const popular = COUNTRIES.map((c) => c.value).filter((c) => c !== "MIXED");
  const used = new Set<string>();

  return Array.from({ length: count }, (_, i) => {
    let code = country === "MIXED" ? popular[i % popular.length] : country;
    if (country === "ALL") code = r.pick(world!.codes);
    let result!: PhoneNumber;
    // some reserved pools are small, so give up on uniqueness after a while
    for (let attempt = 0; attempt < 60; attempt++) {
      const mobile = type === "any" ? random() < 0.5 : type === "mobile";
      result =
        code in BUILDERS
          ? {
              country: code,
              type: mobile ? "mobile" : "landline",
              ...BUILDERS[code as PhoneCountry](mobile, safe, r),
            }
          : { country: code, ...world!.build(code, mobile, int) };
      if (!used.has(result.international)) break;
    }
    used.add(result.international);
    return result;
  });
};

export const formatNumber = (number: PhoneNumber, format: NumberFormat) => {
  const e164 = number.international.replace(/[^\d+]/g, "");
  switch (format) {
    case "national":
      return number.national;
    case "international":
      return number.international;
    case "e164":
      return e164;
    case "digits":
      return number.national.replace(/\D/g, "");
    case "tel":
      return `tel:${e164}`;
  }
};

export const exportNumbers = (
  numbers: PhoneNumber[],
  format: NumberFormat,
  type: ExportType,
) => {
  const rows = numbers.map((n) => ({
    phone: formatNumber(n, format),
    country: n.country,
    type: n.type,
    reserved: n.reserved,
  }));
  switch (type) {
    case "list":
      return rows.map((row) => row.phone).join("\n");
    case "csv":
      return [
        "phone,country,type,reserved",
        ...rows.map((row) => `${row.phone},${row.country},${row.type},${row.reserved}`),
      ].join("\r\n");
    case "json":
      return JSON.stringify(rows, null, 2);
    case "sql":
      return rows
        .map(
          (row) =>
            `INSERT INTO test_phone_numbers (phone, country, type, reserved) VALUES ('${row.phone}', '${row.country}', '${row.type}', ${row.reserved ? "TRUE" : "FALSE"});`,
        )
        .join("\n");
  }
};
