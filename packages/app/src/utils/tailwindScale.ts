/**
 * Tailwind CSS v4 scales — spacing, sizing, font-size, border-radius,
 * font-weight, box-shadow, opacity, line-height, letter-spacing.
 */

// ─── Spacing (used by p-, m-, gap-, inset-, top/right/bottom/left) ───

const SPACING: Record<string, string> = {
  '0': '0px',
  px: '1px',
  '0.5': '0.125rem',
  '1': '0.25rem',
  '1.5': '0.375rem',
  '2': '0.5rem',
  '2.5': '0.625rem',
  '3': '0.75rem',
  '3.5': '0.875rem',
  '4': '1rem',
  '5': '1.25rem',
  '6': '1.5rem',
  '7': '1.75rem',
  '8': '2rem',
  '9': '2.25rem',
  '10': '2.5rem',
  '11': '2.75rem',
  '12': '3rem',
  '14': '3.5rem',
  '16': '4rem',
  '20': '5rem',
  '24': '6rem',
  '28': '7rem',
  '32': '8rem',
  '36': '9rem',
  '40': '10rem',
  '44': '11rem',
  '48': '12rem',
  '52': '13rem',
  '56': '14rem',
  '60': '15rem',
  '64': '16rem',
  '72': '18rem',
  '80': '20rem',
  '96': '24rem',
};

function lookupSpacing(token: string): string | null {
  return SPACING[token] ?? null;
}

// ─── Sizing (width/height extras) ───

const FRACTIONAL_SIZES: Record<string, string> = {
  '1/2': '50%',
  '1/3': '33.333333%',
  '2/3': '66.666667%',
  '1/4': '25%',
  '2/4': '50%',
  '3/4': '75%',
  '1/5': '20%',
  '2/5': '40%',
  '3/5': '60%',
  '4/5': '80%',
  '1/6': '16.666667%',
  '2/6': '33.333333%',
  '3/6': '50%',
  '4/6': '66.666667%',
  '5/6': '83.333333%',
  '1/12': '8.333333%',
  '2/12': '16.666667%',
  '3/12': '25%',
  '4/12': '33.333333%',
  '5/12': '41.666667%',
  '6/12': '50%',
  '7/12': '58.333333%',
  '8/12': '66.666667%',
  '9/12': '75%',
  '10/12': '83.333333%',
  '11/12': '91.666667%',
  full: '100%',
  screen: '100vw',
  svw: '100svw',
  lvw: '100lvw',
  dvw: '100dvw',
  min: 'min-content',
  max: 'max-content',
  fit: 'fit-content',
  auto: 'auto',
};

function lookupSize(token: string): string | null {
  const spacing = SPACING[token];
  if (spacing) return spacing;
  return FRACTIONAL_SIZES[token] ?? null;
}

// Height extras
const HEIGHT_EXTRAS: Record<string, string> = {
  screen: '100vh',
  svh: '100svh',
  lvh: '100lvh',
  dvh: '100dvh',
  full: '100%',
  min: 'min-content',
  max: 'max-content',
  fit: 'fit-content',
  auto: 'auto',
};

function lookupHeight(token: string): string | null {
  const spacing = SPACING[token];
  if (spacing) return spacing;
  return HEIGHT_EXTRAS[token] ?? null;
}

// ─── Font Size ───

const FONT_SIZE: Record<string, [string, string]> = {
  xs: ['0.75rem', '1rem'],
  sm: ['0.875rem', '1.25rem'],
  base: ['1rem', '1.5rem'],
  lg: ['1.125rem', '1.75rem'],
  xl: ['1.25rem', '1.75rem'],
  '2xl': ['1.5rem', '2rem'],
  '3xl': ['1.875rem', '2.25rem'],
  '4xl': ['2.25rem', '2.5rem'],
  '5xl': ['3rem', '1'],
  '6xl': ['3.75rem', '1'],
  '7xl': ['4.5rem', '1'],
  '8xl': ['6rem', '1'],
  '9xl': ['8rem', '1'],
};

function lookupFontSize(token: string): [string, string] | null {
  return FONT_SIZE[token] ?? null;
}

// ─── Border Radius ───

const BORDER_RADIUS: Record<string, string> = {
  none: '0px',
  sm: '0.125rem',
  DEFAULT: '0.25rem',
  md: '0.375rem',
  lg: '0.5rem',
  xl: '0.75rem',
  '2xl': '1rem',
  '3xl': '1.5rem',
  full: '9999px',
};

function lookupBorderRadius(token: string): string | null {
  return BORDER_RADIUS[token] ?? null;
}

// ─── Font Weight ───

const FONT_WEIGHT: Record<string, string> = {
  thin: '100',
  extralight: '200',
  light: '300',
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
  extrabold: '800',
  black: '900',
};

function lookupFontWeight(token: string): string | null {
  return FONT_WEIGHT[token] ?? null;
}

// ─── Box Shadow ───

const BOX_SHADOW: Record<string, string> = {
  sm: '0 1px 2px 0 rgb(0 0 0 / 0.05)',
  DEFAULT: '0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)',
  md: '0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)',
  lg: '0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1)',
  xl: '0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)',
  '2xl': '0 25px 50px -12px rgb(0 0 0 / 0.25)',
  inner: 'inset 0 2px 4px 0 rgb(0 0 0 / 0.05)',
  none: '0 0 #0000',
};

function lookupBoxShadow(token: string): string | null {
  return BOX_SHADOW[token] ?? null;
}

// ─── Opacity ───

function lookupOpacity(token: string): string | null {
  const num = Number(token);
  if (!Number.isFinite(num) || num < 0 || num > 100) return null;
  return String(num / 100);
}

// ─── Line Height ───

const LINE_HEIGHT: Record<string, string> = {
  none: '1',
  tight: '1.25',
  snug: '1.375',
  normal: '1.5',
  relaxed: '1.625',
  loose: '2',
  '3': '0.75rem',
  '4': '1rem',
  '5': '1.25rem',
  '6': '1.5rem',
  '7': '1.75rem',
  '8': '2rem',
  '9': '2.25rem',
  '10': '2.5rem',
};

function lookupLineHeight(token: string): string | null {
  return LINE_HEIGHT[token] ?? null;
}

// ─── Letter Spacing ───

const LETTER_SPACING: Record<string, string> = {
  tighter: '-0.05em',
  tight: '-0.025em',
  normal: '0em',
  wide: '0.025em',
  wider: '0.05em',
  widest: '0.1em',
};

function lookupLetterSpacing(token: string): string | null {
  return LETTER_SPACING[token] ?? null;
}

// ─── Max Width ───

const MAX_WIDTH: Record<string, string> = {
  none: 'none',
  '0': '0px',
  xs: '20rem',
  sm: '24rem',
  md: '28rem',
  lg: '32rem',
  xl: '36rem',
  '2xl': '42rem',
  '3xl': '48rem',
  '4xl': '56rem',
  '5xl': '64rem',
  '6xl': '72rem',
  '7xl': '80rem',
  full: '100%',
  min: 'min-content',
  max: 'max-content',
  fit: 'fit-content',
  prose: '65ch',
  'screen-sm': '640px',
  'screen-md': '768px',
  'screen-lg': '1024px',
  'screen-xl': '1280px',
  'screen-2xl': '1536px',
};

function lookupMaxWidth(token: string): string | null {
  return MAX_WIDTH[token] ?? null;
}

// ─── Border Width ───

const BORDER_WIDTH: Record<string, string> = {
  DEFAULT: '1px',
  '0': '0px',
  '2': '2px',
  '4': '4px',
  '8': '8px',
};

function lookupBorderWidth(token: string): string | null {
  return BORDER_WIDTH[token] ?? null;
}

export {
  lookupSpacing,
  lookupSize,
  lookupHeight,
  lookupFontSize,
  lookupBorderRadius,
  lookupFontWeight,
  lookupBoxShadow,
  lookupOpacity,
  lookupLineHeight,
  lookupLetterSpacing,
  lookupMaxWidth,
  lookupBorderWidth,
};
