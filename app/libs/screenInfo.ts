// What the browser says about the screen it is on

export interface ScreenInfo {
  // real device pixels: CSS size multiplied by the pixel ratio
  width: number;
  height: number;
  cssWidth: number;
  cssHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  ratio: number;
  aspect: string;
  colorDepth: number;
  orientation: "Landscape" | "Portrait";
  breakpoint: "Mobile" | "Tablet" | "Laptop" | "Desktop";
  // true when the pixel ratio matches no usual scaling step
  zoomed: boolean;
}

// pixel ratios that operating systems and phones normally use
const USUAL_RATIOS = [1, 1.25, 1.5, 1.75, 2, 2.25, 2.5, 2.625, 2.75, 3, 3.5, 4];

// long side to short side
const SHAPES: [string, number][] = [
  ["1:1", 1],
  ["5:4", 5 / 4],
  ["4:3", 4 / 3],
  ["3:2", 3 / 2],
  ["16:10", 16 / 10],
  ["16:9", 16 / 9],
  ["19.5:9", 19.5 / 9],
  ["20:9", 20 / 9],
  ["21:9", 21 / 9],
  ["32:9", 32 / 9],
];

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);

export const aspectRatio = (width: number, height: number) => {
  const long = Math.max(width, height);
  const short = Math.min(width, height);
  const [name, value] = SHAPES.reduce((best, shape) =>
    Math.abs(shape[1] - long / short) < Math.abs(best[1] - long / short) ? shape : best,
  );
  const off = Math.abs(value - long / short) / value;
  // nothing close: show the exact reduced ratio
  if (off > 0.025) {
    const by = gcd(width, height);
    return `${width / by}:${height / by}`;
  }
  const [a, b] = name.split(":");
  const oriented = width >= height ? name : `${b}:${a}`;
  return off < 0.001 ? oriented : `About ${oriented}`;
};

export const breakpoint = (width: number): ScreenInfo["breakpoint"] =>
  width < 768 ? "Mobile" : width < 1024 ? "Tablet" : width < 1440 ? "Laptop" : "Desktop";

export const readScreen = (): ScreenInfo => {
  const ratio = window.devicePixelRatio || 1;
  let cssWidth = window.screen.width;
  let cssHeight = window.screen.height;
  // iOS keeps reporting the portrait size after the device is rotated, so swap
  // when both the reported orientation and the window shape say otherwise
  const type = window.screen.orientation?.type;
  if (type) {
    const rotated = type.startsWith("landscape");
    const wideWindow = window.innerWidth >= window.innerHeight;
    if (rotated !== cssWidth >= cssHeight && rotated === wideWindow) {
      [cssWidth, cssHeight] = [cssHeight, cssWidth];
    }
  }
  const landscape = cssWidth >= cssHeight;
  const width = Math.round(cssWidth * ratio);
  const height = Math.round(cssHeight * ratio);

  return {
    width,
    height,
    cssWidth,
    cssHeight,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
    ratio: Math.round(ratio * 1000) / 1000,
    aspect: aspectRatio(width, height),
    colorDepth: window.screen.colorDepth,
    orientation: landscape ? "Landscape" : "Portrait",
    breakpoint: breakpoint(window.innerWidth),
    zoomed: !USUAL_RATIOS.some((usual) => Math.abs(usual - ratio) < 0.01),
  };
};

export const screenSummary = (
  info: ScreenInfo,
  environment?: { browser: string; os: string; url: string },
) =>
  [
    `Screen resolution: ${info.width} × ${info.height}`,
    `Screen size in CSS pixels: ${info.cssWidth} × ${info.cssHeight}`,
    `Device pixel ratio: ${info.ratio}`,
    `Browser window (viewport): ${info.viewportWidth} × ${info.viewportHeight}`,
    // a bug report only needs what a developer reproduces the screen with
    ...(environment
      ? [
          `Browser: ${environment.browser}`,
          `OS: ${environment.os}`,
          `URL: ${environment.url}`,
          `Date: ${new Date().toISOString().slice(0, 10)}`,
        ]
      : [
          `Aspect ratio: ${info.aspect}`,
          `Color depth: ${info.colorDepth}-bit`,
          `Orientation: ${info.orientation}`,
          `Breakpoint: ${info.breakpoint}`,
        ]),
  ].join("\n");
