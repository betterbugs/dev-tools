// Builds test files of an exact byte size entirely in the browser.
//
// Large files are assembled from small Blob chunks, so the whole file never has to
// sit in one JavaScript buffer. Formats that have their own structure (PDF, images,
// audio, video, Office) are padded in places their readers skip.

export type FileType =
  | "pdf" | "docx" | "xlsx" | "txt" | "csv" | "json" | "png" | "jpg" | "gif"
  | "webp" | "mp3" | "wav" | "mp4" | "zip" | "bin" | "custom";

export type SizeUnit = "B" | "KB" | "MB" | "GB" | "KiB" | "MiB" | "GiB";
export type PaperSize = "a4" | "letter";
export type Fill = "random" | "zeros" | "text";

export interface GeneratedFile {
  blob: Blob;
  name: string;
  note?: string;
}

const OFFICE = "application/vnd.openxmlformats-officedocument";

export const FILE_TYPES: { value: FileType; label: string; mime: string }[] = [
  { value: "pdf", label: "PDF", mime: "application/pdf" },
  { value: "docx", label: "DOCX", mime: `${OFFICE}.wordprocessingml.document` },
  { value: "xlsx", label: "XLSX", mime: `${OFFICE}.spreadsheetml.sheet` },
  { value: "txt", label: "TXT", mime: "text/plain" },
  { value: "csv", label: "CSV", mime: "text/csv" },
  { value: "json", label: "JSON", mime: "application/json" },
  { value: "png", label: "PNG", mime: "image/png" },
  { value: "jpg", label: "JPG", mime: "image/jpeg" },
  { value: "gif", label: "GIF", mime: "image/gif" },
  { value: "webp", label: "WebP", mime: "image/webp" },
  { value: "mp3", label: "MP3", mime: "audio/mpeg" },
  { value: "wav", label: "WAV", mime: "audio/wav" },
  { value: "mp4", label: "MP4", mime: "video/mp4" },
  { value: "zip", label: "ZIP", mime: "application/zip" },
  { value: "bin", label: "BIN", mime: "application/octet-stream" },
  { value: "custom", label: "Custom extension", mime: "application/octet-stream" },
];

// MB is decimal and MiB is binary, the gap is a common cause of upload bugs
export const SIZE_UNITS: { value: SizeUnit; label: string; bytes: number }[] = [
  { value: "B", label: "Bytes", bytes: 1 },
  { value: "KB", label: "KB", bytes: 1000 },
  { value: "MB", label: "MB", bytes: 1000 ** 2 },
  { value: "GB", label: "GB", bytes: 1000 ** 3 },
  { value: "KiB", label: "KiB", bytes: 1024 },
  { value: "MiB", label: "MiB", bytes: 1024 ** 2 },
  { value: "GiB", label: "GiB", bytes: 1024 ** 3 },
];

export const QUICK_SIZES: { label: string; size: number; unit: SizeUnit }[] = [
  { label: "1 MB", size: 1, unit: "MB" },
  { label: "5 MB", size: 5, unit: "MB" },
  { label: "10 MB", size: 10, unit: "MB" },
  { label: "25 MB", size: 25, unit: "MB" },
  { label: "50 MB", size: 50, unit: "MB" },
  { label: "100 MB", size: 100, unit: "MB" },
  { label: "500 MB", size: 500, unit: "MB" },
  { label: "1 GB", size: 1, unit: "GB" },
];

// one file, or one batch in total
export const MAX_BYTES = 1024 ** 3;
export const MAX_LIMIT_BYTES = 500 * 1024 ** 2;
export const MAX_FILES = 20;
export const MAX_PAGES = 500;

export const toBytes = (size: number, unit: SizeUnit) =>
  Math.round(size * SIZE_UNITS.find((u) => u.value === unit)!.bytes);

const encoder = new TextEncoder();
const ascii = (value: string) => encoder.encode(value);
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

const tooSmall = (bytes: number) =>
  `The smallest valid file of this type is ${bytes.toLocaleString("en-US")} bytes, so that is what was created.`;

/* ---------- filler content ---------- */

// divisible by 256 (GIF blocks) so chunk edges never split a block
const CHUNK = 4 * 1024 * 1024;

// bytes that a Blob or a file accepts, under both older and newer TypeScript
type Bytes = ReturnType<Uint8Array["slice"]>;

export const fillBytes = (length: number, fill: Fill): Bytes => {
  const bytes = new Uint8Array(length);
  if (fill === "random") {
    // getRandomValues accepts at most 65536 bytes per call
    for (let i = 0; i < length; i += 65536) {
      crypto.getRandomValues(bytes.subarray(i, i + 65536));
    }
  } else if (fill === "text") {
    const line = ascii("This is test content for upload and size checks.\n");
    for (let i = 0; i < length; i += line.length) {
      bytes.set(line.subarray(0, length - i), i);
    }
  }
  return bytes;
};

/* ---------- disk scratch space ---------- */

// Browsers can lose part of a very large in-memory Blob, so big content is streamed
// to the origin private file system and read back from disk.
const STREAM_FROM = 100 * 1024 ** 2;
const SCRATCH = "test-file-scratch-";
let scratchName = "";
let scratchFiles = 0;

// frees the files of the last run, and any left behind by tabs closed over a day ago
export const clearScratch = async () => {
  try {
    const root = await navigator.storage.getDirectory();
    const names = (root as unknown as { keys(): AsyncIterable<string> }).keys();
    for await (const name of names) {
      const stale =
        name.startsWith(SCRATCH) && Date.now() - Number(name.slice(SCRATCH.length)) > 86400000;
      if (name === scratchName || stale) await root.removeEntry(name, { recursive: true });
    }
  } catch {
    // no private file system, or a file is still open in another tab
  }
};

const openScratch = async () => {
  try {
    scratchName ||= `${SCRATCH}${Date.now()}`;
    const root = await navigator.storage.getDirectory();
    const folder = await root.getDirectoryHandle(scratchName, { create: true });
    const handle = await folder.getFileHandle(String(scratchFiles++), { create: true });
    return { handle, writable: await handle.createWritable() };
  } catch {
    return null;
  }
};

// gathers chunks on disk when the total is large, otherwise as Blobs in memory
const collector = async (total: number) => {
  const file = total >= STREAM_FROM ? await openScratch() : null;
  const parts: Blob[] = [];
  return {
    add: async (chunk: Bytes | string) => {
      if (file) await file.writable.write(chunk);
      else parts.push(new Blob([chunk]));
      await tick();
    },
    finish: async (): Promise<Blob[]> => {
      if (!file) return parts;
      await file.writable.close();
      return [await file.handle.getFile()];
    },
  };
};

// filler as a list of Blobs; `shape` can stamp a file structure onto each chunk
export const filler = async (
  length: number,
  fill: Fill,
  shape?: (chunk: Bytes) => void,
  chunkSize = CHUNK,
): Promise<Blob[]> => {
  const out = await collector(length);
  for (let at = 0; at < length; at += chunkSize) {
    const chunk = fillBytes(Math.min(chunkSize, length - at), fill);
    shape?.(chunk);
    await out.add(chunk);
  }
  return out.finish();
};

/* ---------- CRC and ZIP ---------- */

// slicing-by-8: eight lookup tables, so large files are checksummed eight bytes at a time
const CRC_TABLES = (() => {
  const tables = Array.from({ length: 8 }, () => new Uint32Array(256));
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    tables[0][n] = c >>> 0;
  }
  for (let t = 1; t < 8; t++) {
    for (let n = 0; n < 256; n++) {
      const c = tables[t - 1][n];
      tables[t][n] = (tables[0][c & 0xff] ^ (c >>> 8)) >>> 0;
    }
  }
  return tables;
})();

const crcOf = async (blob: Blob) => {
  const [t0, t1, t2, t3, t4, t5, t6, t7] = CRC_TABLES;
  let c = 0xffffffff;
  for (let at = 0; at < blob.size; at += CHUNK) {
    const b = new Uint8Array(await blob.slice(at, at + CHUNK).arrayBuffer());
    let i = 0;
    for (; i + 8 <= b.length; i += 8) {
      c ^= b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24);
      c =
        t7[c & 0xff] ^ t6[(c >>> 8) & 0xff] ^ t5[(c >>> 16) & 0xff] ^ t4[c >>> 24] ^
        t3[b[i + 4]] ^ t2[b[i + 5]] ^ t1[b[i + 6]] ^ t0[b[i + 7]];
    }
    for (; i < b.length; i++) c = t0[(c ^ b[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
};

// little-endian header made of [value, byte width] pairs
const record = (...fields: [number, 2 | 4][]) => {
  const bytes = new Uint8Array(fields.reduce((sum, [, width]) => sum + width, 0));
  const view = new DataView(bytes.buffer);
  let at = 0;
  for (const [value, width] of fields) {
    if (width === 2) view.setUint16(at, value, true);
    else view.setUint32(at, value, true);
    at += width;
  }
  return bytes;
};

type Entry = { name: string; data: Blob };

const zipSize = (entries: Entry[]) =>
  entries.reduce((sum, e) => sum + 76 + 2 * ascii(e.name).length + e.data.size, 22);

// entries are stored without compression, so the archive size is predictable
export const buildZip = async (entries: Entry[], comment = 0) => {
  const parts: BlobPart[] = [];
  const directory: BlobPart[] = [];
  let offset = 0;
  let directorySize = 0;

  for (const { name, data } of entries) {
    const bytes = ascii(name);
    const crc = await crcOf(data);
    // version, UTF-8 name flag, stored, fixed date 2026-01-01
    const shared: [number, 2 | 4][] = [
      [20, 2], [0x800, 2], [0, 2], [0, 2], [0x5c21, 2],
      [crc, 4], [data.size, 4], [data.size, 4], [bytes.length, 2], [0, 2],
    ];
    parts.push(record([0x04034b50, 4], ...shared), bytes, data);
    directory.push(
      record(
        [0x02014b50, 4], [20, 2], ...shared,
        [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4],
      ),
      bytes,
    );
    offset += 30 + bytes.length + data.size;
    directorySize += 46 + bytes.length;
  }

  const end = record(
    [0x06054b50, 4], [0, 2], [0, 2], [entries.length, 2], [entries.length, 2],
    [directorySize, 4], [offset, 4], [comment, 2],
  );
  return new Blob([...parts, ...directory, end, " ".repeat(comment)], {
    type: "application/zip",
  });
};

// a ZIP-based file of an exact size: one padding entry, and the archive comment
// takes up any gap too small to hold an entry
const paddedZip = async (
  entries: Entry[],
  padName: string,
  target: number,
  fill: Fill,
) => {
  const base = zipSize(entries);
  const withPad = zipSize([...entries, { name: padName, data: new Blob() }]);
  if (entries.length && target < withPad) {
    const comment = Math.max(0, target - base);
    return {
      blob: await buildZip(entries, comment),
      note: target < base ? tooSmall(base) : undefined,
    };
  }
  const data = new Blob(await filler(Math.max(0, target - withPad), fill));
  return {
    blob: await buildZip([...entries, { name: padName, data }]),
    note: target < withPad ? tooSmall(withPad) : undefined,
  };
};

/* ---------- Word and Excel ---------- */

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const PACKAGE = "http://schemas.openxmlformats.org/package/2006";
const RELATIONS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";

const part = (name: string, body: string): Entry => ({
  name,
  data: new Blob([XML + body]),
});

const contentTypes = (overrides: [string, string][]) =>
  part(
    "[Content_Types].xml",
    `<Types xmlns="${PACKAGE}/content-types">` +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Default Extension="bin" ContentType="application/octet-stream"/>' +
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

const docxParts = () => [
  contentTypes([["/word/document.xml", "wordprocessingml.document.main"]]),
  relationships("_rels/.rels", "officeDocument", "word/document.xml"),
  part(
    "word/document.xml",
    '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      "<w:body><w:p><w:r><w:t>Test document</w:t></w:r></w:p></w:body></w:document>",
  ),
];

const SHEET = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";

const xlsxParts = () => [
  contentTypes([
    ["/xl/workbook.xml", "spreadsheetml.sheet.main"],
    ["/xl/worksheets/sheet1.xml", "spreadsheetml.worksheet"],
  ]),
  relationships("_rels/.rels", "officeDocument", "xl/workbook.xml"),
  part(
    "xl/workbook.xml",
    `<workbook xmlns="${SHEET}" xmlns:r="${RELATIONS}"><sheets>` +
      '<sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>',
  ),
  relationships("xl/_rels/workbook.xml.rels", "worksheet", "worksheets/sheet1.xml"),
  part(
    "xl/worksheets/sheet1.xml",
    `<worksheet xmlns="${SHEET}"><sheetData><row r="1">` +
      '<c r="A1" t="inlineStr"><is><t>Test spreadsheet</t></is></c></row></sheetData></worksheet>',
  ),
];

/* ---------- PDF ---------- */

export const buildPdf = async (
  target: number,
  pages: number,
  paper: PaperSize,
  fill: Fill = "random",
) => {
  const [width, height] = paper === "a4" ? [595, 842] : [612, 792];
  const objects: string[] = [];
  const kids = Array.from({ length: pages }, (_, i) => `${4 + i * 2} 0 R`);
  objects.push("<< /Type /Catalog /Pages 2 0 R >>");
  objects.push(`<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${pages} >>`);
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

  for (let i = 0; i < pages; i++) {
    const content = `BT /F1 18 Tf 56 ${height - 72} Td (Test PDF - page ${i + 1} of ${pages}) Tj ET`;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] ` +
        `/Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`,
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

  const minimum = assemble(0, 0).size;
  // leave slack so spaces can absorb the changing digit counts
  const padding = Math.max(0, target - minimum - 100);
  const spaces = Math.max(0, target - assemble(padding, 0).size);
  const { open, close, tail } = assemble(padding, spaces);
  const parts: BlobPart[] = padding
    ? [head + open, ...(await filler(padding, fill)), close + tail]
    : [head + tail];

  return {
    blob: new Blob(parts, { type: "application/pdf" }),
    note: target < minimum ? tooSmall(minimum) : undefined,
  };
};

/* ---------- CSV and JSON ---------- */

const NAMES = ["Asha Rao", "John Smith", "Marie Dupont", "Lena Vogel"];

// writes whole rows, then stretches the last row so the size is exact
const buildRows = async (
  target: number,
  head: string,
  row: (id: number, notes: string) => string,
  separator: string,
  foot: string,
) => {
  const minimum = (head + row(1, "") + foot).length;
  if (target <= minimum) {
    return {
      parts: [head + row(1, "") + foot] as BlobPart[],
      note: target < minimum ? tooSmall(minimum) : undefined,
    };
  }

  const out = await collector(target);
  let buffer = head;
  let written = 0;
  let id = 1;
  for (;;) {
    const line = row(id, "ok") + separator;
    const lastRow = row(id + 1, "").length + foot.length;
    if (written + buffer.length + line.length + lastRow > target) break;
    buffer += line;
    id++;
    if (buffer.length >= 1024 * 1024) {
      await out.add(buffer);
      written += buffer.length;
      buffer = "";
    }
  }
  const notes = "x".repeat(target - written - buffer.length - row(id, "").length - foot.length);
  await out.add(buffer + row(id, notes) + foot);
  return { parts: (await out.finish()) as BlobPart[], note: undefined };
};

const buildCsv = (target: number) =>
  buildRows(
    target,
    "id,name,email,notes\n",
    (id, notes) => `${id},${NAMES[id % NAMES.length]},user${id}@example.com,${notes}`,
    "\n",
    "\n",
  );

const buildJson = (target: number) =>
  buildRows(
    target,
    "[\n",
    (id, notes) =>
      JSON.stringify({ id, name: NAMES[id % NAMES.length], email: `user${id}@example.com`, notes }),
    ",\n",
    "\n]\n",
  );

/* ---------- audio ---------- */

// RIFF files (WAV, WebP) may carry extra chunks that players and viewers skip
const riffPad = async (file: Blob, target: number, id: string, fill: Fill) => {
  const extra = target - file.size;
  if (extra <= 0) return file;
  if (extra < 8) return new Blob([file, new Uint8Array(extra)]);
  // chunks are word aligned, so an odd byte goes after the container
  const pad = extra % 2;
  const length = extra - 8 - pad;
  return new Blob([
    file.slice(0, 4),
    record([target - 8 - pad, 4]),
    file.slice(8),
    id,
    record([length, 4]),
    ...(await filler(length, fill)),
    new Uint8Array(pad),
  ]);
};

// one second of a quiet 440 Hz tone, 8-bit mono
const buildWav = async (target: number, fill: Fill) => {
  const rate = 8000;
  const samples = Math.min(rate, Math.max(0, target - 44));
  const tone = Uint8Array.from(
    { length: samples },
    (_, i) => 128 + Math.round(30 * Math.sin((2 * Math.PI * 440 * i) / rate)),
  );
  const wav = new Blob([
    "RIFF", record([36 + samples, 4]), "WAVEfmt ",
    record([16, 4], [1, 2], [1, 2], [rate, 4], [rate, 4], [1, 2], [8, 2]),
    "data", record([samples, 4]), tone,
  ]);
  return {
    blob: await riffPad(wav, target, "JUNK", fill),
    note: target < 44 ? tooSmall(44) : undefined,
  };
};

// silent MPEG-1 Layer III frames (128 kbps, 44.1 kHz). With empty side info a
// decoder ignores the rest of each frame, so it can hold any filler.
const MP3_FRAME = 417;

const buildMp3 = async (target: number, fill: Fill) => {
  let frames = Math.max(1, Math.floor(target / MP3_FRAME));
  let rest = Math.max(0, target - frames * MP3_FRAME);
  // the leftover goes in an ID3 tag, which needs at least 10 bytes
  if (rest > 0 && rest < 10 && frames > 1) {
    frames--;
    rest += MP3_FRAME;
  }
  const tag = new Uint8Array(rest >= 10 ? rest : 0);
  if (tag.length) {
    const size = tag.length - 10;
    tag.set([0x49, 0x44, 0x33, 4, 0, 0, 0, 0, size >> 7, size & 0x7f]);
  }
  const audio = await filler(
    frames * MP3_FRAME,
    fill,
    (chunk) => {
      for (let at = 0; at < chunk.length; at += MP3_FRAME) {
        chunk.set([0xff, 0xfb, 0x90, 0x64], at);
        chunk.fill(0, at + 4, at + 36);
      }
    },
    MP3_FRAME * 10000,
  );
  const blob = new Blob([tag, ...audio, new Uint8Array(rest < 10 ? rest : 0)]);
  return {
    blob,
    note: target < MP3_FRAME ? tooSmall(MP3_FRAME) : undefined,
  };
};

/* ---------- images ---------- */

const drawFrame = (
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  title: string,
  progress = 0,
) => {
  context.fillStyle = "#101614";
  context.fillRect(0, 0, width, height);
  context.fillStyle = "#00da92";
  context.fillRect(0, height * 0.9, width * progress, height * 0.04);
  context.fillStyle = "#ffffff";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.font = `bold ${Math.round(width / 16)}px sans-serif`;
  context.fillText(title, width / 2, height / 2);
};

const testCard = (width: number, height: number) => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  drawFrame(context, width, height, `${width} x ${height}`);
  return { canvas, context };
};

const canvasImage = async (mime: string) => {
  const { canvas } = testCard(800, 600);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, mime, 0.9),
  );
  // browsers that cannot encode a type silently return PNG instead
  if (!blob || blob.type !== mime) {
    throw new Error(`This browser cannot create ${mime} images. Try Chrome or Edge.`);
  }
  return blob;
};

const pngChunk = async (type: string, data: BlobPart[]) => {
  const body = new Blob([type, ...data]);
  const number = (value: number) => {
    const bytes = new Uint8Array(4);
    new DataView(bytes.buffer).setUint32(0, value);
    return bytes;
  };
  return new Blob([number(body.size - 4), body, number(await crcOf(body))]);
};

// a private ancillary chunk before IEND, which decoders skip
const padPng = async (png: Blob, target: number, fill: Fill) => {
  const extra = target - png.size;
  if (extra <= 0) return png;
  // too small for a chunk header: trailing bytes are ignored by decoders
  if (extra < 12) return new Blob([png, new Uint8Array(extra)]);
  return new Blob([
    png.slice(0, -12),
    await pngChunk("paDd", await filler(extra - 12, fill)),
    png.slice(-12),
  ]);
};

// comment segments after the start marker, each holds up to 65533 bytes
const padJpeg = async (jpeg: Blob, target: number, fill: Fill) => {
  let extra = target - jpeg.size;
  if (extra <= 0) return jpeg;
  if (extra < 4) return new Blob([jpeg, new Uint8Array(extra)]);

  const parts: Blob[] = [];
  let batch: Bytes[] = [];
  while (extra > 0) {
    let take = Math.min(extra, 65537);
    if (extra - take > 0 && extra - take < 4) take -= 4;
    const segment = fillBytes(take, fill);
    segment.set([0xff, 0xfe, (take - 2) >> 8, (take - 2) & 0xff]);
    batch.push(segment);
    extra -= take;
    if (batch.length === 64 || extra === 0) {
      parts.push(new Blob(batch));
      batch = [];
      await tick();
    }
  }
  return new Blob([jpeg.slice(0, 2), ...parts, jpeg.slice(2)]);
};

// two-colour GIF. A clear code every two pixels keeps every code 3 bits wide.
const baseGif = () => {
  const width = 400;
  const height = 300;
  const pixels = testCard(width, height).context.getImageData(0, 0, width, height).data;
  const codes: number[] = [];
  for (let i = 0; i < width * height; i++) {
    if (i % 2 === 0) codes.push(4);
    codes.push(pixels[i * 4] > 128 ? 1 : 0);
  }
  codes.push(5);

  const data: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const code of codes) {
    buffer |= code << bits;
    bits += 3;
    while (bits >= 8) {
      data.push(buffer & 0xff);
      buffer >>= 8;
      bits -= 8;
    }
  }
  if (bits) data.push(buffer);

  const blocks: number[] = [];
  for (let at = 0; at < data.length; at += 255) {
    const block = data.slice(at, at + 255);
    blocks.push(block.length, ...block);
  }
  return new Blob([
    "GIF89a",
    record([width, 2], [height, 2]),
    new Uint8Array([0x80, 0, 0, 16, 22, 20, 255, 255, 255]),
    new Uint8Array([0x2c, 0, 0, 0, 0]),
    record([width, 2], [height, 2]),
    new Uint8Array([0, 2, ...blocks, 0, 0x3b]),
  ]);
};

// comment extension before the trailer, split into blocks of up to 255 bytes
const padGif = async (gif: Blob, target: number, fill: Fill) => {
  const extra = target - gif.size;
  if (extra <= 0) return gif;
  if (extra < 5) return new Blob([gif, new Uint8Array(extra)]);
  let length = extra - 3; // introducer, label and terminator
  // a block needs a length and data, so a single left-over byte goes after the file
  const spare = length % 256 === 1 ? 1 : 0;
  length -= spare;
  const data = await filler(length, fill, (chunk) => {
    for (let at = 0; at < chunk.length; at += 256) {
      chunk[at] = Math.min(256, chunk.length - at) - 1;
    }
  });
  return new Blob([
    gif.slice(0, -1),
    new Uint8Array([0x21, 0xfe]),
    ...data,
    new Uint8Array([0, 0x3b]),
    new Uint8Array(spare),
  ]);
};

// huge dimensions in a tiny file, to check that uploads limit pixel count
const buildHugePng = async (side = 20000) => {
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, side);
  view.setUint32(4, side);
  header.set([1, 0, 0, 0, 0], 8); // 1-bit grayscale

  const row = new Uint8Array(1 + Math.ceil(side / 8));
  let sent = 0;
  const rows = new ReadableStream<BufferSource>({
    pull(controller) {
      if (sent++ < side) controller.enqueue(row);
      else controller.close();
    },
  });
  const data = await new Response(
    rows.pipeThrough(new CompressionStream("deflate")),
  ).arrayBuffer();

  return new Blob(
    [
      new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
      await pngChunk("IHDR", [header]),
      await pngChunk("IDAT", [data]),
      await pngChunk("IEND", []),
    ],
    { type: "image/png" },
  );
};

/* ---------- video ---------- */

// records a two second clip from a canvas, once per page
let clip: Promise<Blob> | null = null;

const recordClip = (): Promise<Blob> => {
  const type =
    typeof MediaRecorder === "undefined"
      ? undefined
      : ["video/mp4;codecs=avc1", "video/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
  const { canvas, context } = testCard(640, 360);
  if (!type || !canvas.captureStream) {
    return Promise.reject(new Error("This browser cannot create MP4 video. Try Chrome or Edge."));
  }

  return new Promise((resolve, reject) => {
    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: 250000 });
    const chunks: Blob[] = [];
    const started = performance.now();
    const timer = setInterval(() => {
      const elapsed = (performance.now() - started) / 1000;
      drawFrame(context, 640, 360, "Test video", Math.min(1, elapsed / 2));
    }, 1000 / 30);
    const stop = () => {
      clearInterval(timer);
      stream.getTracks().forEach((track) => track.stop());
    };
    recorder.ondataavailable = (e) => chunks.push(e.data);
    recorder.onerror = () => {
      stop();
      reject(new Error("Video recording failed."));
    };
    recorder.onstop = () => {
      stop();
      resolve(new Blob(chunks, { type: "video/mp4" }));
    };
    recorder.start();
    setTimeout(() => recorder.stop(), 2000);
  });
};

const baseClip = async () => {
  clip ??= recordClip().then(async (first) => {
    // the first recording on a fresh page can contain a header and no frames
    const video = first.size < 1000 ? await recordClip() : first;
    if (video.size < 1000) throw new Error("The recording was empty. Try again.");
    return video;
  });
  return clip.catch((error) => {
    clip = null;
    throw error;
  });
};

// a trailing "free" box, which players skip
export const padMp4 = async (video: Blob, target: number, fill: Fill) => {
  const extra = target - video.size;
  if (extra <= 0) return video;
  if (extra < 8) return new Blob([video, new Uint8Array(extra)]);
  const size = new Uint8Array(4);
  new DataView(size.buffer).setUint32(0, extra);
  return new Blob([video, size, "free", ...(await filler(extra - 8, fill))]);
};

/* ---------- entry points ---------- */

export interface Options {
  type: FileType;
  bytes: number;
  fill: Fill;
  pages: number;
  paper: PaperSize;
}

// the file content only; naming is left to the caller
export const buildFile = async (o: Options): Promise<{ blob: Blob; note?: string }> => {
  const mime = FILE_TYPES.find((t) => t.value === o.type)!.mime;
  const typed = (blob: Blob, note?: string) => ({
    blob: blob.slice(0, blob.size, mime),
    note: note ?? (blob.size > o.bytes ? tooSmall(blob.size) : undefined),
  });

  switch (o.type) {
    case "pdf": {
      const { blob, note } = await buildPdf(o.bytes, o.pages, o.paper, o.fill);
      return typed(blob, note);
    }
    case "docx": {
      const { blob, note } = await paddedZip(docxParts(), "word/media/padding.bin", o.bytes, o.fill);
      return typed(blob, note);
    }
    case "xlsx": {
      const { blob, note } = await paddedZip(xlsxParts(), "xl/media/padding.bin", o.bytes, o.fill);
      return typed(blob, note);
    }
    case "zip": {
      const { blob, note } = await paddedZip([], "test-data.bin", o.bytes, o.fill);
      return typed(blob, note);
    }
    case "csv":
    case "json": {
      const { parts, note } = await (o.type === "csv" ? buildCsv : buildJson)(o.bytes);
      return typed(new Blob(parts), note);
    }
    case "png":
      return typed(await padPng(await canvasImage(mime), o.bytes, o.fill));
    case "jpg":
      return typed(await padJpeg(await canvasImage(mime), o.bytes, o.fill));
    case "webp":
      return typed(await riffPad(await canvasImage(mime), o.bytes, "PADD", o.fill));
    case "gif":
      return typed(await padGif(baseGif(), o.bytes, o.fill));
    case "mp3": {
      const { blob, note } = await buildMp3(o.bytes, o.fill);
      return typed(blob, note);
    }
    case "wav": {
      const { blob, note } = await buildWav(o.bytes, o.fill);
      return typed(blob, note);
    }
    case "mp4":
      return typed(await padMp4(await baseClip(), o.bytes, o.fill));
    default:
      return typed(new Blob(await filler(o.bytes, o.fill)));
  }
};

export const cleanName = (value: string) => value.trim().replace(/[\\/:*?"<>|]/g, "-");

/* ---------- broken and tricky files ---------- */

export const EDGE_CASES = [
  { value: "empty", label: "Empty (0 bytes)" },
  { value: "wrong-extension", label: "Wrong extension (PNG named .pdf)" },
  { value: "truncated", label: "Corrupt/truncated" },
  { value: "double-extension", label: "Double extension (.pdf.exe)" },
  { value: "long-name", label: "255-character name" },
  { value: "special-characters", label: "Special characters in name" },
  { value: "huge-pixels", label: "Huge image dimensions" },
] as const;

export type EdgeCase = (typeof EDGE_CASES)[number]["value"];

export const buildEdgeCase = async (kind: EdgeCase): Promise<GeneratedFile> => {
  const pdf = async () => (await buildPdf(0, 1, "a4")).blob;

  switch (kind) {
    case "empty":
      return { blob: new Blob([]), name: "empty.txt" };
    case "wrong-extension":
      return { blob: await canvasImage("image/png"), name: "actually-a-png.pdf" };
    case "truncated": {
      const whole = await pdf();
      return {
        blob: whole.slice(0, Math.floor(whole.size / 2), whole.type),
        name: "truncated.pdf",
      };
    }
    case "double-extension":
      return {
        blob: await pdf(),
        name: "report.pdf.exe",
        note: "The content is a plain PDF, not a program. Your browser may still warn about the name.",
      };
    case "long-name":
      return {
        blob: await pdf(),
        name: `${"a".repeat(251)}.pdf`,
        note: "Some browsers and operating systems shorten very long names when saving.",
      };
    case "special-characters":
      return { blob: await pdf(), name: "résumé (final) #1 & 'copy' 测试 📄.pdf" };
    case "huge-pixels":
      return {
        blob: await buildHugePng(),
        name: "huge-20000x20000.png",
        note: "Opening this can freeze an image viewer. Only upload it to systems you are allowed to test.",
      };
  }
};
