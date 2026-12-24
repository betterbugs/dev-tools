// Builds test files of an exact byte size entirely in the browser.

export type FileKind =
  | "pdf"
  | "image"
  | "csv"
  | "json"
  | "text"
  | "audio"
  | "video"
  | "any"
  | "edge";

export type SizeUnit = "B" | "KB" | "MB" | "KiB" | "MiB";
export type ImageFormat = "png" | "jpg";
export type PaperSize = "a4" | "letter";
export type Fill = "random" | "zeros" | "text";

export interface GeneratedFile {
  blob: Blob;
  name: string;
  note?: string;
}

export const FILE_KINDS: { value: FileKind; label: string }[] = [
  { value: "pdf", label: "PDF" },
  { value: "image", label: "Image (PNG / JPG)" },
  { value: "csv", label: "CSV" },
  { value: "json", label: "JSON" },
  { value: "text", label: "Text" },
  { value: "audio", label: "Audio (WAV)" },
  { value: "video", label: "Video (WebM)" },
  { value: "any", label: "Any file type" },
  { value: "edge", label: "Broken / tricky files" },
];

// MB is decimal and MiB is binary, the gap is a common cause of upload bugs
export const SIZE_UNITS: { value: SizeUnit; bytes: number }[] = [
  { value: "B", bytes: 1 },
  { value: "KB", bytes: 1000 },
  { value: "MB", bytes: 1000 * 1000 },
  { value: "KiB", bytes: 1024 },
  { value: "MiB", bytes: 1024 * 1024 },
];

export const SIZE_PRESETS: { label: string; size: number; unit: SizeUnit }[] = [
  { label: "100 KB", size: 100, unit: "KB" },
  { label: "1 MB", size: 1, unit: "MB" },
  { label: "5 MB", size: 5, unit: "MB" },
  { label: "10 MB", size: 10, unit: "MB" },
  { label: "25 MB", size: 25, unit: "MB" },
  { label: "100 MB", size: 100, unit: "MB" },
];

// the browser holds the whole file in memory, so each kind has a ceiling
export const MAX_BYTES: Record<FileKind, number> = {
  pdf: 500e6,
  image: 100e6,
  csv: 200e6,
  json: 200e6,
  text: 200e6,
  audio: 500e6,
  video: 0,
  any: 500e6,
  edge: 0,
};

export const MAX_PAGES = 500;
export const MAX_VIDEO_SECONDS = 30;

export const VIDEO_SIZES = [
  { value: "640x360", label: "360p (640 x 360)" },
  { value: "1280x720", label: "720p (1280 x 720)" },
  { value: "1920x1080", label: "1080p (1920 x 1080)" },
];

export const toBytes = (size: number, unit: SizeUnit) =>
  Math.round(size * SIZE_UNITS.find((u) => u.value === unit)!.bytes);

const encoder = new TextEncoder();
const ascii = (value: string) => encoder.encode(value);

const TOO_SMALL = (bytes: number) =>
  `The smallest valid file with these settings is ${bytes.toLocaleString(
    "en-US",
  )} bytes, so that is what was created.`;

/* ---------- filler content ---------- */

export const fillBytes = (
  length: number,
  fill: Fill,
): Uint8Array<ArrayBuffer> => {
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

/* ---------- PDF ---------- */

export const buildPdf = (
  target: number,
  pages: number,
  paper: PaperSize,
): { parts: Uint8Array<ArrayBuffer>[]; size: number; note?: string } => {
  const [width, height] = paper === "a4" ? [595, 842] : [612, 792];
  const objects: string[] = [];
  const kids = Array.from({ length: pages }, (_, i) => `${4 + i * 2} 0 R`);
  objects.push("<< /Type /Catalog /Pages 2 0 R >>");
  objects.push(`<< /Type /Pages /Kids [${kids.join(" ")}] /Count ${pages} >>`);
  objects.push("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

  for (let i = 0; i < pages; i++) {
    const content = `BT /F1 18 Tf 56 ${height - 72} Td (Test PDF - page ${
      i + 1
    } of ${pages}) Tj ET`;
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] ` +
        `/Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`,
    );
    objects.push(
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    );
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
  const { open, close, tail, size } = assemble(padding, spaces);

  const parts = padding
    ? [ascii(head + open), fillBytes(padding, "random"), ascii(close + tail)]
    : [ascii(head + tail)];

  return {
    parts,
    size,
    note: target < minimum ? TOO_SMALL(minimum) : undefined,
  };
};

/* ---------- CSV, JSON and text ---------- */

const NAMES = ["Asha Rao", "John Smith", "Marie Dupont", "Lena Vogel"];

// writes whole rows, then stretches the last row so the size is exact
const buildRows = (
  target: number,
  head: string,
  row: (id: number, notes: string) => string,
  separator: string,
  foot: string,
) => {
  const minimum = (head + row(1, "") + foot).length;
  if (target <= minimum) {
    return {
      bytes: ascii(head + row(1, "") + foot),
      note: target < minimum ? TOO_SMALL(minimum) : undefined,
    };
  }

  const bytes = new Uint8Array(target);
  let at = encoder.encodeInto(head, bytes).written;
  let id = 1;
  for (;;) {
    const line = row(id, "ok") + separator;
    const lastRow = row(id + 1, "").length + foot.length;
    if (at + line.length + lastRow > target) break;
    at += encoder.encodeInto(line, bytes.subarray(at)).written;
    id++;
  }
  const notes = "x".repeat(target - at - row(id, "").length - foot.length);
  encoder.encodeInto(row(id, notes) + foot, bytes.subarray(at));
  return { bytes, note: undefined };
};

export const buildCsv = (target: number) =>
  buildRows(
    target,
    "id,name,email,notes\n",
    (id, notes) =>
      `${id},${NAMES[id % NAMES.length]},user${id}@example.com,${notes}`,
    "\n",
    "\n",
  );

export const buildJson = (target: number) =>
  buildRows(
    target,
    "[\n",
    (id, notes) =>
      JSON.stringify({
        id,
        name: NAMES[id % NAMES.length],
        email: `user${id}@example.com`,
        notes,
      }),
    ",\n",
    "\n]\n",
  );

/* ---------- audio ---------- */

// 8-bit mono PCM, so any byte count of 44 or more is reachable
export const buildWav = (target: number) => {
  const size = Math.max(44, target);
  const rate = 8000;
  const bytes = new Uint8Array(size);
  const view = new DataView(bytes.buffer);
  const tag = (at: number, value: string) => bytes.set(ascii(value), at);

  tag(0, "RIFF");
  view.setUint32(4, size - 8, true);
  tag(8, "WAVE");
  tag(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, rate, true);
  view.setUint32(28, rate, true); // bytes per second
  view.setUint16(32, 1, true); // block align
  view.setUint16(34, 8, true); // bits per sample
  tag(36, "data");
  view.setUint32(40, size - 44, true);

  // one second of a quiet 440 Hz tone, repeated
  const tone = new Uint8Array(rate);
  for (let i = 0; i < rate; i++) {
    tone[i] = 128 + Math.round(30 * Math.sin((2 * Math.PI * 440 * i) / rate));
  }
  for (let at = 44; at < size; at += rate) {
    bytes.set(tone.subarray(0, size - at), at);
  }

  return { bytes, note: target < 44 ? TOO_SMALL(44) : undefined };
};

/* ---------- images ---------- */

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

const crc32 = (bytes: Uint8Array) => {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
};

const pngChunk = (type: string, data: Uint8Array) => {
  const chunk = new Uint8Array(data.length + 12);
  const view = new DataView(chunk.buffer);
  view.setUint32(0, data.length);
  chunk.set(ascii(type), 4);
  chunk.set(data, 8);
  view.setUint32(data.length + 8, crc32(chunk.subarray(4, data.length + 8)));
  return chunk;
};

// a private ancillary chunk before IEND, which decoders skip
export const padPng = async (png: Blob, target: number): Promise<Blob> => {
  const extra = target - png.size;
  if (extra <= 0) return png;
  // too small for a chunk header: trailing bytes are ignored by decoders
  if (extra < 12) return new Blob([png, new Uint8Array(extra)]);
  return new Blob([
    png.slice(0, -12),
    pngChunk("paDd", fillBytes(extra - 12, "random")),
    png.slice(-12),
  ]);
};

// comment segments after the start marker, each holds up to 65533 bytes
export const padJpeg = async (jpeg: Blob, target: number): Promise<Blob> => {
  let extra = target - jpeg.size;
  if (extra <= 0) return jpeg;
  if (extra < 4) return new Blob([jpeg, new Uint8Array(extra)]);

  const segments: Uint8Array<ArrayBuffer>[] = [];
  while (extra > 0) {
    let take = Math.min(extra, 65537);
    if (extra - take > 0 && extra - take < 4) take -= 4;
    const segment = new Uint8Array(take);
    segment.set(fillBytes(take - 4, "text"), 4);
    segment.set([0xff, 0xfe, (take - 2) >> 8, (take - 2) & 0xff]);
    segments.push(segment);
    extra -= take;
  }
  return new Blob([jpeg.slice(0, 2), ...segments, jpeg.slice(2)]);
};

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
  context.font = `bold ${Math.max(10, Math.round(width / 16))}px sans-serif`;
  context.fillText(title, width / 2, height / 2);
};

const buildImage = async (
  format: ImageFormat,
  width: number,
  height: number,
): Promise<Blob> => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;
  drawFrame(context, width, height, `${width} x ${height}`);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, format === "png" ? "image/png" : "image/jpeg", 0.9),
  );
  if (!blob) throw new Error("This browser could not create the image.");
  return blob;
};

// huge dimensions in a tiny file, to check that uploads limit pixel count
export const buildHugePng = async (side = 20000): Promise<Blob> => {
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
      pngChunk("IHDR", header),
      pngChunk("IDAT", new Uint8Array(data)),
      pngChunk("IEND", new Uint8Array(0)),
    ],
    { type: "image/png" },
  );
};

/* ---------- video ---------- */

// records a canvas in real time, so the length is close but not exact
const record = (
  width: number,
  height: number,
  seconds: number,
): Promise<{ blob: Blob; extension: string }> => {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d")!;

  const type =
    typeof MediaRecorder === "undefined"
      ? undefined
      : // MP4 is the fallback for browsers that cannot record WebM
        ["video/webm;codecs=vp8", "video/webm", "video/mp4"].find((t) =>
          MediaRecorder.isTypeSupported(t),
        );
  if (!type || !canvas.captureStream) {
    return Promise.reject(new Error("This browser cannot record video."));
  }

  return new Promise((resolve, reject) => {
    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, { mimeType: type });
    const chunks: Blob[] = [];
    const started = performance.now();
    const draw = () => {
      const elapsed = (performance.now() - started) / 1000;
      drawFrame(
        context,
        width,
        height,
        `${Math.min(seconds, elapsed).toFixed(1)}s`,
        Math.min(1, elapsed / seconds),
      );
    };
    draw();
    const timer = setInterval(draw, 1000 / 30);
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
      const container = type.split(";")[0];
      const blob = new Blob(chunks, { type: container });
      resolve({ blob, extension: container.split("/")[1] });
    };
    recorder.start();
    setTimeout(() => recorder.stop(), seconds * 1000);
  });
};

// the first recording on a freshly loaded page can contain a header and no
// frames, so record once more when that happens
export const recordVideo = async (
  width: number,
  height: number,
  seconds: number,
) => {
  let video = await record(width, height, seconds);
  if (video.blob.size < 1000) video = await record(width, height, seconds);
  if (video.blob.size < 1000) {
    throw new Error("The recording was empty. Try again.");
  }
  return video;
};

/* ---------- broken and tricky files ---------- */

export const EDGE_CASES = [
  { value: "empty", label: "Empty file (0 bytes)" },
  { value: "png-as-pdf", label: "Image renamed to .pdf" },
  { value: "pdf-as-jpg", label: "PDF renamed to .jpg" },
  { value: "truncated", label: "File cut off halfway" },
  { value: "no-extension", label: "Name with no extension" },
  { value: "uppercase", label: "Upper-case extension" },
  { value: "emoji", label: "Name with emoji" },
  { value: "long-name", label: "255-character name" },
  { value: "double-extension", label: "Double extension (.pdf.exe)" },
  { value: "huge-pixels", label: "Huge image (20000 x 20000 pixels)" },
] as const;

export type EdgeCase = (typeof EDGE_CASES)[number]["value"];

export const buildEdgeCase = async (kind: EdgeCase): Promise<GeneratedFile> => {
  const pdf = () =>
    new Blob(buildPdf(0, 1, "a4").parts, { type: "application/pdf" });

  switch (kind) {
    case "empty":
      return { blob: new Blob([]), name: "empty.txt" };
    case "png-as-pdf":
      return {
        blob: await buildImage("png", 400, 300),
        name: "actually-a-png.pdf",
      };
    case "pdf-as-jpg":
      return { blob: pdf(), name: "actually-a-pdf.jpg" };
    case "truncated": {
      const whole = pdf();
      return {
        blob: whole.slice(0, Math.floor(whole.size / 2)),
        name: "truncated.pdf",
      };
    }
    case "no-extension":
      return { blob: pdf(), name: "document" };
    case "uppercase":
      return { blob: await buildImage("jpg", 400, 300), name: "PHOTO.JPG" };
    case "emoji":
      return { blob: pdf(), name: "report-📄🚀.pdf" };
    case "long-name":
      return {
        blob: pdf(),
        name: `${"a".repeat(251)}.pdf`,
        note: "Some browsers and operating systems shorten very long names when saving.",
      };
    case "double-extension":
      return {
        blob: pdf(),
        name: "report.pdf.exe",
        note: "The content is a plain PDF, not a program. Your browser may still warn about the name.",
      };
    case "huge-pixels":
      return {
        blob: await buildHugePng(),
        name: "huge-20000x20000.png",
        note: "Opening this can freeze an image viewer. Only upload it to systems you are allowed to test.",
      };
  }
};

/* ---------- entry point ---------- */

export interface Options {
  kind: FileKind;
  bytes: number;
  pages: number;
  paper: PaperSize;
  imageFormat: ImageFormat;
  width: number;
  height: number;
  videoSize: string;
  seconds: number;
  extension: string;
  fill: Fill;
  edgeCase: EdgeCase;
  fileName: string;
}

const cleanName = (value: string) => value.trim().replace(/[\\/:*?"<>|]/g, "-");

export const generateFile = async (o: Options): Promise<GeneratedFile> => {
  if (o.kind === "edge") return buildEdgeCase(o.edgeCase);

  const named = (extension: string) =>
    `${cleanName(o.fileName) || `test-${o.kind}`}${
      extension ? `.${extension}` : ""
    }`;
  const make = (
    parts: BlobPart[],
    type: string,
    extension: string,
    note?: string,
  ): GeneratedFile => ({
    blob: new Blob(parts, { type }),
    name: named(extension),
    note,
  });

  switch (o.kind) {
    case "pdf": {
      const { parts, note } = buildPdf(o.bytes, o.pages, o.paper);
      return make(parts, "application/pdf", "pdf", note);
    }
    case "image": {
      const image = await buildImage(o.imageFormat, o.width, o.height);
      const pad = o.imageFormat === "png" ? padPng : padJpeg;
      return make(
        [await pad(image, o.bytes)],
        image.type,
        o.imageFormat,
        o.bytes < image.size ? TOO_SMALL(image.size) : undefined,
      );
    }
    case "csv": {
      const { bytes, note } = buildCsv(o.bytes);
      return make([bytes], "text/csv", "csv", note);
    }
    case "json": {
      const { bytes, note } = buildJson(o.bytes);
      return make([bytes], "application/json", "json", note);
    }
    case "text":
      return make([fillBytes(o.bytes, "text")], "text/plain", "txt");
    case "audio": {
      const { bytes, note } = buildWav(o.bytes);
      return make([bytes], "audio/wav", "wav", note);
    }
    case "video": {
      const [width, height] = o.videoSize.split("x").map(Number);
      const { blob, extension } = await recordVideo(width, height, o.seconds);
      return make([blob], blob.type, extension);
    }
    default: {
      const extension = o.extension.replace(/[^a-z0-9]/gi, "");
      return make(
        [fillBytes(o.bytes, o.fill)],
        "application/octet-stream",
        extension,
      );
    }
  }
};
