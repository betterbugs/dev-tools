// Creates the ready-made files for the Sample Video Download tool.
// The picture is drawn by app/libs/sampleScene.ts in a headless browser.
// Needs ffmpeg (on the PATH, or set FFMPEG) and Chrome or Edge (set BROWSER).
//
// Usage: node scripts/make-sample-videos.js
const { execFileSync, spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const ts = require('typescript');

const ffmpeg = process.env.FFMPEG || 'ffmpeg';
const outDir = path.join(__dirname, '..', 'public', 'sample-videos');
const manifest = path.join(__dirname, '..', 'app', 'libs', 'sampleVideoFiles.json');

const SECONDS = 10;
const FPS = 30;
const BROWSER =
  process.env.BROWSER ||
  (process.platform === 'win32'
    ? 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
    : 'google-chrome');
const work = fs.mkdtempSync(path.join(os.tmpdir(), 'sample-video-'));

// runs in the browser: the scene plus what makes it useful as a test file
const paintFrame = (width, height, frame, fps) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  const time = frame / fps;
  const unit = Math.min(width, height);
  drawScene(context, width, height, time);

  const size = Math.round(unit * 0.04);
  const text = (value, x, y, right) => {
    context.font = `bold ${size}px monospace`;
    context.textBaseline = 'middle';
    const length = context.measureText(value).width;
    const left = right ? x - length : x;
    context.fillStyle = 'rgba(0,0,0,0.6)';
    context.fillRect(left - size * 0.4, y - size * 0.8, length + size * 0.8, size * 1.6);
    context.fillStyle = '#ffffff';
    context.fillText(value, left, y);
  };
  const pad = (value) => String(value).padStart(2, '0');
  text(`00:00:${pad(Math.floor(time))}:${pad(frame % fps)}`, size * 1.2, size * 1.6);
  text(`frame ${frame}`, size * 1.2, height - size * 1.6);
  text(`${width} x ${height} · ${fps} fps`, width - size * 1.2, height - size * 1.6, true);

  // colour swatches, to spot shifted or washed out colours
  ['#ffffff', '#ffff00', '#00ffff', '#00ff00', '#ff00ff', '#ff0000', '#0000ff', '#000000'].forEach(
    (color, i) => {
      context.fillStyle = color;
      context.fillRect(width / 2 - size * 4 + i * size, height - size * 2.1, size, size);
    }
  );

  // the beacon lights up while the beep plays
  const x = width - size * 3;
  const y = size * 3;
  const on = time % 1 < 0.1;
  context.lineWidth = Math.max(2, size * 0.12);
  context.strokeStyle = '#ffffff';
  context.fillStyle = on ? '#ffffff' : 'rgba(0,0,0,0.45)';
  context.beginPath();
  context.arc(x, y, size * 1.5, 0, Math.PI * 2);
  context.fill();
  context.stroke();
  context.globalAlpha = 1 - (time % 1);
  context.beginPath();
  context.arc(x, y, size * (1.5 + (time % 1) * 1.2), 0, Math.PI * 2);
  context.stroke();
  return canvas.toDataURL('image/jpeg', 0.95).split(',')[1];
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const openBrowser = async () => {
  const port = 9347;
  const browser = spawn(BROWSER, [
    '--headless',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${path.join(work, 'profile')}`,
    'about:blank',
  ]);
  let page;
  for (let i = 0; i < 40 && !page; i++) {
    await sleep(500);
    try {
      const tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      page = tabs.find((tab) => tab.type === 'page');
    } catch {}
  }
  if (!page) throw new Error('The browser did not start. Set BROWSER to Chrome or Edge.');
  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve) => (socket.onopen = resolve));
  const waiting = new Map();
  let id = 0;
  socket.onmessage = (message) => {
    const data = JSON.parse(message.data);
    if (data.id) waiting.get(data.id)(data);
  };
  const evaluate = async (expression) => {
    const reply = await new Promise((resolve) => {
      waiting.set(++id, resolve);
      socket.send(
        JSON.stringify({ id, method: 'Runtime.evaluate', params: { expression, returnByValue: true } })
      );
    });
    if (reply.result.exceptionDetails) {
      throw new Error(reply.result.exceptionDetails.exception.description);
    }
    return reply.result.result.value;
  };
  const source = fs.readFileSync(path.join(__dirname, '..', 'app', 'libs', 'sampleScene.ts'), 'utf8');
  const scene = ts.transpileModule(source.replace(/^export /gm, ''), {
    compilerOptions: { target: ts.ScriptTarget.ES2020 },
  }).outputText;
  await evaluate(`${scene};window.paintFrame = ${paintFrame.toString()};1`);
  const close = () => {
    socket.close();
    browser.kill();
  };
  return { evaluate, close };
};

let page;
const rendered = new Set();

// draws the ten seconds of frames for one size, once
const frames = async (width, height) => {
  const folder = path.join(work, `${width}x${height}`);
  if (!rendered.has(folder)) {
    fs.mkdirSync(folder);
    for (let frame = 0; frame < SECONDS * FPS; frame++) {
      const jpeg = await page.evaluate(`paintFrame(${width},${height},${frame},${FPS})`);
      fs.writeFileSync(path.join(folder, `${frame}.jpg`), Buffer.from(jpeg, 'base64'));
    }
    rendered.add(folder);
  }
  return path.join(folder, '%d.jpg');
};

const beep = `aevalsrc='0.5*sin(2*PI*1000*t)*lt(mod(t\\,1)\\,0.1)':s=48000:d=${SECONDS}`;

const CODECS = {
  mp4: ['-c:v', 'libx264', '-preset', 'slow', '-c:a', 'aac', '-movflags', '+faststart'],
  mov: ['-c:v', 'libx264', '-preset', 'slow', '-c:a', 'aac'],
  mkv: ['-c:v', 'libx264', '-preset', 'slow', '-c:a', 'aac'],
  webm: ['-c:v', 'libvpx-vp9', '-deadline', 'good', '-cpu-used', '2', '-row-mt', '1', '-c:a', 'libopus'],
  avi: ['-c:v', 'mpeg4', '-vtag', 'xvid', '-c:a', 'libmp3lame'],
};

const make = async (name, width, height, kbps) => {
  const file = path.join(outDir, name);
  execFileSync(
    ffmpeg,
    [
      '-y', '-loglevel', 'error',
      '-framerate', String(FPS), '-i', await frames(width, height),
      '-f', 'lavfi', '-i', beep,
      ...CODECS[path.extname(name).slice(1)],
      '-pix_fmt', 'yuv420p',
      '-b:v', `${kbps}k`,
      // the old AVI codec cannot hold a strict ceiling
      ...(name.endsWith('.avi') ? [] : ['-maxrate', `${kbps}k`, '-bufsize', `${kbps * 2}k`]),
      '-b:a', '64k', '-ac', '2',
      '-shortest',
      file,
    ],
    { stdio: 'inherit' }
  );
  const { size } = fs.statSync(file);
  console.log(name, size);
  return { name, bytes: size };
};

fs.mkdirSync(outDir, { recursive: true });

// label, width, height, video bitrate
const RESOLUTIONS = [
  ['360p', 640, 360, 350],
  ['480p', 854, 480, 550],
  ['720p', 1280, 720, 1100],
  ['1080p', 1920, 1080, 2200],
  ['1440p', 2560, 1440, 3800],
  ['4K', 3840, 2160, 7500],
];

const main = async () => {
  page = await openBrowser();

  const byResolution = [];
  for (const [label, width, height, kbps] of RESOLUTIONS) {
    const slug = `sample-${label.toLowerCase()}`;
    byResolution.push({
      label,
      width,
      height,
      mp4: await make(`${slug}.mp4`, width, height, kbps),
      webm: await make(`${slug}.webm`, width, height, Math.round(kbps * 0.7)),
    });
  }

  const byFormat = [];
  for (const [format, extension, codec, plays] of [
    ['MP4', 'mp4', 'H.264, AAC', 'Yes'],
    ['WebM', 'webm', 'VP9, Opus', 'Yes'],
    ['MOV', 'mov', 'H.264, AAC', 'Often not'],
    ['MKV', 'mkv', 'H.264, AAC', 'Usually not'],
    ['AVI', 'avi', 'MPEG-4 Part 2, MP3', 'No'],
  ]) {
    byFormat.push({
      format,
      codec,
      plays,
      file: await make(`sample-720p-format.${extension}`, 1280, 720, 1100),
    });
  }

  // small enough that the browser can pad it to 1 MB and upwards
  const sizeBase = await make('sample-size-base.mp4', 1920, 1080, 600);

  fs.writeFileSync(
    manifest,
    `${JSON.stringify({ seconds: SECONDS, byResolution, byFormat, sizeBase }, null, 2)}\n`
  );
  console.log('Wrote', manifest);
};

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    page?.close();
    fs.rmSync(work, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
  });
