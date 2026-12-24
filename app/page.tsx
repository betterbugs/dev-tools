'use client';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import SEOComponent from './components/theme/SEOComponent/SEOComponent';
import NoDataIcon from './components/theme/Icon/noDataIcon';
import { developmentToolsCategoryContent, SEO_META } from './libs/constants';
import {
  CATEGORY_GROUPS,
  BASIS,
  classify,
  classifyBasis,
  type CategoryGroup,
  type BasisType,
} from './libs/toolClassify';

const CATEGORY_META: Record<
  CategoryGroup,
  { cvar: string; icon: React.ReactNode }
> = {
  'Text Lab': {
    cvar: '[--c:#38bdf8]',
    icon: (
      <path
        d="M5 5h14v3M12 5v14M9 19h6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    ),
  },
  'Code Forge': {
    cvar: '[--c:var(--color-brand-green)]',
    icon: (
      <path
        d="m8 8-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  ConvertX: {
    cvar: '[--c:#f05d5d]',
    icon: (
      <path
        d="M4 8h13l-3-3M20 16H7l3 3"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  'Genie Hub': {
    cvar: '[--c:#f5a524]',
    icon: (
      <path
        d="m5 19 9-9M14 4v3M19 9h-3M17.5 5.5l-2 2M12 2.8l.6 1.4M21.2 12l-1.4-.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    ),
  },
  'Dev Utils': {
    cvar: '[--c:#ec5fa8]',
    icon: (
      <path
        d="M14.7 6.3a4 4 0 0 0-5.4 5.4L4 17l3 3 5.3-5.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.5-2.5 2.5-2.5z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    ),
  },
};

interface ToolItem {
  url: string;
  title: string;
  description: string;
  __group: CategoryGroup;
  __basis: BasisType;
}

const ArrowIcon = () => (
  <svg
    width="13"
    height="13"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
);

const StarIcon = ({ filled }: { filled: boolean }) => (
  <svg
    width="17"
    height="17"
    viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth="2"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
);

const LANDING = "[--lp-green:var(--color-brand-green)] [--lp-text:var(--color-white)] [--lp-muted:color-mix(in_srgb,var(--color-white)_62%,transparent)] [--lp-faint:color-mix(in_srgb,var(--color-white)_40%,transparent)] [--lp-line:color-mix(in_srgb,var(--color-white)_10%,transparent)] [--lp-line-2:color-mix(in_srgb,var(--color-white)_16%,transparent)] [--lp-panel:#0b0b0b] [--lp-panel-2:#070707] [--lp-hover:#111111] [--lp-card-hover:#0e0e0e] [--lp-input-bg:color-mix(in_srgb,var(--color-black)_55%,transparent)] [--lp-input-focus-bg:color-mix(in_srgb,var(--color-black)_75%,transparent)] [--lp-gutter:clamp(16px,4vw,60px)] [--lp-page-bg:var(--color-black)] [[data-theme=light]_&]:[--lp-text:#111827] [[data-theme=light]_&]:[--lp-muted:#4b5563] [[data-theme=light]_&]:[--lp-faint:#6b7280] [[data-theme=light]_&]:[--lp-line:#e5e7eb] [[data-theme=light]_&]:[--lp-line-2:#d1d5db] [[data-theme=light]_&]:[--lp-panel:#f9fafb] [[data-theme=light]_&]:[--lp-panel-2:var(--color-white)] [[data-theme=light]_&]:[--lp-hover:#f3f4f6] [[data-theme=light]_&]:[--lp-card-hover:var(--color-white)] [[data-theme=light]_&]:[--lp-input-bg:var(--color-white)] [[data-theme=light]_&]:[--lp-input-focus-bg:var(--color-white)] [[data-theme=light]_&]:[--lp-page-bg:var(--color-white)] text-[color:var(--lp-text)] [font-family:var(--font-body),'Inter_Tight',sans-serif]";
const HERO = "relative isolate overflow-hidden bg-[#2a3b38] text-center text-white [--lp-text:var(--color-white)] [--lp-muted:color-mix(in_srgb,var(--color-white)_78%,transparent)] [--lp-line-2:color-mix(in_srgb,var(--color-white)_16%,transparent)] [--lp-input-bg:color-mix(in_srgb,var(--color-black)_55%,transparent)] [--lp-input-focus-bg:color-mix(in_srgb,var(--color-black)_75%,transparent)] after:absolute after:inset-0 after:z-[-1] after:content-[''] after:bg-[linear-gradient(180deg,color-mix(in_srgb,var(--color-black)_45%,transparent)_0%,color-mix(in_srgb,var(--color-black)_8%,transparent)_35%,color-mix(in_srgb,var(--color-black)_25%,transparent)_70%,var(--lp-page-bg)_100%)]";
const CROSS = "absolute ml-[-4px] mt-[-4px] h-[9px] w-[9px] opacity-50 max-[700px]:hidden before:absolute before:left-1 before:top-0 before:h-[9px] before:w-px before:bg-white before:content-[''] after:absolute after:left-0 after:top-1 after:h-px after:w-[9px] after:bg-white after:content-['']";
const RAILS = [
  'left-[calc(var(--lp-gutter)_+_(100%_-_2_*_var(--lp-gutter))_/_6_*_0)]',
  'left-[calc(var(--lp-gutter)_+_(100%_-_2_*_var(--lp-gutter))_/_6_*_1)] max-[700px]:hidden',
  'left-[calc(var(--lp-gutter)_+_(100%_-_2_*_var(--lp-gutter))_/_6_*_2)] max-[700px]:hidden',
  'left-[calc(var(--lp-gutter)_+_(100%_-_2_*_var(--lp-gutter))_/_6_*_3)]',
  'left-[calc(var(--lp-gutter)_+_(100%_-_2_*_var(--lp-gutter))_/_6_*_4)] max-[700px]:hidden',
  'left-[calc(var(--lp-gutter)_+_(100%_-_2_*_var(--lp-gutter))_/_6_*_5)] max-[700px]:hidden',
  'right-[var(--lp-gutter)]',
];
const CROSSES = [
  'left-[calc(var(--lp-gutter)_+_(100%_-_2_*_var(--lp-gutter))_/_6_*_0)] top-[34%]',
  'left-[calc(var(--lp-gutter)_+_(100%_-_2_*_var(--lp-gutter))_/_6_*_2)] top-[34%]',
  'left-[calc(var(--lp-gutter)_+_(100%_-_2_*_var(--lp-gutter))_/_6_*_4)] top-[34%]',
  'left-[calc(var(--lp-gutter)_+_(100%_-_2_*_var(--lp-gutter))_/_6_*_6)] top-[34%]',
  'left-[calc(var(--lp-gutter)_+_(100%_-_2_*_var(--lp-gutter))_/_6_*_1)] top-[76%]',
  'left-[calc(var(--lp-gutter)_+_(100%_-_2_*_var(--lp-gutter))_/_6_*_3)] top-[76%]',
  'left-[calc(var(--lp-gutter)_+_(100%_-_2_*_var(--lp-gutter))_/_6_*_5)] top-[76%]',
];
const HEADING = "[font-family:var(--font-heading),'Manrope',sans-serif]";
const RISE =
  'animate-[rise_0.8s_cubic-bezier(0.2,0.7,0.1,1)_both] motion-reduce:animate-none ';
const SIDE = 'sticky top-[84px] max-h-[calc(100vh-100px)] overflow-y-auto overflow-x-hidden overscroll-contain rounded-2xl border border-[color:var(--lp-line)] bg-[color:var(--lp-panel)] px-[18px] pb-5 pt-[22px] [scrollbar-width:thin] [scrollbar-color:color-mix(in_srgb,var(--lp-text)_17.5%,transparent)_transparent] [scrollbar-gutter:stable] [&::-webkit-scrollbar]:w-1 [&::-webkit-scrollbar-button]:hidden [&::-webkit-scrollbar-track]:my-3.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[color-mix(in_srgb,var(--lp-text)_17.5%,transparent)] hover:[&::-webkit-scrollbar-thumb]:bg-[color-mix(in_srgb,var(--color-brand-green)_60%,transparent)] max-[980px]:static max-[980px]:hidden max-[980px]:max-h-none';
const GROUP_LABEL =
  '!mb-3 !mt-0 text-xs font-medium uppercase tracking-[0.06em] text-[color:var(--lp-muted)]';
const ROW = 'group/row mb-1.5 flex w-full cursor-pointer items-center gap-3 rounded-[10px] border border-[color:var(--lp-line)] bg-[color:var(--lp-panel-2)] px-3 py-[11px] text-left text-[15px] text-[color:var(--lp-text)] transition-colors duration-200 hover:border-[color:var(--lp-line-2)] hover:bg-[color:var(--lp-hover)] aria-pressed:border-[color:var(--c)] aria-pressed:bg-[color-mix(in_srgb,var(--c)_10%,var(--lp-panel-2))]';
const ROW_ICON = 'grid h-[26px] w-[26px] flex-none place-items-center rounded-[7px] bg-[color-mix(in_srgb,var(--c)_12%,transparent)] text-[color:var(--c)]';
const ROW_COUNT = 'text-xs tabular-nums text-[color:var(--lp-faint)] group-aria-pressed/row:text-[color:var(--lp-text)]';
const TOOL_LINK = "group relative flex h-full min-h-[196px] flex-col overflow-hidden rounded-[14px] border border-[color:var(--lp-line)] bg-[color:var(--lp-panel)] pb-5 pl-6 pr-[22px] pt-[22px] text-inherit transition-[border-color,background,transform] duration-[250ms] ease-[cubic-bezier(0.2,0.7,0.1,1)] hover:-translate-y-[3px] hover:border-[color-mix(in_srgb,var(--color-brand-green)_45%,transparent)] hover:bg-[color:var(--lp-card-hover)] hover:text-inherit before:pointer-events-none before:absolute before:inset-0 before:bg-[radial-gradient(380px_160px_at_var(--mx,50%)_-30px,color-mix(in_srgb,var(--color-brand-green)_12%,transparent),transparent_70%)] before:opacity-0 before:transition-opacity before:duration-300 before:content-[''] group-hover:before:opacity-100 after:absolute after:bottom-[14px] after:left-0 after:top-[14px] after:w-0.5 after:rounded-r-sm after:bg-primary after:opacity-75 after:transition-all after:duration-300 after:content-[''] group-hover:after:bottom-0 group-hover:after:top-0 group-hover:after:opacity-100";
const STAGGER = [
  '[animation-delay:0ms]',
  '[animation-delay:22ms]',
  '[animation-delay:44ms]',
  '[animation-delay:66ms]',
  '[animation-delay:88ms]',
  '[animation-delay:110ms]',
  '[animation-delay:132ms]',
  '[animation-delay:154ms]',
  '[animation-delay:176ms]',
  '[animation-delay:198ms]',
  '[animation-delay:220ms]',
  '[animation-delay:242ms]',
  '[animation-delay:264ms]',
  '[animation-delay:286ms]',
  '[animation-delay:308ms]',
  '[animation-delay:330ms]',
  '[animation-delay:352ms]',
  '[animation-delay:374ms]',
  '[animation-delay:396ms]',
];

const Page = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] =
    useState<CategoryGroup | null>(null);
  const [selectedBasis, setSelectedBasis] = useState<BasisType>('All');
  const [favorites, setFavorites] = useState<string[]>([]);
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const toolsRef = useRef<HTMLElement>(null);
  const scrollTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const storedFavorites = localStorage.getItem('favoriteTools');
      if (storedFavorites) {
        const parsed = JSON.parse(storedFavorites);
        setFavorites(
          Array.isArray(parsed)
            ? parsed.filter(item => typeof item === 'string')
            : []
        );
      }
    } catch (error) {
      console.error('Failed to parse favorites from localStorage:', error);
      setFavorites([]);
    }
  }, []);

  // "/" focuses the search box
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (e.key === '/' && tag !== 'input' && tag !== 'textarea') {
        e.preventDefault();
        window.scrollTo({ top: 0, behavior: 'smooth' });
        searchRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  useEffect(
    () => () => {
      if (scrollTimer.current) clearTimeout(scrollTimer.current);
    },
    []
  );

  const toggleFavorite = (e: React.MouseEvent, url: string) => {
    e.preventDefault();
    e.stopPropagation();
    const updatedFavorites = favorites.includes(url)
      ? favorites.filter(fav => fav !== url)
      : [...favorites, url];
    setFavorites(updatedFavorites);

    try {
      localStorage.setItem('favoriteTools', JSON.stringify(updatedFavorites));
    } catch (error) {
      console.error('Failed to save favorites to localStorage:', error);
    }
  };

  const scrollToTools = () => {
    const el = toolsRef.current;
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 70;
    if (window.scrollY < y) window.scrollTo({ top: y, behavior: 'smooth' });
  };

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    if (scrollTimer.current) clearTimeout(scrollTimer.current);
    scrollTimer.current = setTimeout(scrollToTools, 700);
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSelectedCategory(null);
    setSelectedBasis('All');
    setShowFavoritesOnly(false);
  };

  const itemsWithMeta: ToolItem[] = useMemo(
    () =>
      Object.values(developmentToolsCategoryContent || {})
        .flatMap(arr => (arr as any[]) || [])
        .map((item: any) => ({
          url: item?.url || '',
          title: item?.title || '',
          description: item?.description || '',
          __group: classify(item?.title || '', item?.url || ''),
          __basis: classifyBasis(item?.title || '', item?.url || ''),
        })),
    []
  );

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const list = itemsWithMeta.filter(
      item =>
        (!q || `${item.title} ${item.description}`.toLowerCase().includes(q)) &&
        (!selectedCategory || item.__group === selectedCategory) &&
        (selectedBasis === 'All' || item.__basis === selectedBasis) &&
        (!showFavoritesOnly || favorites.includes(item.url))
    );
    if (!showFavoritesOnly) {
      // favorites first, otherwise keep original order (stable sort)
      list.sort(
        (a, b) =>
          Number(favorites.includes(b.url)) - Number(favorites.includes(a.url))
      );
    }
    return list;
  }, [
    itemsWithMeta,
    searchTerm,
    selectedCategory,
    selectedBasis,
    showFavoritesOnly,
    favorites,
  ]);

  const countsByGroup = useMemo(() => {
    const counts = {} as Record<CategoryGroup, number>;
    CATEGORY_GROUPS.forEach(g => {
      counts[g] = itemsWithMeta.filter(i => i.__group === g).length;
    });
    return counts;
  }, [itemsWithMeta]);

  const isBasisAvailable = (b: BasisType) =>
    b === 'All' ||
    itemsWithMeta.some(
      i => (!selectedCategory || i.__group === selectedCategory) && i.__basis === b
    );

  const activeFilters = [
    showFavoritesOnly ? 'Favorites' : '',
    selectedCategory || '',
    selectedBasis !== 'All' ? selectedBasis : '',
    searchTerm ? `“${searchTerm}”` : '',
  ].filter(Boolean);

  const selectCategory = (cat: CategoryGroup) => {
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

  const onGridPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const a = (e.target as HTMLElement).closest('a');
    if (!a) return;
    a.style.setProperty(
      '--mx',
      `${e.clientX - a.getBoundingClientRect().left}px`
    );
  };

  return (
    <div className={LANDING}>
      <SEOComponent
        title={SEO_META?.developmentTools?.title}
        description={SEO_META?.developmentTools?.description}
        ogTitle={SEO_META?.developmentTools?.title}
        ogDescription={SEO_META?.developmentTools?.description}
        ogImage={SEO_META?.developmentTools?.ogImage}
      />

      {/* ============ HERO ============ */}
      <section className={HERO} aria-labelledby="landing-h1">
        <div
          className="absolute inset-0 z-[-2] overflow-hidden"
          aria-hidden="true"
        >
          <Image
            src="/images/hero-sky.webp"
            alt=""
            fill
            priority
            sizes="100vw"
            className="scale-[1.08] object-cover object-[center_22%] animate-[heroDrift_30s_ease-in-out_infinite_alternate] motion-reduce:animate-none"
          />
        </div>
        <div
          className="pointer-events-none absolute inset-0 z-[1]"
          aria-hidden="true"
        >
          {RAILS.map(cls => (
            <i
              key={cls}
              className={`absolute bottom-0 top-0 w-px bg-white/[0.08] ${cls}`}
            />
          ))}
          {CROSSES.map(cls => (
            <b key={cls} className={`${CROSS} ${cls}`} />
          ))}
        </div>
        <div className="relative z-[2] mx-auto flex max-w-[1440px] flex-col items-center px-[var(--lp-gutter)] pb-[clamp(56px,8vh,90px)] pt-[clamp(104px,14vh,140px)]">
          <div
            className={`inline-flex items-center gap-2.5 text-xs font-medium uppercase tracking-[0.06em] ${RISE}[animation-delay:50ms]`}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-primary shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-brand-green)_18%,transparent)]" />
            <span>{itemsWithMeta.length} free tools</span>
            <span className="rounded-full border border-white/20 bg-black/35 px-2.5 py-1 text-white">
              No sign-up
            </span>
          </div>
          <h1
            id="landing-h1"
            className={`mt-5 text-[length:clamp(40px,7vw,104px)] font-normal uppercase leading-[1.05] tracking-[-0.01em] ${HEADING} animate-[rise_0.9s_cubic-bezier(0.2,0.7,0.1,1)_both] [animation-delay:100ms] motion-reduce:animate-none`}
          >
            Developer
            <br />
            <mark className="inline-block bg-primary px-[0.1em] pt-[0.02em] leading-[0.98] text-black">
              Utility
            </mark>{' '}
            Tools
          </h1>
          <p
            className={`mx-auto mt-[26px] max-w-[46ch] text-[length:clamp(16px,1.35vw,19px)] leading-[1.45] text-[color:var(--lp-muted)] ${RISE}[animation-delay:200ms]`}
          >
            A comprehensive suite of handy tools designed for developers. Format
            JSON, convert text cases, encode/decode, generate UUIDs, and perform
            countless other everyday tasks.
          </p>
          <label
            className={`relative mt-[clamp(44px,6vw,68px)] block w-[min(100%,600px)] ${RISE}[animation-delay:280ms]`}
          >
            <span className="sr-only">Search tools</span>
            <svg
              className="pointer-events-none absolute left-[22px] top-1/2 z-[1] -translate-y-1/2 text-[color:var(--lp-muted)]"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              ref={searchRef}
              type="text"
              id="txtSearch"
              value={searchTerm}
              placeholder="Search Tool..."
              autoComplete="off"
              className="h-[60px] w-full rounded-full border border-white/[0.28] bg-[color:var(--lp-input-bg)] pl-[54px] pr-16 text-base font-medium text-[color:var(--lp-text)] outline-none backdrop-blur-[16px] transition-[border-color,background,box-shadow] duration-200 placeholder:text-[color:var(--lp-muted)] focus:border-primary focus:bg-[color:var(--lp-input-focus-bg)] focus:shadow-[0_0_0_4px_color-mix(in_srgb,var(--color-brand-green)_15%,transparent)] [[data-theme=light]_&]:border-[color:var(--lp-line-2)]"
              onChange={handleSearchChange}
              onKeyDown={e => {
                if (e.key === 'Enter') {
                  if (scrollTimer.current) clearTimeout(scrollTimer.current);
                  scrollToTools();
                }
              }}
            />
            {searchTerm ? (
              <button
                type="button"
                className="absolute right-4 top-1/2 z-[1] grid h-7 w-7 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-0 bg-transparent text-[color:var(--lp-muted)] hover:bg-[color-mix(in_srgb,var(--lp-text)_10%,transparent)]"
                aria-label="Clear search"
                onClick={() => {
                  setSearchTerm('');
                  searchRef.current?.focus();
                }}
              >
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  aria-hidden="true"
                >
                  <path d="M6 6l12 12M18 6 6 18" />
                </svg>
              </button>
            ) : (
              <kbd className="absolute right-[18px] top-1/2 -translate-y-1/2 rounded-md border border-[color:var(--lp-line-2)] bg-white/[0.06] px-2 py-[3px] text-xs font-medium text-[color:var(--lp-muted)]">
                /
              </kbd>
            )}
          </label>
        </div>
      </section>

      {/* ============ FILTERS + TOOLS ============ */}
      <section
        className="mx-auto max-w-[1440px] px-[var(--lp-gutter)] pb-[clamp(70px,8vw,120px)] pt-[clamp(28px,4vw,48px)]"
        id="tools"
        ref={toolsRef}
      >
        <div className="grid grid-cols-[280px_minmax(0,1fr)] items-start gap-[clamp(20px,2.4vw,36px)] max-[980px]:grid-cols-1">
          <button
            type="button"
            className="hidden h-[50px] w-full cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-[color:var(--lp-line-2)] bg-[color:var(--lp-panel)] px-[18px] text-[15px] text-[color:var(--lp-text)] max-[980px]:flex"
            aria-expanded={filtersOpen}
            aria-controls="tool-filters"
            onClick={() => setFiltersOpen(o => !o)}
          >
            Filters
            <b className="max-w-[60%] truncate font-medium text-primary">
              {activeFilters.length ? activeFilters.join(' · ') : 'All tools'}
            </b>
          </button>

          <aside
            id="tool-filters"
            className={`${SIDE} ${
              filtersOpen
                ? 'max-[980px]:!block max-[980px]:animate-[rise_0.35s_cubic-bezier(0.2,0.7,0.1,1)]'
                : ''
            }`}
            aria-label="Filters"
          >
            <div className="mb-[18px] flex items-center justify-between">
              <h2
                className={`m-0 text-[22px] font-medium tracking-[-0.03em] ${HEADING}`}
              >
                Filters
              </h2>
              {activeFilters.length > 0 && (
                <button
                  type="button"
                  className="cursor-pointer border-0 bg-transparent text-[13px] text-primary [[data-theme=light]_&]:text-[#059669]"
                  onClick={resetFilters}
                >
                  Reset
                </button>
              )}
            </div>

            <div>
              <p className={GROUP_LABEL}>Your Tools</p>
              <button
                type="button"
                className={ROW}
                aria-pressed={showFavoritesOnly}
                onClick={() => setShowFavoritesOnly(v => !v)}
              >
                <span className={`${ROW_ICON} [--c:var(--color-brand-green)]`}>
                  <svg
                    className="h-[15px] w-[15px]"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </span>
                <span className="flex-1">Favorites</span>
                <span className={ROW_COUNT}>{favorites.length}</span>
              </button>
            </div>

            <div className="mt-[18px]">
              <p className={GROUP_LABEL}>Categories</p>
              {CATEGORY_GROUPS.map(cat => (
                <button
                  key={cat}
                  type="button"
                  className={`${ROW} ${CATEGORY_META[cat].cvar}`}
                  aria-pressed={selectedCategory === cat}
                  onClick={() => selectCategory(cat)}
                >
                  <span className={ROW_ICON}>
                    <svg
                      className="h-[15px] w-[15px]"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      {CATEGORY_META[cat].icon}
                    </svg>
                  </span>
                  <span className="flex-1">{cat}</span>
                  <span className={ROW_COUNT}>{countsByGroup[cat] || 0}</span>
                </button>
              ))}
            </div>

            <div className="mt-[18px]">
              <p className={GROUP_LABEL}>Filter by Type</p>
              <div className="flex flex-wrap gap-[7px]">
                {BASIS.map(b => {
                  const available = isBasisAvailable(b);
                  return (
                    <button
                      key={b}
                      type="button"
                      className="h-8 cursor-pointer whitespace-nowrap rounded-full border border-[color:var(--lp-line)] bg-transparent px-3 text-[13px] text-[color:var(--lp-muted)] transition-all duration-200 hover:border-[color:var(--lp-line-2)] hover:text-[color:var(--lp-text)] disabled:cursor-default disabled:opacity-30 aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:font-medium aria-pressed:text-black"
                      aria-pressed={selectedBasis === b}
                      disabled={!available && selectedBasis !== b}
                      onClick={() => setSelectedBasis(b)}
                    >
                      {b}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          <div>
            <div className="mb-4 mt-0.5 flex flex-wrap items-baseline justify-between gap-3 text-sm text-[color:var(--lp-muted)]">
              <p className="m-0" aria-live="polite">
                Showing{' '}
                <b className="font-medium text-[color:var(--lp-text)]">
                  {filteredItems.length}
                </b>{' '}
                {filteredItems.length === 1 ? 'tool' : 'tools'}
              </p>
              {activeFilters.length > 0 && (
                <span className="text-[13px]">
                  Filtered by{' '}
                  <span className="text-primary">
                    {activeFilters.join(' · ')}
                  </span>
                </span>
              )}
            </div>

            {filteredItems.length === 0 ? (
              <div className="flex flex-col items-center rounded-[14px] border border-dashed border-[color:var(--lp-line-2)] px-4 py-[70px] text-center">
                <NoDataIcon />
                <h3
                  className={`mb-2 mt-3 text-[28px] font-medium tracking-[-0.03em] ${HEADING}`}
                >
                  No tools found.
                </h3>
                <p className="m-0 mb-5 text-[color:var(--lp-muted)]">
                  Try a different keyword or clear your filters.
                </p>
                <button
                  type="button"
                  className="h-11 cursor-pointer rounded-full border border-[color:var(--lp-line-2)] bg-transparent px-5 text-[color:var(--lp-text)] hover:bg-[color:var(--lp-hover)]"
                  onClick={resetFilters}
                >
                  Reset filters
                </button>
              </div>
            ) : (
              <div
                className="grid grid-cols-3 gap-3.5 max-[1180px]:grid-cols-2 max-[560px]:grid-cols-1 [&>*]:min-w-0"
                onPointerMove={onGridPointerMove}
              >
                {filteredItems.map((item, index) => {
                  const isFav = favorites.includes(item.url);
                  return (
                    <div
                      key={`${item.url}-${index}`}
                      className={`relative animate-[rise_0.5s_cubic-bezier(0.2,0.7,0.1,1)_both] motion-reduce:animate-none ${CATEGORY_META[item.__group].cvar} ${STAGGER[Math.min(index, STAGGER.length - 1)]}`}
                    >
                      <Link href={item.url} className={TOOL_LINK}>
                        <h3
                          className={`relative !mb-3 mr-[34px] text-xl font-medium leading-[1.2] tracking-[-0.025em] ${HEADING}`}
                        >
                          {item.title}
                        </h3>
                        <p className="relative m-0 line-clamp-3 text-sm leading-normal text-[color:var(--lp-muted)]">
                          {item.description}
                        </p>
                        <span className="relative mt-auto flex items-center justify-between gap-2.5 pt-5">
                          <span className="inline-flex flex-wrap items-center gap-2 text-xs text-[color:var(--lp-faint)]">
                            <i className="h-1.5 w-1.5 rounded-[1px] bg-[color:var(--c)]" />
                            <span>
                              <b className="font-medium text-[color:var(--lp-muted)]">
                                {item.__group}
                              </b>{' '}
                              • {item.__basis}
                            </span>
                          </span>
                          <span className="grid h-8 w-8 flex-none place-items-center rounded-full border border-[color:var(--lp-line-2)] transition-all duration-300 ease-[cubic-bezier(0.2,0.7,0.1,1)] group-hover:rotate-45 group-hover:border-primary group-hover:bg-primary group-hover:text-black">
                            <ArrowIcon />
                          </span>
                        </span>
                      </Link>
                      <button
                        type="button"
                        className="absolute right-3.5 top-3.5 z-[2] grid h-[34px] w-[34px] cursor-pointer place-items-center rounded-full border-0 bg-transparent text-[color:var(--lp-faint)] transition-colors duration-200 hover:bg-[color-mix(in_srgb,var(--lp-text)_7.5%,transparent)] hover:text-[color:var(--lp-text)] aria-pressed:text-primary aria-pressed:[&_svg]:animate-[pop_0.35s_cubic-bezier(0.2,0.7,0.1,1)]"
                        aria-pressed={isFav}
                        aria-label={`${isFav ? 'Remove' : 'Add'} ${item.title} ${isFav ? 'from' : 'to'} favorites`}
                        onClick={e => toggleFavorite(e, item.url)}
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
  );
};

export default Page;
