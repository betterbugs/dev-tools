'use client';
import Image from 'next/image';
import React, { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { WEB_URL } from '@/app/libs/constants';
import { LOGIN_URL, NAV_GROUPS, NAV_PAGES, type NavLink } from '@/app/libs/siteNav';
import markAsset from '../../../assets/bb-mark.svg';
import styles from '../siteChrome.module.scss';

const ArrowIcon = ({ size = 16 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
);

// Links to betterbugs.io are absolute; open them in the same tab like the website's own nav.
const MenuLink = ({
  href,
  children,
  ...rest
}: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
  <a href={href} {...rest}>
    {children}
  </a>
);

type Entry = {
  label: string;
  tagline: string;
  href: string;
  links: NavLink[];
  badge?: string;
};

const ENTRIES: Entry[] = [
  ...NAV_GROUPS,
  ...NAV_PAGES.map(p => ({
    label: p.label,
    tagline: p.tagline,
    href: p.href,
    badge: p.badge,
    links: [{ label: `Go to ${p.label}`, href: p.href }],
  })),
];

const HeaderComponent = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string>(NAV_GROUPS[0].label);
  const pillRef = useRef<HTMLDivElement>(null);
  const utmSource = useSearchParams()?.get('utm_source');

  const loginHref = `${LOGIN_URL}${utmSource ? `?utm_source=${utmSource}` : ''}`;

  // lock page scroll while the menu is open
  useEffect(() => {
    const root = document.documentElement;
    root.style.overflow = menuOpen ? 'hidden' : '';
    return () => {
      root.style.overflow = '';
    };
  }, [menuOpen]);

  // close on outside click / Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!pillRef.current?.contains(e.target as Node)) setMenuOpen(false);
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

  const close = () => setMenuOpen(false);
  const markVar = { ['--mark' as string]: `url(${markAsset.src})` } as React.CSSProperties;

  return (
    <header className={styles.header} style={markVar}>
      <div className={styles.bar}>
        <div
          ref={pillRef}
          className={`${styles.pill} ${menuOpen ? styles.pillOpen : ''}`}
        >
          <span aria-hidden="true" className={styles.pillCover} />
          <a href={WEB_URL} className={styles.logo} aria-label="BetterBugs home">
            <Image
              src="/images/bb-logo-nav.svg"
              width={562}
              height={96}
              alt="BetterBugs"
              style={{ width: 'auto' }}
              priority
            />
          </a>
          <button
            type="button"
            className={styles.menuBtn}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="site-nav-menu"
            onClick={() => setMenuOpen(o => !o)}
          >
            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" aria-hidden="true">
              <g className={styles.dotsA}>
                <circle cx="8" cy="2" r="1.6" />
                <circle cx="8" cy="8" r="1.6" />
                <circle cx="8" cy="14" r="1.6" />
              </g>
              <g className={styles.dotsB}>
                <g>
                  <circle cx="8" cy="2" r="1.6" />
                  <circle cx="8" cy="14" r="1.6" />
                </g>
              </g>
            </svg>
          </button>

          <nav
            id="site-nav-menu"
            aria-label="Primary"
            className={`${styles.menu} ${menuOpen ? styles.menuOpen : ''}`}
          >
            <div className={styles.menuBody}>
              <div className={styles.rows}>
                {NAV_GROUPS.map(group => {
                  const on = openGroup === group.label;
                  return (
                    <div key={group.label} className={styles.rowWrap}>
                      <button
                        type="button"
                        className={styles.row}
                        data-on={on}
                        aria-expanded={on}
                        tabIndex={menuOpen ? 0 : -1}
                        onMouseEnter={() => setOpenGroup(group.label)}
                        onFocus={() => setOpenGroup(group.label)}
                        onClick={() => {
                          // desktop: the row opens its page; phones: it unfolds its links
                          if (!window.matchMedia('(min-width: 901px)').matches) {
                            setOpenGroup(group.label);
                            return;
                          }
                          close();
                          window.location.href = group.href;
                        }}
                      >
                        <span className={styles.rowLabel}>{group.label}</span>
                        <span className={styles.chip}>{group.links.length}</span>
                        <span aria-hidden="true" className={styles.go}>
                          <ArrowIcon size={18} />
                        </span>
                      </button>
                      <div className={`${styles.fold} ${on ? styles.foldOpen : ''}`}>
                        <div className={styles.foldInner}>
                          <div className={styles.foldLinks}>
                            {group.links.map(item => (
                              <MenuLink
                                key={item.label}
                                href={item.href}
                                tabIndex={menuOpen && on ? 0 : -1}
                                {...(item.external ? { target: '_blank', rel: 'noopener' } : {})}
                                onClick={close}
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
                {NAV_PAGES.map(item => (
                  <MenuLink
                    key={item.label}
                    href={item.href}
                    className={styles.row}
                    data-on={openGroup === item.label}
                    tabIndex={menuOpen ? 0 : -1}
                    onMouseEnter={() => setOpenGroup(item.label)}
                    onFocus={() => setOpenGroup(item.label)}
                    onClick={close}
                  >
                    <span className={styles.rowLabel}>{item.label}</span>
                    {item.badge && <span className={styles.badge}>{item.badge}</span>}
                    <span aria-hidden="true" className={styles.go}>
                      <ArrowIcon size={18} />
                    </span>
                  </MenuLink>
                ))}
              </div>

              <div className={styles.card}>
                <div className={styles.cardMark} aria-hidden="true" />
                <div className={styles.cardShade} aria-hidden="true" />
                {ENTRIES.map((entry, i) => {
                  const on = openGroup === entry.label;
                  return (
                    <div
                      key={entry.label}
                      aria-hidden={!on}
                      className={`${styles.slide} ${on ? styles.slideOn : ''}`}
                    >
                      <div className={styles.slideTop}>
                        <span className={`${styles.glass} ${styles.slideTag}`}>
                          {String(i + 1).padStart(2, '0')} / {entry.label}
                        </span>
                        <MenuLink
                          href={entry.href}
                          className={styles.slideOpen}
                          aria-label={`Open ${entry.label}`}
                          tabIndex={menuOpen && on ? 0 : -1}
                          onClick={close}
                        >
                          <ArrowIcon size={18} />
                        </MenuLink>
                      </div>
                      <p className={styles.tagline}>{entry.tagline}</p>
                      <div className={styles.slideLinks}>
                        {entry.links.map(item => (
                          <MenuLink
                            key={item.label}
                            href={item.href}
                            className={styles.glass}
                            tabIndex={menuOpen && on ? 0 : -1}
                            {...(item.external ? { target: '_blank', rel: 'noopener' } : {})}
                            onClick={close}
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

            <div className={styles.menuFoot}>
              <span className={styles.menuNote}>Bug reports, without the back-and-forth</span>
              <div className={styles.menuActions}>
                <MenuLink
                  href="/"
                  className={styles.menuBtnGhost}
                  tabIndex={menuOpen ? 0 : -1}
                  onClick={close}
                >
                  Dev tools
                </MenuLink>
                <MenuLink
                  href={loginHref}
                  className={styles.menuBtnGhost}
                  tabIndex={menuOpen ? 0 : -1}
                  onClick={close}
                >
                  Login
                </MenuLink>
                <MenuLink
                  href={loginHref}
                  className={styles.menuBtnSolid}
                  tabIndex={menuOpen ? 0 : -1}
                  onClick={close}
                >
                  Get started
                </MenuLink>
              </div>
            </div>
          </nav>
        </div>

      </div>
    </header>
  );
};

export default HeaderComponent;
