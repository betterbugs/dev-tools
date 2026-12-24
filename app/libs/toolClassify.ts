export const CATEGORY_GROUPS = [
  'Text Lab',
  'Code Forge',
  'ConvertX',
  'Genie Hub',
  'Dev Utils',
] as const;

export type CategoryGroup = (typeof CATEGORY_GROUPS)[number];

// Basis (type) filters
export const BASIS = [
  'All',
  'Formatters/Beautifiers',
  'Converters',
  'Encoding/Decoding',
  'Generators',
  'Color/Image',
  'Minifiers/Compressors',
  'Validators/Checkers',
  'Date/Time',
] as const;

export type BasisType = (typeof BASIS)[number];

export const classify = (title: string, url: string): CategoryGroup => {
  const t = `${title} ${url}`.toLowerCase();
  if (
    t.includes('generator') ||
    t.includes('random') ||
    t.includes('lorem') ||
    t.includes('placeholder')
  )
    return 'Genie Hub';

  if (
    t.includes('convert') ||
    t.includes('converter') ||
    t.includes('to ') ||
    t.includes('px-to') ||
    t.includes('rem-to') ||
    t.includes('-to-')
  )
    return 'ConvertX';

  if (
    t.includes('minify') ||
    t.includes('prettify') ||
    t.includes('formatter') ||
    t.includes('beautifier') ||
    t.includes('obfuscator') ||
    t.includes('html') ||
    t.includes('css') ||
    t.includes('xml') ||
    t.includes('json') ||
    t.includes('sql') ||
    t.includes('js')
  )
    return 'Code Forge';

  if (
    t.includes('text') ||
    t.includes('word') ||
    t.includes('sentence') ||
    t.includes('character') ||
    t.includes('case')
  )
    return 'Text Lab';

  return 'Dev Utils';
};

export const classifyBasis = (title: string, url: string): BasisType => {
  const t = `${title} ${url}`.toLowerCase();
  if (
    t.includes('convert') ||
    t.includes('converter') ||
    t.includes('-to-') ||
    /\w+\s+to\s+\w+/.test(t)
  )
    return 'Converters';

  if (t.includes('generator') || t.includes('random')) return 'Generators';

  if (t.includes('color') || t.includes('image')) return 'Color/Image';

  if (
    t.includes('format') ||
    t.includes('prettify') ||
    t.includes('beautifier')
  )
    return 'Formatters/Beautifiers';

  if (t.includes('minify') || t.includes('compress'))
    return 'Minifiers/Compressors';

  if (t.includes('validator') || t.includes('validate') || t.includes('check'))
    return 'Validators/Checkers';

  if (t.includes('base64') || t.includes('encode') || t.includes('decode'))
    return 'Encoding/Decoding';

  if (t.includes('date') || t.includes('time')) return 'Date/Time';

  return 'All';
};


export const CATEGORY_COLOR: Record<CategoryGroup, string> = {
  'Text Lab': '#38bdf8',
  'Code Forge': '#00da92',
  ConvertX: '#f05d5d',
  'Genie Hub': '#f5a524',
  'Dev Utils': '#ec5fa8',
};
