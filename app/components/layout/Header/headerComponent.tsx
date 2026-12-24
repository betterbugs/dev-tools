'use client';
import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useTheme } from '@/app/contexts/themeContext';
import {
  EXTENSION_STORE_URL,
  NAV_GROUPS,
  NAV_LOGIN,
  NAV_PLAIN,
  NAV_START,
  siteUrl,
} from '@/app/libs/siteNavConstants';

/* Fullscreen menu: big words on the left, a painted card with the links on the right. */
const ROW =
  'group/row relative flex w-full flex-1 last:border-b-0 cursor-pointer items-center gap-[clamp(10px,1.6vw,22px)] border-0 border-b border-solid border-[color-mix(in_srgb,var(--color-white)_12%,transparent)] bg-transparent p-0 text-left text-[var(--paper)] no-underline focus-visible:outline-none max-[900px]:flex-none max-[900px]:py-[10px]';
const ROW_LABEL =
  'whitespace-nowrap text-[clamp(22px,min(3.6vw,5.6vh),56px)] font-semibold uppercase leading-none tracking-[-0.045em] text-[color-mix(in_srgb,var(--color-white)_28%,transparent)] [font-family:var(--font-heading),sans-serif] [transition:color_0.35s] group-data-[on=true]/row:text-[var(--paper)] max-[900px]:!text-[var(--paper)]';
const ROW_CHIP =
  'rounded-full border border-solid border-[color-mix(in_srgb,var(--color-white)_28%,transparent)] px-[10px] py-[3px] text-[12px] leading-none text-[color-mix(in_srgb,var(--color-white)_70%,transparent)] [font-family:var(--font-body),sans-serif] [transition:background_0.3s,color_0.3s,border-color_0.3s] group-data-[on=true]/row:border-[var(--green)] group-data-[on=true]/row:bg-[var(--green)] group-data-[on=true]/row:text-[var(--ink)]';
const ROW_GO =
  'ml-auto grid h-[clamp(34px,5vh,48px)] w-[clamp(34px,5vh,48px)] shrink-0 place-items-center rounded-full bg-white text-[var(--ink)] opacity-0 [transform:scale(0.6)_rotate(-45deg)] [transition:opacity_0.3s,transform_0.45s_cubic-bezier(0.16,1,0.3,1)] group-data-[on=true]/row:opacity-100 group-data-[on=true]/row:[transform:none] max-[900px]:hidden';
const GLASS =
  'rounded-full border border-solid border-[color-mix(in_srgb,var(--color-white)_28%,transparent)] bg-[color-mix(in_srgb,var(--color-black)_38%,transparent)] backdrop-blur-[6px]';
const PILL =
  'inline-flex h-11 items-center justify-center rounded-full bg-white text-[var(--ink)] no-underline shadow-[0_0_0_1px_color-mix(in_srgb,var(--color-black)_8%,transparent),0_6px_20px_color-mix(in_srgb,var(--color-black)_12%,transparent)] transition-[transform,background,box-shadow] duration-[250ms] ease-[ease] hover:bg-[#f5f5f5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--green)] max-[700px]:h-10';
/** Each menu entry gets its own crop of the painted sky. */
const SKY_POSITIONS = [
  '50% 12%',
  '20% 30%',
  '80% 20%',
  '50% 60%',
  '30% 5%',
  '70% 45%',
  '45% 25%',
  '60% 10%',
];

const ArrowUpRightIcon = ({ size = 16 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2.4}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
);

const SunIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
    <path
      d="M12 2V5M12 19V22M22 12H19M5 12H2M19.07 4.93L16.95 7.05M7.05 16.95L4.93 19.07M19.07 19.07L16.95 16.95M7.05 7.05L4.93 4.93"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

const MoonIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M21 14.5A9 9 0 1 1 12.5 3C11.6 4.3 11.1 5.9 11.1 7.6C11.1 12 14.6 15.5 19 15.5C19.7 15.5 20.4 15.4 21 15.2V14.5Z"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Internal paths use next/link (basePath aware); everything else is a plain anchor. */
const MenuLink = ({
  href,
  children,
  ...rest
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => {
  const url = siteUrl(href);
  return url.startsWith('http') ? (
    <a href={url} {...rest}>
      {children}
    </a>
  ) : (
    <Link href={url} {...rest}>
      {children}
    </Link>
  );
};

const ENTRIES = [
  ...NAV_GROUPS.map(g => ({
    label: g.label,
    tagline: g.tagline,
    href: g.href,
    links: g.links,
  })),
  ...NAV_PLAIN.map(n => ({
    label: n.label,
    tagline: n.tagline,
    href: n.href,
    links: [{ label: `Go to ${n.label}`, href: n.href }],
  })),
];

/**
 * Fixed header floating over the page: a black brand pill whose ⋮ button opens the
 * fullscreen menu, and a white "Add to Chrome" pill (same as betterbugs.io).
 */
const HeaderComponent = () => {
  const { isLightTheme, setIsLightTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string>(NAV_GROUPS[0].label);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    root.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      root.style.overflow = '';
    };
  }, [menuOpen]);

  // close the menu on outside click / Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-4 max-[520px]:gap-2 pb-0 pl-[max(var(--header-x),var(--gutter))] pr-[max(var(--header-x),var(--gutter-r))] pt-[clamp(14px,2.4vw,24px)] [--header-x:clamp(16px,5vw,72px)] [&>*]:pointer-events-auto">
      <div
        ref={menuRef}
        className="group/pill relative flex h-11 items-center gap-[14px] rounded-full bg-[var(--color-black)] py-0 pl-[14px] pr-2 text-[var(--color-white)] shadow-[0_6px_20px_color-mix(in_srgb,var(--color-black)_12%,transparent)] max-[700px]:h-10 max-[400px]:gap-2 max-[400px]:pl-3 max-[400px]:pr-1"
        data-open={menuOpen}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[46] rounded-full bg-[var(--color-black)]"
        />
        <a
          href={siteUrl('/')}
          className="relative z-[47] block shrink-0 [&>img]:block [&>img]:h-[22px] [&>img]:w-auto [&>img]:max-w-none max-[420px]:[&>img]:h-[18px]"
          aria-label="BetterBugs home"
        >
          <Image
            src="/images/bb-logo.svg"
            width={130}
            height={22}
            alt="BetterBugs"
            style={{ width: 'auto' }}
            priority
          />
        </a>
        <span className="relative z-[47] border-l border-white/20 pl-[14px] text-[13px] text-white/60 max-[520px]:hidden">
          Dev tools
        </span>
        <button
          type="button"
          className="relative z-[47] grid h-7 w-7 max-[700px]:h-9 max-[700px]:w-9 cursor-pointer place-items-center rounded-full border-0 bg-transparent p-0 text-inherit transition-[background] duration-200 ease-[ease] hover:bg-[color-mix(in_srgb,var(--color-white)_14%,transparent)] group-data-[open=true]/pill:bg-[var(--color-white)] group-data-[open=true]/pill:text-[var(--color-black)] group-data-[open=true]/pill:hover:bg-[var(--color-white)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--green)]"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="site-nav-menu"
          onClick={() => setMenuOpen(o => !o)}
        >
          {/* ⋮ → dotted ×: the three dots tilt into one diagonal and two more dots pop in on the other */}
          <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
            <g className="[transform-box:view-box] [transform-origin:8px_8px] [transition:rotate_0.35s_cubic-bezier(0.16,1,0.3,1)] group-data-[open=true]/pill:rotate-45 motion-reduce:transition-none">
              <circle cx="8" cy="2" r="1.6" />
              <circle cx="8" cy="8" r="1.6" />
              <circle cx="8" cy="14" r="1.6" />
            </g>
            <g className="-rotate-45 [transform-box:view-box] [transform-origin:8px_8px]">
              <g className="scale-0 opacity-0 [transform-box:view-box] [transform-origin:8px_8px] [transition:scale_0.3s_cubic-bezier(0.16,1,0.3,1),opacity_0.2s] group-data-[open=true]/pill:scale-100 group-data-[open=true]/pill:opacity-100 group-data-[open=true]/pill:[transition-delay:0.08s] motion-reduce:transition-none">
                <circle cx="8" cy="2" r="1.6" />
                <circle cx="8" cy="14" r="1.6" />
              </g>
            </g>
          </svg>
        </button>

        <nav
          id="site-nav-menu"
          aria-label="Primary"
          className={`fixed inset-0 z-[45] flex flex-col overflow-hidden bg-[var(--ink)] text-[var(--paper)] max-[900px]:overflow-y-auto ${
            menuOpen
              ? 'visible [clip-path:circle(150%_at_90px_44px)] [transition:clip-path_0.8s_cubic-bezier(0.76,0,0.24,1),visibility_0s]'
              : 'invisible [clip-path:circle(0_at_90px_44px)] [transition:clip-path_0.6s_cubic-bezier(0.76,0,0.24,1),visibility_0s_linear_0.6s]'
          }`}
        >
          <div className="relative mx-auto grid min-h-0 w-full max-w-[1500px] flex-1 grid-cols-[1fr_1.05fr] gap-[clamp(28px,4vw,72px)] px-[max(var(--header-x),var(--gutter))] pb-[clamp(14px,3vh,28px)] pt-[clamp(84px,13vh,116px)] max-[900px]:flex-none max-[900px]:grid-cols-1">
            {/* left: rows that split the height evenly */}
            <div className="flex min-h-0 flex-col border-t border-solid border-[color-mix(in_srgb,var(--color-white)_12%,transparent)]">
              {NAV_GROUPS.map(group => {
                const on = openGroup === group.label;
                return (
                  <div
                    key={group.label}
                    className="flex min-h-0 flex-1 flex-col max-[900px]:flex-none"
                  >
                    <MenuLink
                      href={group.href}
                      className={ROW}
                      data-on={on}
                      tabIndex={menuOpen ? 0 : -1}
                      onMouseEnter={() => setOpenGroup(group.label)}
                      onFocus={() => setOpenGroup(group.label)}
                      onClick={e => {
                        // phones: the row unfolds its links instead of navigating
                        if (!window.matchMedia('(min-width: 901px)').matches) {
                          e.preventDefault();
                          setOpenGroup(group.label);
                          return;
                        }
                        setMenuOpen(false);
                      }}
                    >
                      <span className={ROW_LABEL}>{group.label}</span>
                      <span className={ROW_CHIP}>{group.links.length}</span>
                      <span aria-hidden="true" className={ROW_GO}>
                        <ArrowUpRightIcon size={18} />
                      </span>
                    </MenuLink>
                    {/* phones: the row's links unfold underneath it */}
                    <div
                      className={`grid [transition:grid-template-rows_0.3s] min-[901px]:hidden ${on ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
                    >
                      <div className="overflow-hidden">
                        <div className="grid grid-cols-2 gap-x-4 pb-3">
                          {group.links.map(item => (
                            <MenuLink
                              key={item.label}
                              href={item.href}
                              tabIndex={menuOpen && on ? 0 : -1}
                              className="py-2 text-[15px] text-[color-mix(in_srgb,var(--color-white)_80%,transparent)] no-underline [font-family:var(--font-body),sans-serif]"
                              onClick={() => setMenuOpen(false)}
                            >
                              {item.label}
                            </MenuLink>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
              {NAV_PLAIN.map(item => {
                const on = openGroup === item.label;
                return (
                  <MenuLink
                    key={item.label}
                    href={item.href}
                    className={ROW}
                    data-on={on}
                    tabIndex={menuOpen ? 0 : -1}
                    onMouseEnter={() => setOpenGroup(item.label)}
                    onFocus={() => setOpenGroup(item.label)}
                    onClick={() => setMenuOpen(false)}
                  >
                    <span className={ROW_LABEL}>{item.label}</span>
                    {item.badge && (
                      <span className="rounded bg-[var(--green)] px-2 py-[3px] text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink)] [font-family:var(--font-body),sans-serif]">
                        {item.badge}
                      </span>
                    )}
                    <span aria-hidden="true" className={ROW_GO}>
                      <ArrowUpRightIcon size={18} />
                    </span>
                  </MenuLink>
                );
              })}
            </div>

            {/* right: one painted card, re-cropped for whichever row is lit */}
            <div className="relative min-h-0 overflow-hidden rounded-[32px] bg-[#1a1d22] max-[900px]:hidden">
              <Image
                src="/images/hero-sky.webp"
                alt=""
                fill
                sizes="50vw"
                className="object-cover transition-[object-position] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
                style={{
                  objectPosition:
                    SKY_POSITIONS[
                      Math.max(
                        0,
                        ENTRIES.findIndex(e => e.label === openGroup)
                      )
                    ] ?? SKY_POSITIONS[0],
                }}
                aria-hidden="true"
              />
              <div
                className="absolute inset-0 bg-[linear-gradient(180deg,color-mix(in_srgb,var(--color-black)_8%,transparent)_0%,color-mix(in_srgb,var(--color-black)_12%,transparent)_45%,color-mix(in_srgb,var(--color-black)_62%,transparent)_100%)]"
                aria-hidden="true"
              />
              {ENTRIES.map((entry, ei) => {
                const on = openGroup === entry.label;
                return (
                  <div
                    key={entry.label}
                    aria-hidden={!on}
                    className={`absolute inset-0 flex flex-col p-[clamp(18px,2.4vw,34px)] [transition:opacity_0.35s] ${on ? 'visible opacity-100' : 'invisible opacity-0'}`}
                  >
                    <div className="flex items-start justify-between">
                      <span
                        className={`${GLASS} px-4 py-[7px] text-[12px] uppercase tracking-[0.08em] text-white [font-family:var(--font-body),sans-serif]`}
                      >
                        {String(ei + 1).padStart(2, '0')} / {entry.label}
                      </span>
                      <MenuLink
                        href={entry.href}
                        tabIndex={menuOpen && on ? 0 : -1}
                        aria-label={`Open ${entry.label}`}
                        className="grid h-[52px] w-[52px] place-items-center rounded-full bg-white text-[var(--ink)] no-underline transition-transform duration-300 hover:rotate-45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--green)]"
                        onClick={() => setMenuOpen(false)}
                      >
                        <ArrowUpRightIcon size={18} />
                      </MenuLink>
                    </div>
                    <p className="m-0 mt-auto max-w-[13em] text-[clamp(26px,min(3.3vw,5.4vh),52px)] font-semibold uppercase leading-[0.98] tracking-[-0.04em] text-white [font-family:var(--font-heading),sans-serif] [text-shadow:0_2px_24px_color-mix(in_srgb,var(--color-black)_35%,transparent)]">
                      {entry.tagline}
                    </p>
                    <div className="mt-[clamp(14px,3vh,28px)] flex flex-wrap gap-2">
                      {entry.links.map(item => (
                        <MenuLink
                          key={item.label}
                          href={item.href}
                          tabIndex={menuOpen && on ? 0 : -1}
                          className={`${GLASS} px-4 py-[9px] text-[14px] text-white no-underline [font-family:var(--font-body),sans-serif] [transition:background_0.2s,color_0.2s,transform_0.25s_cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-[2px] hover:border-white hover:bg-white hover:text-[var(--ink)] focus-visible:bg-white focus-visible:text-[var(--ink)] focus-visible:outline-none`}
                          onClick={() => setMenuOpen(false)}
                        >
                          {item.label}
                        </MenuLink>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative flex shrink-0 items-center justify-between gap-4 border-t border-solid border-[color-mix(in_srgb,var(--color-white)_12%,transparent)] px-[max(var(--header-x),var(--gutter))] py-[clamp(10px,2vh,18px)] max-[700px]:flex-col max-[700px]:items-stretch">
            <span className="text-[11px] uppercase tracking-[0.08em] text-[color-mix(in_srgb,var(--color-white)_45%,transparent)] [font-family:var(--font-body),sans-serif] max-[700px]:hidden">
              Bug reports, without the back-and-forth
            </span>
            <div className="flex gap-2 max-[700px]:flex-col">
              <MenuLink
                href={NAV_LOGIN.href}
                className="flex h-12 min-w-[140px] items-center justify-center rounded-full border border-solid border-[color-mix(in_srgb,var(--color-white)_25%,transparent)] px-6 text-[15px] font-medium leading-none text-[var(--paper)] no-underline transition-[background] duration-200 hover:bg-[color-mix(in_srgb,var(--color-white)_8%,transparent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--green)]"
                tabIndex={menuOpen ? 0 : -1}
                onClick={() => setMenuOpen(false)}
              >
                {NAV_LOGIN.label}
              </MenuLink>
              <MenuLink
                href={NAV_START.href}
                className="flex h-12 min-w-[160px] items-center justify-center rounded-full bg-[var(--green)] px-6 text-[15px] font-medium leading-none text-[var(--ink)] no-underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--green)]"
                tabIndex={menuOpen ? 0 : -1}
                onClick={() => setMenuOpen(false)}
              >
                {NAV_START.label}
              </MenuLink>
            </div>
          </div>
        </nav>
      </div>

      <div className="relative z-[46] flex items-center gap-2">
        <button
          type="button"
          onClick={() => setIsLightTheme(!isLightTheme)}
          aria-label={`Switch to ${isLightTheme ? 'dark' : 'light'} mode`}
          aria-pressed={isLightTheme}
          className="grid h-11 w-11 max-[700px]:h-10 max-[700px]:w-10 cursor-pointer place-items-center rounded-full border border-solid border-white/15 bg-[var(--color-black)] text-white shadow-[0_6px_20px_color-mix(in_srgb,var(--color-black)_12%,transparent)] transition-[background] duration-200 hover:bg-[#1a1a1a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--green)]"
        >
          {isLightTheme ? <MoonIcon /> : <SunIcon />}
        </button>
        <a
          href={EXTENSION_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={`group/cta ${PILL} gap-2 py-0 pl-[14px] pr-[6px] text-[15px] font-semibold leading-none max-[700px]:pl-3 max-[700px]:pr-[5px] max-[700px]:text-[14px] max-[400px]:gap-[6px] max-[400px]:pl-[10px] max-[400px]:pr-[5px] max-[400px]:text-[13px]`}
          aria-label="Add to Chrome"
        >
          <Image
            src="/images/chrome.svg"
            width={20}
            height={20}
            alt=""
            aria-hidden="true"
            className="h-5 w-5 flex-none"
          />
          <span className="max-[359px]:hidden">Add to Chrome</span>
          <span
            className="grid h-8 w-8 flex-none place-items-center rounded-full bg-[var(--ink)] text-[var(--green)] transition-transform duration-300 group-hover/cta:rotate-45 max-[700px]:h-7 max-[700px]:w-7"
            aria-hidden="true"
          >
            <ArrowUpRightIcon size={14} />
          </span>
        </a>
      </div>
    </header>
  );
};

export default HeaderComponent;
