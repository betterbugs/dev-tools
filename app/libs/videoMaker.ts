// Records a test video from a canvas and an audio graph, entirely in the browser.
import { drawScene } from "./sampleScene";

export type Picture = "scene" | "bars" | "countdown" | "box" | "solid" | "noise";
export type Sound = "beep" | "stereo" | "tone" | "none";
export type Container = "mp4" | "webm";

export interface VideoSettings {
  width: number;
  height: number;
  fps: number;
  seconds: number;
  picture: Picture;
  color: string;
  sound: Sound;
  timecode: boolean;
  frameNumber: boolean;
  label: string;
  container: Container;
}

export interface Recording {
  blob: Blob;
  codec: string;
  frames: number;
}

export const MIN_SIDE = 16;
export const MAX_SIDE = 3840;
export const MAX_SECONDS = 120;

// video encoders need even numbers
export const cleanSide = (value: number) =>
  Math.min(MAX_SIDE, Math.max(MIN_SIDE, Math.round((value || MIN_SIDE) / 2) * 2));

const candidates = (container: Container, audio: boolean) => {
  if (container === "webm") {
    return audio
      ? ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"]
      : ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
  }
  const h264 = ["avc1.640034", "avc1.640033", "avc1.42E01E"];
  return [
    ...h264.map((v) => `video/mp4;codecs="${v}${audio ? ",mp4a.40.2" : ""}"`),
    ...h264.map((v) => `video/mp4;codecs="${v}${audio ? ",opus" : ""}"`),
    "video/mp4",
  ];
};

export const supportedContainers = (): Container[] =>
  typeof MediaRecorder === "undefined"
    ? []
    : (["mp4", "webm"] as Container[]).filter((c) =>
        candidates(c, true).some((t) => MediaRecorder.isTypeSupported(t))
      );

const BARS = ["#ffffff", "#ffff00", "#00ffff", "#00ff00", "#ff00ff", "#ff0000", "#0000ff"];
const NOISE_SIZE = 512;

const noiseTile = () => {
  const tile = document.createElement("canvas");
  tile.width = tile.height = NOISE_SIZE;
  const context = tile.getContext("2d")!;
  const image = context.createImageData(NOISE_SIZE, NOISE_SIZE);
  for (let i = 0; i < image.data.length; i += 4) {
    image.data[i] = Math.random() * 256;
    image.data[i + 1] = Math.random() * 256;
    image.data[i + 2] = Math.random() * 256;
    image.data[i + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  return tile;
};

const pad = (value: number) => String(value).padStart(2, "0");

export const createPainter = (context: CanvasRenderingContext2D, s: VideoSettings) => {
  const { width: w, height: h } = s;
  const unit = Math.min(w, h);
  const tiles = s.picture === "noise" ? [noiseTile(), noiseTile(), noiseTile()] : [];

  const text = (value: string, x: number, y: number, align: CanvasTextAlign, size: number) => {
    context.font = `bold ${size}px monospace`;
    context.textBaseline = "middle";
    context.textAlign = "left";
    const width = context.measureText(value).width;
    const left = align === "left" ? x : align === "right" ? x - width : x - width / 2;
    context.fillStyle = "rgba(0,0,0,0.7)";
    context.fillRect(left - size * 0.3, y - size * 0.75, width + size * 0.6, size * 1.5);
    context.fillStyle = "#ffffff";
    context.fillText(value, left, y);
  };

  return (time: number, frame: number) => {
    if (s.picture === "scene") {
      drawScene(context, w, h, time);
    } else if (s.picture === "bars") {
      BARS.forEach((color, i) => {
        context.fillStyle = color;
        context.fillRect((i * w) / BARS.length, 0, w / BARS.length + 1, h * 0.75);
      });
      // grey steps show banding and washed out levels
      for (let i = 0; i < 16; i++) {
        const level = Math.round((i / 15) * 255);
        context.fillStyle = `rgb(${level},${level},${level})`;
        context.fillRect((i * w) / 16, h * 0.75, w / 16 + 1, h * 0.25);
      }
    } else if (s.picture === "countdown") {
      context.fillStyle = "#111111";
      context.fillRect(0, 0, w, h);
      context.strokeStyle = "#00da92";
      context.lineWidth = unit * 0.03;
      context.beginPath();
      context.arc(w / 2, h / 2, unit * 0.3, -Math.PI / 2, -Math.PI / 2 + (time % 1) * Math.PI * 2);
      context.stroke();
      context.fillStyle = "#ffffff";
      context.font = `bold ${unit * 0.3}px monospace`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(String(Math.max(0, Math.ceil(s.seconds - time))), w / 2, h / 2);
    } else if (s.picture === "box") {
      context.fillStyle = "#111111";
      context.fillRect(0, 0, w, h);
      context.fillStyle = "#333333";
      for (let x = 0; x < w; x += unit / 10) context.fillRect(x, 0, 2, h);
      const side = unit * 0.18;
      // crosses the frame every two seconds, bouncing off the edges
      const bounce = (speed: number) => 1 - Math.abs(((time * speed) % 2) - 1);
      context.fillStyle = "#00da92";
      context.fillRect(bounce(0.5) * (w - side), bounce(0.8) * (h - side), side, side);
    } else if (s.picture === "solid") {
      context.fillStyle = s.color;
      context.fillRect(0, 0, w, h);
    } else {
      const tile = tiles[frame % tiles.length];
      const shiftX = Math.floor(Math.random() * NOISE_SIZE);
      const shiftY = Math.floor(Math.random() * NOISE_SIZE);
      for (let x = -shiftX; x < w; x += NOISE_SIZE) {
        for (let y = -shiftY; y < h; y += NOISE_SIZE) context.drawImage(tile, x, y);
      }
    }

    // flash in step with the beep, to check audio and video sync
    const beeping = time % 1 < 0.1;
    if (beeping && (s.sound === "beep" || s.sound === "stereo")) {
      const box = unit * 0.16;
      const right = s.sound === "beep" || Math.floor(time) % 2 === 1;
      context.fillStyle = "#ffffff";
      context.fillRect(right ? w - box * 1.5 : box * 0.5, box * 1.2, box, box);
    }
    const size = Math.max(10, Math.round(unit * 0.045));
    if (s.sound === "stereo") {
      text(Math.floor(time) % 2 === 1 ? "RIGHT" : "LEFT", w / 2, size * 2, "center", size);
    }
    if (s.timecode) {
      const whole = Math.floor(time);
      const code = `${pad(Math.floor(whole / 3600))}:${pad(Math.floor(whole / 60) % 60)}:${pad(whole % 60)}:${pad(Math.floor((time - whole) * s.fps))}`;
      text(code, size, size, "left", size);
    }
    if (s.frameNumber) text(`frame ${frame}`, size, h - size, "left", size);
    if (s.label) text(s.label, w - size, h - size, "right", size);
  };
};

const scheduleSound = (audio: AudioContext, output: AudioNode, s: VideoSettings, start: number) => {
  const play = (from: number, to: number, frequency: number, pan: number) => {
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    const panner = audio.createStereoPanner();
    oscillator.frequency.value = frequency;
    gain.gain.value = 0.3;
    panner.pan.value = pan;
    oscillator.connect(gain).connect(panner).connect(output);
    oscillator.start(from);
    oscillator.stop(to);
  };

  if (s.sound === "tone") {
    play(start, start + s.seconds, 440, 0);
    return;
  }
  for (let second = 0; second < s.seconds; second++) {
    const pan = s.sound === "beep" ? 0 : second % 2 === 1 ? 1 : -1;
    play(start + second, start + second + 0.1, 1000, pan);
  }
};

// timers inside a worker keep running when the tab is in the background
const createTicker = (interval: number, onTick: () => void) => {
  const url = URL.createObjectURL(
    new Blob([`setInterval(() => postMessage(0), ${interval});`], { type: "text/javascript" })
  );
  const worker = new Worker(url);
  worker.onmessage = onTick;
  return () => {
    worker.terminate();
    URL.revokeObjectURL(url);
  };
};

// MediaRecorder leaves the length out of WebM files, which breaks seeking
const addWebmDuration = async (blob: Blob, milliseconds: number) => {
  const head = new Uint8Array(await blob.slice(0, 4096).arrayBuffer());
  const info = head.findIndex(
    (b, i) => b === 0x15 && head[i + 1] === 0x49 && head[i + 2] === 0xa9 && head[i + 3] === 0x66
  );
  if (info < 0) return blob;

  const sizeAt = info + 4;
  const sizeLength = Math.clz32(head[sizeAt]) - 23;
  let size = head[sizeAt] & (0xff >> sizeLength);
  for (let i = 1; i < sizeLength; i++) size = size * 256 + head[sizeAt + i];
  const bodyAt = sizeAt + sizeLength;
  const end = bodyAt + size;
  if (sizeLength > 8 || end > head.length) return blob;
  if (head.slice(bodyAt, end).some((b, i, body) => b === 0x44 && body[i + 1] === 0x89)) return blob;

  const duration = new Uint8Array(11);
  duration.set([0x44, 0x89, 0x88]);
  new DataView(duration.buffer).setFloat64(3, milliseconds);
  // the new size, written as an eight byte integer
  const newSize = new Uint8Array(8);
  new DataView(newSize.buffer).setUint32(4, size + duration.length);
  newSize[0] = 0x01;

  return new Blob(
    [blob.slice(0, sizeAt), newSize, blob.slice(bodyAt, end), duration, blob.slice(end)],
    { type: blob.type }
  );
};

const WARM_UP_MS = 2500;
const warmed = new Set<string>();

// The first recording with a new setting can freeze for a couple of seconds while
// the encoder starts, so a short one is made and thrown away.
const warmUp = async (stream: MediaStream, options: MediaRecorderOptions, draw: () => void, key: string) => {
  if (warmed.has(key)) return;
  const recorder = new MediaRecorder(stream, options);
  const stopped = new Promise((resolve) => (recorder.onstop = resolve));
  recorder.start();
  const stopTicker = createTicker(1000 / 30, draw);
  await new Promise((resolve) => setTimeout(resolve, WARM_UP_MS));
  stopTicker();
  if (recorder.state !== "inactive") recorder.stop();
  await stopped;
  warmed.add(key);
};

export const recordVideo = async (
  s: VideoSettings,
  onProgress: (part: number) => void,
  signal: AbortSignal
): Promise<Recording> => {
  const canvas = document.createElement("canvas");
  canvas.width = s.width;
  canvas.height = s.height;
  const context = canvas.getContext("2d");
  const withSound = s.sound !== "none";
  const type =
    typeof MediaRecorder === "undefined"
      ? undefined
      : candidates(s.container, withSound).find((t) => MediaRecorder.isTypeSupported(t));
  if (!context || !canvas.captureStream || !type) {
    throw new Error("This browser cannot record video. Try Chrome, Edge or Firefox.");
  }

  const paint = createPainter(context, s);
  paint(0, 0);
  // Sampling the canvas on a timer drops frames, so each one is handed over as it is drawn.
  // Browsers without requestFrame fall back to the timer.
  let stream = canvas.captureStream(0);
  const frameTrack = stream.getVideoTracks()[0] as MediaStreamTrack & { requestFrame?: () => void };
  if (!frameTrack.requestFrame) stream = canvas.captureStream(s.fps);
  let audio: AudioContext | null = null;
  let output: MediaStreamAudioDestinationNode | null = null;
  if (withSound) {
    audio = new AudioContext();
    await audio.resume();
    output = audio.createMediaStreamDestination();
    output.channelCount = 2;
    output.stream.getAudioTracks().forEach((track) => stream.addTrack(track));
  }

  let stopTicker = () => {};
  const release = () => {
    stopTicker();
    stream.getTracks().forEach((track) => track.stop());
    audio?.close();
  };

  try {
    const options = {
      mimeType: type,
      videoBitsPerSecond: Math.min(40e6, Math.max(5e5, s.width * s.height * s.fps * 0.1)),
    };
    await warmUp(
      stream,
      options,
      () => {
        paint(0, 0);
        frameTrack.requestFrame?.();
      },
      [type, s.width, s.height, s.fps].join()
    );
    const recorder = new MediaRecorder(stream, options);
    const chunks: Blob[] = [];
    let frames = 1;
    let elapsed = 0;

    await new Promise<void>((resolve, reject) => {
      const cancel = () => {
        if (recorder.state !== "inactive") recorder.stop();
        reject(new DOMException("Cancelled", "AbortError"));
      };
      if (signal.aborted) return cancel();
      signal.addEventListener("abort", cancel, { once: true });

      recorder.ondataavailable = (e) => chunks.push(e.data);
      recorder.onerror = () => reject(new Error("Recording failed. Try a smaller size or another format."));
      recorder.onstop = () => resolve();
      recorder.start(1000);
      frameTrack.requestFrame?.();

      // the audio clock keeps picture and sound together
      const clock = () => (audio ? audio.currentTime : performance.now() / 1000);
      const start = clock();
      if (audio && output) scheduleSound(audio, output, s, start);

      stopTicker = createTicker(1000 / s.fps, () => {
        elapsed = clock() - start;
        if (elapsed >= s.seconds) {
          stopTicker();
          if (recorder.state !== "inactive") recorder.stop();
          return;
        }
        paint(elapsed, frames);
        frameTrack.requestFrame?.();
        frames += 1;
        onProgress(elapsed / s.seconds);
      });
    });

    const codec = recorder.mimeType || type;
    let blob = new Blob(chunks, { type: `video/${s.container}` });
    if (blob.size < 1000) throw new Error("The recording was empty. Create the video again.");
    if (s.container === "webm") blob = await addWebmDuration(blob, s.seconds * 1000);
    return { blob, codec: codec.split("codecs=")[1]?.replace(/"/g, "") || s.container, frames };
  } finally {
    release();
  }
};
