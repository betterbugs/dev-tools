// Turns the bug report form into Markdown, Jira, GitHub, plain text, Word and Excel.
// Everything runs in the browser.

import { buildZip } from "./testFileGenerator";

export type TemplateType = "web" | "mobile" | "api" | "minimal";
export type OutputType = "markdown" | "jira" | "github" | "text";

export interface EnvironmentField {
  key: string;
  label: string;
  placeholder: string;
  multiline?: boolean;
}

export interface BugReport {
  template: TemplateType;
  title: string;
  environment: Record<string, string>;
  steps: string[];
  expected: string;
  actual: string;
  severity: string;
  priority: string;
  frequency: string;
  attachments: string;
  notes: string;
}

export const TEMPLATES: { value: TemplateType; label: string }[] = [
  { value: "web", label: "Web app" },
  { value: "mobile", label: "Mobile app" },
  { value: "api", label: "API" },
  { value: "minimal", label: "Minimal" },
];

export const OUTPUTS: { value: OutputType; label: string }[] = [
  { value: "markdown", label: "Markdown" },
  { value: "jira", label: "Jira" },
  { value: "github", label: "GitHub issue" },
  { value: "text", label: "Plain text" },
];

export const SEVERITIES = ["Critical", "Major", "Minor", "Trivial"];
export const PRIORITIES = ["P1", "P2", "P3", "P4"];
export const FREQUENCIES = ["Every time", "Sometimes", "Once"];

export const ENVIRONMENT_FIELDS: Record<TemplateType, EnvironmentField[]> = {
  web: [
    { key: "browser", label: "Browser", placeholder: "Safari 17.2" },
    { key: "os", label: "OS", placeholder: "macOS 14.3" },
    { key: "device", label: "Device", placeholder: "MacBook Air" },
    { key: "screen", label: "Screen size", placeholder: "1440x900" },
    { key: "url", label: "URL", placeholder: "https://shop.example.com/cart" },
    { key: "version", label: "App version or build", placeholder: "build 4.12.0" },
  ],
  mobile: [
    { key: "device", label: "Device model", placeholder: "Pixel 8" },
    { key: "os", label: "OS version", placeholder: "Android 14" },
    { key: "version", label: "App version and build", placeholder: "3.2.0 (412)" },
    { key: "network", label: "Network type", placeholder: "Wi-Fi or mobile data" },
    { key: "screen", label: "Screen size", placeholder: "412x915" },
    { key: "reinstall", label: "Does a reinstall fix it?", placeholder: "No" },
  ],
  api: [
    { key: "method", label: "Method", placeholder: "POST" },
    { key: "url", label: "Endpoint", placeholder: "https://api.example.com/v1/orders" },
    { key: "status", label: "Response status", placeholder: "500" },
    { key: "requestId", label: "Request ID", placeholder: "req_8f2a" },
    { key: "timestamp", label: "Timestamp with time zone", placeholder: "2026-03-04 10:15 IST" },
    { key: "requestBody", label: "Request body", placeholder: '{ "quantity": 1 }', multiline: true },
    { key: "responseBody", label: "Response body", placeholder: '{ "error": "..." }', multiline: true },
  ],
  minimal: [
    { key: "summary", label: "Environment", placeholder: "Browser, OS, device, URL, app version" },
  ],
};

export const emptyReport = (template: TemplateType = "web"): BugReport => ({
  template,
  title: "",
  environment: {},
  steps: [""],
  expected: "",
  actual: "",
  severity: "",
  priority: "",
  frequency: "",
  attachments: "",
  notes: "",
});

export const exampleReport = (): BugReport => ({
  template: "web",
  title: "Checkout button does nothing on Safari 17",
  environment: {
    browser: "Safari 17.2",
    os: "macOS 14.3",
    screen: "1440x900",
    url: "https://shop.example.com/cart",
    version: "build 4.12.0",
  },
  steps: ["Add any item to the cart", "Go to /cart", 'Click "Checkout"'],
  expected: "The payment page opens.",
  actual:
    "Nothing happens. Console shows:\nTypeError: Cannot read properties of undefined (reading 'total')",
  severity: "Critical",
  priority: "P1",
  frequency: "Every time",
  attachments: "Screen recording: [link]",
  notes: "",
});

// browser, OS and screen size as this browser reports them; all stay editable
export const detectEnvironment = () => {
  const ua = navigator.userAgent;
  const version = (pattern: RegExp) => ua.match(pattern)?.[1]?.replace(/_/g, ".");
  const browsers: [string, RegExp][] = [
    ["Edge", /Edg(?:e|A|iOS)?\/(\d+)/],
    ["Opera", /OPR\/(\d+)/],
    ["Samsung Internet", /SamsungBrowser\/([\d.]+)/],
    ["Firefox", /(?:Firefox|FxiOS)\/(\d+)/],
    ["Chrome", /(?:Chrome|CriOS)\/(\d+)/],
    ["Safari", /Version\/([\d.]+).*Safari/],
  ];
  const found = browsers.find(([, pattern]) => pattern.test(ua));
  let os = "";
  if (/Windows NT/.test(ua)) os = /Windows NT 10/.test(ua) ? "Windows 10 or 11" : "Windows";
  else if (/iPhone|iPad|iPod/.test(ua)) os = `iOS ${version(/OS (\d+[_\d]*)/) ?? ""}`.trim();
  else if (/Android/.test(ua)) os = `Android ${version(/Android ([\d.]+)/) ?? ""}`.trim();
  // browsers freeze the macOS version in the user agent, so it is left out
  else if (/Mac OS X/.test(ua)) os = "macOS";
  else if (/Linux/.test(ua)) os = "Linux";

  return {
    browser: found ? `${found[0]} ${version(found[1])}` : "",
    os,
    screen: `${window.screen.width}x${window.screen.height}`,
    url: window.location.href,
  };
};

const filledSteps = (report: BugReport) => report.steps.map((s) => s.trim()).filter(Boolean);
const fields = (report: BugReport) => ENVIRONMENT_FIELDS[report.template];
const value = (report: BugReport, key: string) => (report.environment[key] ?? "").trim();

// single line values, joined; API and mobile values keep their labels
const environmentLine = (report: BugReport) =>
  fields(report)
    .filter((f) => !f.multiline && value(report, f.key))
    .map((f) =>
      report.template === "web" || report.template === "minimal"
        ? value(report, f.key)
        : `${f.label.replace(/\?$/, "")}: ${value(report, f.key)}`,
    )
    .join(", ");

const bodies = (report: BugReport) =>
  fields(report)
    .filter((f) => f.multiline && value(report, f.key))
    .map((f) => ({ label: f.label, text: value(report, f.key) }));

const ERROR_LINE = /(\w*(Error|Exception)\b)|^\s+at |^Traceback/;

// splits the actual result into what was seen and the error output that follows
const splitError = (actual: string) => {
  const lines = actual.trim().split("\n");
  const at = lines.findIndex((line) => ERROR_LINE.test(line));
  return at < 0
    ? { text: lines.join("\n"), error: "" }
    : { text: lines.slice(0, at).join("\n"), error: lines.slice(at).join("\n") };
};

// in the order a developer would ask
export const checkReport = (report: BugReport) => {
  const missing: string[] = [];
  const actual = report.actual.trim();
  if (!filledSteps(report).length) missing.push("No steps to reproduce");
  if (!actual) missing.push("Actual result is empty");
  else if (!/error|exception|fail|message|console|status|code|["“'][^"”']{4,}["”']|\b[45]\d\d\b/i.test(actual))
    missing.push("Actual result has no error message");
  if (!report.expected.trim()) missing.push("Expected result is empty");
  if (!environmentLine(report) && !bodies(report).length) missing.push("Environment is empty");
  if (!report.title.trim()) missing.push("Title is empty");
  return missing;
};

interface Style {
  title: (text: string) => string;
  heading: (text: string) => string;
  label: (text: string) => string;
  step: (text: string, index: number) => string;
  code: (text: string) => string;
}

const STYLES: Record<OutputType, Style> = {
  markdown: {
    title: (t) => `## ${t}`,
    heading: (t) => `### ${t}`,
    label: (t) => `**${t}:**`,
    step: (t, i) => `${i + 1}. ${t}`,
    code: (t) => t,
  },
  github: {
    title: (t) => `## ${t}`,
    heading: (t) => `### ${t}`,
    label: (t) => `**${t}:**`,
    step: (t, i) => `${i + 1}. ${t}`,
    code: (t) => "```\n" + t + "\n```",
  },
  jira: {
    title: (t) => `h2. ${t}`,
    heading: (t) => `h3. ${t}`,
    label: (t) => `*${t}:*`,
    step: (t) => `# ${t}`,
    code: (t) => `{code}\n${t}\n{code}`,
  },
  text: {
    title: (t) => t,
    heading: (t) => t.toUpperCase(),
    label: (t) => `${t}:`,
    step: (t, i) => `${i + 1}. ${t}`,
    code: (t) => t,
  },
};

export const formatReport = (report: BugReport, output: OutputType) => {
  const s = STYLES[output];
  const { text, error } = splitError(report.actual);
  const minimal = report.template === "minimal";
  const steps = filledSteps(report);

  const meta = [
    `${s.label("Environment")} ${environmentLine(report)}`.trim(),
    !minimal &&
      [
        `${s.label("Severity")} ${report.severity}`.trim(),
        `${s.label("Priority")} ${report.priority}`.trim(),
        `${s.label("How often")} ${report.frequency}`.trim(),
      ].join("  "),
  ].filter(Boolean);

  // headings are kept when a field is empty, so a blank form gives a blank template
  const section = (heading: string, body: string) => `${s.heading(heading)}\n${body}`.trim();

  return [
    s.title(report.title.trim() || "Bug title"),
    meta.join("\n"),
    section("Steps to reproduce", (steps.length ? steps : [""]).map(s.step).join("\n")),
    section("Expected result", report.expected.trim()),
    section("Actual result", [text, error && s.code(error)].filter(Boolean).join("\n")),
    ...bodies(report).map((b) => section(b.label, s.code(b.text))),
    !minimal && section("Attachments", report.attachments.trim()),
    report.notes.trim() && section("Notes", report.notes.trim()),
  ]
    .filter(Boolean)
    .join("\n\n");
};

// GitHub only lists a Markdown issue template that starts with this block
export const githubTemplateFile = (report: BugReport) =>
  `---\nname: Bug report\nabout: Report something that is not working\nlabels: bug\n---\n\n${formatReport(report, "github")}\n`;

/* ---------- Word and Excel ---------- */

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const PACKAGE = "http://schemas.openxmlformats.org/package/2006";
const RELATIONS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const OFFICE = "application/vnd.openxmlformats-officedocument";

// XML forbids most control characters, which can arrive with pasted logs
const escapeXml = (text: string) =>
  text
    .replace(/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const part = (name: string, body: string) => ({ name, data: new Blob([XML + body]) });

const contentTypes = (overrides: [string, string][]) =>
  part(
    "[Content_Types].xml",
    `<Types xmlns="${PACKAGE}/content-types">` +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      overrides
        .map(([path, type]) => `<Override PartName="${path}" ContentType="${OFFICE}.${type}+xml"/>`)
        .join("") +
      "</Types>",
  );

const relationships = (name: string, type: string, target: string) =>
  part(
    name,
    `<Relationships xmlns="${PACKAGE}/relationships">` +
      `<Relationship Id="rId1" Type="${RELATIONS}/${type}" Target="${target}"/></Relationships>`,
  );

// label and value pairs shared by the Word and Excel files
const columns = (report: BugReport): [string, string][] => {
  const steps = filledSteps(report).map((t, i) => `${i + 1}. ${t}`).join("\n");
  const list: [string, string][] = [
    ["Title", report.title.trim()],
    ["Environment", environmentLine(report)],
    ["Severity", report.severity],
    ["Priority", report.priority],
    ["How often", report.frequency],
    ["Steps to reproduce", steps],
    ["Expected result", report.expected.trim()],
    ["Actual result", report.actual.trim()],
    ...bodies(report).map((b): [string, string] => [b.label, b.text]),
    ["Attachments", report.attachments.trim()],
    ["Notes", report.notes.trim()],
  ];
  return list;
};

export const buildDocx = async (report: BugReport) => {
  const paragraph = (text: string, bold = false, size = 22) =>
    text
      .split("\n")
      .map(
        (line) =>
          `<w:p><w:r><w:rPr>${bold ? "<w:b/>" : ""}<w:sz w:val="${size}"/></w:rPr>` +
          `<w:t xml:space="preserve">${escapeXml(line)}</w:t></w:r></w:p>`,
      )
      .join("");
  const [[, title], ...rest] = columns(report);
  const body =
    paragraph(title || "Bug report", true, 32) +
    rest.map(([label, text]) => paragraph(label, true, 24) + paragraph(text)).join("");

  const zip = await buildZip([
    contentTypes([["/word/document.xml", "wordprocessingml.document.main"]]),
    relationships("_rels/.rels", "officeDocument", "word/document.xml"),
    part(
      "word/document.xml",
      `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`,
    ),
  ]);
  return new Blob([zip], { type: `${OFFICE}.wordprocessingml.document` });
};

// a bug log: one header row, then one row for this bug
export const buildXlsx = async (report: BugReport) => {
  const SHEET = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
  const data = columns(report);
  const row = (cells: string[], number: number) =>
    `<row r="${number}">` +
    cells
      .map(
        (text, i) =>
          `<c r="${String.fromCharCode(65 + i)}${number}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(text)}</t></is></c>`,
      )
      .join("") +
    "</row>";

  const zip = await buildZip([
    contentTypes([
      ["/xl/workbook.xml", "spreadsheetml.sheet.main"],
      ["/xl/worksheets/sheet1.xml", "spreadsheetml.worksheet"],
    ]),
    relationships("_rels/.rels", "officeDocument", "xl/workbook.xml"),
    part(
      "xl/workbook.xml",
      `<workbook xmlns="${SHEET}" xmlns:r="${RELATIONS}"><sheets>` +
        '<sheet name="Bug log" sheetId="1" r:id="rId1"/></sheets></workbook>',
    ),
    relationships("xl/_rels/workbook.xml.rels", "worksheet", "worksheets/sheet1.xml"),
    part(
      "xl/worksheets/sheet1.xml",
      `<worksheet xmlns="${SHEET}"><cols><col min="1" max="${data.length}" width="30" customWidth="1"/></cols><sheetData>` +
        row(data.map(([label]) => label), 1) +
        row(data.map(([, text]) => text), 2) +
        "</sheetData></worksheet>",
    ),
  ]);
  return new Blob([zip], { type: `${OFFICE}.spreadsheetml.sheet` });
};
