// JS cannot read CSS variables, and Monaco needs real color strings.
// These constants mirror the brand tokens in app/styles/global.scss. Keep them in sync.
const BRAND_GREEN = '#00da92'; // --color-brand-green
const BLACK = '#000000'; // --color-black
const WHITE = '#ffffff'; // --color-white

// Hex alpha suffix for a percentage (0-100), e.g. 55 -> "8c".
const alpha = (percent: number) =>
  Math.round((percent / 100) * 255)
    .toString(16)
    .padStart(2, '0');

// Brand green darkened with black, so it still reads on a white editor.
const DARK_GREEN = '#009966'; // 70% --color-brand-green over --color-black

// Solid backgrounds for Monaco's sticky-scroll header, which must not be transparent
// or the pinned lines overlap the code underneath.
const STICKY_DARK = '#0a0a0a'; // 4% --color-white over --color-black (the tool surface)
const STICKY_LIGHT = WHITE; // --color-white

// Colors for the 'bb-dark' and 'bb-light' Monaco themes.
export const MONACO_THEME_COLORS = {
  dark: {
    'editorStickyScroll.background': STICKY_DARK,
    'editorStickyScrollGutter.background': STICKY_DARK,
    'editorStickyScrollHover.background': `${WHITE}${alpha(6)}`,
    'editorStickyScroll.border': `${WHITE}${alpha(14)}`,
    'editorStickyScroll.shadow': `${BLACK}${alpha(60)}`,
    'editor.background': `${BLACK}00`,
    'editorGutter.background': `${BLACK}00`,
    'editor.lineHighlightBackground': `${WHITE}${alpha(3)}`,
    'editorLineNumber.foreground': `${WHITE}${alpha(33)}`,
    'editorLineNumber.activeForeground': BRAND_GREEN,
    'editorCursor.foreground': BRAND_GREEN,
    'scrollbarSlider.background': `${WHITE}${alpha(13)}`,
  },
  light: {
    'editorStickyScroll.background': STICKY_LIGHT,
    'editorStickyScrollGutter.background': STICKY_LIGHT,
    'editorStickyScrollHover.background': `${BLACK}${alpha(5)}`,
    'editorStickyScroll.border': `${BLACK}${alpha(14)}`,
    'editorStickyScroll.shadow': `${BLACK}${alpha(12)}`,
    'editor.background': `${BLACK}00`,
    'editorGutter.background': `${BLACK}00`,
    'editor.lineHighlightBackground': `${BLACK}${alpha(3)}`,
    'editorLineNumber.foreground': `${BLACK}${alpha(55)}`,
    'editorLineNumber.activeForeground': DARK_GREEN,
    'editorCursor.foreground': DARK_GREEN,
  },
};
