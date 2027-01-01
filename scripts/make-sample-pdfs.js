// Creates the hosted edge-case files for the Dummy PDF File tool.
//
// Usage: node scripts/make-sample-pdfs.js
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const outDir = path.join(__dirname, '..', 'public', 'sample-pdfs');
const manifest = path.join(__dirname, '..', 'app', 'libs', 'samplePdfFiles.json');
const PASSWORD = 'betterbugs';

const md5 = (...parts) => crypto.createHash('md5').update(Buffer.concat(parts)).digest();

/* ---------- a very small PDF writer ---------- */

// objects are numbered from 1; each is { dict, data? }
const write = (objects, { trailer = '', encrypt } = {}) => {
  const id = md5(Buffer.from(JSON.stringify(objects.map((o) => o.dict))));
  const parts = [Buffer.from('%PDF-1.7\n%\xe2\xe3\xcf\xd3\n', 'latin1')];
  let length = parts[0].length;
  const offsets = [];
  const add = (buffer) => {
    parts.push(buffer);
    length += buffer.length;
  };

  const all = [...objects];
  const security = encrypt && encrypt(id);
  if (security) all.push({ dict: security.dictionary });

  all.forEach(({ dict, data }, index) => {
    const number = index + 1;
    offsets.push(length);
    if (data === undefined) {
      add(Buffer.from(`${number} 0 obj\n${dict}\nendobj\n`, 'latin1'));
      return;
    }
    const body = security ? security.stream(number, Buffer.from(data)) : Buffer.from(data);
    add(Buffer.from(`${number} 0 obj\n${dict.replace('>>', `/Length ${body.length} >>`)}\nstream\n`, 'latin1'));
    add(body);
    add(Buffer.from('\nendstream\nendobj\n'));
  });

  const xrefAt = length;
  const hex = id.toString('hex');
  add(
    Buffer.from(
      `xref\n0 ${all.length + 1}\n0000000000 65535 f \n` +
        offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('') +
        `trailer\n<< /Size ${all.length + 1} /Root 1 0 R /ID [<${hex}> <${hex}>]${trailer}` +
        `${security ? ` /Encrypt ${all.length} 0 R` : ''} >>\nstartxref\n${xrefAt}\n%%EOF\n`
    )
  );
  return Buffer.concat(parts);
};

const FONT = '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>';
const text = (value, x, y, size) => `BT /F1 ${size} Tf ${x} ${y} Td (${value}) Tj ET\n`;

// pages: [{ width, height, content }]
const document = (pages, options) => {
  const objects = [
    { dict: '<< /Type /Catalog /Pages 2 0 R >>' },
    { dict: `<< /Type /Pages /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] /Count ${pages.length} >>` },
    { dict: FONT },
  ];
  pages.forEach(({ width, height, content }, i) => {
    objects.push({
      dict: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${width} ${height}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + i * 2} 0 R >>`,
    });
    objects.push({ dict: '<< >>', data: content });
  });
  return write(objects, options);
};

const a4 = (content) => ({ width: 595, height: 842, content });

/* ---------- password protection (AES-128, standard security handler) ---------- */

const PADDING = Buffer.from(
  '28bf4e5e4e758a4164004e56fffa01082e2e00b6d0683e802f0ca9fe6453697a',
  'hex'
);

const rc4 = (key, data) => {
  const s = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 0, j = 0; i < 256; i++) {
    j = (j + s[i] + key[i % key.length]) % 256;
    [s[i], s[j]] = [s[j], s[i]];
  }
  let i = 0;
  let j = 0;
  return Buffer.from(
    data.map((byte) => {
      i = (i + 1) % 256;
      j = (j + s[i]) % 256;
      [s[i], s[j]] = [s[j], s[i]];
      return byte ^ s[(s[i] + s[j]) % 256];
    })
  );
};

const rounds = (key, data) => {
  let out = data;
  for (let round = 0; round < 20; round++) out = rc4(Buffer.from(key.map((b) => b ^ round)), out);
  return out;
};

const strengthen = (hash) => {
  let out = hash;
  for (let i = 0; i < 50; i++) out = md5(out.subarray(0, 16));
  return out.subarray(0, 16);
};

const protect = (password) => (id) => {
  const padded = Buffer.concat([Buffer.from(password, 'latin1'), PADDING]).subarray(0, 32);
  const owner = rounds(strengthen(md5(padded)), padded);
  const permissions = Buffer.alloc(4);
  permissions.writeInt32LE(-4);
  const fileKey = strengthen(md5(padded, owner, permissions, id));
  const user = Buffer.concat([rounds(fileKey, md5(PADDING, id)), Buffer.alloc(16)]);

  return {
    dictionary:
      '<< /Filter /Standard /V 4 /R 4 /Length 128 ' +
      '/CF << /StdCF << /CFM /AESV2 /AuthEvent /DocOpen /Length 16 >> >> /StmF /StdCF /StrF /StdCF ' +
      `/O <${owner.toString('hex')}> /U <${user.toString('hex')}> /P -4 >>`,
    stream: (number, data) => {
      const suffix = Buffer.from([number & 255, (number >> 8) & 255, (number >> 16) & 255, 0, 0]);
      const key = md5(fileKey, suffix, Buffer.from('sAlT')).subarray(0, 16);
      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipheriv('aes-128-cbc', key, iv);
      return Buffer.concat([iv, cipher.update(data), cipher.final()]);
    },
  };
};

/* ---------- fillable form ---------- */

const form = () => {
  const fields = [
    ['full_name', 'Full name', 700],
    ['email', 'Email', 650],
    ['comments', 'Comments', 600],
  ];
  const content =
    text('Fillable form sample', 56, 770, 20) +
    fields.map(([, label, y]) => text(label, 56, y + 6, 12)).join('') +
    text('I agree to the test terms', 80, 553, 12);
  const widget = '/Type /Annot /Subtype /Widget /F 4 /P 4 0 R';
  const refs = '6 0 R 7 0 R 8 0 R 9 0 R';
  const tick = '<< /Type /XObject /Subtype /Form /BBox [0 0 16 16] >>';

  return write([
    { dict: `<< /Type /Catalog /Pages 2 0 R /AcroForm << /Fields [${refs}] /NeedAppearances true /DR << /Font << /F1 3 0 R >> >> /DA (/F1 12 Tf 0 g) >> >>` },
    { dict: '<< /Type /Pages /Kids [4 0 R] /Count 1 >>' },
    { dict: FONT },
    { dict: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents 5 0 R /Annots [${refs}] >>` },
    { dict: '<< >>', data: content },
    ...fields.map(([name, , y]) => ({
      dict: `<< ${widget} /FT /Tx /T (${name}) /Rect [160 ${y} 500 ${y + 24}] /DA (/F1 12 Tf 0 g) /MK << /BC [0.5 0.5 0.5] >> >>`,
    })),
    { dict: `<< ${widget} /FT /Btn /T (agree) /Rect [56 550 72 566] /V /Off /AS /Off /MK << /BC [0.5 0.5 0.5] /CA (4) >> /AP << /N << /Yes 10 0 R /Off 11 0 R >> >> >>` },
    { dict: tick, data: '0 0 0 RG 1.5 w 0.5 0.5 15 15 re S 3 8 m 7 4 l 13 12 l S' },
    { dict: tick, data: '0.5 0.5 0.5 RG 1 w 0.5 0.5 15 15 re S' },
  ]);
};

/* ---------- scanned page: a picture of text, with no text in it ---------- */

// 5x7 letters, one byte per column
const GLYPHS = {
  A: '7e1111117e', C: '3e41414122', D: '7f4141413e', E: '7f49494941', F: '7f09090901',
  G: '3e4149497a', H: '7f0808087f', I: '00417f4100', L: '7f40404040', M: '7f020c027f',
  N: '7f0408107f', O: '3e4141413e', P: '7f09090906', R: '7f09192946', S: '4649494931',
  T: '01017f0101', U: '3f4040403f', V: '1f2040201f', X: '6314081463', Y: '0708700807',
  0: '3e5149453e', 1: '00427f4000', 2: '4261514946', 3: '2141454b31', 4: '1814127f10',
  5: '2745454539', 7: '0171090503', '-': '0808080808', '.': '0060600000', ' ': '0000000000',
};

const scanned = () => {
  const width = 1240;
  const height = 1754;
  const pixels = Buffer.alloc(width * height, 244);
  const draw = (line, x, y, scale) => {
    [...line].forEach((letter, index) => {
      Buffer.from(GLYPHS[letter], 'hex').forEach((column, cx) => {
        for (let cy = 0; cy < 7; cy++) {
          if (!((column >> cy) & 1)) continue;
          for (let dy = 0; dy < scale; dy++) {
            const start = (y + cy * scale + dy) * width + x + (index * 6 + cx) * scale;
            pixels.fill(35, start, start + scale);
          }
        }
      });
    });
  };
  draw('SCANNED PAGE - IMAGE ONLY', 120, 150, 7);
  draw('THIS TEXT IS PART OF A PICTURE.', 120, 320, 5);
  draw('SEARCH AND COPY FIND NOTHING.', 120, 380, 5);
  draw('INVOICE 2027-001', 120, 520, 5);
  draw('TOTAL 1234.50', 120, 580, 5);
  // scanner dust
  for (let i = 0; i < 2500; i++) pixels[(i * 7919 + i * i * 31) % pixels.length] = 140;

  return write([
    { dict: '<< /Type /Catalog /Pages 2 0 R >>' },
    { dict: '<< /Type /Pages /Kids [3 0 R] /Count 1 >>' },
    { dict: '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject << /Im1 5 0 R >> >> /Contents 4 0 R >>' },
    { dict: '<< >>', data: 'q 595 0 0 842 0 0 cm /Im1 Do Q' },
    {
      dict: `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceGray /BitsPerComponent 8 /Filter /FlateDecode >>`,
      data: zlib.deflateSync(pixels, { level: 9 }),
    },
  ]);
};

/* ---------- a PNG to save with the wrong extension ---------- */

const png = () => {
  const width = 320;
  const height = 200;
  const raw = Buffer.alloc(height * (width * 3 + 1));
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      raw.set([Math.round((x / width) * 255), 218 - y, 146], y * (width * 3 + 1) + 1 + x * 3);
    }
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length);
    body.copy(out, 4);
    out.writeUInt32BE(zlib.crc32(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
};

/* ---------- the files ---------- */

const numbered = (title, pages) =>
  Array.from({ length: pages }, (_, i) =>
    a4(text(title, 56, 770, 20) + text(`Page ${i + 1} of ${pages}`, 56, 740, 12))
  );

const whole = document(numbered('Sample PDF to be cut short', 5));

const FILES = [
  ['blank', 'sample-blank.pdf', document([a4('')])],
  ['password', 'sample-password-protected.pdf', document(numbered('Password protected sample', 2), { encrypt: protect(PASSWORD) })],
  ['form', 'sample-fillable-form.pdf', form()],
  ['scanned', 'sample-scanned-image-only.pdf', scanned()],
  [
    'mixed',
    'sample-mixed-page-sizes.pdf',
    document(
      [
        ['A4 portrait', 595, 842],
        ['A4 landscape', 842, 595],
        ['US Letter portrait', 612, 792],
        ['Legal landscape', 1008, 612],
        ['A5 portrait', 420, 595],
      ].map(([name, width, height]) => ({ width, height, content: text(name, 40, height - 60, 20) }))
    ),
  ],
  ['corrupt', 'sample-corrupt-truncated.pdf', whole.subarray(0, Math.floor(whole.length * 0.6))],
  ['extension', 'sample-png-renamed.pdf', png()],
  ['longName', 'Dummy PDF résumé façade niño (final copy) - long file name with spaces and accents for upload testing.pdf', document([a4(text('Long file name sample', 56, 770, 20))])],
];

fs.mkdirSync(outDir, { recursive: true });
const files = {};
for (const [key, name, data] of FILES) {
  fs.writeFileSync(path.join(outDir, name), data);
  files[key] = { name, bytes: data.length };
  console.log(data.length, name);
}
fs.writeFileSync(manifest, `${JSON.stringify({ password: PASSWORD, files }, null, 2)}\n`);
console.log('Wrote', manifest);
