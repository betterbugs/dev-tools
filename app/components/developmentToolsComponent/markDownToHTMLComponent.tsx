'use client';
import React, { useEffect, useRef, useState } from 'react';
import Editor, { type BeforeMount } from '@monaco-editor/react';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useTheme } from '@/app/contexts/themeContext';
import { marked } from "marked";
import styles from "../../developmentToolsStyles.module.scss";

const SAMPLE = `# Hello, BetterBugs

Turn **Markdown** into _HTML_ in one click.

- Headings
- Lists
- [Links](https://betterbugs.io)
`;

const restoreHtmlClasses = (markdown: string) =>
  markdown.replace(/(.*)<!-- classes: (.*?) -->/g, (content: string, classes: string) => {
    // Wrap the content in a div with the restored classes
    return `<div class="${classes}">${content}</div>`;
  });

/** on/off switch used for tool options */
const OptionSwitch = ({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) => (
  <button type="button" role="switch" aria-checked={checked} className={styles.cxSwitch} onClick={() => onChange(!checked)}>
    <i />
    {label}
  </button>
);

const Segment = <T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) => (
  <div className={styles.cxGroup} role="group" aria-label={label}>
    <span>{label}</span>
    <div className={styles.cxSegment}>
      {options.map(o => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  </div>
);

const ArrowRight = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

// Transparent editor background, so the editors sit flat on the tool surface.
const defineThemes: BeforeMount = monaco => {
  monaco.editor.defineTheme('bb-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [],
    colors: {
      'editor.background': '#00000000',
      'editorGutter.background': '#00000000',
      'editor.lineHighlightBackground': '#ffffff08',
      'editorLineNumber.foreground': '#ffffff55',
      'editorLineNumber.activeForeground': '#00da92',
      'editorCursor.foreground': '#00da92',
      'scrollbarSlider.background': '#ffffff22',
    },
  });
  monaco.editor.defineTheme('bb-light', {
    base: 'vs',
    inherit: true,
    rules: [],
    colors: {
      'editor.background': '#00000000',
      'editorGutter.background': '#00000000',
      'editor.lineHighlightBackground': '#11182708',
      'editorLineNumber.foreground': '#6b7280',
      'editorLineNumber.activeForeground': '#059669',
      'editorCursor.foreground': '#059669',
    },
  });
};

const Loading = () => <div className={styles.cxLoading}>Loading editor…</div>;

const sizeOf = (text: string) => ({
  lines: text ? text.split('\n').length : 0,
  chars: text.length,
});

const language: string = 'markdown';
const outputLanguage: string | undefined = 'html';
const inputLabel: string = 'Input Markdown';
const outputLabel: string = 'HTML output';
const actionLabel: string = 'Convert';
const sample: string | undefined = SAMPLE;
const emptyMessage: string = 'Please enter some Markdown to convert!';
const successMessage: string | undefined = 'Conversion successful!';
const errorMessage: string = 'Could not convert this Markdown. Please check it and try again.';
const fileName: string = 'converted.html';
const mime: string = 'text/html';
const allowUpload: boolean = true;
const uploadAccept: string | undefined = '.md,text/markdown';
const uploadExtensions: string[] | undefined = ['md'];
const validateUpload = undefined as ((content: string) => void) | undefined;
const showSavings: boolean = false;

/**
 * Split view: Monaco editor for the input on the left, the read-only result on the right.
 * The result follows the input as you type; the main button runs it with a toast.
 */
// styles for the live preview (the preview runs in a sandboxed iframe: no scripts)
const PREVIEW_STYLE =
  '<style>body{font:16px/1.65 system-ui,sans-serif;color:#111827;background:#fff;padding:20px;margin:0}img{max-width:100%}pre,code{background:#f3f4f6;border-radius:6px}pre{padding:12px;overflow:auto}code{padding:2px 5px}blockquote{margin-left:0;padding-left:14px;border-left:4px solid #d1d5db;color:#4b5563}table{border-collapse:collapse}td,th{border:1px solid #d1d5db;padding:6px 10px}</style>';

const wrapDocument = (body: string) =>
  '<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="utf-8">\n  <meta name="viewport" content="width=device-width, initial-scale=1">\n  <title>Document</title>\n</head>\n<body>\n' +
  body +
  '\n</body>\n</html>';

const MarkDownToHtmlComponent = () => {
  const [gfm, setGfm] = useState(true);
  const [breaks, setBreaks] = useState(false);
  const [fullDoc, setFullDoc] = useState(false);
  const [view, setView] = useState<'code' | 'preview'>('code');

  const transform = (markdown: string) => {
    const html = marked.parse(restoreHtmlClasses(markdown), { async: false, gfm, breaks }) as string;
    return fullDoc ? wrapDocument(html) : html;
  };

  const inputControls = (
    <>
      <div className={styles.cxSection}>
        <h5>Markdown</h5>
        <div className={styles.cxGrid}>
          <OptionSwitch label="GitHub flavored" checked={gfm} onChange={setGfm} />
          <OptionSwitch label="Line breaks as <br>" checked={breaks} onChange={setBreaks} />
        </div>
      </div>
      <div className={styles.cxSection}>
        <h5>Output</h5>
        <div className={styles.cxGrid}>
          <OptionSwitch label="Full HTML document" checked={fullDoc} onChange={setFullDoc} />
        </div>
      </div>
    </>
  );
  const outputControls = (
    <Segment
      label="View"
      value={view}
      options={[{ value: 'code', label: 'Code' }, { value: 'preview', label: 'Preview' }]}
      onChange={setView}
    />
  );
  const rerunKey: unknown = [gfm, breaks, fullDoc].join();
  const { isLightTheme } = useTheme();
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [copied, setCopied] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // close the options dropdown on an outside click or Escape
  useEffect(() => {
    if (!optionsOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element).closest('[data-options]')) setOptionsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOptionsOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [optionsOpen]);

  const run = (silent = false) => {
    if (!input.trim()) {
      if (!silent) toast.error(emptyMessage);
      return;
    }
    try {
      setOutput(transform(input));
      setError(null);
      if (!silent && successMessage) toast.success(successMessage);
    } catch {
      toast.error(errorMessage);
    }
  };

  // Live mode: the result follows the input (and e.g. the indentation) as you type.
  // Invalid input keeps the last good result and shows the reason under the editor.
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (!input.trim()) {
        setOutput('');
        setError(null);
        return;
      }
      try {
        setOutput(transform(input));
        setError(null);
      } catch (e) {
        setError(e instanceof Error ? e.message : errorMessage);
      }
    }, 250);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [input, rerunKey]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable: nothing to do */
    }
  };

  const download = () => {
    const url = URL.createObjectURL(new Blob([output], { type: mime }));
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // lets the same file be chosen again
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (uploadExtensions && !uploadExtensions.includes(ext)) {
      toast.error(`Only .${uploadExtensions.join(', .')} files are allowed!`);
      return;
    }
    const reader = new FileReader();
    reader.onload = ev => {
      const content = String(ev.target?.result ?? '');
      try {
        validateUpload?.(content);
        setInput(content);
        toast.success('File uploaded successfully!');
      } catch {
        toast.error('The uploaded file is not valid. Please check it and try again.');
      }
    };
    reader.onerror = () => toast.error('An error occurred while reading the file.');
    reader.readAsText(file);
  };

  const inSize = sizeOf(input);
  const outSize = sizeOf(output);
  const saved =
    showSavings && input.length > 0 && output.length > 0 && output.length < input.length
      ? Math.round((1 - output.length / input.length) * 100)
      : 0;

  const theme = isLightTheme ? 'bb-light' : 'bb-dark';
  const editorOptions = {
    minimap: { enabled: false },
    fontSize: 14,
    lineHeight: 22,
    scrollBeyondLastLine: false,
    wordWrap: 'on' as const,
    automaticLayout: true,
    padding: { top: 12, bottom: 12 },
    overviewRulerLanes: 0,
    renderLineHighlight: 'none' as const,
    scrollbar: { vertical: 'auto' as const, horizontal: 'auto' as const },
  };

  return (
    <div className={styles.tcTool} data-bleed="true">
      <section className={styles.tcPane}>
        <header className={styles.tcHead}>
          <label>{inputLabel}</label>
          <div className={styles.tcActions}>
            {inputControls && (
              <button
                type="button"
                data-options
                aria-expanded={optionsOpen}
                className={styles.cxOptionsBtn}
                onClick={() => setOptionsOpen(o => !o)}
              >
                Options
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M2 3.5 5 6.5 8 3.5" />
                </svg>
              </button>
            )}
            {allowUpload && (
              <>
                <button type="button" onClick={() => fileRef.current?.click()}>
                  Upload
                </button>
                <input
                  ref={fileRef}
                  type="file"
                  accept={uploadAccept}
                  onChange={onFile}
                  className={styles.cxHidden}
                  tabIndex={-1}
                />
              </>
            )}
            {sample && (
              <button type="button" onClick={() => setInput(sample)}>
                Sample
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setInput('');
                setOutput('');
                setError(null);
              }}
              disabled={!input && !output}
            >
              Clear
            </button>
            <button type="button" className={styles.tcPrimary} onClick={() => run()} disabled={!input}>
              {actionLabel}
            </button>
          </div>
        </header>
        {inputControls && optionsOpen && (
          <div className={styles.cxPopover} data-options role="dialog" aria-label="Options">
            {inputControls}
          </div>
        )}
        <div className={styles.cxEditor}>
          <Editor
            height="100%"
            language={language}
            value={input}
            onChange={value => setInput(value ?? '')}
            theme={theme}
            beforeMount={defineThemes}
            loading={<Loading />}
            options={editorOptions}
          />
        </div>
        <div className={styles.tcStatus}>
          <span>
            <b>{inSize.lines}</b> {inSize.lines === 1 ? 'line' : 'lines'}
          </span>
          <span>
            <b>{inSize.chars}</b> {inSize.chars === 1 ? 'char' : 'chars'}
          </span>
          {error && (
            <span className={styles.cxError} title={error}>
              ⚠ {error}
            </span>
          )}
        </div>
      </section>

      <div className={styles.tcDivider} aria-hidden="true">
        <span>
          <ArrowRight />
        </span>
      </div>

      <section className={styles.tcPane} data-out="true">
        <header className={styles.tcHead}>
          <label>{outputLabel}</label>
          <div className={styles.tcActions}>
            {outputControls}
            <button type="button" onClick={download} disabled={!output}>
              Download
            </button>
            <button type="button" className={styles.tcPrimary} onClick={copy} disabled={!output}>
              {copied ? 'Copied ✓' : 'Copy'}
            </button>
          </div>
        </header>
        {view === 'preview' ? (
          <iframe
            className={styles.cxPreview}
            title="HTML preview"
            sandbox=""
            srcDoc={PREVIEW_STYLE + output}
          />
        ) : (
          <div className={styles.cxEditor}>
            <Editor
              height="100%"
              language={outputLanguage ?? language}
              value={output}
              theme={theme}
              beforeMount={defineThemes}
              loading={<Loading />}
              options={{ ...editorOptions, readOnly: true, domReadOnly: true }}
            />
          </div>
        )}
        <div className={styles.tcStatus}>
          <span>
            <b>{outSize.lines}</b> {outSize.lines === 1 ? 'line' : 'lines'}
          </span>
          <span>
            <b>{outSize.chars}</b> {outSize.chars === 1 ? 'char' : 'chars'}
          </span>
          {saved > 0 && <span className={styles.cxSaved}>−{saved}% smaller</span>}
        </div>
      </section>

    </div>
  );
};

export default MarkDownToHtmlComponent;
