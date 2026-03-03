import type { CSSProperties } from 'react';

const KEBAB_RE = /-([a-z])/g;

function kebabToCamel(str: string): string {
  return str.replace(KEBAB_RE, (_, c: string) => c.toUpperCase());
}

/**
 * WeakMap cache keyed on styles object reference.
 * Auto-invalidated by Immer: mutated objects get a new reference.
 */
const styleCache = new WeakMap<Record<string, string | number>, CSSProperties>();

/**
 * Convert a node's Record<string, string | number> styles (kebab-case keys)
 * to React CSSProperties (camelCase keys). Cached by object reference.
 */
export function computeNodeStyles(
  styles: Record<string, string | number>,
): CSSProperties {
  const cached = styleCache.get(styles);
  if (cached) return cached;

  const result: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(styles)) {
    if (value === '' || value === undefined) continue;
    const camelKey = kebabToCamel(key);
    result[camelKey] = value;
  }
  const css = result as CSSProperties;
  styleCache.set(styles, css);
  return css;
}
