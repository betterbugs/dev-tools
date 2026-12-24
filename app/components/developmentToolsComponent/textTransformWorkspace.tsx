'use client';
import React, { useEffect, useRef, useState } from 'react';

type Props = {
  fileName: string;
  inputLabel?: string;
  outputLabel?: string;
  transform: (value: string) => string;
  sample: string;
};

const HEADING = "[font-family:var(--font-heading),'Manrope',sans-serif]";
const BTN =
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full font-semibold transition duration-200 active:scale-[0.97] disabled:cursor-default disabled:opacity-40';
const BTN_SM = `${BTN} h-[34px] border border-white/15 px-3 text-[13px] font-medium text-white/60 hover:border-white/40 hover:text-white`;
const TEXTAREA =
  "block min-h-[clamp(220px,30vh,320px)] w-full flex-1 resize-y !border-0 !bg-transparent px-[18px] pb-[18px] pt-3.5 font-mono text-[15px] leading-[1.6] !text-white caret-primary outline-none !shadow-none placeholder:text-white/35";
const META = 'text-xs tabular-nums text-white/40';

const count = (s: string) => {
  const words = s.trim() ? s.trim().split(/\s+/).length : 0;
  const lines = s ? s.split('\n').length : 0;
  return `${s.length.toLocaleString()} chars · ${words} words · ${lines} lines`;
};

const TextTransformWorkspace = ({
  fileName,
  inputLabel = 'Input Text here:',
  outputLabel = 'Converted Text:',
  transform,
  sample,
}: Props) => {
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [live, setLive] = useState(true);
  const [copied, setCopied] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const notify = (message: string) => {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(''), 1400);
  };

  const run = (value = input) => setOutput(transform(value));

  const change = (value: string) => {
    setInput(value);
    if (live) run(value);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      notify('Copy failed');
    }
  };

  const paste = async () => {
    try {
      change(await navigator.clipboard.readText());
    } catch {
      notify('Press Ctrl/Cmd+V to paste');
    }
  };

  const download = () => {
    if (!output) return notify('Nothing to download yet');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([output], { type: 'text/plain' }));
    a.download = `${fileName}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  return (
    <div
      role="region"
      aria-label="Tool"
      className="mx-auto max-w-[1180px] overflow-hidden rounded-[20px] border border-white/15 bg-[#0a0a0a] text-left shadow-[0_50px_140px_-50px_rgba(0,218,146,0.35)]"
    >
      <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-3 text-[13px] text-white/60">
        <span className="flex gap-1.5" aria-hidden="true">
          <i className="h-[9px] w-[9px] rounded-full bg-[#2c2c2c]" />
          <i className="h-[9px] w-[9px] rounded-full bg-[#2c2c2c]" />
          <i className="h-[9px] w-[9px] rounded-full bg-[#2c2c2c]" />
        </span>
        <span className="ml-1.5 min-w-0 truncate font-mono text-xs text-white/75">{fileName}</span>
        <span className="flex-1" />
        <label className="inline-flex shrink-0 cursor-pointer select-none items-center gap-2 whitespace-nowrap">
          <input
            type="checkbox"
            checked={live}
            onChange={e => {
              setLive(e.target.checked);
              if (e.target.checked) run();
            }}
            className="relative !m-0 h-[18px] w-8 cursor-pointer appearance-none rounded-full bg-[#2a2a2a] transition-colors duration-200 after:absolute after:left-0.5 after:top-0.5 after:h-3.5 after:w-3.5 after:rounded-full after:bg-white after:transition-transform after:duration-200 after:content-[''] checked:bg-primary checked:after:translate-x-3.5"
          />
          Convert as I type
        </label>
      </div>

      <div className="grid grid-cols-1 min-[860px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        {/* input */}
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1 px-4 pt-3.5 min-[480px]:px-[18px]">
            <h2 className={`${HEADING} !m-0 !text-base !font-medium tracking-[-0.02em]`}>
              <label htmlFor="tt-input">{inputLabel}</label>
            </h2>
            <span className={META}>{count(input)}</span>
          </div>
          <textarea
            id="tt-input"
            value={input}
            spellCheck={false}
            placeholder="Type or paste your text here..."
            onChange={e => change(e.target.value)}
            onKeyDown={e => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                run();
              }
            }}
            className={TEXTAREA}
          />
          <div className="flex flex-wrap items-center gap-2 border-t border-white/10 px-[18px] pb-4 pt-3">
            <button type="button" className={BTN_SM} onClick={() => change(sample)}>
              Try a sample
            </button>
            <button type="button" className={BTN_SM} onClick={paste}>
              Paste
            </button>
            <span className="flex-1" />
            <button
              type="button"
              disabled={!input && !output}
              onClick={() => {
                setInput('');
                setOutput('');
              }}
              className={`${BTN} h-[42px] border border-[rgba(240,93,93,0.45)] bg-[rgba(240,93,93,0.06)] px-[18px] text-sm text-[#ff9a9a] hover:border-[#f05d5d] hover:bg-[rgba(240,93,93,0.14)]`}
            >
              Clear
            </button>
          </div>
        </div>

        {/* convert */}
        <div className="flex items-center justify-center gap-2.5 border-y border-white/10 bg-white/[0.015] px-3.5 py-4 min-[860px]:flex-col min-[860px]:border-x min-[860px]:border-y-0">
          <button
            type="button"
            onClick={() => {
              run();
              if (input) notify('Converted');
            }}
            className={`${BTN} h-[42px] bg-primary pl-[18px] pr-[7px] text-sm !text-black hover:bg-[#2ef0ad]`}
          >
            Convert
            <span className="grid h-7 w-7 place-items-center rounded-full bg-black text-white">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </span>
          </button>
        </div>

        {/* output */}
        <div className="flex min-w-0 flex-col">
          <div className="flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1 px-4 pt-3.5 min-[480px]:px-[18px]">
            <h3 className={`${HEADING} !m-0 !text-base !font-medium tracking-[-0.02em]`}>
              <label htmlFor="tt-output">{outputLabel}</label>
            </h3>
            <span className={META}>{count(output)}</span>
          </div>
          <textarea
            id="tt-output"
            value={output}
            readOnly
            spellCheck={false}
            placeholder="Your converted text appears here."
            className={`${TEXTAREA} !text-[#d8fff0]`}
          />
          <div className="flex flex-wrap items-center gap-2 border-t border-white/10 px-[18px] pb-4 pt-3">
            <button type="button" className={BTN_SM} onClick={download}>
              Download .txt
            </button>
            <span className="flex-1" />
            <button
              type="button"
              disabled={!output}
              onClick={copy}
              className={`${BTN} h-[42px] px-[18px] text-sm !text-black ${copied ? 'bg-primary' : 'bg-white'}`}
            >
              {copied ? 'Copied ✓' : 'Copy'}
            </button>
          </div>
        </div>
      </div>

      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-7 left-1/2 z-[80] flex -translate-x-1/2 items-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-semibold text-black transition-all duration-300 ${toast ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'}`}
      >
        {toast}
      </div>
    </div>
  );
};

export default TextTransformWorkspace;
