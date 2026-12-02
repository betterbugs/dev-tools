'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import styles from './listingStyles.module.scss';
import { PAINT, paintCanvas, type PaintOptions } from './libs/paintCanvas';
import SEOComponent from './components/theme/SEOComponent/SEOComponent';
import { developmentToolsCategoryContent, SEO_META } from './libs/constants';
import NoDataIcon from './components/theme/Icon/noDataIcon';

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

// Category icon + accent color, taken from the betterbugs-development-tools.html design.
// NOTE: these four extra hues are a deliberate exception to the three-color brand rule (the
// design gives every category its own color); Code Forge uses the brand green.
const iconProps = {
  width: 15,
  height: 15,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

const CATEGORY_META: Record<CategoryGroup, { color: string; icon: React.ReactNode }> = {
  'Text Lab': {
    color: '#38bdf8',
    icon: (
      <svg {...iconProps}>
        <path d="M5 5h14v3M12 5v14M9 19h6" />
      </svg>
    ),
  },
  'Code Forge': {
    color: 'var(--color-brand-green)',
    icon: (
      <svg {...iconProps}>
        <path d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" />
      </svg>
    ),
  },
  ConvertX: {
    color: '#f05d5d',
    icon: (
      <svg {...iconProps}>
        <path d="M4 8h13l-3-3M20 16H7l3 3" />
      </svg>
    ),
  },
  'Genie Hub': {
    color: '#f5a524',
    icon: (
      <svg {...iconProps}>
        <path d="m5 19 9-9M14 4v3M19 9h-3M17.5 5.5l-2 2M12 2.8l.6 1.4M21.2 12l-1.4-.6" />
      </svg>
    ),
  },
  'Dev Utils': {
    color: '#ec5fa8',
    icon: (
      <svg {...iconProps}>
        <path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5 2.5-2.5z" />
      </svg>
    ),
  },
};

const FAVORITES_KEY = 'favoriteTools';

// Same painted sky as the betterbugs.io hero, without the ridge line
const HERO_PAINT: PaintOptions = { ...PAINT.tall, tallK: 1, ridges: [], peak: undefined };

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

interface ToolItem {
  url: string;
  title: string;
  description: string;
  __group: CategoryGroup;
  __basis: BasisType;
}

const ArrowIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
);

const StarIcon = ({ filled, size = 17 }: { filled: boolean; size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

const Page = () => {
  const searchRef = useRef<HTMLInputElement>(null);
  const paintRef = useRef<HTMLCanvasElement>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryGroup | null>(null);
  const [selectedBasis, setSelectedBasis] = useState<BasisType>('All');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Hydrate persisted state after mount (static export → avoid SSR mismatch)
  useEffect(() => {
    setFavorites(readList(FAVORITES_KEY));
  }, []);

  // Paint the hero backdrop after mount and repaint when the hero is resized
  useEffect(() => {
    const cv = paintRef.current;
    if (!cv) return;
    const paint = () => paintCanvas(cv, HERO_PAINT);
    paint();
    let timer = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(paint, 150);
    });
    ro.observe(cv);
    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
    };
  }, []);

  // Un-starring the last favorite removes the Favorites filter, so make sure it isn't left on
  useEffect(() => {
    if (favorites.length === 0) setShowFavoritesOnly(false);
  }, [favorites]);

  // Phone filter sheet: Esc closes it, and the page behind it doesn't scroll while it is open
  useEffect(() => {
    if (!filtersOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setFiltersOpen(false);
    window.addEventListener('keydown', onKey);
    const phone = window.matchMedia('(max-width: 767px)').matches;
    const prev = document.body.style.overflow;
    if (phone) document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [filtersOpen]);

  // "/" focuses the search box
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing =
        el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
      if (e.key === '/' && !typing) {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        searchRef.current?.focus({ preventScroll: true });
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

  const toggleFavorite = (e: React.MouseEvent, url: string) => {
    e.preventDefault();
    e.stopPropagation();
    const next = favorites.includes(url)
      ? favorites.filter(f => f !== url)
      : [...favorites, url];
    setFavorites(next);
    writeList(FAVORITES_KEY, next);
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedCategory(null);
    setSelectedBasis('All');
    setShowFavoritesOnly(false);
  };

  const hasFilters =
    !!searchTerm || !!selectedCategory || selectedBasis !== 'All' || showFavoritesOnly;

  const activeSummary = [
    showFavoritesOnly && 'Favorites',
    selectedCategory,
    selectedBasis !== 'All' && selectedBasis,
    searchTerm && `“${searchTerm}”`,
  ].filter(Boolean) as string[];

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return itemsWithMeta
      .filter(
        item =>
          (!q || `${item.title} ${item.description}`.toLowerCase().includes(q)) &&
          (!selectedCategory || item.__group === selectedCategory) &&
          (selectedBasis === 'All' || item.__basis === selectedBasis) &&
          (!showFavoritesOnly || favorites.includes(item.url))
      )
      .map((item, i) => ({ item, i }))
      .sort(
        (a, b) =>
          Number(favorites.includes(b.item.url)) -
            Number(favorites.includes(a.item.url)) || a.i - b.i
      )
      .map(x => x.item);
  }, [itemsWithMeta, searchTerm, selectedCategory, selectedBasis, showFavoritesOnly, favorites]);

  const countsByGroup = useMemo(
    () =>
      CATEGORY_GROUPS.reduce(
        (acc, g) => ({ ...acc, [g]: itemsWithMeta.filter(i => i.__group === g).length }),
        {} as Record<CategoryGroup, number>
      ),
    [itemsWithMeta]
  );

  // A type pill is disabled when no tool in the current category has that type
  const typeAvailable = (b: BasisType) =>
    b === 'All' ||
    itemsWithMeta.some(
      i => (!selectedCategory || i.__group === selectedCategory) && i.__basis === b
    );

  const pickCategory = (cat: CategoryGroup) => {
    const next = selectedCategory === cat ? null : cat;
    setSelectedCategory(next);
    if (
      next &&
      selectedBasis !== 'All' &&
      !itemsWithMeta.some(i => i.__group === next && i.__basis === selectedBasis)
    ) {
      setSelectedBasis('All');
    }
  };

  const goToTools = () => {
    const el = document.getElementById('tools');
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 70;
    if (window.scrollY < y) window.scrollTo({ top: y, behavior: 'smooth' });
  };

  return (
    <>
      <SEOComponent
        title={SEO_META?.developmentTools?.title}
        description={SEO_META?.developmentTools?.description}
        ogTitle={SEO_META?.developmentTools?.title}
        ogDescription={SEO_META?.developmentTools?.description}
        ogImage={SEO_META?.developmentTools?.ogImage}
      />
      <div className={styles.root}>
        {/* ───────── Hero ───────── */}
        <section className={styles.hero} aria-labelledby="tools-h1">
          <canvas ref={paintRef} className={styles.paint} aria-hidden="true" />
          <div className={styles.heroVeil} aria-hidden="true" />
          <div className={styles.heroCols} aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map(i => (
              <span key={i} />
            ))}
          </div>

          <div className={`${styles.container} ${styles.heroInner}`}>
            <div className={styles.heroEyebrow}>
              <span className={styles.dot} />
              <span>{itemsWithMeta.length} free tools</span>
              <span className={styles.chip}>No sign-up</span>
            </div>
            <h1 className={styles.h1} id="tools-h1" aria-label="Developer Utility Tools">
              <span>Developer</span>
              <span>
                <mark>Utility</mark> Tools
              </span>
            </h1>
            <p className={styles.sub}>
              A comprehensive suite of handy tools designed for developers.
              Format JSON, convert text cases, encode/decode, generate UUIDs, and
              perform countless other everyday tasks.
            </p>
            <label className={styles.search}>
              <span className={styles.srOnly}>Search tools</span>
              <svg className={styles.searchIcon} width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <input
                ref={searchRef}
                type="search"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && goToTools()}
                placeholder="Search Tool..."
                autoComplete="off"
              />
              {!searchTerm && <kbd>/</kbd>}
            </label>
          </div>
        </section>

        {/* ───────── Filters + tools ───────── */}
        <section id="tools" className={styles.tools}>
          <div className={`${styles.container} ${styles.layout}`}>
            <div
              className={styles.backdrop}
              data-open={filtersOpen}
              onClick={() => setFiltersOpen(false)}
              aria-hidden="true"
            />

            <aside
              id="tool-filters"
              className={styles.side}
              data-open={filtersOpen}
              aria-label="Filters"
            >
              <div className={styles.sideHead}>
                <h2>Filters</h2>
                <div className={styles.sideActions}>
                  <button
                    type="button"
                    className={styles.resetBtn}
                    data-on={hasFilters}
                    onClick={resetFilters}
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    className={styles.sideClose}
                    onClick={() => setFiltersOpen(false)}
                    aria-label="Close filters"
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                      <path d="M6 6l12 12M18 6 6 18" />
                    </svg>
                  </button>
                </div>
              </div>

              <div className={styles.sideBody}>
              {/* only offered once something is starred */}
              {favorites.length > 0 && (
              <div className={styles.group}>
                <p>Your Tools</p>
                <button
                  type="button"
                  className={styles.row}
                  aria-pressed={showFavoritesOnly}
                  onClick={() => setShowFavoritesOnly(v => !v)}
                >
                  <span className={styles.rowIcon}>
                    <StarIcon filled size={15} />
                  </span>
                  <span className={styles.rowName}>Favorites</span>
                  <span className={styles.rowCount}>{favorites.length}</span>
                </button>
              </div>
              )}

              <div className={styles.group}>
                <p>Categories</p>
                {CATEGORY_GROUPS.map(cat => {
                  const meta = CATEGORY_META[cat];
                  return (
                    <button
                      key={cat}
                      type="button"
                      className={styles.row}
                      style={{ ['--c' as string]: meta.color }}
                      aria-pressed={selectedCategory === cat}
                      onClick={() => pickCategory(cat)}
                    >
                      <span className={styles.rowIcon}>{meta.icon}</span>
                      <span className={styles.rowName}>{cat}</span>
                      <span className={styles.rowCount}>{countsByGroup[cat] || 0}</span>
                    </button>
                  );
                })}
              </div>

              <div className={styles.group}>
                <p>Filter by Type</p>
                <div className={styles.pills}>
                  {BASIS.map(b => (
                    <button
                      key={b}
                      type="button"
                      className={styles.pill}
                      aria-pressed={selectedBasis === b}
                      disabled={!typeAvailable(b) && selectedBasis !== b}
                      onClick={() => setSelectedBasis(b)}
                    >
                      {b}
                    </button>
                  ))}
                </div>
              </div>
              </div>

              <div className={styles.sideApply}>
                <button type="button" onClick={() => setFiltersOpen(false)}>
                  Show {filteredItems.length} {filteredItems.length === 1 ? 'tool' : 'tools'}
                </button>
              </div>
            </aside>

            <div className={styles.results}>
              <div className={styles.resultsHead}>
                <p aria-live="polite">
                  Showing <b>{filteredItems.length}</b>{' '}
                  {filteredItems.length === 1 ? 'tool' : 'tools'}
                </p>
                {activeSummary.length > 0 && (
                  <span className={styles.activeText}>
                    Filtered by <em>{activeSummary.join(' · ')}</em>
                  </span>
                )}
                {/* phones only: opens the filter sheet, sits at the right of "Showing N tools" */}
                <button
                  type="button"
                  className={styles.filterToggle}
                  aria-expanded={filtersOpen}
                  aria-controls="tool-filters"
                  onClick={() => setFiltersOpen(o => !o)}
                >
                  Filters
                  <span className={styles.filterBadge} data-active={activeSummary.length > 0}>
                    {activeSummary.length > 0 ? (
                      activeSummary.length
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                        <path d="M4 6h16M7 12h10M10 18h4" />
                      </svg>
                    )}
                  </span>
                </button>
              </div>

              {filteredItems.length === 0 ? (
                <div className={styles.empty}>
                  <NoDataIcon />
                  <h3>No tools found.</h3>
                  <p>Try a different keyword or clear your filters.</p>
                  <button type="button" className={styles.btnGhost} onClick={resetFilters}>
                    Reset filters
                  </button>
                </div>
              ) : (
                <div className={styles.grid}>
                  {filteredItems.map((item, index) => {
                    const isFav = favorites.includes(item.url);
                    return (
                      <div
                        key={item.url}
                        className={styles.tool}
                        style={{
                          ['--i' as string]: Math.min(index, 18),
                          ['--c' as string]: CATEGORY_META[item.__group].color,
                        }}
                      >
                        <Link
                          href={item.url}
                          onPointerMove={e => {
                            const a = e.currentTarget;
                            a.style.setProperty(
                              '--mx',
                              `${e.clientX - a.getBoundingClientRect().left}px`
                            );
                          }}
                        >
                          <h3>{item.title}</h3>
                          <p>{item.description}</p>
                          <span className={styles.meta}>
                            <span className={styles.tag}>
                              <i />
                              <b>{item.__group}</b>
                              {item.__basis !== 'All' && <>• {item.__basis}</>}
                            </span>
                            <span className={styles.go}>
                              <ArrowIcon />
                            </span>
                          </span>
                        </Link>
                        <button
                          type="button"
                          className={styles.star}
                          aria-pressed={isFav}
                          onClick={e => toggleFavorite(e, item.url)}
                          title={isFav ? 'Remove from favorites' : 'Add to favorites'}
                          aria-label={`${isFav ? 'Remove' : 'Add'} ${item.title} ${isFav ? 'from' : 'to'} favorites`}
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
      </div>
    </>
  );
};

export default Page;
