'use client';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import styles from './listingStyles.module.scss';
import { dmSans } from './libs/dmSans';
import markAsset from './assets/bb-mark.svg';
import { PAINT, paintCanvas, type PaintOptions } from './libs/paintCanvas';
import SEOComponent from './components/theme/SEOComponent/SEOComponent';
import { developmentToolsCategoryContent, SEO_META } from './libs/constants';
import NoDataIcon from './components/theme/Icon/noDataIcon';
import TextLabIcon from './components/theme/Icon/textLabIcon';
import CodeForgeIcon from './components/theme/Icon/codeForgeIcon';
import ConvertXIcon from './components/theme/Icon/convertXIcon';
import GenieIcon from './components/theme/Icon/genieIcon';
import DevUtilsIcon from './components/theme/Icon/devUtilsIcon';


const CATEGORY_GROUPS = [
  'Text Lab',
  'Code Forge',
  'ConvertX',
  'Genie Hub',
  'Dev Utils',
] as const;

type CategoryGroup = (typeof CATEGORY_GROUPS)[number];

// Basis (type) filters
const BASIS = [
  'All',
  'Formatters/Beautifiers',
  'Converters',
  'Encoding/Decoding',
  'Generators',
  'Color/Image',
  'Minifiers/Compressors',
  'Validators/Checkers',
  'Date/Time',
] as const;

type BasisType = (typeof BASIS)[number];

const classify = (title: string, url: string): CategoryGroup => {
  const t = `${title} ${url}`.toLowerCase();
  if (
    t.includes('generator') ||
    t.includes('random') ||
    t.includes('lorem') ||
    t.includes('placeholder')
  )
    return 'Genie Hub';

  if (
    t.includes('convert') ||
    t.includes('converter') ||
    t.includes('to ') ||
    t.includes('px-to') ||
    t.includes('rem-to') ||
    t.includes('-to-')
  )
    return 'ConvertX';

  if (
    t.includes('minify') ||
    t.includes('prettify') ||
    t.includes('formatter') ||
    t.includes('beautifier') ||
    t.includes('obfuscator') ||
    t.includes('html') ||
    t.includes('css') ||
    t.includes('xml') ||
    t.includes('json') ||
    t.includes('sql') ||
    t.includes('js')
  )
    return 'Code Forge';

  if (
    t.includes('text') ||
    t.includes('word') ||
    t.includes('sentence') ||
    t.includes('character') ||
    t.includes('case')
  )
    return 'Text Lab';

  return 'Dev Utils';
};

const classifyBasis = (title: string, url: string): BasisType => {
  const t = `${title} ${url}`.toLowerCase();
  if (
    t.includes('convert') ||
    t.includes('converter') ||
    t.includes('-to-') ||
    /\w+\s+to\s+\w+/.test(t)
  )
    return 'Converters';

  if (t.includes('generator') || t.includes('random')) return 'Generators';

  if (t.includes('color') || t.includes('image')) return 'Color/Image';

  if (
    t.includes('format') ||
    t.includes('prettify') ||
    t.includes('beautifier')
  )
    return 'Formatters/Beautifiers';

  if (t.includes('minify') || t.includes('compress'))
    return 'Minifiers/Compressors';

  if (t.includes('validator') || t.includes('validate') || t.includes('check'))
    return 'Validators/Checkers';

  if (t.includes('base64') || t.includes('encode') || t.includes('decode'))
    return 'Encoding/Decoding';

  if (t.includes('date') || t.includes('time')) return 'Date/Time';

  return 'All';
};

const CATEGORY_ICONS: Record<
  CategoryGroup,
  React.ComponentType<{ className?: string }>
> = {
  'Text Lab': TextLabIcon,
  'Code Forge': CodeForgeIcon,
  ConvertX: ConvertXIcon,
  'Genie Hub': GenieIcon,
  'Dev Utils': DevUtilsIcon,
};

type SortKey = 'default' | 'az' | 'za';
type ViewMode = 'grid' | 'list';

const QUICK_SEARCHES = ['JSON', 'Base64', 'Color', 'Case', 'Timestamp', 'URL'];
const FAVORITES_KEY = 'favoriteTools';
const RECENT_KEY = 'recentTools';
const MAX_RECENT = 8;
const SIGNUP_URL = 'https://app.betterbugs.io/login';

// Same painted sky as the betterbugs.io hero, without the ridge line
const HERO_PAINT: PaintOptions = { ...PAINT.tall, tallK: 1, ridges: [], peak: undefined };

// Warm dusk sky for the closing call to action
const CTA_PAINT: PaintOptions = { ...PAINT.cta, ridges: [] };

const initials = (title: string) => {
  const words = title.replace(/[^a-zA-Z0-9 ]/g, '').split(' ').filter(Boolean);
  if (words.length === 0) return '·';
  if (words.length === 1) return words[0].slice(0, 2);
  return (words[0][0] + words[1][0]).toUpperCase();
};

const plainText = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, max).trimEnd()}…` : text;

const readList = (key: string): string[] => {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed)
      ? parsed.filter((x: unknown) => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
};

const writeList = (key: string, list: string[]) => {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch (error) {
    console.error(`Failed to save ${key} to localStorage:`, error);
  }
};

const useCountUp = (target: number, duration = 1200) => {
  const [value, setValue] = useState(0);
  useEffect(() => {
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return value;
};

interface ToolItem {
  url: string;
  title: string;
  description: string;
  __group: CategoryGroup;
  __basis: BasisType;
}

const ArrowIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
);

const StarIcon = ({ filled }: { filled: boolean }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

const Page = () => {
  const searchRef = useRef<HTMLInputElement>(null);
  const paintRef = useRef<HTMLCanvasElement>(null);
  const ctaPaintRef = useRef<HTMLCanvasElement>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryGroup | null>(null);
  const [selectedBasis, setSelectedBasis] = useState<BasisType>('All');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [sort, setSort] = useState<SortKey>('default');
  const [view, setView] = useState<ViewMode>('grid');
  const [placeholderIdx, setPlaceholderIdx] = useState(0);

  // Hydrate persisted state after mount (static export → avoid SSR mismatch)
  useEffect(() => {
    setFavorites(readList(FAVORITES_KEY));
    setRecent(readList(RECENT_KEY));
    try {
      const savedView = localStorage.getItem('toolsView');
      if (savedView === 'grid' || savedView === 'list') setView(savedView);
    } catch {
      /* ignore */
    }
  }, []);

  // Paint the hero backdrop after mount and repaint when the hero is resized
  useEffect(() => {
    const cv = paintRef.current;
    const cta = ctaPaintRef.current;
    if (!cv) return;
    const paint = () => {
      paintCanvas(cv, HERO_PAINT);
      if (cta) paintCanvas(cta, CTA_PAINT);
    };
    paint();
    let timer = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(paint, 150);
    });
    ro.observe(cv);
    if (cta) ro.observe(cta);
    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
    };
  }, []);

  // "/" focuses the search box
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing =
        el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
      if (e.key === '/' && !typing) {
        e.preventDefault();
        searchRef.current?.focus();
      }
      if (e.key === 'Escape' && document.activeElement === searchRef.current) {
        searchRef.current?.blur();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const itemsWithMeta: ToolItem[] = useMemo(() => {
    // The source data lists some tools (e.g. /url-encode) in more than one
    // category, so keep only the first occurrence of each URL.
    const seen = new Set<string>();
    return Object.values(developmentToolsCategoryContent || {})
      .flatMap(arr => (arr as any[]) || [])
      .filter((item: any) => {
        const url = item?.url || '';
        if (!url || seen.has(url)) return false;
        seen.add(url);
        return true;
      })
      .map((item: any) => ({
        url: item.url as string,
        title: item?.title || '',
        description: item?.description || '',
        __group: classify(item?.title || '', item.url),
        __basis: classifyBasis(item?.title || '', item.url),
      }));
  }, []);

  const byUrl = useMemo(() => {
    const map = new Map<string, ToolItem>();
    itemsWithMeta.forEach(i => map.set(i.url, i));
    return map;
  }, [itemsWithMeta]);

  const toggleFavorite = (e: React.MouseEvent, url: string) => {
    e.preventDefault();
    e.stopPropagation();
    const next = favorites.includes(url)
      ? favorites.filter(f => f !== url)
      : [...favorites, url];
    setFavorites(next);
    writeList(FAVORITES_KEY, next);
  };

  const trackRecent = useCallback(
    (url: string) => {
      const next = [url, ...recent.filter(r => r !== url)].slice(0, MAX_RECENT);
      setRecent(next);
      writeList(RECENT_KEY, next);
    },
    [recent]
  );

  const changeView = (mode: ViewMode) => {
    setView(mode);
    try {
      localStorage.setItem('toolsView', mode);
    } catch {
      /* ignore */
    }
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedCategory(null);
    setSelectedBasis('All');
    setShowFavoritesOnly(false);
  };

  const activeCount =
    Number(!!searchTerm) +
    Number(!!selectedCategory) +
    Number(selectedBasis !== 'All') +
    Number(showFavoritesOnly);

  const hasFilters =
    !!searchTerm || !!selectedCategory || selectedBasis !== 'All' || showFavoritesOnly;

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    let list = itemsWithMeta.filter(
      item =>
        (!q || item.title.toLowerCase().includes(q)) &&
        (!selectedCategory || item.__group === selectedCategory) &&
        (selectedBasis === 'All' || item.__basis === selectedBasis) &&
        (!showFavoritesOnly || favorites.includes(item.url))
    );

    if (sort === 'az') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    } else if (sort === 'za') {
      list = [...list].sort((a, b) => b.title.localeCompare(a.title));
    } else if (!showFavoritesOnly) {
      list = [...list].sort(
        (a, b) =>
          Number(favorites.includes(b.url)) - Number(favorites.includes(a.url))
      );
    }
    return list;
  }, [itemsWithMeta, searchTerm, selectedCategory, selectedBasis, showFavoritesOnly, favorites, sort]);

  const countsByGroup = useMemo(
    () =>
      CATEGORY_GROUPS.reduce(
        (acc, g) => ({ ...acc, [g]: itemsWithMeta.filter(i => i.__group === g).length }),
        {} as Record<CategoryGroup, number>
      ),
    [itemsWithMeta]
  );

  const countsByBasis = useMemo(
    () =>
      (BASIS as readonly BasisType[]).reduce(
        (acc, b) => ({
          ...acc,
          [b]: b === 'All' ? itemsWithMeta.length : itemsWithMeta.filter(i => i.__basis === b).length,
        }),
        {} as Record<BasisType, number>
      ),
    [itemsWithMeta]
  );

  // Rotating placeholder with real tool names
  const sampleTitles = useMemo(
    () => itemsWithMeta.filter((_, i) => i % 17 === 0).map(i => i.title).slice(0, 8),
    [itemsWithMeta]
  );
  useEffect(() => {
    if (sampleTitles.length === 0) return;
    const id = setInterval(
      () => setPlaceholderIdx(i => (i + 1) % sampleTitles.length),
      2400
    );
    return () => clearInterval(id);
  }, [sampleTitles]);

  const totalTools = useCountUp(itemsWithMeta.length);
  const totalCategories = useCountUp(CATEGORY_GROUPS.length, 800);
  const totalTypes = useCountUp(BASIS.length - 1, 900);

  const favoriteItems = favorites.map(u => byUrl.get(u)).filter(Boolean) as ToolItem[];
  const recentItems = recent.map(u => byUrl.get(u)).filter(Boolean) as ToolItem[];
  const showStrips = !hasFilters;

  const tickerRows = useMemo(
    () => [
      itemsWithMeta.filter((_, i) => i % 2 === 0).slice(0, 22),
      itemsWithMeta.filter((_, i) => i % 2 === 1).slice(0, 22),
    ],
    [itemsWithMeta]
  );

  const renderMini = (item: ToolItem) => (
    <Link
      key={item.url}
      href={item.url}
      className={styles.mini}
      onClick={() => trackRecent(item.url)}
    >
      <span className={styles.tile} style={{ width: 36, height: 36, borderRadius: 10, fontSize: 12 }}>
        {initials(item.title)}
      </span>
      <span>{item.title}</span>
    </Link>
  );

  return (
    <>
      <SEOComponent
        title={SEO_META?.developmentTools?.title}
        description={SEO_META?.developmentTools?.description}
        ogTitle={SEO_META?.developmentTools?.title}
        ogDescription={SEO_META?.developmentTools?.description}
        ogImage={SEO_META?.developmentTools?.ogImage}
      />
      <div
        className={`${styles.root} ${dmSans.variable}`}
        style={{ ['--mark' as string]: `url(${markAsset.src})` } as React.CSSProperties}
      >
        {/* ───────── Hero ───────── */}
        <section className={styles.hero}>
          <canvas ref={paintRef} className={styles.paint} aria-hidden="true" />
          <div className={styles.heroVeil} aria-hidden="true" />
          <div className={styles.heroCols} aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map(i => (
              <span key={i} />
            ))}
          </div>

          <div className={styles.heroInner}>
            <div className={styles.heroCopy}>
              <span className={styles.promo}>
                <b>FREE</b>
                No sign-up · Runs in your browser
              </span>
              <h1 className={styles.headline}>
                <span>Developer</span>
                <span className={styles.hOutline}>Utility</span>
                <span className={styles.hHl}>
                  <mark>Tools</mark>
                  <i aria-hidden="true">.</i>
                </span>
              </h1>
              <p className={styles.subtitle}>
                Format JSON, convert text cases, encode &amp; decode, generate
                UUIDs and knock out countless other everyday tasks — all in one
                place.
              </p>

              <div className={styles.searchWrap}>
                <label className={styles.searchBox}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" />
                  </svg>
                  <input
                    ref={searchRef}
                    type="text"
                    value={searchTerm}
                    onChange={e => setSearchTerm(e.target.value)}
                    placeholder={
                      sampleTitles[placeholderIdx]
                        ? `Try "${sampleTitles[placeholderIdx]}"`
                        : 'Search tools...'
                    }
                    autoComplete="off"
                    aria-label="Search tools"
                  />
                  {searchTerm ? (
                    <button
                      type="button"
                      className={styles.clearBtn}
                      onClick={() => {
                        setSearchTerm('');
                        searchRef.current?.focus();
                      }}
                      aria-label="Clear search"
                    >
                      ✕
                    </button>
                  ) : (
                    <kbd className={styles.kbd}>/</kbd>
                  )}
                </label>
              </div>

              <div className={styles.quickTags}>
                <span>Popular:</span>
                {QUICK_SEARCHES.map(tag => (
                  <button key={tag} type="button" onClick={() => setSearchTerm(tag)}>
                    {tag}
                  </button>
                ))}
              </div>

              <div className={styles.heroActions}>
                <a href="#tools" className={styles.btnGreen}>
                  Browse all tools
                  <span aria-hidden="true">
                    <ArrowIcon />
                  </span>
                </a>
                <a
                  href={SIGNUP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.btnGlass}
                >
                  Report bugs faster →
                </a>
              </div>
            </div>

            {/* A tiny live "tool window": messy JSON gets formatted line by line, on a loop */}
            <div className={styles.stage} aria-hidden="true">
              <div className={styles.win}>
                <div className={styles.winBar}>
                  <i /><i /><i />
                  <span>json-formatter</span>
                </div>
                <div className={styles.winBody}>
                  <div className={styles.rawLine}>
                    {`{"name":"BetterBugs","tools":${itemsWithMeta.length},"free":true}`}
                  </div>
                  <div className={styles.codeBlock}>
                    {[
                      { n: 1, node: <>{'{'}</> },
                      { n: 24, node: <>{'  '}<span className={styles.ck}>&quot;name&quot;</span>: <span className={styles.cs}>&quot;BetterBugs&quot;</span>,</> },
                      { n: 22, node: <>{'  '}<span className={styles.ck}>&quot;tools&quot;</span>: <span className={styles.cn}>{itemsWithMeta.length}</span>,</> },
                      { n: 16, node: <>{'  '}<span className={styles.ck}>&quot;free&quot;</span>: <span className={styles.cn}>true</span>,</> },
                      { n: 18, node: <>{'  '}<span className={styles.ck}>&quot;signup&quot;</span>: <span className={styles.cn}>null</span></> },
                      { n: 1, node: <>{'}'}</> },
                    ].map((line, i) => (
                      <span
                        key={i}
                        className={styles.codeLine}
                        style={{ ['--n' as string]: line.n, ['--i' as string]: i } as React.CSSProperties}
                      >
                        {line.node}
                      </span>
                    ))}
                  </div>
                </div>
                <div className={styles.winFoot}>
                  <b>✓ Valid JSON</b>
                  <span>runs locally · 0 uploads</span>
                </div>
              </div>

              <div className={styles.stamp}>
                <svg viewBox="0 0 116 116">
                  <defs>
                    <path id="stampPath" d="M58,58 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
                  </defs>
                  <text>
                    <textPath href="#stampPath" textLength="272" lengthAdjust="spacing">
                      FREE FOREVER · NO SIGN-UP ·{' '}
                    </textPath>
                  </text>
                </svg>
                <b>$0</b>
              </div>

              <div className={`${styles.tile3} ${styles.t1}`}>
                <small>Base64</small>
                <code>aGVsbG8gZGV2</code>
              </div>
              <div className={`${styles.tile3} ${styles.t2}`}>
                <small>Color</small>
                <code><em />#00DA92</code>
              </div>
              <div className={`${styles.tile3} ${styles.t3}`}>
                <small>UUID</small>
                <code>f47ac10b-58cc</code>
              </div>
            </div>
          </div>

          <div className={styles.container}>
            <div className={styles.stats}>
              <div className={styles.stat}>
                <b>{totalTools}+</b>
                <span>Free tools</span>
              </div>
              <div className={styles.stat}>
                <b>{totalCategories}</b>
                <span>Categories</span>
              </div>
              <div className={styles.stat}>
                <b>{totalTypes}</b>
                <span>Tool types</span>
              </div>
              <div className={styles.stat}>
                <b>100%</b>
                <span>Free, no sign-up</span>
              </div>
            </div>
          </div>

          <div className={styles.ticker} aria-label="Popular tools">
            {tickerRows.map((row, r) => (
              <div
                key={r}
                className={styles.tickerTrack}
                data-reverse={r === 1}
              >
                {[0, 1].map(copy =>
                  row.map(item => (
                    <Link
                      key={`${copy}-${item.url}`}
                      href={item.url}
                      className={styles.tickerItem}
                      aria-hidden={copy === 1}
                      tabIndex={copy === 1 ? -1 : undefined}
                      onClick={() => trackRecent(item.url)}
                    >
                      <i />
                      {item.title}
                    </Link>
                  ))
                )}
              </div>
            ))}
          </div>
        </section>

        {/* ───────── Browse ───────── */}
        <section id="tools" className={`${styles.container} ${styles.browse}`}>
          <div className={styles.browseHead}>
            <div>
              <span className={styles.eyebrow}>
                <b>01</b> / Browse
              </span>
              <h2 className={styles.browseTitle}>All tools</h2>
            </div>
            <p className={styles.browseSub}>
              {itemsWithMeta.length} free utilities. Filter by category or type, and star the ones you use most.
            </p>
          </div>

          {showStrips && favoriteItems.length > 0 && (
            <div className={styles.strip}>
              <div className={styles.stripTitle}>
                <b>★</b>Your favorites
              </div>
              <div className={styles.stripScroll}>{favoriteItems.map(renderMini)}</div>
            </div>
          )}
          {showStrips && recentItems.length > 0 && (
            <div className={styles.strip}>
              <div className={styles.stripTitle}>
                <b>↺</b>Recently used
              </div>
              <div className={styles.stripScroll}>{recentItems.map(renderMini)}</div>
            </div>
          )}

          <div className={styles.layout}>
          <aside className={styles.sidebar} aria-label="Filters and sorting">
            {/* pinned: stays at the top of the sidebar while the filters scroll beneath it */}
            <div className={styles.sidePin}>
              <div className={styles.sideHead}>
                <b>
                  Filters
                  {activeCount > 0 && <em>{activeCount}</em>}
                </b>
                {hasFilters && (
                  <button type="button" className={styles.clearAll} onClick={resetFilters}>
                    Reset
                  </button>
                )}
              </div>

              <label className={styles.miniSearch}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="11" cy="11" r="7" />
                  <path d="m20 20-3.5-3.5" />
                </svg>
                <input
                  type="text"
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                  placeholder="Search tools..."
                  autoComplete="off"
                  aria-label="Search tools"
                />
                {searchTerm ? (
                  <button type="button" onClick={() => setSearchTerm('')} aria-label="Clear search">
                    ✕
                  </button>
                ) : (
                  <kbd className={styles.kbd}>/</kbd>
                )}
              </label>

              <div className={styles.meter} aria-live="polite">
                <span>
                  <b>{filteredItems.length}</b> / {itemsWithMeta.length} match
                </span>
                <span className={styles.meterBar}>
                  <i style={{ width: `${(filteredItems.length / Math.max(1, itemsWithMeta.length)) * 100}%` }} />
                </span>
              </div>
            </div>

            <div className={styles.sideBody}>
              {hasFilters && (
                <div className={styles.activeChips}>
                  {searchTerm && (
                    <button type="button" onClick={() => setSearchTerm('')}>
                      “{searchTerm}” ✕
                    </button>
                  )}
                  {selectedCategory && (
                    <button type="button" onClick={() => setSelectedCategory(null)}>
                      {selectedCategory} ✕
                    </button>
                  )}
                  {selectedBasis !== 'All' && (
                    <button type="button" onClick={() => setSelectedBasis('All')}>
                      {selectedBasis} ✕
                    </button>
                  )}
                  {showFavoritesOnly && (
                    <button type="button" onClick={() => setShowFavoritesOnly(false)}>
                      ★ Favorites ✕
                    </button>
                  )}
                </div>
              )}

              <div className={styles.sideGroup} role="group" aria-label="Categories">
                <div className={styles.sideLabel}>Category</div>
                <div className={styles.dials}>
                  <button
                    type="button"
                    className={`${styles.dial} ${styles.dialAll}`}
                    data-active={selectedCategory === null}
                    onClick={() => setSelectedCategory(null)}
                  >
                    <span className={styles.dialTop}>
                      <span className={styles.dialIcon}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                          <rect x="3" y="3" width="7" height="7" rx="1.5" />
                          <rect x="14" y="3" width="7" height="7" rx="1.5" />
                          <rect x="3" y="14" width="7" height="7" rx="1.5" />
                          <rect x="14" y="14" width="7" height="7" rx="1.5" />
                        </svg>
                      </span>
                      <span className={styles.dialName}>All tools</span>
                      <b className={styles.dialNum}>{itemsWithMeta.length}</b>
                    </span>
                  </button>
                  {CATEGORY_GROUPS.map(cat => {
                    const Icon = CATEGORY_ICONS[cat];
                    const count = countsByGroup[cat] || 0;
                    return (
                      <button
                        key={cat}
                        type="button"
                        className={styles.dial}
                        data-active={selectedCategory === cat}
                        onClick={() => setSelectedCategory(prev => (prev === cat ? null : cat))}
                      >
                        <span className={styles.dialTop}>
                          <span className={styles.dialIcon}>
                            <Icon className="h-4 w-4" />
                          </span>
                          <b className={styles.dialNum}>{count}</b>
                        </span>
                        <span className={styles.dialName}>{cat}</span>
                        <span className={styles.dialFill}>
                          <i style={{ width: `${Math.max(6, (count / Math.max(1, itemsWithMeta.length)) * 100)}%` }} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

            <div className={styles.sideGroup} role="group" aria-label="Tool type">
              <div className={styles.sideLabel}>Type</div>
              <div className={styles.pills}>
                {BASIS.map(b => (
                  <button
                    key={b}
                    type="button"
                    className={styles.pill}
                    data-active={selectedBasis === b}
                    onClick={() => setSelectedBasis(b)}
                  >
                    {b}
                    <small>{countsByBasis[b] || 0}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.sideGroup} role="group" aria-label="Sort">
              <div className={styles.sideLabel}>Sort</div>
              <div className={styles.seg}>
                {(
                  [
                    ['default', 'Default'],
                    ['az', 'A–Z'],
                    ['za', 'Z–A'],
                  ] as Array<[SortKey, string]>
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    data-active={sort === key}
                    onClick={() => setSort(key)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.sideGroup}>
              <div className={styles.sideLabel}>Show</div>
              <button
                type="button"
                className={styles.sideRow}
                data-plain="true"
                data-active={showFavoritesOnly}
                onClick={() => setShowFavoritesOnly(v => !v)}
                aria-pressed={showFavoritesOnly}
              >
                <span className={styles.sideDot} aria-hidden="true" />
                <span className={styles.sideName}>★ Favorites only</span>
                <small>{favorites.length}</small>
              </button>
              <div className={styles.sideView} role="group" aria-label="View mode">
                <button type="button" data-active={view === 'grid'} onClick={() => changeView('grid')} aria-label="Grid view" title="Grid view">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <rect x="3" y="3" width="7" height="7" rx="1.5" />
                    <rect x="14" y="3" width="7" height="7" rx="1.5" />
                    <rect x="3" y="14" width="7" height="7" rx="1.5" />
                    <rect x="14" y="14" width="7" height="7" rx="1.5" />
                  </svg>
                  Grid
                </button>
                <button type="button" data-active={view === 'list'} onClick={() => changeView('list')} aria-label="List view" title="List view">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <rect x="3" y="4" width="18" height="4" rx="1.5" />
                    <rect x="3" y="10" width="18" height="4" rx="1.5" />
                    <rect x="3" y="16" width="18" height="4" rx="1.5" />
                  </svg>
                  List
                </button>
              </div>
            </div>
            </div>
          </aside>

          <div className={styles.results}>
          <p className={styles.count}>
            Showing <b>{filteredItems.length}</b> of {itemsWithMeta.length} tools
          </p>

          {filteredItems.length === 0 ? (
            <div className={styles.empty}>
              <NoDataIcon />
              <b>No tools found</b>
              <span>Try a different keyword or clear your filters.</span>
              <button type="button" className={styles.btnPrimary} onClick={resetFilters}>
                Reset filters
              </button>
            </div>
          ) : (
            <div className={styles.grid} data-view={view}>
              {filteredItems.map((item, index) => {
                const isFav = favorites.includes(item.url);
                const num = String(index + 1).padStart(3, '0');
                const wide = false;
                return (
                  <div
                    key={item.url}
                    className={styles.cardWrap}
                    data-wide={wide}
                    style={{ ['--i' as string]: Math.min(index, 14) }}
                  >
                    <Link
                      href={item.url}
                      className={styles.card}
                      data-view={view}
                      data-wide={wide}
                      onClick={() => trackRecent(item.url)}
                    >
                      {view === 'grid' ? (
                        <>
                          <div className={styles.cardHead}>
                            <span className={styles.tile}>{initials(item.title)}</span>
                            <span className={styles.num}>
                              <b>{num}</b> / {filteredItems.length}
                            </span>
                          </div>
                          <div className={styles.cardBody}>
                            <h3 className={styles.cardTitle}>{item.title}</h3>
                            <p className={styles.cardDesc}>{plainText(item.description, 110)}</p>
                          </div>
                          <div className={styles.cardFoot}>
                            <span className={styles.tag}>{item.__group}</span>
                            <span className={styles.arrow}>
                              <ArrowIcon />
                            </span>
                          </div>
                        </>
                      ) : (
                        <>
                          <span className={styles.tile}>{initials(item.title)}</span>
                          <div className={styles.cardBody}>
                            <h3 className={styles.cardTitle}>{item.title}</h3>
                            <p className={styles.cardDesc}>{plainText(item.description, 140)}</p>
                          </div>
                          <span className={styles.tag}>{item.__group}</span>
                          <span className={styles.arrow} style={{ marginRight: 36 }}>
                            <ArrowIcon />
                          </span>
                        </>
                      )}
                    </Link>
                    <button
                      type="button"
                      className={styles.star}
                      data-active={isFav}
                      onClick={e => toggleFavorite(e, item.url)}
                      title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                      aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
                      aria-pressed={isFav}
                      style={view === 'list' ? { top: '50%', marginTop: -16 } : undefined}
                    >
                      <StarIcon filled={isFav} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
          </div>
          </div>
        </section>

        {/* ───────── Closing CTA ───────── */}
        <section className={styles.ctaSection}>
          <canvas ref={ctaPaintRef} className={styles.paint} aria-hidden="true" />
          <div className={styles.ctaVeil} aria-hidden="true" />
          <div className={styles.ctaInner}>
            <span className={styles.ctaTag}>
              <b>02</b> / BetterBugs
            </span>
            <h2 className={styles.ctaTitle}>
              Precise bug reports.
              <span>
                <mark>One click</mark> away.
              </span>
            </h2>
            <p className={styles.ctaCopy}>
              Love these tools? Capture screen, console and network logs in one
              click and share a complete bug report with your team.
            </p>
            <div className={styles.heroActions}>
              <a
                href={SIGNUP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.btnGreen}
              >
                Get started
                <span aria-hidden="true">
                  <ArrowIcon />
                </span>
              </a>
              <a href="#tools" className={styles.btnGlass}>
                Explore tools
              </a>
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default Page;
