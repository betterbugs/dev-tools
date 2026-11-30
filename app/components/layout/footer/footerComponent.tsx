'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import Image from 'next/image';
import { FOOTER, type NavLink } from '@/app/libs/siteNav';
import { WEB_URL } from '@/app/libs/constants';
import markAsset from '../../../assets/bb-mark.svg';
import styles from '../siteChrome.module.scss';

const timeFormat = (tz: string, now: Date) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit' }).format(now);

const offsetLabel = (tz: string, now: Date) =>
  new Intl.DateTimeFormat('en-US', { timeZone: tz, timeZoneName: 'shortOffset' })
    .formatToParts(now)
    .find(p => p.type === 'timeZoneName')?.value ?? '';

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

/** Live local times for the team's cities; the viewer's own zone is highlighted. */
const FooterClocks = () => {
  const [now, setNow] = useState<Date | null>(null);
  const [myTz, setMyTz] = useState('');

  useEffect(() => {
    setMyTz(Intl.DateTimeFormat().resolvedOptions().timeZone);
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className={styles.clocks} role="group" aria-label={FOOTER.clocksLabel}>
      {FOOTER.cities.map(({ name, tz }) => {
        const hour = now ? Number(timeFormat(tz, now).slice(0, 2)) : 12;
        return (
          <div key={tz} className={`${styles.clock} ${tz === myTz ? styles.clockMine : ''}`}>
            <span aria-hidden="true">{hour >= 7 && hour < 19 ? '☀' : '☾'}</span>
            <span>{name}</span>
            <span>{now ? timeFormat(tz, now) : '--:--'}</span>
            <span>{now ? offsetLabel(tz, now) : ''}</span>
          </div>
        );
      })}
    </div>
  );
};

const renderLink = (link: NavLink) => (
  <a
    key={link.label}
    href={link.href}
    {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
  >
    {link.label}
  </a>
);

const FooterComponent = () => {
  const pathname = usePathname();
  const footerRef = useRef<HTMLElement>(null);
  const bugRef = useRef<HTMLDivElement>(null);

  // Scroll to the top of the page when the route changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  // The hatched bug fades and grows in from its base as the footer scrolls into view.
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const footer = footerRef.current;
      if (!footer) return;
      const r = footer.getBoundingClientRect();
      const rp = clamp((window.innerHeight - r.top) / r.height);
      bugRef.current?.style.setProperty('--rise', ease(clamp((rp - 0.25) / 0.7)).toFixed(3));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <footer
      ref={footerRef}
      className={styles.footer}
      style={{ ['--mark' as string]: `url(${markAsset.src})` } as React.CSSProperties}
    >
      <div className={styles.footerInner}>
        <a href={WEB_URL} className={styles.footLogo} aria-label="BetterBugs home">
          <Image src="/images/bb-logo.svg" width={130} height={22} alt="BetterBugs" style={{ width: 'auto' }} />
        </a>
        <p className={styles.signOff}>{FOOTER.signOff}</p>

        <div className={styles.cols}>
          <nav className={`${styles.links} ${styles.linksCommunity}`} aria-label="Community">
            <span className={styles.groupLabel}>Community</span>
            {FOOTER.community.map(renderLink)}
          </nav>
          <nav className={`${styles.links} ${styles.linksExplore}`} aria-label="Explore">
            <span className={styles.groupLabel}>Explore</span>
            {FOOTER.explore.map(renderLink)}
          </nav>
        </div>

        <FooterClocks />
      </div>

      <div className={styles.legalWrap}>
        <div className={styles.legal}>
          {FOOTER.legal.map(renderLink)}
          <span className={styles.copy}>© {new Date().getFullYear()} BetterBugs</span>
        </div>
      </div>

      <div ref={bugRef} className={styles.bug} aria-hidden="true" />
    </footer>
  );
};

export default FooterComponent;
