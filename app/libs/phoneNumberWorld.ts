// Format-valid numbers for every country, built from libphonenumber's metadata.
// The metadata is large, so this module is only loaded with a dynamic import.
// None of these numbers come from a reserved range.

import {
  Metadata,
  getCountries,
  getCountryCallingCode,
  parsePhoneNumberFromString,
  CountryCode,
} from "libphonenumber-js/core";
import metadata from "libphonenumber-js/metadata.max.json";

const names = new Intl.DisplayNames(["en"], { type: "region" });

export const countryName = (code: string) => names.of(code) ?? code;

export const WORLD_COUNTRIES = getCountries(metadata)
  .map((code) => ({
    value: code as string,
    label: `${countryName(code)} (+${getCountryCallingCode(code, metadata)})`,
  }))
  .sort((a, b) => a.label.localeCompare(b.label));

type Int = (min: number, max: number) => number;

// Builds a random string matching the small regex syntax the metadata uses:
// digits, \d, [classes], (?:groups|with|alternatives) and {n,m} or ? repeats.
const sample = (pattern: string, int: Int): string => {
  let at = 0;
  const alternatives = (): (() => string) => {
    const options: (() => string)[] = [];
    let parts: (() => string)[] = [];
    const close = () => {
      const sequence = parts;
      options.push(() => sequence.map((part) => part()).join(""));
      parts = [];
    };
    while (at < pattern.length && pattern[at] !== ")") {
      const char = pattern[at++];
      if (char === "|") {
        close();
        continue;
      }
      let atom: () => string;
      if (char === "(") {
        if (pattern.startsWith("?:", at)) at += 2;
        atom = alternatives();
        at++;
      } else if (char === "[") {
        const end = pattern.indexOf("]", at);
        const body = pattern.slice(at, end);
        at = end + 1;
        const digits = "0123456789".split("").filter((d) => new RegExp(`[${body}]`).test(d));
        atom = () => digits[int(0, digits.length - 1)];
      } else if (char === "\\") {
        at++;
        atom = () => String(int(0, 9));
      } else {
        atom = () => char;
      }
      const repeat = /^(?:\{(\d+)(?:,(\d+))?\}|\?)/.exec(pattern.slice(at));
      if (repeat) {
        at += repeat[0].length;
        const min = repeat[0] === "?" ? 0 : Number(repeat[1]);
        const max = repeat[0] === "?" ? 1 : Number(repeat[2] ?? repeat[1]);
        const single = atom;
        atom = () => Array.from({ length: int(min, max) }, single).join("");
      }
      parts.push(atom);
    }
    close();
    return () => options[int(0, options.length - 1)]();
  };
  return alternatives()();
};

export const buildWorldNumber = (code: string, mobile: boolean, int: Int) => {
  const country = code as CountryCode;
  const plan = new Metadata(metadata);
  plan.selectNumberingPlan(country);
  // type() and nationalNumberPattern() exist at runtime but are missing from the typings
  const numbering = plan.numberingPlan as unknown as {
    type: (type: string) => { pattern: () => string } | undefined;
    nationalNumberPattern: () => string;
  };
  const patternFor = (type: "MOBILE" | "FIXED_LINE") => numbering.type(type)?.pattern();
  // a few countries publish only one of the two types
  const own = patternFor(mobile ? "MOBILE" : "FIXED_LINE");
  const pattern = own || patternFor(mobile ? "FIXED_LINE" : "MOBILE") || numbering.nationalNumberPattern();
  const isMobile = own ? mobile : !mobile;
  const callingCode = getCountryCallingCode(country, metadata);

  let fallback = null;
  for (let attempt = 0; attempt < 30; attempt++) {
    const parsed = parsePhoneNumberFromString(`+${callingCode}${sample(pattern, int)}`, metadata);
    if (!parsed) continue;
    fallback = parsed;
    // countries can share a calling code, so check the number landed in this one
    if (parsed.isValid() && parsed.country === country) break;
  }
  return {
    national: fallback!.formatNational(),
    international: fallback!.formatInternational(),
    reserved: false,
    type: isMobile ? ("mobile" as const) : ("landline" as const),
  };
};
