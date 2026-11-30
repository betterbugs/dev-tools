'use client';
import React, { useEffect, useRef, useState } from 'react';
import Editor, { type BeforeMount } from '@monaco-editor/react';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useTheme } from '@/app/contexts/themeContext';
import styles from "../../developmentToolsStyles.module.scss";

// Behaviour is unchanged from the previous version of this tool: it parses the input as JSON
// and re-serialises it without whitespace.
const SAMPLE = `{
  "name": "BetterBugs",
  "tools": 182,
  "free": true,
  "tags": ["json", "minify", "dev"]
}`;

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

const language: string = 'json';
const outputLanguage = undefined as string | undefined;
const inputLabel: string = 'Input JS';
const outputLabel: string = 'Minified JS';
const actionLabel: string = 'Minify';
const transform: (input: string) => string = (input: string) => JSON.stringify(JSON.parse(input));
const sample: string | undefined = SAMPLE;
const emptyMessage: string = 'Input JSON cannot be empty.';
const successMessage: string | undefined = 'JSON successfully minified!';
const errorMessage: string = 'Invalid JSON input. Please fix it and try again.';
const fileName: string = 'minified.js';
const mime: string = 'text/javascript';
const allowUpload: boolean = false;
const uploadAccept = undefined as string | undefined;
const uploadExtensions = undefined as string[] | undefined;
const validateUpload = undefined as ((content: string) => void) | undefined;
const outputControls = undefined as React.ReactNode;
const inputControls = undefined as React.ReactNode;
const rerunKey = undefined as unknown;
const showSavings: boolean = true;

/**
 * Split view: Monaco editor for the input on the left, the read-only result on the right.
 * The result follows the input as you type; the main button runs it with a toast.
 */
const JavascriptMinifierComponent = () => {
  const { isLightTheme } = useTheme();
  const [input, setInput] = useState('');
  const [output, setOutput] = useState('');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<number>(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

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
        {inputControls && <div className={styles.cxControls}>{inputControls}</div>}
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

export default JavascriptMinifierComponent;
