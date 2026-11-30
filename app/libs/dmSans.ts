import localFont from 'next/font/local';

// Brand typeface of betterbugs.io. Shared by the listing page, the tool pages and the
// site header/footer (the variable is applied once, in ClientLayout).
export const dmSans = localFont({
  src: [
    { path: '../fonts/dm-sans-v17-latin.woff2', weight: '100 1000', style: 'normal' },
  ],
  variable: '--dm-sans',
  display: 'swap',
});
