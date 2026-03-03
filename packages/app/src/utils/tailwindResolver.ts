/**
 * Static Tailwind CSS class resolver — converts class strings to CSS properties.
 * No PostCSS, no JIT engine — pure lookup tables from tailwindColors and tailwindScale.
 *
 * Handles: static utilities, spacing, colors, sizing, typography, borders,
 * arbitrary values, and prefix skipping (hover:, sm:, dark:, etc.).
 */

import { lookupColor } from './tailwindColors';
import {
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
} from './tailwindScale';

type CSSProps = Record<string, string | number>;

// ─── Static utility map ───

const STATIC_MAP: Record<string, CSSProps> = {
  // Display
  flex: { display: 'flex' },
  block: { display: 'block' },
  'inline-flex': { display: 'inline-flex' },
  'inline-block': { display: 'inline-block' },
  hidden: { display: 'none' },

  // Flex direction
  'flex-row': { 'flex-direction': 'row' },
  'flex-col': { 'flex-direction': 'column' },
  'flex-row-reverse': { 'flex-direction': 'row-reverse' },
  'flex-col-reverse': { 'flex-direction': 'column-reverse' },

  // Flex wrap
  'flex-wrap': { 'flex-wrap': 'wrap' },
  'flex-nowrap': { 'flex-wrap': 'nowrap' },
  'flex-wrap-reverse': { 'flex-wrap': 'wrap-reverse' },

  // Flex grow/shrink
  'flex-1': { flex: '1 1 0%' },
  'flex-auto': { flex: '1 1 auto' },
  'flex-initial': { flex: '0 1 auto' },
  'flex-none': { flex: 'none' },
  grow: { 'flex-grow': '1' },
  'grow-0': { 'flex-grow': '0' },
  shrink: { 'flex-shrink': '1' },
  'shrink-0': { 'flex-shrink': '0' },

  // Align items
  'items-start': { 'align-items': 'flex-start' },
  'items-end': { 'align-items': 'flex-end' },
  'items-center': { 'align-items': 'center' },
  'items-baseline': { 'align-items': 'baseline' },
  'items-stretch': { 'align-items': 'stretch' },

  // Align self
  'self-auto': { 'align-self': 'auto' },
  'self-start': { 'align-self': 'flex-start' },
  'self-end': { 'align-self': 'flex-end' },
  'self-center': { 'align-self': 'center' },
  'self-stretch': { 'align-self': 'stretch' },
  'self-baseline': { 'align-self': 'baseline' },

  // Justify content
  'justify-start': { 'justify-content': 'flex-start' },
  'justify-end': { 'justify-content': 'flex-end' },
  'justify-center': { 'justify-content': 'center' },
  'justify-between': { 'justify-content': 'space-between' },
  'justify-around': { 'justify-content': 'space-around' },
  'justify-evenly': { 'justify-content': 'space-evenly' },

  // Position
  relative: { position: 'relative' },
  absolute: { position: 'absolute' },
  fixed: { position: 'fixed' },
  sticky: { position: 'sticky' },
  static: { position: 'static' },

  // Overflow
  'overflow-hidden': { overflow: 'hidden' },
  'overflow-auto': { overflow: 'auto' },
  'overflow-scroll': { overflow: 'scroll' },
  'overflow-visible': { overflow: 'visible' },
  'overflow-x-hidden': { 'overflow-x': 'hidden' },
  'overflow-x-auto': { 'overflow-x': 'auto' },
  'overflow-y-hidden': { 'overflow-y': 'hidden' },
  'overflow-y-auto': { 'overflow-y': 'auto' },

  // Text align
  'text-left': { 'text-align': 'left' },
  'text-center': { 'text-align': 'center' },
  'text-right': { 'text-align': 'right' },
  'text-justify': { 'text-align': 'justify' },

  // Text decoration
  underline: { 'text-decoration-line': 'underline' },
  overline: { 'text-decoration-line': 'overline' },
  'line-through': { 'text-decoration-line': 'line-through' },
  'no-underline': { 'text-decoration-line': 'none' },

  // Text transform
  uppercase: { 'text-transform': 'uppercase' },
  lowercase: { 'text-transform': 'lowercase' },
  capitalize: { 'text-transform': 'capitalize' },
  'normal-case': { 'text-transform': 'none' },

  // White space
  'whitespace-normal': { 'white-space': 'normal' },
  'whitespace-nowrap': { 'white-space': 'nowrap' },
  'whitespace-pre': { 'white-space': 'pre' },
  'whitespace-pre-line': { 'white-space': 'pre-line' },
  'whitespace-pre-wrap': { 'white-space': 'pre-wrap' },

  // Word break
  'break-normal': { 'overflow-wrap': 'normal', 'word-break': 'normal' },
  'break-words': { 'overflow-wrap': 'break-word' },
  'break-all': { 'word-break': 'break-all' },
  truncate: { overflow: 'hidden', 'text-overflow': 'ellipsis', 'white-space': 'nowrap' },

  // Cursor
  'cursor-pointer': { cursor: 'pointer' },
  'cursor-default': { cursor: 'default' },
  'cursor-text': { cursor: 'text' },
  'cursor-not-allowed': { cursor: 'not-allowed' },

  // Pointer events
  'pointer-events-none': { 'pointer-events': 'none' },
  'pointer-events-auto': { 'pointer-events': 'auto' },

  // Object fit
  'object-contain': { 'object-fit': 'contain' },
  'object-cover': { 'object-fit': 'cover' },
  'object-fill': { 'object-fit': 'fill' },
  'object-none': { 'object-fit': 'none' },

  // Inset
  'inset-0': { top: '0px', right: '0px', bottom: '0px', left: '0px' },

  // Border style
  'border-solid': { 'border-style': 'solid' },
  'border-dashed': { 'border-style': 'dashed' },
  'border-dotted': { 'border-style': 'dotted' },
  'border-none': { 'border-style': 'none' },

  // Misc
  italic: { 'font-style': 'italic' },
  'not-italic': { 'font-style': 'normal' },
  'select-none': { 'user-select': 'none' },
  'select-text': { 'user-select': 'text' },
  'select-all': { 'user-select': 'all' },
  'select-auto': { 'user-select': 'auto' },
};

// ─── Prefix patterns to skip (responsive, state, dark, etc.) ───

const VARIANT_REGEX = /^(?:hover|focus|active|disabled|group-hover|first|last|odd|even|sm|md|lg|xl|2xl|dark|print|motion-safe|motion-reduce|placeholder|focus-within|focus-visible):/;

function stripVariants(cls: string): string {
  let stripped = cls;
  while (VARIANT_REGEX.test(stripped)) {
    const idx = stripped.indexOf(':');
    stripped = stripped.slice(idx + 1);
  }
  return stripped;
}

// ─── Arbitrary value: class-[value] ───

function extractArbitrary(cls: string): string | null {
  const match = /\[(.+)\]$/.exec(cls);
  return match?.[1] ?? null;
}

// ─── Negative value handling ───

function isNegative(cls: string): boolean {
  return cls.startsWith('-');
}

function stripNegative(cls: string): string {
  return cls.startsWith('-') ? cls.slice(1) : cls;
}

function negateValue(value: string): string {
  if (value.startsWith('-')) return value.slice(1);
  return `-${value}`;
}

// ─── Dynamic pattern resolvers ───

function resolveSpacingUtil(suffix: string, props: string[]): CSSProps | null {
  const arb = extractArbitrary(suffix);
  if (arb) {
    const result: CSSProps = {};
    for (const p of props) result[p] = arb;
    return result;
  }

  const neg = isNegative(suffix);
  const val = lookupSpacing(stripNegative(suffix));
  if (!val) return null;

  const finalVal = neg ? negateValue(val) : val;
  const result: CSSProps = {};
  for (const p of props) result[p] = finalVal;
  return result;
}

function resolveColorUtil(suffix: string, prop: string): CSSProps | null {
  const arb = extractArbitrary(suffix);
  if (arb) return { [prop]: arb };

  const color = lookupColor(suffix);
  if (color) return { [prop]: color };

  return null;
}

// ─── Resolve a single class token ───

function resolveToken(cls: string): CSSProps | null {
  // 1. Static map
  const staticResult = STATIC_MAP[cls];
  if (staticResult) return staticResult;

  // 2. Dynamic patterns
  // --- Padding ---
  if (cls.startsWith('p-')) return resolveSpacingUtil(cls.slice(2), ['padding']);
  if (cls.startsWith('px-')) return resolveSpacingUtil(cls.slice(3), ['padding-left', 'padding-right']);
  if (cls.startsWith('py-')) return resolveSpacingUtil(cls.slice(3), ['padding-top', 'padding-bottom']);
  if (cls.startsWith('pt-')) return resolveSpacingUtil(cls.slice(3), ['padding-top']);
  if (cls.startsWith('pr-')) return resolveSpacingUtil(cls.slice(3), ['padding-right']);
  if (cls.startsWith('pb-')) return resolveSpacingUtil(cls.slice(3), ['padding-bottom']);
  if (cls.startsWith('pl-')) return resolveSpacingUtil(cls.slice(3), ['padding-left']);

  // --- Gap ---
  if (cls.startsWith('gap-x-')) return resolveSpacingUtil(cls.slice(6), ['column-gap']);
  if (cls.startsWith('gap-y-')) return resolveSpacingUtil(cls.slice(6), ['row-gap']);
  if (cls.startsWith('gap-')) return resolveSpacingUtil(cls.slice(4), ['gap']);

  // --- Inset / top / right / bottom / left ---
  if (cls.startsWith('top-')) return resolveSpacingUtil(cls.slice(4), ['top']);
  if (cls.startsWith('right-')) return resolveSpacingUtil(cls.slice(6), ['right']);
  if (cls.startsWith('bottom-')) return resolveSpacingUtil(cls.slice(7), ['bottom']);
  if (cls.startsWith('left-')) return resolveSpacingUtil(cls.slice(5), ['left']);
  if (cls.startsWith('inset-x-')) return resolveSpacingUtil(cls.slice(8), ['left', 'right']);
  if (cls.startsWith('inset-y-')) return resolveSpacingUtil(cls.slice(8), ['top', 'bottom']);

  // --- Width ---
  if (cls.startsWith('w-')) {
    const suffix = cls.slice(2);
    const arb = extractArbitrary(suffix);
    if (arb) return { width: arb };
    const val = lookupSize(suffix);
    if (val) return { width: val };
    return null;
  }

  // --- Min Width ---
  if (cls.startsWith('min-w-')) {
    const suffix = cls.slice(6);
    const arb = extractArbitrary(suffix);
    if (arb) return { 'min-width': arb };
    const val = lookupSize(suffix);
    if (val) return { 'min-width': val };
    return null;
  }

  // --- Max Width ---
  if (cls.startsWith('max-w-')) {
    const suffix = cls.slice(6);
    const arb = extractArbitrary(suffix);
    if (arb) return { 'max-width': arb };
    const val = lookupMaxWidth(suffix);
    if (val) return { 'max-width': val };
    return null;
  }

  // --- Height ---
  if (cls.startsWith('h-')) {
    const suffix = cls.slice(2);
    const arb = extractArbitrary(suffix);
    if (arb) return { height: arb };
    const val = lookupHeight(suffix);
    if (val) return { height: val };
    return null;
  }

  // --- Min Height ---
  if (cls.startsWith('min-h-')) {
    const suffix = cls.slice(6);
    const arb = extractArbitrary(suffix);
    if (arb) return { 'min-height': arb };
    const val = lookupHeight(suffix);
    if (val) return { 'min-height': val };
    return null;
  }

  // --- Max Height ---
  if (cls.startsWith('max-h-')) {
    const suffix = cls.slice(6);
    const arb = extractArbitrary(suffix);
    if (arb) return { 'max-height': arb };
    const val = lookupHeight(suffix);
    if (val) return { 'max-height': val };
    return null;
  }

  // --- Background color ---
  if (cls.startsWith('bg-')) {
    const suffix = cls.slice(3);
    return resolveColorUtil(suffix, 'background-color');
  }

  // --- Text color / text size ---
  if (cls.startsWith('text-')) {
    const suffix = cls.slice(5);

    // Check font size first
    const fontSize = lookupFontSize(suffix);
    if (fontSize) return { 'font-size': fontSize[0], 'line-height': fontSize[1] };

    // Then color
    return resolveColorUtil(suffix, 'color');
  }

  // --- Border color ---
  if (cls.startsWith('border-')) {
    const suffix = cls.slice(7);

    // Border width: border-2, border-4, border-8
    const bw = lookupBorderWidth(suffix);
    if (bw) return { 'border-width': bw };

    // Border color: border-red-500
    return resolveColorUtil(suffix, 'border-color');
  }

  // Plain "border" = 1px solid
  if (cls === 'border') return { 'border-width': '1px', 'border-style': 'solid' };

  // --- Border radius ---
  if (cls === 'rounded') return { 'border-radius': lookupBorderRadius('DEFAULT') ?? '0.25rem' };
  if (cls.startsWith('rounded-')) {
    const suffix = cls.slice(8);

    // Directional: rounded-t-, rounded-b-, rounded-l-, rounded-r-
    if (suffix.startsWith('t-') || suffix.startsWith('b-') || suffix.startsWith('l-') || suffix.startsWith('r-')) {
      const dir = suffix[0];
      const radSuffix = suffix.slice(2);
      const arb = extractArbitrary(radSuffix);
      const val = arb ?? lookupBorderRadius(radSuffix);
      if (!val) return null;
      if (dir === 't') return { 'border-top-left-radius': val, 'border-top-right-radius': val };
      if (dir === 'b') return { 'border-bottom-left-radius': val, 'border-bottom-right-radius': val };
      if (dir === 'l') return { 'border-top-left-radius': val, 'border-bottom-left-radius': val };
      if (dir === 'r') return { 'border-top-right-radius': val, 'border-bottom-right-radius': val };
    }

    const arb = extractArbitrary(suffix);
    if (arb) return { 'border-radius': arb };
    const val = lookupBorderRadius(suffix);
    if (val) return { 'border-radius': val };
    return null;
  }

  // --- Font weight ---
  if (cls.startsWith('font-')) {
    const suffix = cls.slice(5);
    const arb = extractArbitrary(suffix);
    if (arb) return { 'font-weight': arb };
    const val = lookupFontWeight(suffix);
    if (val) return { 'font-weight': val };
    return null;
  }

  // --- Box shadow ---
  if (cls === 'shadow') return { 'box-shadow': lookupBoxShadow('DEFAULT') ?? '' };
  if (cls.startsWith('shadow-')) {
    const suffix = cls.slice(7);
    const arb = extractArbitrary(suffix);
    if (arb) return { 'box-shadow': arb };
    const val = lookupBoxShadow(suffix);
    if (val) return { 'box-shadow': val };
    return null;
  }

  // --- Opacity ---
  if (cls.startsWith('opacity-')) {
    const suffix = cls.slice(8);
    const arb = extractArbitrary(suffix);
    if (arb) return { opacity: arb };
    const val = lookupOpacity(suffix);
    if (val) return { opacity: val };
    return null;
  }

  // --- Line height ---
  if (cls.startsWith('leading-')) {
    const suffix = cls.slice(8);
    const arb = extractArbitrary(suffix);
    if (arb) return { 'line-height': arb };
    const val = lookupLineHeight(suffix);
    if (val) return { 'line-height': val };
    return null;
  }

  // --- Letter spacing ---
  if (cls.startsWith('tracking-')) {
    const suffix = cls.slice(9);
    const arb = extractArbitrary(suffix);
    if (arb) return { 'letter-spacing': arb };
    const val = lookupLetterSpacing(suffix);
    if (val) return { 'letter-spacing': val };
    return null;
  }

  // --- Z-index ---
  if (cls.startsWith('z-')) {
    const suffix = cls.slice(2);
    const arb = extractArbitrary(suffix);
    if (arb) return { 'z-index': arb };
    const num = Number(suffix);
    if (Number.isFinite(num)) return { 'z-index': String(num) };
    if (suffix === 'auto') return { 'z-index': 'auto' };
    return null;
  }

  // --- Flex basis ---
  if (cls.startsWith('basis-')) {
    const suffix = cls.slice(6);
    const arb = extractArbitrary(suffix);
    if (arb) return { 'flex-basis': arb };
    const val = lookupSize(suffix);
    if (val) return { 'flex-basis': val };
    return null;
  }

  // --- Order ---
  if (cls.startsWith('order-')) {
    const suffix = cls.slice(6);
    const arb = extractArbitrary(suffix);
    if (arb) return { order: arb };
    if (suffix === 'first') return { order: '-9999' };
    if (suffix === 'last') return { order: '9999' };
    if (suffix === 'none') return { order: '0' };
    const num = Number(suffix);
    if (Number.isFinite(num)) return { order: String(num) };
    return null;
  }

  // Unknown — skip
  return null;
}

/**
 * Resolve a Tailwind CSS class string into a flat CSS properties record.
 * Unknown classes are silently skipped. Variant prefixes (hover:, sm:, etc.) are stripped.
 * Inline styles should be merged on top of the result (inline takes priority).
 */
function resolveTailwindClasses(className: string): CSSProps {
  const result: CSSProps = {};

  const tokens = className.split(/\s+/).filter(Boolean);

  for (const raw of tokens) {
    const stripped = stripVariants(raw);
    if (!stripped) continue;

    const props = resolveToken(stripped);
    if (props) {
      Object.assign(result, props);
    }
  }

  return result;
}

export { resolveTailwindClasses };
