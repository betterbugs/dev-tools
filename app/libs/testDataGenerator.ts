// Seeded fake user records for the Test Data Generator.
//
// Phone numbers come from ranges that regulators set aside for fiction wherever one
// exists (US 555-01XX, Ofcom, Arcep, Bundesnetzagentur and ACMA drama ranges). India
// has no such range, so those numbers are flagged as not reserved. Email addresses
// only use the domains reserved for documentation (RFC 2606).

export type CountryCode = "IN" | "US" | "GB" | "DE" | "FR" | "AU" | "CA";
export type CountryOption = CountryCode | "MIXED";

export const COUNTRY_OPTIONS: { value: CountryOption; label: string }[] = [
  { value: "MIXED", label: "Mixed" },
  { value: "IN", label: "India" },
  { value: "US", label: "United States" },
  { value: "GB", label: "United Kingdom" },
  { value: "DE", label: "Germany" },
  { value: "FR", label: "France" },
  { value: "AU", label: "Australia" },
  { value: "CA", label: "Canada" },
];

export const COLUMN_GROUPS = [
  {
    group: "Personal",
    fields: [
      ["id", "ID", "id"],
      ["firstName", "First name", "first_name"],
      ["lastName", "Last name", "last_name"],
      ["fullName", "Full name", "full_name"],
      ["username", "Username", "username"],
      ["gender", "Gender", "gender"],
      ["dateOfBirth", "Date of birth", "date_of_birth"],
      ["age", "Age", "age"],
    ],
  },
  {
    group: "Contact",
    fields: [
      ["email", "Email", "email"],
      ["phone", "Phone (local)", "phone"],
      ["phoneE164", "Phone (E.164)", "phone_e164"],
      ["phoneReserved", "Phone is reserved", "phone_is_reserved"],
    ],
  },
  {
    group: "Address",
    fields: [
      ["street", "Street", "street"],
      ["city", "City", "city"],
      ["region", "State/region", "region"],
      ["postcode", "Postcode", "postcode"],
      ["country", "Country", "country"],
      ["countryCode", "Country code", "country_code"],
      ["fullAddress", "Full address", "full_address"],
    ],
  },
  {
    group: "Business",
    fields: [
      ["company", "Company name", "company"],
      ["jobTitle", "Job title", "job_title"],
      ["department", "Department", "department"],
    ],
  },
  {
    group: "Technical",
    fields: [
      ["uuid", "UUID", "uuid"],
      ["ipv4", "IPv4", "ipv4"],
      ["ipv6", "IPv6", "ipv6"],
      ["macAddress", "MAC address", "mac_address"],
      ["url", "URL", "url"],
      ["userAgent", "User agent", "user_agent"],
      ["hexColor", "Hex color", "hex_color"],
    ],
  },
  {
    group: "Values",
    fields: [
      ["integer", "Integer", "integer"],
      ["decimal", "Decimal", "decimal"],
      ["boolean", "Boolean", "boolean"],
      ["date", "Date", "date"],
      ["time", "Time", "time"],
      ["timestamp", "Timestamp", "timestamp"],
      ["status", "Status", "status"],
    ],
  },
  {
    group: "E-commerce",
    fields: [
      ["orderId", "Order ID", "order_id"],
      ["productName", "Product name", "product_name"],
      ["price", "Price", "price"],
      ["currency", "Currency", "currency"],
      ["quantity", "Quantity", "quantity"],
    ],
  },
  {
    group: "Text",
    fields: [
      ["word", "Word", "word"],
      ["sentence", "Sentence", "sentence"],
      ["paragraph", "Paragraph", "paragraph"],
    ],
  },
] as const;

export type ColumnKey =
  (typeof COLUMN_GROUPS)[number]["fields"][number][0];

export const COLUMNS: { key: ColumnKey; label: string; header: string }[] =
  COLUMN_GROUPS.flatMap((g) =>
    g.fields.map(([key, label, header]) => ({ key, label, header })),
  );

export type Value = string | number | boolean | null;
export type TestRecord = Record<ColumnKey, Value>;

export const PRESETS: { label: string; columns: ColumnKey[] }[] = [
  {
    label: "Sign-up form",
    columns: ["firstName", "lastName", "email", "phone", "phoneReserved", "dateOfBirth"],
  },
  {
    label: "Customer record",
    columns: ["id", "fullName", "email", "phoneE164", "phoneReserved", "city", "country"],
  },
  {
    label: "E-commerce order",
    columns: ["orderId", "fullName", "email", "productName", "quantity", "price", "currency", "status", "date"],
  },
  {
    label: "Address only",
    columns: ["street", "city", "region", "postcode", "country", "fullAddress"],
  },
  {
    label: "API user object",
    columns: ["uuid", "username", "email", "fullName", "boolean", "timestamp"],
  },
];

export const MAX_ROWS = 1000;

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
  currency: string;
};

const LOCALES: Record<CountryCode, Locale> = {
  IN: {
    name: "India",
    currency: "INR",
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
    currency: "USD",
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
    currency: "GBP",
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
    currency: "EUR",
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
    currency: "EUR",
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
        // 0639 is numbered under Mayotte, so its country code is +262
        `+26263998${line}`,
      ];
    },
    reserved: true,
  },
  AU: {
    name: "Australia",
    currency: "AUD",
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
  CA: {
    name: "Canada",
    currency: "CAD",
    firstNames: ["Sophie", "Liam", "Maya", "Nathan", "Élodie", "Owen", "Priya", "Étienne", "Grace", "Logan"],
    lastNames: ["Tremblay", "Gagnon", "Roy", "Wong", "MacDonald", "Leblanc", "O'Brien", "Côté", "Singh", "Martin"],
    streets: ["King Street", "Queen Street", "Elm Avenue", "Lakeshore Road", "Rue Sainte-Catherine"],
    cities: [
      ["Toronto", "ON", "M5H 2N2", "416"],
      ["Montreal", "QC", "H2X 1Y4", "514"],
      ["Vancouver", "BC", "V6B 1A1", "604"],
      ["Calgary", "AB", "T2P 1J9", "403"],
      ["Halifax", "NS", "B3J 1P3", "902"],
    ],
    street: (name, no) => `${no} ${name}`,
    address: (street, [city, region, postcode]) =>
      `${street}, ${city}, ${region} ${postcode}, Canada`,
    phone: (digits, [, , , area]) => {
      const line = `01${digits(2)}`;
      return [`(${area}) 555-${line}`, `+1${area}555${line}`];
    },
    reserved: true,
  },
};

const COUNTRY_CODES = Object.keys(LOCALES) as CountryCode[];
const EMAIL_DOMAINS = ["example.com", "example.org", "example.net"];

const GENDERS = ["Female", "Male", "Non-binary", "Prefer not to say"];
const COMPANIES = ["Northwind Labs", "Blue Harbor Systems", "Cedar & Finch", "Quartz Analytics", "Lumen Foods", "Orbit Logistics"];
const JOB_TITLES = ["QA Engineer", "Software Developer", "Product Manager", "Designer", "Data Analyst", "Support Lead"];
const DEPARTMENTS = ["Engineering", "Quality", "Product", "Design", "Sales", "Support", "Finance"];
const STATUSES = ["active", "inactive", "pending", "cancelled", "completed"];
const PRODUCTS = ["Wireless Mouse", "Mechanical Keyboard", "USB-C Hub", "Desk Lamp", "Notebook Set", "Water Bottle", "Laptop Stand"];
const WORDS = ["river", "signal", "window", "harbor", "pixel", "garden", "rocket", "paper", "meadow", "lantern", "copper", "breeze"];
const USER_AGENTS = [
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36",
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15",
  "Mozilla/5.0 (X11; Linux x86_64; rv:125.0) Gecko/20100101 Firefox/125.0",
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
];
// address ranges reserved for documentation (RFC 5737), so they reach no real host
const IPV4_BLOCKS = ["192.0.2", "198.51.100", "203.0.113"];

export const hashSeed = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  }
  return h >>> 0;
};

// mulberry32: small seeded PRNG, so a seed always reproduces the same data
export const createRandom = (seed: number) => () => {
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

const LONG_NAME = "Wolfeschlegelsteinhausenbergerdorff-Featherstonehaugh-Smythe";
const LONG_TEXT = "long ".repeat(100).trim();
const TEXT_CASES: Value[] = ["Great work 🎉🚀", "مرحبا بالعالم", "  padded with spaces  ", LONG_TEXT, "", null];
const DATE_CASES: Value[] = ["2024-02-29", "2026-12-31", "1900-01-01", "2099-12-31", "", null];
const INTEGER_CASES: Value[] = [0, -1, 2147483647, -2147483648, null];
const DECIMAL_CASES: Value[] = [0, -0.01, 999999999.99, 3.14159265358979, null];

const EDGE_CASES: Partial<Record<ColumnKey, Value[]>> = {
  firstName: ["José", "李明", "A", LONG_NAME, "", null],
  lastName: ["O'Brien", "李", "B", LONG_NAME, "", null],
  email: ["user+test@example.com", "user@mail.staging.example.com", "USER@EXAMPLE.COM", "", null],
  age: INTEGER_CASES,
  integer: INTEGER_CASES,
  quantity: INTEGER_CASES,
  decimal: DECIMAL_CASES,
  price: DECIMAL_CASES,
  date: DATE_CASES,
  dateOfBirth: DATE_CASES,
  timestamp: ["2024-02-29T23:59:59+14:00", "2026-12-31T23:59:59-12:00", "1900-01-01T00:00:00Z", "2099-12-31T12:00:00+05:45", "", null],
  word: TEXT_CASES,
  sentence: TEXT_CASES,
  paragraph: TEXT_CASES,
};

// every third row of a column gets the next edge value; offsetting by column
// spreads them out so one row does not collect all of them
const applyEdgeCases = (record: TestRecord, row: number) => {
  Object.entries(EDGE_CASES).forEach(([key, values], column) => {
    const position = row + column;
    if (position % 3 === 0) {
      record[key as ColumnKey] = values![(position / 3) % values!.length];
    }
  });
  record.fullName =
    [record.firstName, record.lastName].filter(Boolean).join(" ") || null;
};

export const generateRecords = (
  seed: string,
  country: CountryOption,
  count: number,
  edgeCases = false,
): TestRecord[] => {
  const random = createRandom(hashSeed(`${seed}|${country}`));
  const int = (min: number, max: number) =>
    min + Math.floor(random() * (max - min + 1));
  const pick = <T>(list: T[]) => list[int(0, list.length - 1)];
  const digits = (n: number) =>
    Array.from({ length: n }, () => int(0, 9)).join("");
  const hex = (n: number) =>
    Array.from({ length: n }, () => int(0, 15).toString(16)).join("");
  const sentence = () => {
    const words = Array.from({ length: int(5, 10) }, () => pick(WORDS)).join(" ");
    return `${words[0].toUpperCase()}${words.slice(1)}.`;
  };
  // fixed date windows, so output never depends on today's date
  const isoDate = (fromYear: number, toYear: number) => {
    const from = Date.UTC(fromYear, 0, 1);
    const days = (Date.UTC(toYear, 11, 31) - from) / 86400000;
    return new Date(from + int(0, days) * 86400000).toISOString().slice(0, 10);
  };
  const pad = (n: number) => String(n).padStart(2, "0");
  const time = () => `${pad(int(0, 23))}:${pad(int(0, 59))}:${pad(int(0, 59))}`;

  return Array.from({ length: count }, (_, i) => {
    // rotating (not random) keeps every country present in small mixed sets
    const code =
      country === "MIXED" ? COUNTRY_CODES[i % COUNTRY_CODES.length] : country;
    const locale = LOCALES[code];
    const firstName = pick(locale.firstNames);
    const lastName = pick(locale.lastNames);
    const city = pick(locale.cities);
    const street = locale.street(pick(locale.streets), int(1, 199));
    const [phone, phoneE164] = locale.phone(digits, city);
    const handle = `${toEmailPart(firstName)}.${toEmailPart(lastName)}${i + 1}`;
    const dateOfBirth = isoDate(1950, 2005);

    const record: TestRecord = {
      id: i + 1,
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      username: handle.replace(".", "_"),
      gender: pick(GENDERS),
      dateOfBirth,
      // age on 1 January 2026
      age: 2025 - Number(dateOfBirth.slice(0, 4)) + (dateOfBirth.endsWith("01-01") ? 1 : 0),
      email: `${handle}@${pick(EMAIL_DOMAINS)}`,
      phone,
      phoneE164,
      phoneReserved: locale.reserved,
      street,
      city: city[0],
      region: city[1],
      postcode: city[2],
      country: locale.name,
      countryCode: code,
      fullAddress: locale.address(street, city),
      company: pick(COMPANIES),
      jobTitle: pick(JOB_TITLES),
      department: pick(DEPARTMENTS),
      uuid: `${hex(8)}-${hex(4)}-4${hex(3)}-${pick(["8", "9", "a", "b"])}${hex(3)}-${hex(12)}`,
      ipv4: `${pick(IPV4_BLOCKS)}.${int(1, 254)}`,
      ipv6: `2001:db8:${hex(4)}:${hex(4)}:${hex(4)}:${hex(4)}:${hex(4)}:${hex(4)}`,
      // 00-00-5E-00-53-xx is the documentation range (RFC 7042)
      macAddress: `00:00:5e:00:53:${hex(2)}`,
      url: `https://${pick(EMAIL_DOMAINS)}/${pick(WORDS)}/${int(1, 9999)}`,
      userAgent: pick(USER_AGENTS),
      hexColor: `#${hex(6)}`,
      integer: int(1, 10000),
      decimal: int(100, 999999) / 100,
      boolean: random() < 0.5,
      date: isoDate(2020, 2026),
      time: time(),
      timestamp: `${isoDate(2020, 2026)}T${time()}Z`,
      status: pick(STATUSES),
      orderId: `ORD-${100000 + i}`,
      productName: pick(PRODUCTS),
      price: int(199, 49999) / 100,
      currency: locale.currency,
      quantity: int(1, 10),
      word: pick(WORDS),
      sentence: sentence(),
      paragraph: Array.from({ length: int(3, 5) }, sentence).join(" "),
    };

    if (edgeCases) applyEdgeCases(record, i);
    return record;
  });
};

export type ExportFormat = "csv" | "json" | "sql" | "xml" | "markdown";

export const EXPORT_FORMATS: {
  value: ExportFormat;
  label: string;
  extension: string;
  mime: string;
}[] = [
  { value: "csv", label: "CSV", extension: "csv", mime: "text/csv" },
  { value: "json", label: "JSON", extension: "json", mime: "application/json" },
  { value: "sql", label: "SQL INSERT", extension: "sql", mime: "application/sql" },
  { value: "xml", label: "XML", extension: "xml", mime: "application/xml" },
  { value: "markdown", label: "Markdown", extension: "md", mime: "text/markdown" },
];

const csvCell = (value: Value) => {
  const s = value === null ? "" : String(value);
  return /[",\r\n]|^ | $/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

const sqlValue = (value: Value) => {
  if (value === null) return "NULL";
  if (typeof value === "number") return String(value);
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return `'${value.replace(/'/g, "''")}'`;
};

const xmlText = (value: Value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");

// SQL names and XML tags cannot hold spaces or punctuation, or start with a digit
const toIdentifier = (name: string, fallback: string) => {
  const clean = name.trim().replace(/[^\p{L}\p{N}_]/gu, "_") || fallback;
  return /^\p{N}/u.test(clean) ? `_${clean}` : clean;
};

export const formatRecords = (
  records: TestRecord[],
  columns: ColumnKey[],
  format: ExportFormat,
  tableName: string,
  renamed: Partial<Record<ColumnKey, string>> = {},
): string => {
  const used = new Set<string>();
  const headers = columns.map((key) => {
    const fallback = COLUMNS.find((c) => c.key === key)!.header;
    let header = renamed[key]?.trim() || fallback;
    if (format === "sql" || format === "xml") {
      header = toIdentifier(header, fallback);
    }
    // two columns with one name would overwrite each other in JSON
    let unique = header;
    for (let n = 2; used.has(unique); n++) unique = `${header}_${n}`;
    used.add(unique);
    return unique;
  });
  const rows = records.map((r) => columns.map((key) => r[key]));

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
      const table = toIdentifier(tableName, "test_users");
      return rows
        .map(
          (row) =>
            `INSERT INTO ${table} (${headers.join(", ")}) VALUES (${row.map(sqlValue).join(", ")});`,
        )
        .join("\n");
    }
    case "xml": {
      const items = rows.map((row) => {
        const fields = headers.map((h, i) =>
          row[i] === null
            ? `    <${h} nil="true"/>`
            : `    <${h}>${xmlText(row[i])}</${h}>`,
        );
        return `  <record>\n${fields.join("\n")}\n  </record>`;
      });
      return `<?xml version="1.0" encoding="UTF-8"?>\n<records>\n${items.join("\n")}\n</records>`;
    }
    case "markdown":
      return [headers, headers.map(() => "---"), ...rows]
        .map(
          (row) =>
            `| ${row.map((v) => (v === null ? "" : String(v).replace(/\|/g, "\\|"))).join(" | ")} |`,
        )
        .join("\n");
  }
};
