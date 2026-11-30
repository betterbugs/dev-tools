const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));

/** Small seeded PRNG (mulberry32) so painted scenes are deterministic. */
const createRng = (seed: number) => {
  let a = seed;
  return (): number => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** Procedural "painted" backdrops used by the home page scenes. */
export interface PaintOptions {
  seed: number;
  sky: string[];
  /** Height multiple of the canvas (used by the tall panning backdrop). */
  tallK?: number;
  /** Dim code lines + green glow (dark "screen" scenes). */
  code?: boolean;
  clouds?: number;
  cloudY?: [number, number];
  cloud?: string[];
  ridges?: string[];
  ridgeY?: number;
  ridgeStep?: number;
  ridgeAmp?: number;
  peak?: number;
  peakH?: number;
}

const hexToRgb = (h: string): string => {
  const v = h.replace('#', '');
  return `${parseInt(v.slice(0, 2), 16)},${parseInt(v.slice(2, 4), 16)},${parseInt(v.slice(4, 6), 16)}`;
};

export const paintCanvas = (
  cv: HTMLCanvasElement,
  o: PaintOptions,
  cw?: number,
  ch?: number,
): HTMLCanvasElement => {
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const W = Math.max(2, Math.round((cw ?? cv.clientWidth) * dpr * 0.5));
  const H = Math.max(2, Math.round((ch ?? cv.clientHeight) * dpr * 0.5));
  cv.width = W;
  cv.height = H;
  const x = cv.getContext('2d');
  if (!x) return cv;
  const r = createRng(o.seed);
  const u = W / 700;

  const g = x.createLinearGradient(0, 0, 0, H);
  o.sky.forEach((c, i) => g.addColorStop(i / (o.sky.length - 1), c));
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);

  if (o.code) {
    x.save();
    x.translate(W * 0.55, H * 0.5);
    x.rotate(-0.12);
    for (let k = 0; k < 26; k++) {
      const y = (k - 13) * H * 0.035;
      let px = -W * 0.42 + r() * W * 0.05;
      while (px < W * 0.4) {
        const len = (0.02 + r() * 0.09) * W;
        const col = r() < 0.18 ? '0,218,146' : '236,255,245';
        x.fillStyle = `rgba(${col},${0.1 + r() * 0.35})`;
        x.fillRect(px, y, len, H * 0.012);
        px += len + W * 0.012;
        if (r() < 0.25) break;
      }
    }
    x.restore();
    const gl = x.createRadialGradient(W * 0.6, H * 0.45, 0, W * 0.6, H * 0.45, W * 0.55);
    gl.addColorStop(0, 'rgba(0,218,146,.18)');
    gl.addColorStop(1, 'rgba(0,218,146,0)');
    x.fillStyle = gl;
    x.fillRect(0, 0, W, H);
  }

  const cloudY = o.cloudY ?? [0, 0.5];
  const cloudCols = o.cloud ?? ['#ffffff'];
  for (let c = 0; c < (o.clouds ?? 0); c++) {
    const cx = r() * W;
    const cy = (cloudY[0] + r() * (cloudY[1] - cloudY[0])) * H;
    const R = (0.06 + r() * 0.12) * Math.max(W, H / (o.tallK ?? 1));
    for (let k = 0; k < 26; k++) {
      const px = cx + (r() - 0.5) * R * 1.6;
      const py = cy + (r() - 0.5) * R * 0.7;
      const rr = R * (0.25 + r() * 0.5);
      const col = hexToRgb(cloudCols[(r() * cloudCols.length) | 0]);
      const gr = x.createRadialGradient(px, py - rr * 0.25, 0, px, py, rr);
      gr.addColorStop(0, `rgba(${col},${0.25 + r() * 0.3})`);
      gr.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = gr;
      x.beginPath();
      x.arc(px, py, rr, 0, 7);
      x.fill();
    }
  }

  (o.ridges ?? []).forEach((col, i) => {
    const base = H * ((o.ridgeY ?? 0.7) + i * (o.ridgeStep ?? 0.09));
    const amp = H * (o.ridgeAmp ?? 0.2) * (1 - i * 0.2);
    const ph = r() * 10;
    const peak = o.peak != null ? o.peak * W : -1;
    x.fillStyle = col;
    x.beginPath();
    x.moveTo(0, H);
    for (let px = 0; px <= W; px += 3) {
      const t = px / W;
      let y =
        base -
        amp *
          (0.5 * Math.sin(t * 5 + ph) +
            0.25 * Math.sin(t * 13 + ph * 2) +
            0.12 * Math.sin(t * 31 + ph * 3));
      if (i === 0 && peak > 0) {
        y -=
          H *
          (o.peakH ?? 0.38) *
          Math.exp(-Math.pow((px - peak) / (W * 0.1), 2)) *
          (1 + 0.06 * Math.sin(px * 0.08));
      }
      x.lineTo(px, y);
    }
    x.lineTo(W, H);
    x.closePath();
    x.fill();
  });

  // Brush strokes sampled from the underlying colours.
  const img = x.getImageData(0, 0, W, H).data;
  const N = Math.round((W * H) / 150);
  const tallK = o.tallK ?? 1;
  for (let k = 0; k < N; k++) {
    const px = r() * W;
    const py = r() * H;
    const i = ((py | 0) * W + (px | 0)) * 4;
    const d = (r() - 0.5) * 34;
    const a =
      Math.sin((px / W) * 6 + o.seed) * 1.2 + Math.cos((py / (H / tallK)) * 5) * 0.9;
    const L = (6 + r() * 15) * u;
    x.strokeStyle = `rgba(${clamp(img[i] + d, 0, 255) | 0},${clamp(img[i + 1] + d, 0, 255) | 0},${clamp(img[i + 2] + d, 0, 255) | 0},${0.16 + r() * 0.3})`;
    x.lineWidth = (2.5 + r() * 7) * u;
    x.lineCap = 'round';
    x.beginPath();
    x.moveTo(px, py);
    x.quadraticCurveTo(
      px + Math.cos(a) * L * 0.5 + (r() - 0.5) * 4,
      py + Math.sin(a) * L * 0.5 + (r() - 0.5) * 4,
      px + Math.cos(a) * L,
      py + Math.sin(a) * L,
    );
    x.stroke();
  }
  return cv;
};

/* ---------- palettes ---------- */
export const TALL_K = 2.5;

export const PAINT = {
  tall: {
    seed: 7,
    tallK: TALL_K,
    sky: ['#e6c3a6', '#cf9f86', '#7fb3a4', '#3f7e74', '#5c8f86', '#c99c80', '#e2b294'],
    clouds: 22,
    cloudY: [0, 0.42],
    cloud: ['#ffd9bd', '#f2b48f', '#fff1e3', '#7cc9a8', '#4f8fa0'],
    ridges: ['#6b4f48', '#4a3f3e', '#2b3532'],
    ridgeY: 0.86,
    ridgeStep: 0.05,
    ridgeAmp: 0.06,
    peak: 0.48,
    peakH: 0.3,
  },
  veil: { seed: 31, sky: ['#050b09', '#0b1f19', '#0e2c24'], code: true },
  results: {
    seed: 3,
    sky: ['#3a6c63', '#8dc4b0', '#f1d8b8'],
    clouds: 5,
    cloudY: [0, 0.5],
    cloud: ['#ffe9d2', '#f4b894', '#ffffff'],
    ridges: ['#6c8a6c', '#3f5a49'],
    ridgeY: 0.72,
  },
  cta: {
    seed: 12,
    sky: ['#5d8f9a', '#a9c7c2', '#f0c9a8', '#d9a079'],
    clouds: 9,
    cloudY: [0, 0.5],
    cloud: ['#ffd9bd', '#f2b48f', '#fff3e6', '#8fbfb8'],
    ridges: ['#c98a5e', '#a8714f', '#6f7f5c'],
    ridgeY: 0.7,
    ridgeStep: 0.08,
  },
  // Results demo frame: an aurora of brand green with a touch of cyan (deep teal → #00da92).
  demo: {
    seed: 23,
    sky: ['#0f2e3a', '#145a5a', '#1f8a73', '#3fb98e'],
    clouds: 14,
    cloudY: [0, 1],
    cloud: ['#00da92', '#7fe8ff', '#c4f5e3', '#ffffff', '#2fbf9a'],
  },
  // Testimonials: same painted style as the hero, in the brand greens (ink → deep green → #00da92).
  testimonials: {
    seed: 19,
    sky: ['#0f4a3a', '#1a6b55', '#2a8f72', '#3fa886', '#1f7a60'],
    clouds: 14,
    cloudY: [0, 0.6],
    cloud: ['#00da92', '#7deac4', '#3fbf92', '#c4f5e3', '#5fe3b5'],
    ridges: ['#1a5c49', '#134a3b', '#0d382c'],
    ridgeY: 0.8,
    ridgeStep: 0.06,
    ridgeAmp: 0.08,
  },
} satisfies Record<string, PaintOptions>;
