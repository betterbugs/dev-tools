// Seeded test names built from the lists in fakeNameData.ts

import { NAME_DATA, NameCountry } from "./fakeNameData";
import { createRandom, hashSeed } from "./testDataGenerator";

export type NameCountryChoice = NameCountry | "MIXED";
export type Gender = "any" | "female" | "male";
export type NameParts = "full" | "first" | "last" | "middle" | "lastFirst" | "initials";
export type Script = "latin" | "native";
export type NameExport = "list" | "csv" | "json" | "sql";

export const MAX_NAMES = 1000;

export const NAME_COUNTRIES: { value: NameCountryChoice; label: string }[] = [
  { value: "MIXED", label: "Mixed" },
  ...Object.entries(NAME_DATA).map(([value, { label }]) => ({
    value: value as NameCountry,
    label,
  })),
];

export const GENDERS: { value: Gender; label: string }[] = [
  { value: "any", label: "Any" },
  { value: "female", label: "Usually female" },
  { value: "male", label: "Usually male" },
];

export const NAME_PARTS: { value: NameParts; label: string }[] = [
  { value: "full", label: "Full name" },
  { value: "first", label: "First name" },
  { value: "last", label: "Last name" },
  { value: "middle", label: "First + middle + last" },
  { value: "lastFirst", label: '"Last, First"' },
  { value: "initials", label: "Initials" },
];

export const SCRIPTS: { value: Script; label: string }[] = [
  { value: "latin", label: "Latin" },
  { value: "native", label: "Native (Japanese, Hindi)" },
];

export const NAME_EXPORTS: { value: NameExport; label: string; extension: string; mime: string }[] = [
  { value: "list", label: "Copy list", extension: "txt", mime: "text/plain" },
  { value: "csv", label: "CSV", extension: "csv", mime: "text/csv" },
  { value: "json", label: "JSON", extension: "json", mime: "application/json" },
  { value: "sql", label: "SQL INSERT", extension: "sql", mime: "application/sql" },
];

export interface GeneratedName {
  name: string;
  // "Edge case" for the names that are there to break forms
  country: string;
  gender: "female" | "male" | "";
}

interface Person {
  first: string;
  middle?: string;
  // one entry, or two for Spain and Brazil
  last: string[];
  familyFirst?: boolean;
}

// about one name in five is an edge case when the option is on
const EDGE_EVERY = 5;

export const EDGE_NAMES: Person[] = [
  { first: "Conan", last: ["O'Brien"] },
  { first: "Mary", last: ["Smith-Jones"] },
  { first: "José", last: ["Nguyễn"] },
  { first: "Madonna", last: [] },
  { first: "Al", last: ["Li"] },
  // 60 characters as a full name
  { first: "Maximiliane-Konstantina", last: ["Featherstonehaugh-Wolfeschlegelstein"] },
  { first: "Ludwig", last: ["van der Berg"] },
  { first: "Yuki", last: ["Tanaka"], familyFirst: true },
  { first: "Jennifer", last: ["Null"] },
  { first: "明", last: ["李"], familyFirst: true },
];

export const formatName = (person: Person, parts: NameParts) => {
  const { first, middle, last, familyFirst } = person;
  const family = last.join(" ");
  const inOrder = (given: string[]) =>
    (familyFirst ? [family, ...given] : [...given, family]).filter(Boolean).join(" ");

  switch (parts) {
    case "first":
      return first;
    case "last":
      // a person with one name only has nothing else to show
      return family || first;
    case "full":
      return inOrder([first]);
    case "middle":
      return inOrder(middle ? [first, middle] : [first]);
    case "lastFirst":
      return family ? `${family}, ${first}` : first;
    case "initials":
      return inOrder([first])
        .split(/[\s-]+/)
        .map((word) => `${Array.from(word)[0].toUpperCase()}.`)
        .join("");
  }
};

const split = (list: string, script: Script) =>
  list.split(" ").map((entry) => {
    const [latin, native] = entry.split(":");
    return script === "native" && native ? native : latin;
  });

export interface NameOptions {
  seed: string;
  country: NameCountryChoice;
  gender: Gender;
  parts: NameParts;
  script: Script;
  edgeCases: boolean;
  count: number;
}

export const generateNames = (options: NameOptions): GeneratedName[] => {
  const { seed, country, gender, parts, script, edgeCases, count } = options;
  // script and parts are left out, so changing them keeps the same people
  const random = createRandom(hashSeed(`${seed}|${country}|${gender}`));
  const int = (max: number) => Math.floor(random() * max);
  const pick = (list: string[]) => list[int(list.length)];

  const codes = Object.keys(NAME_DATA) as NameCountry[];
  const lists = Object.fromEntries(
    codes.map((code) => [
      code,
      {
        female: split(NAME_DATA[code].female, script),
        male: split(NAME_DATA[code].male, script),
        last: split(NAME_DATA[code].last, script),
      },
    ]),
  );
  const used = new Set<string>();
  let edge = 0;

  return Array.from({ length: count }, (_, i) => {
    if (edgeCases && i % EDGE_EVERY === EDGE_EVERY - 1) {
      const person = EDGE_NAMES[edge++ % EDGE_NAMES.length];
      return { name: formatName(person, parts), country: "Edge case", gender: "" as const };
    }

    const code = country === "MIXED" ? codes[i % codes.length] : country;
    const data = lists[code];
    let result!: GeneratedName;
    // some choices have few names, so give up on uniqueness after a while
    for (let attempt = 0; attempt < 40; attempt++) {
      const sex = gender === "any" ? (random() < 0.5 ? "female" : "male") : gender;
      const first = pick(data[sex]);
      const last = [pick(data.last)];
      if (code === "ES" || code === "BR") {
        const second = pick(data.last);
        if (second !== last[0]) last.push(second);
      }
      const middle = pick(data[sex]);
      const person: Person = {
        first,
        // Japanese names have no middle name
        middle: code !== "JP" && middle !== first ? middle : undefined,
        last,
        familyFirst: code === "JP",
      };
      result = { name: formatName(person, parts), country: NAME_DATA[code].label, gender: sex };
      if (!used.has(result.name)) break;
    }
    used.add(result.name);
    return result;
  });
};

export const exportNames = (names: GeneratedName[], type: NameExport) => {
  switch (type) {
    case "list":
      return names.map((n) => n.name).join("\n");
    case "csv": {
      const cell = (value: string) => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);
      return ["name,country,gender", ...names.map((n) => [n.name, n.country, n.gender].map(cell).join(","))].join("\r\n");
    }
    case "json":
      return JSON.stringify(names, null, 2);
    case "sql": {
      const text = (value: string) => `'${value.replace(/'/g, "''")}'`;
      return names
        .map((n) => `INSERT INTO test_names (name, country, gender) VALUES (${[n.name, n.country, n.gender].map(text).join(", ")});`)
        .join("\n");
    }
  }
};
