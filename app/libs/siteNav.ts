import { WEB_URL } from './constants';

// Navigation + footer content, mirrored from betterbugs.io (app/libs/homeConstants.ts in
// betterbugs-web-v2). Links are absolute because dev-tools is served from its own origin.

export interface NavLink {
  label: string;
  href: string;
  external?: boolean;
}

export interface NavGroup {
  label: string;
  tagline: string;
  /** page the row opens on desktop */
  href: string;
  links: NavLink[];
}

const web = (path: string) => `${WEB_URL}${path}`;
const DOCS_URL = 'https://docs.betterbugs.io/overview/welcome-to-betterbugs';
export const LOGIN_URL = 'https://app.betterbugs.io/login';

export const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Products',
    tagline: 'Capture it. Mark it up. Rewind it.',
    href: web('/feature'),
    links: [
      { label: 'Record Screens', href: web('/feature') },
      { label: 'Create Markups', href: web('/feature') },
      { label: 'Developer Logs', href: web('/feature') },
      { label: 'Rewind', href: web('/feature') },
      { label: 'Collaborate with Team', href: web('/feature') },
      { label: 'Integrate with Project Tools', href: web('/feature') },
      { label: 'AI Assistant', href: web('/ai-assistant') },
    ],
  },
  {
    label: 'Solutions',
    tagline: 'Built for every role on the team.',
    href: web('/solution'),
    links: [
      { label: 'QA Engineers', href: web('/solution/qa-engineers') },
      { label: 'Developers', href: web('/solution/developers') },
      { label: 'Managers', href: web('/solution/managers') },
      { label: 'Support Teams', href: web('/solution/support-teams') },
      { label: 'Founders', href: web('/solution/founders') },
    ],
  },
  {
    label: 'Integrations',
    tagline: 'Send it where your team already works.',
    href: web('/integration'),
    links: [
      { label: 'Jira', href: web('/integration/jira') },
      { label: 'Linear', href: web('/integration/linear') },
      { label: 'Slack', href: web('/integration/slack') },
      { label: 'MS Teams', href: web('/integration/teams') },
      { label: 'Sentry', href: web('/integration/sentry') },
      { label: 'ClickUp', href: web('/integration/clickup') },
      { label: 'Asana', href: web('/integration/asana') },
      { label: 'GitHub', href: web('/integration/github') },
      { label: 'Trello', href: web('/integration/trello') },
      { label: 'Azure Boards', href: web('/integration/azure-boards') },
    ],
  },
  {
    label: 'Resources',
    tagline: 'Learn it. Build with it.',
    href: web('/blog'),
    links: [
      { label: 'Docs', href: DOCS_URL, external: true },
      { label: 'Blog', href: web('/blog') },
      { label: 'Glossary', href: web('/glossary') },
      { label: 'Our story', href: web('/our-story') },
    ],
  },
];

export const NAV_PAGES: Array<{
  label: string;
  href: string;
  tagline: string;
  badge?: string;
}> = [
  {
    label: 'Pricing',
    href: web('/pricing'),
    tagline: 'Plans that fit a solo dev or a whole org.',
  },
  {
    label: 'BB for Support',
    href: web('/customer-support'),
    tagline: 'Bug reports your support team can send in one click.',
  },
  {
    label: 'MCP',
    href: web('/mcp'),
    badge: 'New',
    tagline: 'Hand the full report to your coding assistant.',
  },
];

export const FOOTER = {
  signOff: 'Life’s too short to waste on manually reporting bugs.',
  clocksLabel: 'Somewhere, a release is going out',
  community: [
    {
      label: 'Chrome Web Store',
      href: 'https://chrome.google.com/webstore/detail/betterbugs-a-fresh-approa/mdljmlgokccncglfobogbfjgcijldnaj',
      external: true,
    },
    { label: 'Discord', href: 'https://discord.com/invite/HF8XjwVtPh', external: true },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/company/betterbugs/', external: true },
    { label: 'X', href: 'https://twitter.com/BetterBugs', external: true },
    { label: 'YouTube', href: 'https://www.youtube.com/@betterbugshq', external: true },
  ] as NavLink[],
  explore: [
    { label: 'Features', href: web('/feature') },
    { label: 'Integrations', href: web('/integration') },
    { label: 'Use cases', href: web('/solution') },
    { label: 'Pricing', href: web('/pricing') },
    { label: 'Blog', href: web('/blog') },
    { label: 'Our story', href: web('/our-story') },
    { label: 'Glossary', href: web('/glossary') },
    { label: 'Docs', href: DOCS_URL, external: true },
  ] as NavLink[],
  legal: [
    { label: 'Terms and conditions', href: web('/terms-and-condition') },
    { label: 'Privacy policy', href: web('/privacy-policy') },
    { label: 'Cancellations and refunds', href: web('/cancellations-and-refunds') },
  ] as NavLink[],
  cities: [
    { name: 'Bengaluru', tz: 'Asia/Kolkata' },
    { name: 'London', tz: 'Europe/London' },
    { name: 'San Francisco', tz: 'America/Los_Angeles' },
  ],
};
