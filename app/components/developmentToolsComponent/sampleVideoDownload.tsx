"use client";
import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { DownloadOutlined } from "@ant-design/icons";
import { Extension_URL } from "../../libs/constants";
import { detectBrowser } from "../../libs/helpers";
import { trackEvent, PAGE_TYPE, getRuntimePlatform } from "../../libs/analytics";
import { padMp4 } from "../../libs/testFileGenerator";
import FILES from "../../libs/sampleVideoFiles.json";
import {
  Container,
  MAX_SECONDS,
  MAX_SIDE,
  MIN_SIDE,
  Picture,
  Sound,
  VideoSettings,
  cleanSide,
  createPainter,
  recordVideo,
  supportedContainers,
} from "../../libs/videoMaker";

const FOLDER = `${process.env.NEXT_ENV === "PRODUCTION" ? "/development-tools" : ""}/sample-videos`;
const INPUT = "w-full h-10 px-3 bg-black/90 border border-white/20 rounded-lg text-white text-sm";
const BUTTON =
  "h-11 px-5 rounded-xl text-sm font-bold transition-colors disabled:opacity-40 disabled:cursor-not-allowed";
const PILL =
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-white/20 px-3 py-1.5 text-sm font-semibold text-primary transition-colors hover:border-primary hover:bg-primary/10";
const chip = (active: boolean) =>
  `rounded-lg border px-3 py-1.5 text-sm font-semibold transition-colors ${
    active ? "border-primary bg-primary/15 text-primary" : "border-white/10 bg-black/20 text-white/70 hover:border-white/20"
  }`;

const TABS = ["By resolution", "By size", "By format"] as const;
const SIZE_FILES = [1, 5, 10, 25, 50, 100];

const SIZES = [
  { value: "426x240", label: "240p" },
  { value: "640x360", label: "360p" },
  { value: "854x480", label: "480p" },
  { value: "1280x720", label: "720p" },
  { value: "1920x1080", label: "1080p" },
  { value: "2560x1440", label: "1440p" },
  { value: "3840x2160", label: "4K" },
  { value: "1080x1920", label: "Vertical 9:16" },
  { value: "1080x1080", label: "Square 1:1" },
  { value: "custom", label: "Custom" },
];
const PICTURES: { value: Picture; label: string }[] = [
  { value: "scene", label: "Sunset scene" },
  { value: "bars", label: "Colour bars" },
  { value: "countdown", label: "Countdown" },
  { value: "box", label: "Moving box" },
  { value: "solid", label: "Solid colour" },
  { value: "noise", label: "Noise" },
];
const SOUNDS: { value: Sound; label: string }[] = [
  { value: "beep", label: "Sync beep every second" },
  { value: "stereo", label: "Left/right test" },
  { value: "tone", label: "Tone" },
  { value: "none", label: "None" },
];

const formatBytes = (bytes: number) =>
  bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.round(bytes / 1024)} KB`;
const exact = (bytes: number) => `${bytes.toLocaleString("en-US")} bytes`;

const save = (url: string, name: string) => {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
};

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="space-y-2">
    <div className="text-xs font-semibold uppercase tracking-wider text-white/50">{label}</div>
    {children}
  </div>
);

const FileLink = ({ name, label }: { name: string; label: string }) => (
  <a href={`${FOLDER}/${name}`} download={name} className={PILL}>
    <DownloadOutlined />
    {label}
  </a>
);

// shows a moment of the real file, and plays it while the pointer is over it
const Clip = ({ name, badge }: { name: string; badge: string }) => {
  const video = useRef<HTMLVideoElement>(null);
  return (
    <div className="relative aspect-video bg-black/90">
      <video
        ref={video}
        src={`${FOLDER}/${name}#t=3`}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={`Preview of ${name}`}
        onPointerEnter={() => video.current?.play().catch(() => {})}
        onPointerLeave={() => video.current?.pause()}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <span className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 rounded-md bg-black/80 px-2 py-0.5 text-xs font-bold text-white">
        {badge}
      </span>
    </div>
  );
};

// a still of one picture type, for the picker
const Thumbnail = ({ picture, color }: { picture: Picture; color: string }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context) return;
    createPainter(context, {
      width: 192, height: 108, fps: 30, seconds: 5, picture, color,
      sound: "none", timecode: false, frameNumber: false, label: "", container: "mp4",
    })(2.3, 0);
  }, [picture, color]);
  return <canvas ref={canvas} width={192} height={108} aria-hidden="true" className="w-full rounded-md" />;
};

// the video as it will look, running live before anything is recorded
const Monitor = ({ settings, recorded }: { settings: VideoSettings; recorded: number | null }) => {
  const canvas = useRef<HTMLCanvasElement>(null);
  const progress = useRef(recorded);
  progress.current = recorded;
  const scale = Math.min(1, 640 / Math.max(settings.width, settings.height));
  const width = Math.max(2, Math.round(settings.width * scale));
  const height = Math.max(2, Math.round(settings.height * scale));
  const key = JSON.stringify({ ...settings, width, height });

  useEffect(() => {
    const node = canvas.current;
    const context = node?.getContext("2d");
    if (!node || !context) return;
    const s: VideoSettings = JSON.parse(key);
    const paint = createPainter(context, s);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let visible = true;
    const observer = new IntersectionObserver(([entry]) => (visible = entry.isIntersecting));
    observer.observe(node);
    const start = performance.now();
    let last = 0;
    let request = 0;
    const tick = (now: number) => {
      request = requestAnimationFrame(tick);
      // slower while recording, so the recording gets the processor
      if (!visible || now - last < (progress.current === null ? 33 : 250)) return;
      last = now;
      const time =
        progress.current === null
          ? (Math.max(0, now - start) / 1000) % s.seconds
          : progress.current * s.seconds;
      paint(time, Math.floor(time * s.fps));
    };
    paint(0.5, 0);
    if (!still) request = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(request);
      observer.disconnect();
    };
  }, [key]);

  return (
    <canvas
      ref={canvas}
      width={width}
      height={height}
      role="img"
      aria-label="Live preview of your test video"
      className="max-h-[380px] max-w-full rounded-lg"
    />
  );
};

interface Output {
  url: string;
  name: string;
  size: number;
  codec: string;
  frames: number;
  expected: number;
  width: number;
  height: number;
  seconds: number;
}

const SampleVideoDownload = () => {
  const [tab, setTab] = useState<(typeof TABS)[number]>("By resolution");
  const [sizing, setSizing] = useState(0);

  const [preset, setPreset] = useState("1280x720");
  const [customWidth, setCustomWidth] = useState("800");
  const [customHeight, setCustomHeight] = useState("600");
  const [fps, setFps] = useState(30);
  const [seconds, setSeconds] = useState("10");
  const [picture, setPicture] = useState<Picture>("scene");
  const [color, setColor] = useState("#00da92");
  const [sound, setSound] = useState<Sound>("beep");
  const [timecode, setTimecode] = useState(true);
  const [frameNumber, setFrameNumber] = useState(true);
  const [label, setLabel] = useState("");
  const [container, setContainer] = useState<Container>("mp4");
  // null until the browser has been asked what it can record
  const [containers, setContainers] = useState<Container[] | null>(null);

  const [progress, setProgress] = useState<number | null>(null);
  const [output, setOutput] = useState<Output | null>(null);
  const [error, setError] = useState("");
  const [browser, setBrowser] = useState("chrome");
  const job = useRef<AbortController | null>(null);

  useEffect(() => {
    setBrowser(detectBrowser());
    const found = supportedContainers();
    setContainers(found);
    if (found.length) setContainer(found[0]);
    return () => job.current?.abort();
  }, []);

  useEffect(() => () => {
    if (output) URL.revokeObjectURL(output.url);
  }, [output]);

  const [width, height] =
    preset === "custom"
      ? [cleanSide(Number(customWidth)), cleanSide(Number(customHeight))]
      : preset.split("x").map(Number);
  const length = Math.min(MAX_SECONDS, Math.max(1, Math.round(Number(seconds)) || 1));
  const settings: VideoSettings = {
    width, height, fps, seconds: length, picture, color, sound,
    timecode, frameNumber, label: label.trim(), container,
  };

  const downloadSize = async (megabytes: number) => {
    setSizing(megabytes);
    setError("");
    try {
      const response = await fetch(`${FOLDER}/${FILES.sizeBase.name}`);
      if (!response.ok) throw new Error();
      const padded = await padMp4(await response.blob(), megabytes * 1048576, "zeros");
      const url = URL.createObjectURL(new Blob([padded], { type: "video/mp4" }));
      save(url, `sample-${megabytes}mb.mp4`);
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch {
      setError("The file could not be made. Check your connection and try again.");
    }
    setSizing(0);
  };

  const create = async () => {
    setSeconds(String(length));
    if (preset === "custom") {
      setCustomWidth(String(width));
      setCustomHeight(String(height));
    }
    setError("");
    setOutput(null);
    setProgress(0);
    const controller = new AbortController();
    job.current = controller;
    try {
      const result = await recordVideo(settings, setProgress, controller.signal);
      setOutput({
        url: URL.createObjectURL(result.blob),
        name: `test-video-${width}x${height}-${fps}fps-${length}s.${container}`,
        size: result.blob.size,
        codec: result.codec,
        frames: result.frames,
        expected: length * fps,
        width,
        height,
        seconds: length,
      });
    } catch (problem) {
      if ((problem as Error).name !== "AbortError") setError((problem as Error).message);
    }
    if (job.current === controller) setProgress(null);
  };

  const clear = () => {
    job.current?.abort();
    job.current = null;
    setProgress(null);
    setOutput(null);
    setError("");
  };

  const busy = progress !== null;

  return (
    <div className="md:mt-8 mt-4 text-white">
      <div className="w-full bg-[#FFFFFF1A] rounded-2xl shadow-lg p-4 md:p-8">
        <div className="md:w-[850px] max-w-full mx-auto space-y-8">
          {/* Part A: ready-made files */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-xl font-semibold">Ready-made downloads</div>
              <div role="tablist" className="flex gap-1 rounded-xl border border-white/10 bg-black/20 p-1">
                {TABS.map((name) => (
                  <button
                    key={name}
                    type="button"
                    role="tab"
                    aria-selected={tab === name}
                    onClick={() => setTab(name)}
                    className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors ${tab === name ? "bg-primary text-black" : "text-white/70"}`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>

            {tab === "By resolution" && (
              <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                {FILES.byResolution.map((item) => (
                  <li key={item.label} className="overflow-hidden rounded-xl border border-white/10 bg-black/20 transition-all hover:-translate-y-0.5 hover:border-primary">
                    <Clip name={item.mp4.name} badge={item.label} />
                    <div className="space-y-2 p-3">
                      <div className="font-semibold tabular-nums">{item.width} × {item.height}</div>
                      <div className="text-xs text-white/60">
                        MP4 {formatBytes(item.mp4.bytes)} · WebM {formatBytes(item.webm.bytes)}
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <FileLink name={item.mp4.name} label="MP4" />
                        <FileLink name={item.webm.name} label="WebM" />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            {tab === "By size" && (
              <ul className="space-y-2">
                {SIZE_FILES.map((megabytes) => (
                  <li key={megabytes}>
                    <button
                      type="button"
                      disabled={sizing > 0}
                      onClick={() => downloadSize(megabytes)}
                      className="group relative flex w-full items-center justify-between gap-3 overflow-hidden rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-left transition-colors hover:border-primary disabled:cursor-wait"
                    >
                      {/* the bar grows with the size, on a log scale so 1 MB still shows */}
                      <span
                        aria-hidden="true"
                        className="absolute inset-y-0 left-0 bg-primary/15"
                        style={{ width: `${8 + (Math.log10(megabytes) / 2) * 92}%` }}
                      />
                      <span className="relative">
                        <span className="block text-lg font-bold tabular-nums">{megabytes} MB MP4</span>
                        <span className="block text-xs text-white/60 tabular-nums">{exact(megabytes * 1048576)} · {FILES.seconds} s · 1080p</span>
                      </span>
                      <span className="relative flex items-center gap-1.5 text-sm font-semibold text-primary">
                        <DownloadOutlined />
                        {sizing === megabytes ? "Preparing…" : "Download"}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {tab === "By format" && (
              <ul className="grid grid-cols-2 gap-3 md:grid-cols-5">
                {FILES.byFormat.map((item) => (
                  <li key={item.format} className="flex flex-col items-center gap-2 rounded-xl border border-white/10 bg-black/20 p-4 text-center">
                    <div className="flex h-16 w-14 items-end justify-center rounded-lg rounded-tr-2xl border-2 border-primary bg-primary/10 pb-2 text-sm font-bold text-primary">
                      {item.format}
                    </div>
                    <div className="min-h-8 text-xs text-white/60">{item.codec}</div>
                    <div className="text-xs">
                      <span aria-hidden="true" className={`mr-1.5 inline-block h-2 w-2 rounded-full ${item.plays === "Yes" ? "bg-primary" : "bg-[#d97706]"}`} />
                      Plays: {item.plays}
                    </div>
                    <div className="text-xs text-white/50">{formatBytes(item.file.bytes)}</div>
                    <FileLink name={item.file.name} label="Download" />
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Part B: make your own */}
          <div className="border-t border-white/10 pt-6 space-y-5">
            <div>
              <div className="text-xl font-semibold">Make your own test video</div>
              <div className="text-sm text-white/60">The screen below shows your video live. Change anything, then record it.</div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/20 bg-black/90">
              <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2 text-xs text-white/70">
                <span className="flex items-center gap-2 font-bold tracking-wider">
                  <span aria-hidden="true" className={`h-2.5 w-2.5 rounded-full ${busy ? "animate-pulse bg-[#ef4444]" : "bg-primary"}`} />
                  {busy ? "REC" : output ? "RECORDED" : "LIVE PREVIEW"}
                </span>
                <span className="tabular-nums">{width} × {height} · {fps} fps · {length} s</span>
              </div>
              <div className="flex min-h-[240px] items-center justify-center p-3">
                {output ? (
                  <video src={output.url} controls playsInline className="max-h-[380px] max-w-full rounded-lg" />
                ) : (
                  <Monitor settings={settings} recorded={progress} />
                )}
              </div>
              <div
                role="progressbar"
                aria-label="Recording progress"
                aria-valuenow={Math.round((progress ?? 0) * 100)}
                aria-valuemin={0}
                aria-valuemax={100}
                className="h-1.5 bg-white/10"
              >
                <div className="h-full bg-primary transition-all" style={{ width: `${(progress ?? (output ? 1 : 0)) * 100}%` }} />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {output ? (
                <button type="button" onClick={() => save(output.url, output.name)} className={`${BUTTON} bg-primary hover:bg-primary/80 text-black`}>
                  <DownloadOutlined className="mr-2" />
                  Download
                </button>
              ) : (
                <button type="button" onClick={create} disabled={busy || containers?.length === 0} className={`${BUTTON} flex items-center gap-2 bg-primary hover:bg-primary/80 text-black`}>
                  <span aria-hidden="true" className="h-3 w-3 rounded-full bg-[#dc2626]" />
                  {busy ? `Recording… ${Math.round((progress ?? 0) * 100)}%` : "Create video"}
                </button>
              )}
              <button type="button" onClick={clear} disabled={!busy && !output && !error} className={`${BUTTON} border border-white/20 text-white/70`}>
                Clear
              </button>
            </div>
            <p className="text-center text-xs text-white/60">
              Recording takes as long as the video, plus a short warm-up. Nothing is uploaded.
            </p>

            {containers?.length === 0 && (
              <p className="text-center text-sm text-[#d97706]">This browser cannot record video. The ready-made downloads above still work.</p>
            )}
            {error && <p role="alert" className="text-center text-sm text-[#d97706]">{error}</p>}

            {output && (
              <div className="rounded-xl border border-white/10 bg-black/20 p-4">
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
                  {[
                    ["File name", output.name],
                    ["Size", `${formatBytes(output.size)} (${exact(output.size)})`],
                    ["Resolution", `${output.width} × ${output.height}`],
                    ["Duration", `${output.seconds} s`],
                    ["Codec", output.codec],
                  ].map(([term, value]) => (
                    <React.Fragment key={term}>
                      <dt className="text-white/60">{term}</dt>
                      <dd className="break-all">{value}</dd>
                    </React.Fragment>
                  ))}
                </dl>
                {output.frames < output.expected * 0.95 && (
                  <p className="mt-3 text-xs text-[#d97706]">
                    This device drew {output.frames} of {output.expected} frames. Use a smaller size or frame rate for a smooth video.
                  </p>
                )}
              </div>
            )}

            {/* settings are locked while recording, and until the result is cleared */}
            <fieldset disabled={busy || !!output} className="space-y-5 disabled:opacity-40">
              <Field label="Picture">
                <div className="grid grid-cols-3 gap-2 md:grid-cols-6">
                  {PICTURES.map((item) => (
                    <button key={item.value} type="button" aria-pressed={picture === item.value} onClick={() => setPicture(item.value)} className={`${chip(picture === item.value)} !p-1.5 space-y-1`}>
                      <Thumbnail picture={item.value} color={color} />
                      <span className="block text-xs">{item.label}</span>
                    </button>
                  ))}
                </div>
                {picture === "solid" && (
                  <label className="flex items-center gap-2 text-sm text-white/70">
                    Colour
                    <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="h-9 w-14 cursor-pointer rounded border border-white/20 bg-black/90" />
                  </label>
                )}
              </Field>

              <Field label="Size">
                <div className="flex flex-wrap gap-2">
                  {SIZES.map((item) => (
                    <button key={item.value} type="button" aria-pressed={preset === item.value} onClick={() => setPreset(item.value)} className={chip(preset === item.value)}>
                      {item.label}
                    </button>
                  ))}
                </div>
                {preset === "custom" && (
                  <div className="grid grid-cols-2 gap-3 md:w-1/2">
                    <input type="number" min={MIN_SIDE} max={MAX_SIDE} aria-label="Width" value={customWidth} onChange={(e) => setCustomWidth(e.target.value)} className={INPUT} />
                    <input type="number" min={MIN_SIDE} max={MAX_SIDE} aria-label="Height" value={customHeight} onChange={(e) => setCustomHeight(e.target.value)} className={INPUT} />
                  </div>
                )}
              </Field>

              <div className="grid gap-5 md:grid-cols-2">
                <Field label="Sound">
                  <div className="flex flex-wrap gap-2">
                    {SOUNDS.map((item) => (
                      <button key={item.value} type="button" aria-pressed={sound === item.value} onClick={() => setSound(item.value)} className={chip(sound === item.value)}>
                        {item.label}
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label="Frame rate">
                  <div className="flex flex-wrap gap-2">
                    {[15, 24, 25, 30, 50, 60].map((value) => (
                      <button key={value} type="button" aria-pressed={fps === value} onClick={() => setFps(value)} className={chip(fps === value)}>
                        {value} fps
                      </button>
                    ))}
                  </div>
                </Field>
                <Field label={`Duration (1 to ${MAX_SECONDS} seconds)`}>
                  <div className="flex items-center gap-3">
                    <input type="range" min={1} max={MAX_SECONDS} aria-label="Duration slider" value={length} onChange={(e) => setSeconds(e.target.value)} className="w-full accent-primary" />
                    <input type="number" min={1} max={MAX_SECONDS} aria-label="Duration in seconds" value={seconds} onChange={(e) => setSeconds(e.target.value)} className={`${INPUT} !w-20`} />
                  </div>
                </Field>
                <Field label="Format">
                  <div className="flex gap-2">
                    {(containers ?? ["mp4", "webm"]).map((value) => (
                      <button key={value} type="button" aria-pressed={container === value} onClick={() => setContainer(value)} className={chip(container === value)}>
                        {value === "mp4" ? "MP4" : "WebM"}
                      </button>
                    ))}
                  </div>
                </Field>
              </div>

              <Field label="Overlays">
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" aria-pressed={timecode} onClick={() => setTimecode(!timecode)} className={chip(timecode)}>
                    Timecode
                  </button>
                  <button type="button" aria-pressed={frameNumber} onClick={() => setFrameNumber(!frameNumber)} className={chip(frameNumber)}>
                    Frame number
                  </button>
                  <input type="text" maxLength={40} aria-label="Your label" placeholder="Your label, e.g. build 4.12" value={label} onChange={(e) => setLabel(e.target.value)} className={`${INPUT} flex-1 min-w-48`} />
                </div>
              </Field>
            </fieldset>

            <p className="text-center text-sm text-white/70">
              Video won&apos;t play or upload? BetterBugs records your screen with the console error and the failed request, so your developer sees exactly what broke.{" "}
              <Link
                target="_blank"
                href={Extension_URL}
                onClick={() =>
                  trackEvent("add_to_chrome_click", {
                    page_type: PAGE_TYPE,
                    platform: getRuntimePlatform(),
                    section_name: "Tool Output CTA",
                    cta_text: browser === "edge" ? "Add to Edge" : "Add to Chrome",
                  })
                }
                className="text-primary font-semibold hover:underline"
              >
                {browser === "edge" ? "Add to Edge" : "Add to Chrome"} – Free
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SampleVideoDownload;
