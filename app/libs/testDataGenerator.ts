// Seeded fake user records for the Test Data Generator.
//
// Phone numbers come from ranges that regulators set aside for fiction wherever one
// exists (US 555-01XX, Ofcom, Arcep, Bundesnetzagentur and ACMA drama ranges). India
// has no such range, so those numbers are flagged as not reserved. Email addresses
// only use the domains reserved for documentation (RFC 2606).

export type CountryCode = "IN" | "US" | "GB" | "DE" | "FR" | "AU";
export type CountryOption = CountryCode | "MIXED";

export const COUNTRY_OPTIONS: { value: CountryOption; label: string }[] = [
  { value: "MIXED", label: "Mixed" },
  { value: "IN", label: "India" },
  { value: "US", label: "United States" },
  { value: "GB", label: "United Kingdom" },
  { value: "DE", label: "Germany" },
  { value: "FR", label: "France" },
  { value: "AU", label: "Australia" },
];

export const COLUMNS = [
  { key: "id", label: "ID", header: "id" },
  { key: "countryCode", label: "Country code", header: "country_code" },
  { key: "firstName", label: "First name", header: "first_name" },
  { key: "lastName", label: "Last name", header: "last_name" },
  { key: "fullName", label: "Full name", header: "full_name" },
  { key: "email", label: "Email", header: "email" },
  { key: "phone", label: "Phone", header: "phone" },
  { key: "phoneE164", label: "Phone (E.164)", header: "phone_e164" },
  {
    key: "phoneReserved",
    label: "Phone is reserved",
    header: "phone_is_reserved",
  },
  { key: "street", label: "Street", header: "street" },
  { key: "city", label: "City", header: "city" },
  { key: "region", label: "Region", header: "region" },
  { key: "postcode", label: "Postcode", header: "postcode" },
  { key: "country", label: "Country", header: "country" },
  { key: "fullAddress", label: "Full address", header: "full_address" },
  { key: "dateOfBirth", label: "Date of birth", header: "date_of_birth" },
] as const;

export type ColumnKey = (typeof COLUMNS)[number]["key"];

export type TestRecord = Record<ColumnKey, string | number | boolean>;

export const PRESETS: { label: string; columns: ColumnKey[] }[] = [
  {
    label: "Sign-up form",
    columns: ["firstName", "lastName", "email", "phone", "dateOfBirth"],
  },
  {
    label: "Customer record",
    columns: ["id", "fullName", "email", "phoneE164", "city", "country"],
  },
  {
    label: "Address only",
    columns: ["street", "city", "region", "postcode", "country", "fullAddress"],
  },
  { label: "Every column", columns: COLUMNS.map((c) => c.key) },
];

export const MAX_ROWS = 500;

// [city, region, postcode, phone area code]
type City = [string, string, string, string];

type Locale = {
  name: string;
  firstNames: string[];
  lastNames: string[];
  streets: string[];
  cities: City[];
  street: (name: string, no: number) => string;
  address: (street: string, city: City) => string;
  phone: (digits: (n: number) => string, city: City) => [string, string];
  reserved: boolean;
};

const LOCALES: Record<CountryCode, Locale> = {
  IN: {
    name: "India",
    firstNames: [
      "Aarav",
      "Ananya",
      "Diya",
      "Ishaan",
      "Kavya",
      "Rohan",
      "Saanvi",
      "Vivaan",
      "Meera",
      "Arjun",
    ],
    lastNames: [
      "Sharma",
      "Patel",
      "Iyer",
      "Reddy",
      "Gupta",
      "Nair",
      "Mehta",
      "Das",
      "Kulkarni",
      "Singh",
    ],
    streets: [
      "MG Road",
      "Station Road",
      "Nehru Street",
      "Lake View Road",
      "Gandhi Marg",
    ],
    cities: [
      ["Mumbai", "Maharashtra", "400001", ""],
      ["Bengaluru", "Karnataka", "560001", ""],
      ["Ahmedabad", "Gujarat", "380009", ""],
      ["Chennai", "Tamil Nadu", "600002", ""],
      ["New Delhi", "Delhi", "110001", ""],
    ],
    street: (name, no) => `${no} ${name}`,
    address: (street, [city, region, postcode]) =>
      `${street}, ${city}, ${region} ${postcode}, India`,
    phone: (digits) => {
      const n = `9${digits(9)}`;
      return [`${n.slice(0, 5)} ${n.slice(5)}`, `+91${n}`];
    },
    reserved: false,
  },
  US: {
    name: "United States",
    firstNames: [
      "Olivia",
      "Liam",
      "Emma",
      "Noah",
      "Ava",
      "Mason",
      "Harper",
      "Lucas",
      "Chloe",
      "Ethan",
    ],
    lastNames: [
      "Smith",
      "Johnson",
      "Brown",
      "Garcia",
      "Miller",
      "Davis",
      "Martinez",
      "Wilson",
      "O'Brien",
      "Nguyen",
    ],
    streets: [
      "Maple Street",
      "Oak Avenue",
      "Cedar Lane",
      "Washington Boulevard",
      "Park Drive",
    ],
    cities: [
      ["Boston", "MA", "02108", "617"],
      ["New York", "NY", "10001", "212"],
      ["Chicago", "IL", "60601", "312"],
      ["Austin", "TX", "78701", "512"],
      ["Seattle", "WA", "98101", "206"],
    ],
    street: (name, no) => `${no} ${name}`,
    address: (street, [city, region, postcode]) =>
      `${street}, ${city}, ${region} ${postcode}, United States`,
    phone: (digits, [, , , area]) => {
      const line = `01${digits(2)}`;
      return [`(${area}) 555-${line}`, `+1${area}555${line}`];
    },
    reserved: true,
  },
  GB: {
    name: "United Kingdom",
    firstNames: [
      "Amelia",
      "Oliver",
      "Isla",
      "George",
      "Freya",
      "Harry",
      "Poppy",
      "Arthur",
      "Niamh",
      "Rhys",
    ],
    lastNames: [
      "Taylor",
      "Jones",
      "Evans",
      "Thomas",
      "Roberts",
      "Walker",
      "Hughes",
      "O'Connor",
      "Campbell",
      "Clarke",
    ],
    streets: [
      "High Street",
      "Church Lane",
      "Station Road",
      "King's Road",
      "Victoria Terrace",
    ],
    cities: [
      ["London", "England", "SW1A 1AA", ""],
      ["Manchester", "England", "M1 1AE", ""],
      ["Edinburgh", "Scotland", "EH1 1YZ", ""],
      ["Cardiff", "Wales", "CF10 1EP", ""],
      ["Belfast", "Northern Ireland", "BT1 5GS", ""],
    ],
    street: (name, no) => `${no} ${name}`,
    address: (street, [city, , postcode]) =>
      `${street}, ${city} ${postcode}, United Kingdom`,
    phone: (digits) => {
      const line = `900${digits(3)}`;
      return [`07700 ${line}`, `+447700${line}`];
    },
    reserved: true,
  },
  DE: {
    name: "Germany",
    firstNames: [
      "Lukas",
      "Mia",
      "Jonas",
      "Hannah",
      "Jürgen",
      "Sophie",
      "Björn",
      "Lea",
      "Felix",
      "Zoë",
    ],
    lastNames: [
      "Müller",
      "Schmidt",
      "Schröder",
      "Weiß",
      "Groß",
      "Fischer",
      "Köhler",
      "Wagner",
      "Becker",
      "Jäger",
    ],
    streets: [
      "Hauptstraße",
      "Gartenweg",
      "Schillerstraße",
      "Mühlenweg",
      "Bahnhofstraße",
    ],
    // only cities that have a Bundesnetzagentur drama range
    cities: [
      ["Berlin", "Berlin", "10115", "030 23125"],
      ["Hamburg", "Hamburg", "20095", "040 66969"],
      ["Munich", "Bavaria", "80331", "089 99998"],
      ["Cologne", "North Rhine-Westphalia", "50667", "0221 4710"],
      ["Frankfurt", "Hesse", "60311", "069 90009"],
    ],
    street: (name, no) => `${name} ${no}`,
    address: (street, [city, , postcode]) =>
      `${street}, ${postcode} ${city}, Germany`,
    phone: (digits, [, , , prefix]) => {
      const number = `${prefix}${digits(3)}`;
      return [number, `+49${number.slice(1).replace(" ", "")}`];
    },
    reserved: true,
  },
  FR: {
    name: "France",
    firstNames: [
      "Camille",
      "Louis",
      "Chloé",
      "Gabriel",
      "Inès",
      "Hugo",
      "Zoé",
      "Théo",
      "Manon",
      "Jérôme",
    ],
    lastNames: [
      "Martin",
      "Bernard",
      "Dubois",
      "Lefèvre",
      "Moreau",
      "Girard",
      "D'Angelo",
      "Fontaine",
      "Rousseau",
      "Mercier",
    ],
    streets: [
      "Rue de l'Église",
      "Avenue Victor Hugo",
      "Rue des Écoles",
      "Boulevard Saint-Michel",
      "Allée de l'Université",
    ],
    cities: [
      ["Paris", "Île-de-France", "75001", ""],
      ["Nice", "Provence-Alpes-Côte d'Azur", "06000", ""],
      ["Lyon", "Auvergne-Rhône-Alpes", "69002", ""],
      ["Nantes", "Pays de la Loire", "44000", ""],
      ["Lille", "Hauts-de-France", "59000", ""],
    ],
    street: (name, no) => `${no} ${name}`,
    address: (street, [city, , postcode]) =>
      `${street}, ${postcode} ${city}, France`,
    phone: (digits) => {
      const line = digits(4);
      return [
        `06 39 98 ${line.slice(0, 2)} ${line.slice(2)}`,
        `+3363998${line}`,
      ];
    },
    reserved: true,
  },
  AU: {
    name: "Australia",
    firstNames: [
      "Charlotte",
      "Jack",
      "Matilda",
      "William",
      "Ruby",
      "Lachlan",
      "Evie",
      "Cooper",
      "Willow",
      "Hamish",
    ],
    lastNames: [
      "Kelly",
      "Ryan",
      "Anderson",
      "White",
      "Harris",
      "O'Neill",
      "Murray",
      "Fraser",
      "Bennett",
      "Tran",
    ],
    streets: [
      "O'Connell Street",
      "George Street",
      "Wattle Grove",
      "Banksia Avenue",
      "Flinders Lane",
    ],
    cities: [
      ["Sydney", "NSW", "2000", "2"],
      ["Melbourne", "VIC", "3000", "3"],
      ["Brisbane", "QLD", "4000", "7"],
      ["Perth", "WA", "6000", "8"],
      ["Darwin", "NT", "0800", "8"],
    ],
    street: (name, no) => `${no} ${name}`,
    address: (street, [city, region, postcode]) =>
      `${street}, ${city} ${region} ${postcode}, Australia`,
    phone: (digits, [, , , area]) => {
      const line = digits(4);
      return [`(0${area}) 5550 ${line}`, `+61${area}5550${line}`];
    },
    reserved: true,
  },
};

const COUNTRY_CODES = Object.keys(LOCALES) as CountryCode[];
const EMAIL_DOMAINS = ["example.com", "example.org", "example.net"];

const hashSeed = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  }
  return h >>> 0;
};

// mulberry32: small seeded PRNG, so a seed always reproduces the same data
const createRandom = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const toEmailPart = (name: string) =>
  name
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[^a-z]/g, "");

export const generateRecords = (
  seed: string,
  country: CountryOption,
  count: number,
): TestRecord[] => {
  const random = createRandom(hashSeed(`${seed}|${country}`));
  const int = (min: number, max: number) =>
    min + Math.floor(random() * (max - min + 1));
  const pick = <T>(list: T[]) => list[int(0, list.length - 1)];
  const digits = (n: number) =>
    Array.from({ length: n }, () => int(0, 9)).join("");
  // fixed date window, so output never depends on today's date
  const from = Date.UTC(1950, 0, 1);
  const days = (Date.UTC(2005, 11, 31) - from) / 86400000;

  return Array.from({ length: count }, (_, i) => {
    // rotating (not random) keeps all six countries present in small mixed sets
    const code =
      country === "MIXED" ? COUNTRY_CODES[i % COUNTRY_CODES.length] : country;
    const locale = LOCALES[code];
    const firstName = pick(locale.firstNames);
    const lastName = pick(locale.lastNames);
    const city = pick(locale.cities);
    const street = locale.street(pick(locale.streets), int(1, 199));
    const [phone, phoneE164] = locale.phone(digits, city);

    return {
      id: i + 1,
      countryCode: code,
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      email: `${toEmailPart(firstName)}.${toEmailPart(lastName)}${i + 1}@${pick(EMAIL_DOMAINS)}`,
      phone,
      phoneE164,
      phoneReserved: locale.reserved,
      street,
      city: city[0],
      region: city[1],
      postcode: city[2],
      country: locale.name,
      fullAddress: locale.address(street, city),
      dateOfBirth: new Date(from + int(0, days) * 86400000)
        .toISOString()
        .slice(0, 10),
    };
  });
};

export type ExportFormat = "csv" | "json" | "sql" | "markdown";

export const EXPORT_FORMATS: {
  value: ExportFormat;
  label: string;
  extension: string;
  mime: string;
}[] = [
  { value: "csv", label: "CSV", extension: "csv", mime: "text/csv" },
  { value: "json", label: "JSON", extension: "json", mime: "application/json" },
  {
    value: "sql",
    label: "SQL (INSERT)",
    extension: "sql",
    mime: "application/sql",
  },
  {
    value: "markdown",
    label: "Markdown",
    extension: "md",
    mime: "text/markdown",
  },
];

const csvCell = (value: unknown) => {
  const s = String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const sqlValue = (value: unknown) => {
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return `'${String(value).replace(/'/g, "''")}'`;
};

export const formatRecords = (
  records: TestRecord[],
  columns: ColumnKey[],
  format: ExportFormat,
  tableName: string,
): string => {
  const selected = COLUMNS.filter((c) => columns.includes(c.key));
  const headers = selected.map((c) => c.header);
  const rows = records.map((r) => selected.map((c) => r[c.key]));

  switch (format) {
    case "csv":
      return [headers, ...rows]
        .map((row) => row.map(csvCell).join(","))
        .join("\r\n");
    case "json":
      return JSON.stringify(
        rows.map((row) =>
          Object.fromEntries(headers.map((h, i) => [h, row[i]])),
        ),
        null,
        2,
      );
    case "sql": {
      const table = tableName.replace(/[^a-zA-Z0-9_]/g, "_") || "test_users";
      return rows
        .map(
          (row) =>
            `INSERT INTO ${table} (${headers.join(", ")}) VALUES (${row.map(sqlValue).join(", ")});`,
        )
        .join("\n");
    }
    case "markdown":
      return [headers, headers.map(() => "---"), ...rows]
        .map(
          (row) =>
            `| ${row.map((v) => String(v).replace(/\|/g, "\\|")).join(" | ")} |`,
        )
        .join("\n");
  }
};
