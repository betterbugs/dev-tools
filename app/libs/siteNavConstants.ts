import { WEB_URL } from './constants';

/** Navigation + footer data for the site chrome (mirrors the live betterbugs.io header and footer). */

export interface NavLink {
  label: string;
  href: string;
  external?: boolean;
}

/** Marketing-site paths live on betterbugs.io; absolute URLs and in-app paths pass through. */
export const siteUrl = (href: string): string =>
  href.startsWith('http') || href === '/' ? href : `${WEB_URL}${href}`;

const DOCS_URL = 'https://docs.betterbugs.io/overview/welcome-to-betterbugs';
const APP_LOGIN_URL = 'https://app.betterbugs.io/login';
const CHROME_STORE_URL =
  'https://chromewebstore.google.com/detail/betterbugsio-bug-reporting/kjcfopkhkaeabgkpdhgnkkjnopbclnej';
const CALENDLY_URL =
  'https://calendly.com/nishil-betterbugs/30min?back=1&month=2024-06';

export const NAV_GROUPS: Array<{
  label: string;
  tagline: string;
  href: string;
  links: NavLink[];
}> = [
  {
    label: 'Features',
    tagline: 'Capture it. Mark it up. Rewind it.',
    href: '/feature',
    links: [
      { label: 'Record Screens', href: '/feature' },
      { label: 'Create Markups', href: '/feature' },
      { label: 'Developer Logs', href: '/feature' },
      { label: 'Rewind', href: '/feature' },
      { label: 'Collaborate with Team', href: '/feature' },
      { label: 'Integrate with Project Tools', href: '/feature' },
      { label: 'AI Assistant', href: '/ai-assistant' },
    ],
  },
  {
    label: 'Solutions',
    tagline: 'Built for every role on the team.',
    href: '/solution',
    links: [
      { label: 'QA Engineers', href: '/solution/qa-engineers' },
      { label: 'Developers', href: '/solution/developers' },
      { label: 'Managers', href: '/solution/managers' },
      { label: 'Support Teams', href: '/solution/support-teams' },
      { label: 'Founders', href: '/solution/founders' },
    ],
  },
  {
    label: 'Integrations',
    tagline: 'Send it where your team already works.',
    href: '/integration',
    links: [
      { label: 'Jira', href: '/integration/jira' },
      { label: 'Linear', href: '/integration/linear' },
      { label: 'Slack', href: '/integration/slack' },
      { label: 'MS Teams', href: '/integration/teams' },
      { label: 'Sentry', href: '/integration/sentry' },
      { label: 'ClickUp', href: '/integration/clickup' },
      { label: 'Asana', href: '/integration/asana' },
      { label: 'GitHub', href: '/integration/github' },
      { label: 'Trello', href: '/integration/trello' },
      { label: 'Azure Boards', href: '/integration/azure-boards' },
    ],
  },
  {
    label: 'Resources',
    tagline: 'Learn it. Build with it.',
    href: '/blog',
    links: [
      { label: 'Docs', href: DOCS_URL },
      { label: 'Blog', href: '/blog' },
      // this app: the developer tools landing page
      { label: 'Developer Tools', href: '/' },
      { label: 'MCP', href: '/mcp' },
    ],
  },
  {
    label: 'Comparisons',
    tagline: 'See how BetterBugs stacks up.',
    href: '/comparisons/betterbugs-io-vs-bugherd',
    links: [
      { label: 'BetterBugs.io vs BugHerd', href: '/comparisons/betterbugs-io-vs-bugherd' },
    ],
  },
];

export const NAV_PLAIN: Array<NavLink & { badge?: string; tagline: string }> = [
  { label: 'Pricing', href: '/pricing', tagline: 'Plans that fit a solo dev or a whole org.' },
  { label: 'BB for Support', href: '/customer-support', tagline: 'Bug reports your support team can send in one click.' },
  { label: 'MCP', href: '/mcp', badge: 'New', tagline: 'Hand the full report to your coding assistant.' },
];

export const NAV_LOGIN = { label: 'Login', href: APP_LOGIN_URL } as const;
export const NAV_START = { label: 'Get started', href: APP_LOGIN_URL } as const;
export const EXTENSION_STORE_URL = CHROME_STORE_URL;

export const FOOTER = {
  signOff: 'Life’s too short to waste on manually reporting bugs.',
  primary: [
    { label: 'Chrome Web Store', href: CHROME_STORE_URL, external: true },
    { label: 'Discord', href: 'https://discord.com/invite/HF8XjwVtPh', external: true },
    { label: 'Book a call', href: CALENDLY_URL, external: true },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/company/betterbugs/', external: true },
    { label: 'X', href: 'https://twitter.com/BetterBugs', external: true },
    { label: 'YouTube', href: 'https://www.youtube.com/@betterbugshq', external: true },
  ] as NavLink[],
  explore: [
    { label: 'Features', href: '/feature' },
    { label: 'Integrations', href: '/integration' },
    { label: 'Use cases', href: '/solution' },
    { label: 'Pricing', href: '/pricing' },
    { label: 'Blog', href: '/blog' },
    { label: 'Our story', href: '/our-story' },
    { label: 'Glossary', href: '/glossary' },
    { label: 'Docs', href: DOCS_URL, external: true },
    { label: 'Dev tools', href: '/' },
  ] as NavLink[],
  comparisons: NAV_GROUPS[4].links,
  legal: [
    { label: 'Terms and conditions', href: '/terms-and-condition' },
    { label: 'Privacy policy', href: '/privacy-policy' },
    { label: 'Cancellations and refunds', href: '/cancellations-and-refunds' },
  ] as NavLink[],
  clocksLabel: 'Somewhere, a release is going out',
  cities: [
    { name: 'Bengaluru', tz: 'Asia/Kolkata' },
    { name: 'London', tz: 'Europe/London' },
    { name: 'San Francisco', tz: 'America/Los_Angeles' },
  ],
};
