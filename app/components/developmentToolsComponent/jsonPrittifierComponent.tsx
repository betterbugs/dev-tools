'use client';
import React, { useEffect, useRef, useState } from 'react';
import Editor, { type BeforeMount } from '@monaco-editor/react';
import { toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useTheme } from '@/app/contexts/themeContext';
import styles from "../../developmentToolsStyles.module.scss";

const SAMPLE = '{"name":"BetterBugs","tools":182,"free":true,"tags":["json","prettify","dev"]}';

/** 1–4 space picker for the output header of formatters */
const IndentPicker = ({
  value,
  onChange,
}: {
  value: number | string;
  onChange: (value: number | string) => void;
}) => (
  <div className={styles.cxSegment} role="group" aria-label="Indentation">
    {[1, 2, 3, 4, '\t'].map(n => (
      <button
        key={String(n)}
        type="button"
        aria-pressed={value === n}
        title={n === '\t' ? 'Tab' : `${n} ${n === 1 ? 'space' : 'spaces'}`}
        onClick={() => onChange(n)}
      >
        {n === '\t' ? 'Tab' : n}
      </button>
    ))}
  </div>
);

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

// recursively sorts object keys alphabetically
const sortDeep = (value: any): any =>
  Array.isArray(value)
    ? value.map(sortDeep)
    : value && typeof value === 'object'
      ? Object.fromEntries(Object.keys(value).sort().map(k => [k, sortDeep(value[k])]))
      : value;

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
const inputLabel: string = 'Input JSON';
const outputLabel: string = 'Prettified JSON';
const actionLabel: string = 'Prettify';
const sample: string | undefined = SAMPLE;
const emptyMessage: string = 'Input JSON cannot be empty.';
const successMessage: string | undefined = 'JSON successfully prettified!';
const errorMessage: string = 'Invalid JSON input. Please fix it and try again.';
const fileName: string = 'prettified.json';
const mime: string = 'application/json';
const allowUpload: boolean = true;
const uploadAccept: string | undefined = 'application/json';
const uploadExtensions = undefined as string[] | undefined;
const validateUpload: ((content: string) => void) | undefined = (content: string) => { JSON.parse(content); };
const showSavings: boolean = false;

/**
 * Split view: Monaco editor for the input on the left, the read-only result on the right.
 * The result follows the input as you type; the main button runs it with a toast.
 */
const JsonPrettifierComponent = () => {
  const [indentation, setIndentation] = useState<number | string>(2);
  const [sortKeys, setSortKeys] = useState(false);
  const transform = (input: string) => {
    const parsed = JSON.parse(input);
    return JSON.stringify(sortKeys ? sortDeep(parsed) : parsed, null, indentation);
  };
  const inputControls = <OptionSwitch label="Sort keys A–Z" checked={sortKeys} onChange={setSortKeys} />;
  const outputControls = <IndentPicker value={indentation} onChange={setIndentation} />;
  const rerunKey: unknown = `${String(indentation)}|${sortKeys}`;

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

export default JsonPrettifierComponent;
