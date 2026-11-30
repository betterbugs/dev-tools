'use client';
import React, { useEffect, useRef, useState } from 'react';
import { DEVELOPMENTTOOLS } from '@/app/libs/developmentToolsConstant';
import Link from 'next/link';
import Image from 'next/image';
import {
  developmentToolsRoutes,
  Extension_URL,
  integrationTools,
} from '@/app/libs/constants';
import DevelopmentToolsStyles from '../developmentToolsStyles.module.scss';
import styles from './detailStyles.module.scss';
import { usePathname } from 'next/navigation';
import SEOComponent from '@/app/components/theme/SEOComponent/SEOComponent';
import { detectBrowser } from '@/app/libs/helpers';
import EdgeIcon from '@/app/components/theme/Icon/edgeIcon';
import { dmSans } from '@/app/libs/dmSans';
import { PAINT, paintCanvas, type PaintOptions } from '@/app/libs/paintCanvas';

// Same painted skies as the listing page, without the ridge lines
const HERO_PAINT: PaintOptions = { ...PAINT.tall, tallK: 1, ridges: [], peak: undefined };
const CTA_PAINT: PaintOptions = { ...PAINT.cta, ridges: [] };

const toolInitials = (title: string = '') => {
  const words = title.replace(/[^a-zA-Z0-9 ]/g, '').split(' ').filter(Boolean);
  if (words.length === 0) return '·';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

const ArrowIcon = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
);

const PageClient = ({ slug }: { slug: string }) => {
  const [browser, setBrowser] = useState('chrome');
  const heroPaintRef = useRef<HTMLCanvasElement>(null);
  const ctaPaintRef = useRef<HTMLCanvasElement>(null);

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

  // Hero title: last word gets the green highlight
  const heroTitle: string =
    hero_section?.title || meta_data?.og_title || meta_data?.meta_title || slug;
  const titleWords = heroTitle.trim().split(/\s+/);
  const titleLast = titleWords.pop() ?? '';
  const titleLead = titleWords.join(' ');

  // Paint the hero and CTA skies after mount; repaint when they resize
  useEffect(() => {
    const hero = heroPaintRef.current;
    const cta = ctaPaintRef.current;
    if (!hero && !cta) return;
    const paint = () => {
      if (hero) paintCanvas(hero, HERO_PAINT);
      if (cta) paintCanvas(cta, CTA_PAINT);
    };
    paint();
    let timer = 0;
    const ro = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(paint, 150);
    });
    if (hero) ro.observe(hero);
    if (cta) ro.observe(cta);
    return () => {
      window.clearTimeout(timer);
      ro.disconnect();
    };
  }, []);

  return (
    <>
      <SEOComponent
        title={meta_data?.meta_title}
        description={meta_data?.meta_description}
        ogTitle={meta_data?.og_title}
        ogDescription={meta_data?.og_description}
        ogImage={meta_data?.og_image}
      />
      <div className={`${styles.page} ${dmSans.variable}`}>
        {/* ───────── Hero ───────── */}
        <section className={styles.hero}>
          <canvas ref={heroPaintRef} className={styles.paint} aria-hidden="true" />
          <div className={styles.veil} aria-hidden="true" />
          <div className={styles.cols} aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map(i => (
              <span key={i} />
            ))}
          </div>
          <div className={styles.container}>
            <div className={styles.heroInner}>
              <nav className={styles.crumbs} aria-label="Breadcrumb">
                <Link href="/">All tools</Link>
                <span>/</span>
                <b>{heroTitle}</b>
              </nav>
              <h1 className={styles.title}>
                {titleLead}
                {titleLead ? ' ' : ''}
                <mark>{titleLast}</mark>
              </h1>
              {hero_section?.description && (
                <p className={styles.desc}>
                  {hero_section.description
                    .split('BetterBugs.io')
                    .map((part: any, index: any, arr: any) => (
                      <React.Fragment key={index}>
                        {part}
                        {index !== arr.length - 1 && (
                          <a
                            href="https://BetterBugs.io"
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            BetterBugs.io
                          </a>
                        )}
                      </React.Fragment>
                    ))}
                </p>
              )}
              <div className={styles.badges}>
                <span>Free forever</span>
                <span>No sign-up</span>
                <span>Runs in your browser</span>
              </div>
            </div>
          </div>
        </section>

        {/* ───────── The tool, in its own window ───────── */}
        <section className={styles.workspaceSection}>
          <div className={styles.container}>
            <div className={styles.workspace}>
              <div className={styles.workspaceBar}>
                <i />
                <i />
                <i />
                <code>dev-tools / {slug}</code>
                <em>Runs locally</em>
              </div>
              <div className={styles.workspaceBody}>
                {currentTool ? currentTool?.component : null}
              </div>
            </div>
          </div>
        </section>

        <div className={styles.container}>
          {/* ───────── Write-up ───────── */}
            {/* Tool description section */}
            <section className={styles.docSection}>
              <div className={styles.docLayout}>
                {development_tools_list?.length > 0 && (
                  <aside className={styles.rail} aria-label="Other tools">
                    <div className={styles.railHead}>
                      <span>Keep going</span>
                      <b>Other tools</b>
                    </div>
                    <nav className={styles.railList}>
                      {development_tools_list?.map((tool: any, index: any) => (
                        <Link key={index} href={tool?.url} className={styles.railItem}>
                          <i aria-hidden="true">{toolInitials(tool?.tool)}</i>
                          <span>{tool?.tool}</span>
                          <ArrowIcon />
                        </Link>
                      ))}
                    </nav>
                    <Link href="/" className={styles.railAll}>
                      Browse all tools
                      <ArrowIcon />
                    </Link>
                  </aside>
                )}

                {/* Q&A Panel - 80% width, scrollable */}
                <div className={styles.article}>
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
              </div>
            </section>

        </div>

        {/* ───────── Closing CTA ───────── */}
        <section className={styles.cta}>
          <canvas ref={ctaPaintRef} className={styles.paint} aria-hidden="true" />
          <div className={styles.ctaVeil} aria-hidden="true" />
          <div className={styles.container}>
            <div className={styles.ctaGrid}>
              <div>
                <span className={styles.ctaTag}>
                  <b>02</b> / BetterBugs
                </span>
                <h2 className={styles.ctaTitle}>
                  The AI companion
                  <span>
                    every QA <mark>needs</mark>
                  </span>
                </h2>
                <p className={styles.ctaCopy}>
                  Swiftly document and share bugs like never before: screen,
                  console and network logs captured in one click.
                </p>
                <div className={styles.ctaActions}>
                  <Link target="_blank" href={Extension_URL} className={styles.btnGreen}>
                    {browser === 'edge' ? (
                      <EdgeIcon className="w-6 h-6" />
                    ) : (
                      <Image src="/images/chrome.svg" width={24} height={24} alt="" />
                    )}
                    {browser === 'edge' ? 'Add to Edge' : 'Add to Chrome'}
                    <span aria-hidden="true">
                      <ArrowIcon />
                    </span>
                  </Link>
                  <Link href="/" className={styles.btnGlass}>
                    More free tools
                  </Link>
                </div>
                <p className={styles.ctaNote}>Free forever. No credit card required.</p>
              </div>

              <div className={styles.ctaSide}>
                <div className={styles.perks}>
                  <div>
                    <b>AI</b>
                    Reproduce and fix bugs faster
                  </div>
                  <div>
                    <b>2 min</b>
                    Screen recording with Rewind
                  </div>
                  <div>
                    <b>Logs</b>
                    Backend logs with every report
                  </div>
                  <div>
                    <b>1 click</b>
                    Assign and share with your team
                  </div>
                </div>
                <div className={styles.integrations}>
                  <span>Syncs with</span>
                  {integrationTools?.map((tool, index) => (
                    <Link key={index} href={tool?.url}>
                      {tool?.name}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </>
  );
};

export default PageClient;
