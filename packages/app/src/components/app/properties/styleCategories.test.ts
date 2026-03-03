import { describe, it, expect } from 'vitest';
import { categorizeStyles, collapseShorthands } from './styleCategories';
import type { StyleEntry } from './styleCategories';

describe('categorizeStyles', () => {
  it('should return empty array for empty styles', () => {
    const result = categorizeStyles({}, {});
    expect(result).toEqual([]);
  });

  it('should categorize typography properties', () => {
    const own = { color: '#000', 'font-size': '14px' };
    const resolved = { ...own };
    const result = categorizeStyles(own, resolved);

    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe('Typography');
    expect(result[0]?.entries).toHaveLength(2);
    expect(result[0]?.entries.every((e) => !e.inherited)).toBe(true);
  });

  it('should categorize layout properties', () => {
    const own = { display: 'flex', 'flex-direction': 'column' };
    const resolved = { ...own };
    const result = categorizeStyles(own, resolved);

    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe('Layout');
  });

  it('should put unknown properties in Other', () => {
    const own = { 'box-shadow': '0 2px 4px rgba(0,0,0,0.1)' };
    const resolved = { ...own };
    const result = categorizeStyles(own, resolved);

    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe('Other');
  });

  it('should mark inherited styles correctly', () => {
    const own = { 'font-size': '16px' };
    const resolved = { 'font-size': '16px', color: '#333' };
    const result = categorizeStyles(own, resolved);

    expect(result).toHaveLength(1);
    const typo = result[0];
    expect(typo?.title).toBe('Typography');

    const fontSizeEntry = typo?.entries.find(
      (e) => e.property === 'font-size',
    );
    const colorEntry = typo?.entries.find((e) => e.property === 'color');

    expect(fontSizeEntry?.inherited).toBe(false);
    expect(colorEntry?.inherited).toBe(true);
  });

  it('should maintain category order', () => {
    const own = {
      color: '#000',
      display: 'flex',
      padding: '10px',
      'background-color': '#fff',
      'border-radius': '8px',
      transform: 'scale(1)',
    };
    const resolved = { ...own };
    const result = categorizeStyles(own, resolved);

    const titles = result.map((c) => c.title);
    expect(titles).toEqual([
      'Layout',
      'Typography',
      'Spacing',
      'Fill',
      'Border',
      'Other',
    ]);
  });

  it('should skip categories with no entries', () => {
    const own = { color: '#000', padding: '10px' };
    const resolved = { ...own };
    const result = categorizeStyles(own, resolved);

    const titles = result.map((c) => c.title);
    expect(titles).toEqual(['Typography', 'Spacing']);
    expect(titles).not.toContain('Layout');
    expect(titles).not.toContain('Fill');
    expect(titles).not.toContain('Border');
    expect(titles).not.toContain('Other');
  });

  it('should skip empty string values', () => {
    const own = { color: '', 'font-size': '14px' };
    const resolved = { ...own };
    const result = categorizeStyles(own, resolved);

    expect(result).toHaveLength(1);
    const entries = result[0]?.entries ?? [];
    expect(entries).toHaveLength(1);
    expect(entries[0]?.property).toBe('font-size');
  });

  it('should handle numeric values', () => {
    const own = { opacity: 0.5 };
    const resolved = { ...own };
    const result = categorizeStyles(own, resolved);

    expect(result).toHaveLength(1);
    expect(result[0]?.title).toBe('Fill');
    const entries = result[0]?.entries ?? [];
    expect(entries[0]?.value).toBe(0.5);
  });

  // --- Shorthand collapse tests ---

  it('should collapse padding longhands with identical values', () => {
    const own = {
      'padding-top': '10px',
      'padding-right': '10px',
      'padding-bottom': '10px',
      'padding-left': '10px',
    };
    const result = categorizeStyles(own, { ...own });

    const spacing = result.find((c) => c.title === 'Spacing');
    expect(spacing?.entries).toHaveLength(1);
    expect(spacing?.entries[0]?.property).toBe('padding');
    expect(spacing?.entries[0]?.value).toBe('10px');
  });

  it('should collapse padding longhands with different values', () => {
    const own = {
      'padding-top': '10px',
      'padding-right': '20px',
      'padding-bottom': '30px',
      'padding-left': '40px',
    };
    const result = categorizeStyles(own, { ...own });

    const spacing = result.find((c) => c.title === 'Spacing');
    expect(spacing?.entries).toHaveLength(1);
    expect(spacing?.entries[0]?.property).toBe('padding');
    expect(spacing?.entries[0]?.value).toBe('10px 20px 30px 40px');
  });

  it('should not collapse partial longhands', () => {
    const own = {
      'padding-top': '10px',
      'padding-bottom': '20px',
    };
    const result = categorizeStyles(own, { ...own });

    const spacing = result.find((c) => c.title === 'Spacing');
    expect(spacing?.entries).toHaveLength(2);
    expect(spacing?.entries.map((e) => e.property).sort()).toEqual([
      'padding-bottom',
      'padding-top',
    ]);
  });

  it('should mark collapsed shorthand as inherited when all longhands are inherited', () => {
    const own: Record<string, string | number> = {};
    const resolved = {
      'padding-top': '10px',
      'padding-right': '10px',
      'padding-bottom': '10px',
      'padding-left': '10px',
    };
    const result = categorizeStyles(own, resolved);

    const spacing = result.find((c) => c.title === 'Spacing');
    expect(spacing?.entries[0]?.inherited).toBe(true);
  });

  it('should mark collapsed shorthand as not inherited when some longhands are own', () => {
    const own = { 'padding-top': '10px' };
    const resolved = {
      'padding-top': '10px',
      'padding-right': '10px',
      'padding-bottom': '10px',
      'padding-left': '10px',
    };
    const result = categorizeStyles(own, resolved);

    const spacing = result.find((c) => c.title === 'Spacing');
    expect(spacing?.entries[0]?.inherited).toBe(false);
  });

  it('should collapse gap longhands', () => {
    const own = { 'row-gap': '8px', 'column-gap': '16px' };
    const result = categorizeStyles(own, { ...own });

    const spacing = result.find((c) => c.title === 'Spacing');
    expect(spacing?.entries).toHaveLength(1);
    expect(spacing?.entries[0]?.property).toBe('gap');
    expect(spacing?.entries[0]?.value).toBe('8px 16px');
  });

  it('should collapse border-radius longhands', () => {
    const own = {
      'border-top-left-radius': '4px',
      'border-top-right-radius': '4px',
      'border-bottom-right-radius': '4px',
      'border-bottom-left-radius': '4px',
    };
    const result = categorizeStyles(own, { ...own });

    const border = result.find((c) => c.title === 'Border');
    expect(border?.entries).toHaveLength(1);
    expect(border?.entries[0]?.property).toBe('border-radius');
    expect(border?.entries[0]?.value).toBe('4px');
  });

  // --- CSS variables tests ---

  it('should put CSS custom properties in Variables category', () => {
    const own = { '--primary': '#667eea', '--spacing': '16px' };
    const result = categorizeStyles(own, { ...own });

    const vars = result.find((c) => c.title === 'Variables');
    expect(vars).toBeDefined();
    expect(vars?.entries).toHaveLength(2);
    expect(vars?.entries.map((e) => e.property).sort()).toEqual([
      '--primary',
      '--spacing',
    ]);
  });

  it('should not put CSS variables in Other', () => {
    const own = { '--primary': '#667eea', 'box-shadow': '0 2px 4px black' };
    const result = categorizeStyles(own, { ...own });

    const other = result.find((c) => c.title === 'Other');
    expect(other?.entries).toHaveLength(1);
    expect(other?.entries[0]?.property).toBe('box-shadow');

    const vars = result.find((c) => c.title === 'Variables');
    expect(vars?.entries).toHaveLength(1);
    expect(vars?.entries[0]?.property).toBe('--primary');
  });
});

describe('collapseShorthands', () => {
  it('should return entries unchanged when no shorthand groups match', () => {
    const entries: StyleEntry[] = [
      { property: 'color', value: '#000', inherited: false },
      { property: 'display', value: 'flex', inherited: false },
    ];
    const result = collapseShorthands(entries);
    expect(result).toHaveLength(2);
  });

  it('should collapse overflow-x and overflow-y into overflow', () => {
    const entries: StyleEntry[] = [
      { property: 'overflow-x', value: 'hidden', inherited: false },
      { property: 'overflow-y', value: 'auto', inherited: false },
    ];
    const result = collapseShorthands(entries);
    expect(result).toHaveLength(1);
    expect(result[0]?.property).toBe('overflow');
    expect(result[0]?.value).toBe('hidden auto');
  });
});
