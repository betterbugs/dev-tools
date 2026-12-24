'use client';
import React, { useEffect, useState } from 'react';
import { DEVELOPMENTTOOLS } from '@/app/libs/developmentToolsConstant';
import Link from 'next/link';
import Image from 'next/image';
import {
  developmentToolsRoutes,
  Extension_URL,
  integrationTools,
} from '@/app/libs/constants';
import DevelopmentToolsStyles from '../developmentToolsStyles.module.scss';
import { usePathname } from 'next/navigation';
import SEOComponent from '@/app/components/theme/SEOComponent/SEOComponent';
import { detectBrowser } from '@/app/libs/helpers';
import EdgeIcon from '@/app/components/theme/Icon/edgeIcon';
import { useTheme } from '@/app/contexts/themeContext';
import { classify, classifyBasis, type CategoryGroup } from '@/app/libs/toolClassify';

const LOOM_URL =
  'https://www.loom.com/share/beb5310bed634e4783d10becd4a291f2?sid=7bcb9a6f-0290-4d5b-9eb0-12ed04e9167e';


const CROSS =
  "absolute ml-[-4px] mt-[-4px] h-[9px] w-[9px] opacity-50 max-[700px]:hidden before:absolute before:left-1 before:top-0 before:h-[9px] before:w-px before:bg-white before:content-[''] after:absolute after:left-0 after:top-1 after:h-px after:w-[9px] after:bg-white after:content-['']";
const RAILS = [
  'left-[calc(var(--gutter)_+_(100%_-_2_*_var(--gutter))_/_6_*_0)]',
  'left-[calc(var(--gutter)_+_(100%_-_2_*_var(--gutter))_/_6_*_1)] max-[700px]:hidden',
  'left-[calc(var(--gutter)_+_(100%_-_2_*_var(--gutter))_/_6_*_2)] max-[700px]:hidden',
  'left-[calc(var(--gutter)_+_(100%_-_2_*_var(--gutter))_/_6_*_3)]',
  'left-[calc(var(--gutter)_+_(100%_-_2_*_var(--gutter))_/_6_*_4)] max-[700px]:hidden',
  'left-[calc(var(--gutter)_+_(100%_-_2_*_var(--gutter))_/_6_*_5)] max-[700px]:hidden',
  'right-[var(--gutter)]',
];
const CROSSES = [
  'left-[calc(var(--gutter)_+_(100%_-_2_*_var(--gutter))_/_6_*_0)] top-[220px]',
  'left-[calc(var(--gutter)_+_(100%_-_2_*_var(--gutter))_/_6_*_2)] top-[220px]',
  'left-[calc(var(--gutter)_+_(100%_-_2_*_var(--gutter))_/_6_*_4)] top-[220px]',
  'left-[calc(var(--gutter)_+_(100%_-_2_*_var(--gutter))_/_6_*_6)] top-[220px]',
];

const Rails = ({ crosses }: { crosses?: boolean }) => (
  <div className="pointer-events-none absolute inset-0 z-[1]" aria-hidden="true">
    {RAILS.map(cls => (
      <i key={cls} className={`absolute bottom-0 top-0 w-px bg-white/[0.08] ${cls}`} />
    ))}
    {crosses && CROSSES.map(cls => <b key={cls} className={`${CROSS} ${cls}`} />)}
  </div>
);

const CATEGORY_DOT: Record<CategoryGroup, string> = {
  'Text Lab': 'bg-[#38bdf8]',
  'Code Forge': 'bg-[#00da92]',
  ConvertX: 'bg-[#f05d5d]',
  'Genie Hub': 'bg-[#f5a524]',
  'Dev Utils': 'bg-[#ec5fa8]',
};

const INTEGRATION_LOGOS = [
  { name: 'Jira', logo: '/images/integrations/jira.png' },
  { name: 'Linear', logo: '/images/integrations/linear.png' },
  { name: 'Slack', logo: '/images/integrations/slack.png' },
  { name: 'GitHub', logo: '/images/integrations/github.png' },
  { name: 'ClickUp', logo: '/images/integrations/clickup.png' },
  { name: 'Sentry', logo: '/images/integrations/sentry.png' },
  { name: 'Azure Boards', logo: '/images/integrations/azure-boards.png' },
  { name: 'Trello', logo: '' },
  { name: 'Asana', logo: '' },
  { name: 'MS Teams', logo: '' },
];
const integrationUrl = (name: string) =>
  integrationTools.find(t => t.name === name)?.url ?? '#';

const WRAP = 'mx-auto w-full max-w-[1380px] px-[clamp(16px,4vw,60px)]';
const HEADING = "[font-family:var(--font-heading),'Manrope',sans-serif]";
const RISE = 'animate-[rise_0.9s_cubic-bezier(0.2,0.7,0.1,1)_both]';
const GLASS =
  'border-white/15 !bg-[rgba(8,8,8,0.78)] shadow-[0_50px_140px_-50px_rgba(0,218,146,0.35)] backdrop-blur-[18px]';
const PROMO =
  'relative isolate grid grid-cols-1 gap-[clamp(24px,4vw,56px)] overflow-hidden rounded-[22px] border border-white/10 p-[clamp(26px,4vw,52px)] min-[900px]:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] before:absolute before:inset-0 before:-z-10 before:content-[""] before:[background:radial-gradient(600px_300px_at_0%_0%,rgba(0,218,146,0.14),transparent_60%),radial-gradient(500px_260px_at_100%_100%,rgba(0,218,146,0.08),transparent_60%)]';
const CTA =
  'inline-flex h-11 items-center gap-2.5 whitespace-nowrap rounded-full bg-primary pl-3.5 pr-[5px] text-[15px] font-semibold !text-black no-underline [&:hover_.arw]:rotate-45';
const CTA_ARROW =
  'arw grid h-[34px] w-[34px] place-items-center rounded-full bg-black text-white transition-transform duration-300';
const B = 'font-semibold text-white';
const FEATURES = [
  {
    icon: 'M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8zM19 14l.9 2.1L22 17l-2.1.9L19 20l-.9-2.1L16 17l2.1-.9z',
    text: (
      <>
        Use <b className={B}>AI</b> to reproduce and fix bugs
      </>
    ),
  },
  {
    icon: 'M4.5 6h9A2.5 2.5 0 0 1 16 8.5v7a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 2 15.5v-7A2.5 2.5 0 0 1 4.5 6zM17 10l5-3v10l-5-3z',
    text: (
      <>
        <b className={B}>Screen Recording</b> with <b className={B}>Rewind</b> (up to 2-min)
      </>
    ),
  },
  {
    icon: 'M5 4h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm0 9h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2z',
    text: (
      <>
        Capture <b className={B}>backend logs</b> with every bug report
      </>
    ),
  },
  {
    icon: 'M18 2a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM6 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zm12 7a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
    text: (
      <>
        Assign bugs and <b className={B}>share</b> at single click
      </>
    ),
  },
];

const FeatureGrid = ({ dim }: { dim?: boolean }) => (
  <div className="relative grid grid-cols-1 content-center gap-3 min-[520px]:grid-cols-2">
    {FEATURES.map((f, i) => (
      <div
        key={i}
        className={`flex min-h-[120px] flex-col gap-3.5 rounded-[14px] border border-white/10 px-[18px] py-5 transition-colors duration-200 hover:border-primary/40 ${dim ? 'bg-[rgba(7,7,7,0.85)]' : 'bg-[#070707]'}`}
      >
        <span className="grid h-[34px] w-[34px] place-items-center rounded-[9px] bg-primary/10 text-primary">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d={f.icon} />
          </svg>
        </span>
        <span className="text-[15px] leading-[1.35] text-white/85">{f.text}</span>
      </div>
    ))}
    <span
      className="absolute left-1/2 top-1/2 z-[2] hidden h-[46px] w-[46px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-white/15 bg-black text-primary shadow-[0_0_0_6px_#0b0b0b] min-[520px]:grid"
      aria-hidden="true"
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
        <path d="M13 2 4 14h7l-1 8 9-12h-7z" />
      </svg>
    </span>
  </div>
);

// Restyles the (data-driven) article copy below without touching its logic.
const ARTICLE =
  "min-w-0 [&_h4]:!mb-4 [&_h4]:!mt-0 [&_h4]:!text-[clamp(26px,3vw,40px)] [&_h4]:!font-medium [&_h4]:!leading-[1.05] [&_h4]:!tracking-[-0.035em] [&_h4]:[font-family:var(--font-heading),'Manrope',sans-serif] [&_h5]:!mb-4 [&_h5]:!mt-0 [&_h5]:!text-[clamp(26px,3vw,40px)] [&_h5]:!font-medium [&_h5]:!leading-[1.05] [&_h5]:!tracking-[-0.035em] [&_h5]:[font-family:var(--font-heading),'Manrope',sans-serif] [&_p]:max-w-[72ch] [&_p]:!text-[17px] [&_p]:!leading-[1.65] [&_li]:!leading-[1.65] [&_pre]:max-w-full [&_pre]:overflow-x-auto [&_table]:block [&_table]:max-w-full [&_table]:overflow-x-auto [&_img]:h-auto [&_img]:max-w-full [&_p]:break-words [&_li]:break-words [&_pre]:!rounded-xl [&_pre]:!border-white/10 [&_pre]:!bg-[#070707]";

const PageClient = ({ slug }: { slug: string }) => {
  const [browser, setBrowser] = useState('chrome');
  const { isLightTheme } = useTheme();
  const logoSrc = isLightTheme
    ? '/images/bb-logo-light.svg'
    : '/images/bb-logo.svg';

  useEffect(() => {
    setBrowser(detectBrowser());
  }, []);
  const toolsData = DEVELOPMENTTOOLS[slug];
  const {
    hero_section,
    development_tools_list,
    development_tools_about_details,
    development_tools_what,
    development_tools_user_agent_info,
    development_tools_steps_guide,
    development_tools_how_use,
    development_tools_Comparison,
    development_tool_example,
    meta_data,
  } = toolsData;
  const pathname = usePathname();

  const currentTool = developmentToolsRoutes.find(
    (tool: any) => tool.path === pathname
  );

  const heroWords = String(hero_section?.title ?? slug)
    .split(' ')
    .filter(Boolean);
  const markIdx = heroWords.length >= 3 ? 2 : Math.max(heroWords.length - 1, 0);
  const lineOne = heroWords.slice(0, markIdx).join(' ');
  const lineTwo = heroWords.slice(markIdx + 1).join(' ');
  const markWord = heroWords[markIdx] ?? '';
  const category = classify(String(hero_section?.title ?? ''), pathname ?? '');
  const basis = classifyBasis(String(hero_section?.title ?? ''), pathname ?? '');
  const categoryLabel = `${category} · ${basis === 'All' ? 'Tools' : basis}`;
  const frameless = pathname === '/text-lowercase-converter' || pathname === '/text-uppercase-converter';
  const chromeLabel = browser === 'edge' ? 'Add to Edge' : 'Add to Chrome';
  const BrowserIcon =
    browser === 'edge' ? (
      <EdgeIcon className="h-5 w-5" />
    ) : (
      <Image src="/images/chrome.svg" width={20} height={20} alt="" unoptimized />
    );
  const cta = (
    <Link target="_blank" href={Extension_URL} className={CTA}>
      {BrowserIcon}
      {chromeLabel}
      <span className={CTA_ARROW}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 17 17 7M8 7h9v9" />
        </svg>
      </span>
    </Link>
  );

  return (
    <>
      <SEOComponent
        title={meta_data?.meta_title}
        description={meta_data?.meta_description}
        ogTitle={meta_data?.og_title}
        ogDescription={meta_data?.og_description}
        ogImage={meta_data?.og_image}
      />
      <div className={`overflow-x-clip text-white ${DevelopmentToolsStyles.pageContainer}`}>
        {/* 1. Title + BetterBugs promo */}
        <section
          className="relative isolate -mt-[84px] overflow-hidden"
          aria-labelledby="tool-h1"
        >
          <div className="absolute inset-0 -z-20 bg-[#2a3b38]" aria-hidden="true">
            <Image
              src="/images/hero-sky.webp"
              alt=""
              fill
              priority
              unoptimized
              sizes="100vw"
              className="scale-[1.08] object-cover object-[center_22%] animate-[heroDrift_30s_ease-in-out_infinite_alternate] motion-reduce:animate-none"
            />
          </div>
          <div
            className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgba(0,0,0,0.5)_0%,rgba(0,0,0,0.1)_28%,rgba(0,0,0,0.35)_55%,#000_88%)]"
            aria-hidden="true"
          />
          <Rails crosses />
          <div
            className={`${WRAP} relative z-[2] pb-[clamp(56px,7vw,90px)] pt-[clamp(110px,14vh,140px)] text-center`}
          >
            <nav
              aria-label="Breadcrumb"
              className={`inline-flex flex-wrap items-center justify-center gap-2 text-xs font-medium uppercase tracking-[0.06em] text-white/80 ${RISE}`}
            >
              <Link href="/" className="!text-white/80 hover:!text-primary">
                Dev tools
              </Link>
              <span className="opacity-50">/</span>
              <span className="inline-flex items-center gap-[7px] rounded-full border border-white/20 bg-black/35 px-2.5 py-1">
                <i className={`h-1.5 w-1.5 rounded-[1px] ${CATEGORY_DOT[category]}`} />
                {categoryLabel}
              </span>
            </nav>
            {hero_section && (
              <h1
                id="tool-h1"
                className={`${HEADING} ${RISE} !mb-0 !mt-[22px] !text-[clamp(40px,5.4vw,82px)] !font-medium uppercase break-words !leading-[1.08] tracking-[-0.01em] text-white min-[700px]:!leading-[0.95]`}
              >
                {lineOne && <span className="block">{lineOne}</span>}
                <span className="block">
                  <mark className="my-[0.06em] inline-block bg-primary px-[0.12em] pb-[0.02em] pt-[0.06em] leading-none text-black min-[700px]:my-0">
                    {markWord}
                  </mark>
                  {lineTwo && <> {lineTwo}</>}
                </span>
              </h1>
            )}

            <div
              className={`${PROMO} ${GLASS} mx-auto mt-[clamp(36px,4.5vw,56px)] max-w-[1180px] text-left ${RISE}`}
            >
              <div>
                <Image
                  src={logoSrc}
                  alt="BetterBugs Logo"
                  width={130}
                  height={22}
                  className="h-[26px] w-auto"
                  unoptimized
                />
                <h2
                  className={`${HEADING} !mb-3 !mt-[22px] text-[clamp(30px,3.6vw,46px)] !font-medium !leading-[1.04] tracking-[-0.035em]`}
                >
                  The essential <span className="text-primary">AI</span> companion every QA needs
                </h2>
                <p className="!mb-[26px] text-base text-white/60">
                  Swiftly document and share bugs like never before.
                </p>
                {cta}
                <p className="!mb-0 !mt-3.5 text-[13px] text-white/40">
                  Free Forever. No Credit Card Required.
                </p>
              </div>
              <FeatureGrid dim />
            </div>
          </div>
        </section>

        {/* 2. Tool */}
        <section className="pt-[clamp(40px,5vw,64px)]">
          <div className={WRAP}>
            {frameless ? (
              currentTool?.component
            ) : (
              <div
                role="region"
                aria-label="Tool"
                className="mx-auto max-w-[1180px] overflow-hidden rounded-[20px] border border-white/15 bg-[#0a0a0a] shadow-[0_50px_140px_-50px_rgba(0,218,146,0.35)]"
              >
                <div className="flex items-center gap-2.5 border-b border-white/10 px-4 py-3 text-[13px] text-white/60">
                  <span className="flex gap-1.5" aria-hidden="true">
                    <i className="h-[9px] w-[9px] rounded-full bg-[#2c2c2c]" />
                    <i className="h-[9px] w-[9px] rounded-full bg-[#2c2c2c]" />
                    <i className="h-[9px] w-[9px] rounded-full bg-[#2c2c2c]" />
                  </span>
                  <span className="ml-1.5 min-w-0 truncate font-mono text-xs text-white/75">{slug}</span>
                </div>
                <div className="overflow-x-auto p-3 md:p-6">{currentTool ? currentTool?.component : null}</div>
              </div>
            )}
          </div>
        </section>

        {/* 3. Other tools + article */}
        <section className="py-[clamp(72px,9vw,120px)]">
          <div
            className={`${WRAP} grid items-start gap-[clamp(28px,4vw,64px)] min-[980px]:grid-cols-[280px_minmax(0,1fr)]`}
          >
            {development_tools_list?.length > 0 && (
              <aside
                aria-label="Other tools"
                className="order-2 rounded-2xl border border-white/10 bg-[#0b0b0b] px-4 py-5 min-[980px]:sticky min-[980px]:top-[104px] min-[980px]:order-none"
              >
                <h2
                  className={`${HEADING} !mb-3.5 !mt-0 px-1 text-xl !font-medium tracking-[-0.03em]`}
                >
                  Other Tools
                </h2>
                <ul className="m-0 grid list-none gap-1.5 p-0">
                  {development_tools_list?.map((tool: any, index: any) => (
                    <li key={index}>
                      <Link
                        href={tool?.url}
                        className="group flex items-center justify-between gap-2.5 rounded-[10px] border border-white/10 bg-[#070707] p-3 text-[15px] !text-white transition-colors duration-200 hover:border-primary/45 hover:bg-[#0e0e0e]"
                      >
                        {tool?.tool}
                        <svg
                          className="shrink-0 text-white/40 transition-transform duration-300 group-hover:rotate-45 group-hover:text-primary"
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
                      </Link>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/"
                  className="mt-3.5 flex justify-center text-sm !text-primary hover:underline"
                >
                  Browse all tools →
                </Link>
              </aside>
            )}

            <article className={ARTICLE}>
              <div>
                  {/* about section */}
                  <div>
                    {development_tools_about_details?.about_title && (
                      <h4 className="text-2xl font-semibold text-white mb-2">
                        {development_tools_about_details?.about_title}
                      </h4>
                    )}
                    {development_tools_about_details?.about_description?.map(
                      (desc: any, index: number) => {
                        // Check if this description item has a list
                        if (desc?.list && Array.isArray(desc?.list)) {
                          return (
                            <ul
                              className="pl-6 list-disc mt-3 text-white/70"
                              key={`about_description_list_${index}`}
                            >
                              {desc?.list?.map(
                                (listItem: any, listIndex: number) => (
                                  <li
                                    key={`list_item_${index}_${listIndex}`}
                                    className="text-base font-semibold text-white"
                                  >
                                    {listItem?.title}
                                    {listItem?.description && (
                                      <span className="text-white/70 text-base font-normal">
                                        {listItem?.description}
                                      </span>
                                    )}
                                  </li>
                                )
                              )}
                            </ul>
                          );
                        }

                        // Check if this description item has examples
                        if (desc?.example && Array.isArray(desc?.example)) {
                          return (
                            <div
                              key={`about_description_example_${index}`}
                              className="mt-3"
                            >
                              {/* Render description if it exists */}
                              {desc?.description && (
                                <p className="text-base text-white/70 mb-4">
                                  {desc.description}
                                </p>
                              )}
                              {/* Render examples */}
                              {desc.example.map(
                                (exampleItem: any, exampleIndex: number) => {
                                  const isExampleHeading =
                                    exampleItem?.example_input?.startsWith(
                                      'Example'
                                    );
                                  const isInputOrOutput =
                                    exampleItem?.example_input === 'Input' ||
                                    exampleItem?.example_input === 'Output';
                                  const isStringOutput =
                                    typeof exampleItem?.example_output ===
                                    'string';
                                  const isArrayOutput = Array.isArray(
                                    exampleItem?.example_output
                                  );

                                  return (
                                    <div
                                      key={`example_item_${index}_${exampleIndex}`}
                                      className={exampleIndex > 0 ? 'mt-3' : ''}
                                    >
                                      {isExampleHeading && (
                                        <>
                                          <p className="text-base font-semibold text-white mb-1">
                                            {exampleItem.example_input}
                                          </p>
                                          {isStringOutput && (
                                            <p className="text-base text-white/70 ml-0">
                                              {exampleItem.example_output}
                                            </p>
                                          )}
                                        </>
                                      )}
                                      {isInputOrOutput && (
                                        <>
                                          <p className="text-base font-semibold text-white mb-1">
                                            {exampleItem.example_input}
                                          </p>
                                          {isArrayOutput && (
                                            <div className="ml-0">
                                              {exampleItem.example_output.map(
                                                (
                                                  outputItem: any,
                                                  outputIndex: number
                                                ) => (
                                                  <p
                                                    key={`output_${index}_${exampleIndex}_${outputIndex}`}
                                                    className="text-base text-white/70"
                                                  >
                                                    {outputItem?.value}
                                                  </p>
                                                )
                                              )}
                                            </div>
                                          )}
                                        </>
                                      )}
                                    </div>
                                  );
                                }
                              )}
                            </div>
                          );
                        }

                        // Handle regular description text
                        const descriptions = desc?.description || '';
                        const splitDescriptions =
                          descriptions.split(/((['"]).*?\2)/); // Split quoted and unquoted text

                        return (
                          <p
                            className="text-base mt-3"
                            key={`about_description_${index}`}
                          >
                            {splitDescriptions.map(
                              (text: any, subIndex: any) => {
                                const isQuoted =
                                  typeof text === 'string' &&
                                  /^(['"]).*\1$/.test(text);
                                const containsBetterBugs =
                                  text.includes('BetterBugs.io');
                                if (containsBetterBugs) {
                                  const parts = text.split('BetterBugs.io');
                                  return (
                                    <React.Fragment
                                      key={`about_description_part_${index}_${subIndex}`}
                                    >
                                      <span
                                        className={
                                          isQuoted
                                            ? 'text-white'
                                            : 'text-white/70'
                                        }
                                      >
                                        {parts[0]}
                                      </span>
                                      <a
                                        href="https://BetterBugs.io"
                                        target="_blank"
                                        className="text-primary hover:underline"
                                      >
                                        BetterBugs.io
                                      </a>
                                      <span
                                        className={
                                          isQuoted
                                            ? 'text-white'
                                            : 'text-white/70'
                                        }
                                      >
                                        {parts[1]}
                                      </span>
                                    </React.Fragment>
                                  );
                                }

                                return (
                                  <span
                                    key={`about_description_part_${index}_${subIndex}`}
                                    className={
                                      isQuoted ? 'text-white' : 'text-white/70'
                                    }
                                  >
                                    {text}
                                  </span>
                                );
                              }
                            )}
                          </p>
                        );
                      }
                    )}

                    {development_tools_about_details?.placeholder && (
                      <ul className="pl-12 list-disc mt-2">
                        {development_tools_about_details?.placeholder?.map(
                          (placeholder: any, index: any) => (
                            <li key={`placeholder_${index}`}>
                              <span className="text-base text-white/70">
                                {placeholder?.title}
                              </span>
                            </li>
                          )
                        )}
                      </ul>
                    )}
                  </div>

                  {/* user agent info section */}
                  {development_tools_user_agent_info && (
                    <div className="mt-8">
                      {development_tools_user_agent_info?.info_title && (
                        <h4 className="text-2xl font-semibold text-white mb-2">
                          {development_tools_user_agent_info?.info_title}
                        </h4>
                      )}
                      {development_tools_user_agent_info?.intro_text && (
                        <p className="text-white/90 text-base mt-2 mb-2">
                          {development_tools_user_agent_info?.intro_text}
                        </p>
                      )}
                      {development_tools_user_agent_info?.example_string && (
                        <p className="text-white/70 text-sm whitespace-pre-wrap break-words">
                          {development_tools_user_agent_info?.example_string}
                        </p>
                      )}
                      {development_tools_user_agent_info?.example_string_description && (
                        <p className="text-white/90 text-sm whitespace-pre-wrap break-words !mb-4">
                          {
                            development_tools_user_agent_info?.example_string_description
                          }
                        </p>
                      )}
                      {development_tools_user_agent_info?.info_items && (
                        <div className="mt-4">
                          <ul className="list-disc space-y-3 pl-6">
                            {development_tools_user_agent_info?.info_items?.map(
                              (item: any, index: number) => (
                                <li
                                  key={`user_agent_info_${index}`}
                                  className="text-base"
                                >
                                  <span className="text-white font-semibold">
                                    {item?.part}{' '}
                                  </span>
                                  <span className="text-white/70">
                                    {item?.description}
                                  </span>
                                </li>
                              )
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}

                  {/* step-by-step guide */}
                  <div className="my-10">
                    {development_tools_steps_guide?.guide_title && (
                      <>
                        <h5 className="text-2xl font-semibold text-white mb-2">
                          {development_tools_steps_guide?.guide_title}
                        </h5>
                        <p className="text-white/70 text-base mt-4">
                          {development_tools_steps_guide?.guide_description
                            ?.split(/((['"]).*?\2)/g)
                            ?.map((parts: any, i: any) => {
                              const isQuoted =
                                typeof parts === 'string' &&
                                /^(['"]).*\1$/.test(parts);
                              return isQuoted ? (
                                <span key={i} className="font-bold text-white">
                                  {parts}
                                </span>
                              ) : (
                                <span key={i} className="text-white/70">
                                  {parts}
                                </span>
                              );
                            })}
                        </p>
                      </>
                    )}
                    {development_tools_steps_guide?.steps?.length > 0 && (
                      <div className="mt-5">
                        {development_tools_steps_guide?.steps?.map(
                          (guide: any, index: any) => {
                            const description = guide?.step_description;
                            const description2 = guide?.step_description2;

                            // Split quoted and unquoted text
                            const parts = description?.split(/((['"]).*?\2)/);
                            const desParts =
                              description2?.split(/((['"]).*?\2)/);

                            return (
                              <div key={index} className="mt-3">
                                {/* Primary Flex Layout for Step Key, Title, and Description */}
                                <div className="flex items-start flex-wrap">
                                  <span
                                    className={`text-white/90 font-semibold text-base${
                                      guide?.step_key?.includes('Step')
                                        ? ' pr-1'
                                        : ''
                                    }`}
                                  >
                                    {guide?.step_key}
                                  </span>
                                  <span className="text-white/90 font-semibold text-base">
                                    {guide?.step_title}
                                  </span>
                                </div>

                                {/* Step descriptions (below title) */}
                                {description && (
                                  <div className="mt-2 text-base text-white/70">
                                    {parts?.map((part: any, i: any) => {
                                      const isQuoted =
                                        typeof part === 'string' &&
                                        /^(['"]).*\1$/.test(part);
                                      return isQuoted ? (
                                        <span
                                          key={`description_${i}`}
                                          className="text-white"
                                        >
                                          {part}
                                        </span>
                                      ) : (
                                        <span
                                          key={`description_${i}`}
                                          className="text-white/70"
                                        >
                                          {part}
                                        </span>
                                      );
                                    })}
                                  </div>
                                )}

                                {/* Step Description2 on a New Line, Only If Present */}
                                {description2 && desParts?.length > 0 && (
                                  <div className="mt-2 pl-12 text-base text-white/70">
                                    {desParts?.map((part: any, i: any) => {
                                      const isQuoted =
                                        typeof part === 'string' &&
                                        /^(['"]).*\1$/.test(part);
                                      return isQuoted ? (
                                        <span
                                          key={`description2_${i}`}
                                          className="text-white"
                                        >
                                          {part}
                                        </span>
                                      ) : (
                                        <span
                                          key={`description2_${i}`}
                                          className="text-white/70"
                                        >
                                          {part}
                                        </span>
                                      );
                                    })}
                                  </div>
                                )}

                                {guide?.steps_points?.length > 0 && (
                                  <ul className="pl-12 list-disc mt-2">
                                    {guide?.steps_points?.map(
                                      (p: any, index: number) => (
                                        <li key={index}>
                                          {p?.steps_points_title && (
                                            <span className="text-white/90 font-semibold text-base">
                                              {p?.steps_points_title}
                                            </span>
                                          )}
                                          {p?.steps_points_description && (
                                            <p className="text-base text-white/70">
                                              {p?.steps_points_description
                                                ?.split(/((['"]).*?\2)/)
                                                .map(
                                                  (part: string, i: number) =>
                                                    typeof part === 'string' &&
                                                    /^(['"]).*\1$/.test(
                                                      part
                                                    ) ? (
                                                      <span
                                                        key={i}
                                                        className="font-normal text-white"
                                                      >
                                                        {part}
                                                      </span>
                                                    ) : (
                                                      <React.Fragment key={i}>
                                                        {part
                                                          .split(
                                                            /(\/\/.*?\/\/)/
                                                          )
                                                          .map(
                                                            (
                                                              sub: string,
                                                              j: number
                                                            ) =>
                                                              sub.startsWith(
                                                                '//'
                                                              ) &&
                                                              sub.endsWith(
                                                                '//'
                                                              ) ? (
                                                                <span
                                                                  key={`${i}-${j}`}
                                                                  className="font-semibold text-white/70"
                                                                >
                                                                  {sub.slice(
                                                                    2,
                                                                    -2
                                                                  )}
                                                                </span>
                                                              ) : (
                                                                sub
                                                              )
                                                          )}
                                                      </React.Fragment>
                                                    )
                                                )}
                                            </p>
                                          )}
                                          {Array.isArray(p?.steps_subpoint) &&
                                            p?.steps_subpoint?.length > 0 && (
                                              <ul className="pl-12 list-disc">
                                                {p?.steps_subpoint?.map(
                                                  (
                                                    sub_p: any,
                                                    subIndex: number
                                                  ) => (
                                                    <li key={subIndex}>
                                                      {sub_p?.title && (
                                                        <span className="text-white/90 font-semibold text-base">
                                                          {sub_p?.title}
                                                        </span>
                                                      )}
                                                      {sub_p?.description && (
                                                        <span className="text-base text-white/70">
                                                          {sub_p?.description
                                                            ?.split(
                                                              /((['"]).*?\2)/
                                                            )
                                                            .map(
                                                              (
                                                                part: string,
                                                                i: number
                                                              ) =>
                                                                typeof part ===
                                                                  'string' &&
                                                                /^(['"]).*\1$/.test(
                                                                  part
                                                                ) ? (
                                                                  <span
                                                                    key={i}
                                                                    className="font-semibold text-white/90"
                                                                  >
                                                                    {part}
                                                                  </span>
                                                                ) : (
                                                                  <React.Fragment
                                                                    key={i}
                                                                  >
                                                                    {part
                                                                      .split(
                                                                        /(\/\/.*?\/\/)/
                                                                      )
                                                                      .map(
                                                                        (
                                                                          sub: string,
                                                                          j: number
                                                                        ) =>
                                                                          sub.startsWith(
                                                                            '//'
                                                                          ) &&
                                                                          sub.endsWith(
                                                                            '//'
                                                                          ) ? (
                                                                            <span
                                                                              key={`${i}-${j}`}
                                                                              className="font-semibold text-white/90"
                                                                            >
                                                                              {sub.slice(
                                                                                2,
                                                                                -2
                                                                              )}
                                                                            </span>
                                                                          ) : (
                                                                            sub
                                                                          )
                                                                      )}
                                                                  </React.Fragment>
                                                                )
                                                            )}
                                                        </span>
                                                      )}
                                                    </li>
                                                  )
                                                )}
                                              </ul>
                                            )}
                                        </li>
                                      )
                                    )}
                                  </ul>
                                )}
                              </div>
                            );
                          }
                        )}
                      </div>
                    )}
                  </div>

                  {/* example section */}
                  {development_tool_example && (
                    <div className="mt-8">
                      {development_tool_example?.example_title && (
                        <h4 className="text-2xl font-semibold text-white mb-2">
                          {development_tool_example?.example_title}
                        </h4>
                      )}
                      {development_tool_example?.example_description && (
                        <p className="text-white/70 text-base mt-2">
                          {development_tool_example?.example_description}
                        </p>
                      )}

                      {development_tool_example?.example_input && (
                        <div className="mt-4">
                          {development_tool_example?.example_input?.title && (
                            <p className="text-white text-base font-medium mb-2">
                              {development_tool_example?.example_input?.title}
                            </p>
                          )}
                          {development_tool_example?.example_input
                            ?.json_data && (
                            <pre
                              className={`${DevelopmentToolsStyles.modernScrollbar} bg-[#1a1a1a] border border-white/10 rounded-lg p-4 mt-2`}
                            >
                              <code className="text-white/90 text-sm whitespace-pre">
                                {
                                  development_tool_example?.example_input
                                    ?.json_data
                                }
                              </code>
                            </pre>
                          )}
                        </div>
                      )}

                      {development_tool_example?.example_outputs && (
                        <div className="mt-6">
                          {development_tool_example?.example_outputs?.intro && (
                            <p className="text-white/70 text-base mb-4">
                              {development_tool_example?.example_outputs?.intro}
                            </p>
                          )}
                          {development_tool_example?.example_outputs?.outputs?.map(
                            (output: any, index: number) => (
                              <div
                                key={`example_output_${index}`}
                                className="mt-4"
                              >
                                {output?.mode && (
                                  <p className="text-white text-base font-medium mb-2">
                                    {output?.mode}
                                  </p>
                                )}
                                {output?.title && (
                                  <p className="text-white/70 text-base mb-2">
                                    {output?.title}
                                  </p>
                                )}
                                {output?.content && (
                                  <pre
                                    className={`${DevelopmentToolsStyles.modernScrollbar} bg-[#1a1a1a] border border-white/10 rounded-lg p-4 mt-2`}
                                  >
                                    <code className="text-white/90 text-sm whitespace-pre">
                                      {output?.content}
                                    </code>
                                  </pre>
                                )}
                                {output?.note && (
                                  <p className="text-white/60 text-sm mt-2 italic">
                                    {output?.note}
                                  </p>
                                )}
                              </div>
                            )
                          )}
                        </div>
                      )}

                      {/* JavaScript example section (optional) */}
                      {development_tool_example?.javascript_example && (
                        <div className="mt-8">
                          {development_tool_example?.javascript_example
                            ?.title && (
                            <h5 className="text-xl font-semibold text-white mb-2">
                              {
                                development_tool_example?.javascript_example
                                  ?.title
                              }
                            </h5>
                          )}
                          {development_tool_example?.javascript_example
                            ?.description && (
                            <p className="text-white/70 text-base mt-2">
                              {
                                development_tool_example?.javascript_example
                                  ?.description
                              }
                            </p>
                          )}

                          {development_tool_example?.javascript_example?.methods
                            ?.length > 0 && (
                            <div className="mt-4">
                              <ul className="list-disc space-y-3 pl-6">
                                {development_tool_example?.javascript_example?.methods?.map(
                                  (method: any, index: number) => (
                                    <li
                                      key={`js_method_${index}`}
                                      className="text-base"
                                    >
                                      {method?.name && (
                                        <span className="text-white font-semibold">
                                          {method?.name}{' '}
                                        </span>
                                      )}
                                      {method?.description && (
                                        <span className="text-white/70">
                                          {method?.description}
                                        </span>
                                      )}
                                    </li>
                                  )
                                )}
                              </ul>
                            </div>
                          )}

                          {development_tool_example?.javascript_example
                            ?.examples?.length > 0 && (
                            <div className="mt-6">
                              {development_tool_example?.javascript_example?.examples?.map(
                                (example: any, index: number) => (
                                  <div
                                    key={`js_example_${index}`}
                                    className="mt-4"
                                  >
                                    {example?.title && (
                                      <p className="text-white text-base font-medium mb-2">
                                        {example?.title}
                                      </p>
                                    )}
                                    {example?.code && (
                                      <pre
                                        className={`${DevelopmentToolsStyles.modernScrollbar} bg-[#1a1a1a] border border-white/10 rounded-lg p-4 mt-2`}
                                      >
                                        <code className="text-white/90 text-sm whitespace-pre">
                                          {example?.code}
                                        </code>
                                      </pre>
                                    )}
                                  </div>
                                )
                              )}
                            </div>
                          )}

                          {development_tool_example?.javascript_example
                            ?.note && (
                            <p className="text-white/60 text-sm mt-4">
                              {
                                development_tool_example?.javascript_example
                                  ?.note
                              }
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* what section */}
                  {development_tools_what && (
                    <div className="mt-8">
                      {development_tools_what?.about_title && (
                        <h4 className="text-2xl font-semibold text-white mb-2">
                          {development_tools_what?.about_title}
                        </h4>
                      )}
                      {development_tools_what?.what_description?.map(
                        (desc: any, index: number) => {
                          const descriptions = desc?.descriptions;
                          const splitDescriptions =
                            descriptions.split(/((['"]).*?\2)/); // Split quoted and unquoted text

                          return (
                            <p
                              className="text-white/70 text-base mt-2"
                              key={`what_description_${index}`}
                            >
                              {splitDescriptions.map(
                                (text: any, subIndex: any) => {
                                  const isQuoted =
                                    typeof text === 'string' &&
                                    /^(['"]).*\1$/.test(text);

                                  return (
                                    <span
                                      key={`what_description_part_${index}_${subIndex}`}
                                      className={
                                        isQuoted
                                          ? 'text-white'
                                          : 'text-white/70'
                                      }
                                    >
                                      {text}
                                    </span>
                                  );
                                }
                              )}
                            </p>
                          );
                        }
                      )}
                    </div>
                  )}

                  {/* how to use */}
                  <div className="my-10">
                    {development_tools_how_use?.how_use_title && (
                      <>
                        <h5 className="text-2xl font-semibold text-white mb-2">
                          {development_tools_how_use?.how_use_title}
                        </h5>
                        <p className="text-white/70 text-base mt-4">
                          {development_tools_how_use?.how_use_description}
                        </p>
                      </>
                    )}
                    {development_tools_how_use?.point?.length > 0 && (
                      <div className="mt-5">
                        <ul className="list-disc ml-5">
                          {development_tools_how_use?.point?.map(
                            (how: any, index: any) =>
                              how?.heading ? (
                                <p
                                  key={index}
                                  className={`${''} ${
                                    how?.heading
                                      ? '!mb-6 !ml-[-20px]'
                                      : 'block text-white font-semibold text-base'
                                  }`}
                                >
                                  {how?.heading}
                                </p>
                              ) : (
                                <li
                                  key={index}
                                  className={`${''} ${
                                    how?.heading ? 'my-6 list-none' : 'mb-4'
                                  }`}
                                >
                                  <>
                                    <span className="block text-white/90 font-semibold text-base">
                                      {how?.title}
                                    </span>
                                    <span className="block text-base text-white/70">
                                      {how?.description}
                                    </span>
                                  </>
                                </li>
                              )
                          )}
                        </ul>
                      </div>
                    )}
                  </div>

                  {/* Comparison section */}
                  {development_tools_Comparison && (
                    <div className="mt-8">
                      {development_tools_Comparison?.title && (
                        <h4 className="text-2xl font-semibold text-white mb-2">
                          {development_tools_Comparison?.title}
                        </h4>
                      )}
                      {Array.isArray(
                        development_tools_Comparison?.description
                      ) &&
                        development_tools_Comparison?.description.map(
                          (d: any, index: any) => (
                            <p
                              className="text-white/70 text-base mt-4"
                              key={`description_${index}`}
                            >
                              {d?.desc}
                            </p>
                          )
                        )}
                    </div>
                  )}
              </div>
            </article>
          </div>
        </section>

        {/* 4. BetterBugs promo */}
        <section className="pb-[clamp(28px,3vw,40px)]">
          <div className={WRAP}>
            <div className={`${PROMO} bg-[#0b0b0b]`}>
              <div>
                <Image
                  src={logoSrc}
                  alt="BetterBugs Logo"
                  width={130}
                  height={22}
                  className="h-[26px] w-auto"
                  unoptimized
                />
                <h2
                  className={`${HEADING} !mb-3 !mt-[22px] text-[clamp(28px,3vw,42px)] !font-medium !leading-[1.04] tracking-[-0.035em]`}
                >
                  The essential <span className="text-primary">AI</span> companion every QA needs
                </h2>
                <p className="!mb-6 text-base text-white/60">
                  Swiftly document and share bugs like never before.
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  {cta}
                  <Link
                    href={LOOM_URL}
                    target="_blank"
                    aria-label="Watch the BetterBugs demo video"
                    className="grid h-12 w-12 place-items-center rounded-full bg-white !text-black transition-transform duration-300 hover:scale-[1.08]"
                  >
                    <svg className="ml-[3px]" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <path d="M6 4l14 8-14 8z" />
                    </svg>
                  </Link>
                  <span className="text-[13px] text-white/60">Watch demo</span>
                </div>
                <p className="!mb-0 !mt-4 text-[13px] text-white/40">
                  Free Forever. No Credit Card Required.
                </p>
              </div>
              <FeatureGrid />
            </div>
          </div>
        </section>

        {/* 5. Integrations */}
        <section className="relative isolate overflow-hidden border-b border-white/10" aria-labelledby="integ-h">
          <div className="absolute inset-0 -z-20 bg-[#5a463d]" aria-hidden="true">
            <Image
              src="/images/hero-sky.webp"
              alt=""
              fill
              unoptimized
              sizes="100vw"
              className="object-cover object-[center_86%]"
            />
          </div>
          <div
            className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#000_0%,rgba(0,0,0,0.25)_14%,rgba(0,0,0,0.18)_78%,#000_100%)]"
            aria-hidden="true"
          />
          <Rails />
          <div
            className={`${WRAP} pb-[clamp(110px,12vw,170px)] pt-[clamp(64px,7vw,96px)]`}
          >
            <div className="grid items-end gap-x-12 gap-y-5 min-[860px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
              <div>
                <p className="!m-0 pb-2 text-xs font-medium uppercase tracking-[0.06em] text-white/80">
                  Integrations
                </p>
                <h2
                  id="integ-h"
                  className={`${HEADING} !m-0 text-[clamp(34px,4.6vw,56px)] !font-medium !leading-[1.02] tracking-[-0.035em]`}
                >
                  Two-way sync<br /> with <span className="text-primary">popular tools.</span>
                </h2>
              </div>
              <p className="!m-0 max-w-[40ch] text-[17px] text-white/85 min-[860px]:justify-self-end">
                When a bug needs more than a converter, BetterBugs sends the full report to the
                tracker your team already uses.
              </p>
            </div>
            <ul
              className="mt-[clamp(40px,5vw,72px)] grid list-none grid-cols-2 items-center justify-items-center gap-x-4 gap-y-[clamp(36px,5vw,64px)] p-0 min-[860px]:grid-cols-5"
              aria-label="Integrations"
            >
              {INTEGRATION_LOGOS.map(item => (
                <li key={item.name}>
                  <Link
                    href={integrationUrl(item.name)}
                    className="flex items-center gap-3 !text-white opacity-90 transition duration-300 hover:-translate-y-[3px] hover:opacity-100"
                  >
                    {item.logo && (
                      <Image
                        src={item.logo}
                        alt=""
                        width={34}
                        height={34}
                        unoptimized
                        className="h-[clamp(26px,2.4vw,34px)] w-auto"
                      />
                    )}
                    <span
                      className={`${HEADING} whitespace-nowrap font-semibold tracking-[-0.03em] ${item.logo ? 'text-[clamp(20px,2vw,28px)]' : 'text-[clamp(22px,2.2vw,31px)] font-bold tracking-[-0.04em]'}`}
                    >
                      {item.name}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>
    </>
  );
};

export default PageClient;
