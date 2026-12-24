'use client';
import { useEffect, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { FOOTER, siteUrl, type NavLink } from '@/app/libs/siteNavConstants';
import FooterClocks from './footerClocks';

// Phones/tablets: each link list is a labelled column with roomy, tappable rows.
// Desktop (900px+) keeps the original layout (set per nav below).
const LINKS =
  'flex flex-col text-[15px] [&>a]:py-1.5 [&>a]:no-underline [&>a]:[transition:color_0.3s] [&>a:hover]:text-[color:var(--green)] [&>a:hover]:underline min-[900px]:[&>a]:py-0';
// Column label, phones/tablets only.
const GROUP_LABEL =
  'mb-2 font-[family-name:var(--font-body),sans-serif] text-[11px] font-semibold uppercase tracking-[0.06em] text-[color:var(--green)] min-[900px]:hidden';
const PAD = 'pl-[var(--gutter)] pr-[var(--gutter-r)]';

// static export: public assets referenced from CSS need the basePath by hand
const ASSET_PREFIX =
  process.env.NEXT_ENV === 'PRODUCTION' ? '/development-tools' : '';
const BUG_MASK = `url(${ASSET_PREFIX}/images/bb-mark.svg) center/contain no-repeat`;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (t: number) => 1 - Math.pow(1 - t, 3);

const renderLink = (link: NavLink) => {
  const href = siteUrl(link.href);
  return href.startsWith('http') ? (
    <a key={link.label} href={href} {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {link.label}
    </a>
  ) : (
    <Link key={link.label} href={href}>
      {link.label}
    </Link>
  );
};

const FooterComponent = () => {
  const footerRef = useRef<HTMLElement>(null);
  const bugRef = useRef<HTMLDivElement>(null);

  // The hatched bug fades and grows in from its base as the footer scrolls in.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const footer = footerRef.current;
      if (!footer) return;
      const r = footer.getBoundingClientRect();
      const rp = clamp((window.innerHeight - r.top) / r.height);
      bugRef.current?.style.setProperty(
        '--rise',
        ease(clamp((rp - 0.25) / 0.7)).toFixed(3)
      );
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <footer
      ref={footerRef}
      className="relative z-[1] overflow-hidden bg-[color:var(--ink)] pt-14 text-[color:var(--paper)] min-[900px]:pt-20 [font-family:var(--font-body),sans-serif]"
    >
      <div
        className={`mx-auto max-w-[1320px] ${PAD} min-[900px]:grid min-[900px]:grid-cols-[minmax(0,1.9fr)_auto_auto_minmax(320px,1fr)] min-[900px]:grid-rows-[auto_auto_1fr] min-[900px]:items-start min-[900px]:gap-x-[56px]`}
      >
        <a
          href={siteUrl('/')}
          className="inline-block min-[900px]:col-start-1 min-[900px]:row-start-1 [&_img]:block [&_img]:h-[clamp(32px,6vw,60px)] [&_img]:w-auto"
          aria-label="BetterBugs home"
        >
          <Image
            src="/images/bb-logo.svg"
            width={130}
            height={22}
            alt="BetterBugs"
            style={{ width: 'auto' }}
          />
        </a>

        <p className="mt-2 text-[length:clamp(15px,1.3vw,18px)] tracking-[-0.02em] text-[color:var(--muted)] min-[900px]:col-start-1 min-[900px]:row-start-2">
          {FOOTER.signOff}
        </p>

        {/* phones/tablets: the link lists side by side as labelled columns.
            Desktop: `contents` drops this wrapper so every nav sits in the footer grid. */}
        <div className="mt-8 grid grid-cols-2 gap-x-6 min-[900px]:contents">
          <nav
            className={`${LINKS} min-[900px]:col-start-1 min-[900px]:row-start-3 min-[900px]:mt-0 min-[900px]:translate-y-8 min-[900px]:flex-row min-[900px]:flex-wrap min-[900px]:gap-x-5 min-[900px]:gap-y-1.5 min-[900px]:self-center`}
            aria-label="Community"
          >
            <span className={GROUP_LABEL}>Community</span>
            {FOOTER.primary.map(renderLink)}
          </nav>

          <nav
            className={`${LINKS} min-[900px]:col-start-2 min-[900px]:row-[1/span_3] min-[900px]:mt-0 min-[900px]:gap-y-2`}
            aria-label="Explore"
          >
            <span className={GROUP_LABEL}>Explore</span>
            {FOOTER.explore.map(renderLink)}
          </nav>

          <nav
            className={`${LINKS} min-[900px]:col-start-3 min-[900px]:row-[1/span_3] min-[900px]:mt-0 min-[900px]:gap-y-2`}
            aria-label="Comparisons"
          >
            <span className="mb-2 text-[15px] text-[color:var(--muted)] min-[900px]:mb-1">
              Comparisons
            </span>
            {FOOTER.comparisons.map(renderLink)}
          </nav>
        </div>

        <FooterClocks />
      </div>

      {/* phones/tablets: legal links stacked under a divider, © on its own line */}
      <div className={`mx-auto mt-10 max-w-[1320px] ${PAD} min-[900px]:mt-16`}>
        <div className="flex flex-col gap-3 border-t border-white/[0.08] pt-6 font-[family-name:var(--font-body),sans-serif] text-[11px] uppercase tracking-[0.06em] text-[color:var(--muted)] [&>a]:py-0.5 [&>a]:no-underline [&>a]:[transition:color_0.3s] [&>a:hover]:text-[color:var(--green)] min-[900px]:flex-row min-[900px]:flex-wrap min-[900px]:gap-x-6 min-[900px]:gap-y-2 min-[900px]:border-t-0 min-[900px]:pt-0 min-[900px]:[&>a]:py-0">
          {FOOTER.legal.map(renderLink)}
          <span className="max-[899px]:mt-2 max-[899px]:text-white/40">
            © {new Date().getFullYear()} BetterBugs
          </span>
        </div>
      </div>

      <div
        ref={bugRef}
        className="mx-auto mb-[-18%] mt-12 aspect-[37/38] w-[min(760px,64%)] origin-[50%_100%] min-[640px]:w-[min(760px,80%)] min-[900px]:mt-[70px] min-[900px]:w-[min(760px,92%)] [animation:footer-sway_6s_ease-in-out_infinite,footer-hatch_1.8s_linear_infinite] [--rise:1] [background-image:linear-gradient(45deg,var(--green)_0_15%,transparent_15%_50%,var(--green)_50%_65%,transparent_65%_100%)] [background-size:10px_10px] opacity-[var(--rise)] [scale:calc(0.86_+_var(--rise)_*_0.14)] motion-reduce:[animation:none]"
        style={{ mask: BUG_MASK, WebkitMask: BUG_MASK }}
        aria-hidden="true"
      />
    </footer>
  );
};

export default FooterComponent;
