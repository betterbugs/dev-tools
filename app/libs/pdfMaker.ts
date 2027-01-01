// Builds dummy PDFs with a chosen page count, page size and exact byte size.
import { filler } from "./testFileGenerator";

export type Paper = "a4" | "letter" | "legal";
export type Orientation = "portrait" | "landscape";
export type PdfContent = "text" | "blank" | "mixed";

export interface PdfSettings {
  pages: number;
  paper: Paper;
  orientation: Orientation;
  content: PdfContent;
}

export const MAX_PDF_PAGES = 2000;

// points, portrait
export const PAPERS: Record<Paper, { label: string; width: number; height: number }> = {
  a4: { label: "A4", width: 595, height: 842 },
  letter: { label: "US Letter", width: 612, height: 792 },
  legal: { label: "Legal", width: 612, height: 1008 },
};

const LINES = [
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
  "Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
  "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.",
  "Duis aute irure dolor in reprehenderit in voluptate velit esse.",
  "Excepteur sint occaecat cupidatat non proident, sunt in culpa.",
];

// a small colour gradient, written as hex so the whole document stays plain text
const IMAGE_WIDTH = 96;
const IMAGE_HEIGHT = 54;
const imageObject = () => {
  let hex = "";
  const byte = (value: number) => Math.round(value).toString(16).padStart(2, "0");
  for (let y = 0; y < IMAGE_HEIGHT; y++) {
    for (let x = 0; x < IMAGE_WIDTH; x++) {
      hex += byte((x / IMAGE_WIDTH) * 255) + byte(218 - (y / IMAGE_HEIGHT) * 140) + byte(146);
    }
  }
  return (
    `<< /Type /XObject /Subtype /Image /Width ${IMAGE_WIDTH} /Height ${IMAGE_HEIGHT} ` +
    `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /ASCIIHexDecode /Length ${hex.length + 1} >>\n` +
    `stream\n${hex}>\nendstream`
  );
};

const pageSize = ({ paper, orientation }: PdfSettings) => {
  const { width, height } = PAPERS[paper];
  return orientation === "portrait" ? [width, height] : [height, width];
};

const pageContent = (s: PdfSettings, page: number, width: number, height: number) => {
  if (s.content === "blank") return "";
  let y = height - 72;
  const text = (value: string, size: number) => `BT /F1 ${size} Tf 56 ${y} Td (${value}) Tj ET\n`;
  let out = text(`Dummy PDF - page ${page} of ${s.pages}`, 20);
  y -= 34;
  if (s.content === "mixed") {
    const w = width - 112;
    const h = Math.min((w * IMAGE_HEIGHT) / IMAGE_WIDTH, height / 2);
    y -= h;
    out += `q ${w} 0 0 ${h.toFixed(2)} 56 ${y.toFixed(2)} cm /Im1 Do Q\n`;
    y -= 30;
  }
  for (let i = 0; i < 20 && y > 60; i++, y -= 18) out += text(LINES[(page + i) % LINES.length], 11);
  return out;
};

const plan = (s: PdfSettings) => {
  const [width, height] = pageSize(s);
  const mixed = s.content === "mixed";
  const first = mixed ? 5 : 4;
  const kids = Array.from({ length: s.pages }, (_, i) => `${first + i * 2} 0 R`);
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${s.pages} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  if (mixed) objects.push(imageObject());
  const resources = `<< /Font << /F1 3 0 R >>${mixed ? " /XObject << /Im1 4 0 R >>" : ""} >>`;

  for (let i = 0; i < s.pages; i++) {
    const content = pageContent(s, i + 1, width, height);
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] ` +
        `/Resources ${resources} /Contents ${first + 1 + i * 2} 0 R >>`
    );
    objects.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  }

  let head = "%PDF-1.4\n";
  const offsets = objects.map((body, i) => {
    const offset = head.length;
    head += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return offset;
  });

  // padding lives in an extra stream object that no page refers to
  const assemble = (padding: number, spaces: number) => {
    const all = [...offsets];
    let open = "";
    let close = "";
    let paddingLength = 0;
    if (padding > 0) {
      all.push(head.length);
      open = `${all.length} 0 obj\n<< /Length ${padding} >>\nstream\n`;
      close = "\nendstream\nendobj\n";
      paddingLength = open.length + padding + close.length;
    }
    const xrefAt = head.length + paddingLength;
    const xref =
      `xref\n0 ${all.length + 1}\n0000000000 65535 f \n` +
      all.map((o) => `${String(o).padStart(10, "0")} 00000 n \n`).join("");
    const tail =
      `${xref}trailer\n<< /Size ${all.length + 1} /Root 1 0 R >>\n` +
      `${" ".repeat(spaces)}startxref\n${xrefAt}\n%%EOF\n`;
    return { open, close, tail, size: xrefAt + tail.length };
  };

  return { head, assemble };
};

// the size of the file when nothing is added to it
export const smallestPdf = (s: PdfSettings) => plan(s).assemble(0, 0).size;

export const buildDummyPdf = async (s: PdfSettings, target: number | null) => {
  const { head, assemble } = plan(s);
  const minimum = assemble(0, 0).size;
  const wanted = target ?? minimum;
  // leave slack so spaces can absorb the changing digit counts
  const padding = Math.max(0, wanted - minimum - 100);
  const spaces = Math.max(0, wanted - assemble(padding, 0).size);
  const { open, close, tail } = assemble(padding, spaces);
  const parts: BlobPart[] = padding
    ? [head + open, ...(await filler(padding, "random")), close + tail]
    : [head + tail];

  return {
    blob: new Blob(parts, { type: "application/pdf" }),
    note:
      wanted < minimum
        ? `${s.pages.toLocaleString("en-US")} pages need at least ${minimum.toLocaleString("en-US")} bytes, so that is what was created.`
        : "",
  };
};
