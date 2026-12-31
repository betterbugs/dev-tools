// The animated sunset scene used by the video maker and the ready-made files.
// scripts/make-sample-videos.js loads this file into a browser, so it has no imports.

// the same "random" value every time, so a frame can be drawn again exactly
const noise = (seed: number) => {
  const value = Math.sin(seed * 127.1) * 43758.5453;
  return value - Math.floor(value);
};

const gradient = (
  context: CanvasRenderingContext2D,
  from: number,
  to: number,
  stops: [number, string][]
) => {
  const fill = context.createLinearGradient(0, from, 0, to);
  stops.forEach(([at, color]) => fill.addColorStop(at, color));
  return fill;
};

const circle = (context: CanvasRenderingContext2D, x: number, y: number, radius: number) => {
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
};

export const drawScene = (context: CanvasRenderingContext2D, w: number, h: number, time: number) => {
  const unit = Math.min(w, h);
  const horizon = h * 0.64;

  context.fillStyle = gradient(context, 0, horizon, [
    [0, "#0b0a2a"],
    [0.55, "#3b1c6b"],
    [0.85, "#b5367a"],
    [1, "#ff8a5c"],
  ]);
  context.fillRect(0, 0, w, horizon);

  for (let i = 0; i < 90; i++) {
    context.globalAlpha = 0.35 + 0.65 * Math.abs(Math.sin(time * 2 + i));
    context.fillStyle = "#ffffff";
    circle(context, noise(i) * w, noise(i + 100) * horizon * 0.55, unit * (0.0012 + noise(i + 200) * 0.0025));
  }
  context.globalAlpha = 1;

  // sun with a soft glow, sliced by stripes that drift downwards
  const sunX = w / 2;
  const radius = unit * 0.23;
  const sunY = horizon - radius * (0.9 + 0.06 * Math.sin(time));
  const glow = context.createRadialGradient(sunX, sunY, radius * 0.8, sunX, sunY, radius * 2);
  glow.addColorStop(0, "rgba(255,170,90,0.55)");
  glow.addColorStop(1, "rgba(255,170,90,0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, w, horizon);
  context.save();
  context.beginPath();
  context.arc(sunX, sunY, radius, 0, Math.PI * 2);
  context.clip();
  context.fillStyle = gradient(context, sunY - radius, sunY + radius, [
    [0, "#ffe66d"],
    [1, "#ff3d81"],
  ]);
  context.fillRect(sunX - radius, sunY - radius, radius * 2, radius * 2);
  context.fillStyle = "#b5367a";
  for (let i = 0; i < 6; i++) {
    const part = (i + ((time * 0.4) % 1)) / 6;
    context.fillRect(sunX - radius, sunY + part * radius, radius * 2, radius * 0.11 * part);
  }
  context.restore();

  // two mountain ranges; the near one scrolls faster
  [
    { color: "#4a1f63", height: 0.2, speed: 0.02, seed: 3 },
    { color: "#241242", height: 0.12, speed: 0.06, seed: 11 },
  ].forEach(({ color, height, speed, seed }) => {
    const step = w / 8;
    const travelled = time * speed * w;
    const first = Math.floor(travelled / step);
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(-step, horizon);
    for (let i = first - 1; i <= first + 10; i++) {
      const peak = (i % 2 === 0 ? 0.25 : 0.6) + noise(i + seed) * 0.4;
      context.lineTo(i * step - travelled, horizon - peak * height * h);
    }
    context.lineTo(w + step, horizon);
    context.fill();
  });

  // neon floor moving towards the viewer
  context.fillStyle = gradient(context, horizon, h, [
    [0, "#2a0f45"],
    [1, "#070514"],
  ]);
  context.fillRect(0, horizon, w, h - horizon);
  context.strokeStyle = "#00da92";
  context.lineWidth = Math.max(1, unit * 0.003);
  for (let i = -12; i <= 12; i++) {
    context.beginPath();
    context.moveTo(w / 2 + i * w * 0.035, horizon);
    context.lineTo(w / 2 + i * w * 0.2, h);
    context.stroke();
  }
  for (let i = 0; i < 9; i++) {
    const depth = ((i + time) % 9) / 9;
    const y = horizon + depth * depth * (h - horizon);
    context.globalAlpha = 0.25 + depth * 0.75;
    context.beginPath();
    context.moveTo(0, y);
    context.lineTo(w, y);
    context.stroke();
  }
  context.globalAlpha = 1;

  // a rocket crosses the sky every ten seconds
  const flight = (time % 10) / 10;
  const path = (part: number) => ({
    x: -0.1 * w + part * 1.2 * w,
    y: h * (0.44 - 0.24 * part) + Math.sin(part * Math.PI * 4) * unit * 0.035,
  });
  for (let i = 30; i > 0; i--) {
    const at = path(flight - i * 0.006);
    context.globalAlpha = (1 - i / 31) * 0.8;
    context.fillStyle = i < 8 ? "#ffd166" : "#ff6b9a";
    circle(context, at.x, at.y + (noise(i + Math.floor(time * 30)) - 0.5) * unit * 0.012, unit * 0.012 * (1 - i / 45));
  }
  context.globalAlpha = 1;
  const at = path(flight);
  const next = path(flight + 0.005);
  const size = unit * 0.035;
  context.save();
  context.translate(at.x, at.y);
  context.rotate(Math.atan2(next.y - at.y, next.x - at.x));
  context.fillStyle = "#00da92";
  [-1, 1].forEach((side) => {
    context.beginPath();
    context.moveTo(-size * 0.3, side * size * 0.3);
    context.lineTo(-size * 1.1, side * size * 0.85);
    context.lineTo(-size, side * size * 0.2);
    context.fill();
  });
  context.fillStyle = "#ffffff";
  context.beginPath();
  context.ellipse(0, 0, size * 1.25, size * 0.45, 0, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = "#2a0f45";
  circle(context, size * 0.35, 0, size * 0.2);
  context.restore();
};
