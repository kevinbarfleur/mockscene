import { describe, expect, it } from 'vitest';
import { stylesToCssText, parseCssText } from '../cssSerializer';

describe('stylesToCssText', () => {
  it('should return empty string for empty styles', () => {
    expect(stylesToCssText({})).toBe('');
  });

  it('should serialize a single property', () => {
    expect(stylesToCssText({ color: 'red' })).toBe('color: red;');
  });

  it('should serialize multiple properties sorted alphabetically', () => {
    const result = stylesToCssText({
      'padding': '16px',
      'background-color': 'blue',
      'color': 'red',
    });
    expect(result).toBe(
      'background-color: blue;\ncolor: red;\npadding: 16px;',
    );
  });

  it('should handle numeric values', () => {
    expect(stylesToCssText({ opacity: 0.5 })).toBe('opacity: 0.5;');
  });

  it('should handle CSS variables', () => {
    expect(stylesToCssText({ '--my-var': '#fff' })).toBe('--my-var: #fff;');
  });
});

describe('parseCssText', () => {
  it('should return empty styles for empty string', () => {
    const result = parseCssText('');
    expect(result).toEqual({ styles: {} });
  });

  it('should return empty styles for whitespace-only string', () => {
    const result = parseCssText('   \n  \n  ');
    expect(result).toEqual({ styles: {} });
  });

  it('should parse a single property', () => {
    const result = parseCssText('color: red;');
    expect(result).toEqual({ styles: { color: 'red' } });
  });

  it('should parse multiple properties', () => {
    const result = parseCssText('color: red;\npadding: 16px;');
    expect(result).toEqual({
      styles: { color: 'red', padding: '16px' },
    });
  });

  it('should tolerate missing trailing semicolons', () => {
    const result = parseCssText('color: red');
    expect(result).toEqual({ styles: { color: 'red' } });
  });

  it('should tolerate extra whitespace', () => {
    const result = parseCssText('  color :  red ;  ');
    expect(result).toEqual({ styles: { color: 'red' } });
  });

  it('should tolerate blank lines', () => {
    const result = parseCssText('color: red;\n\npadding: 16px;\n');
    expect(result).toEqual({
      styles: { color: 'red', padding: '16px' },
    });
  });

  it('should preserve numeric values as numbers', () => {
    const result = parseCssText('opacity: 0.5;');
    expect(result).toEqual({ styles: { opacity: 0.5 } });
  });

  it('should keep pixel values as strings', () => {
    const result = parseCssText('padding: 16px;');
    expect(result).toEqual({ styles: { padding: '16px' } });
  });

  it('should handle values with colons (e.g. URLs)', () => {
    const result = parseCssText('background-image: url(https://example.com/img.png);');
    expect(result).toEqual({
      styles: { 'background-image': 'url(https://example.com/img.png)' },
    });
  });

  it('should handle CSS variables', () => {
    const result = parseCssText('--my-var: #fff;');
    expect(result).toEqual({ styles: { '--my-var': '#fff' } });
  });

  it('should return error for line without colon', () => {
    const result = parseCssText('color red');
    expect(result.error).toBeDefined();
    expect(result.error).toContain('Line 1');
  });

  it('should return error for empty property name', () => {
    const result = parseCssText(': red;');
    expect(result.error).toBeDefined();
    expect(result.error).toContain('empty property');
  });

  it('should return error for empty value', () => {
    const result = parseCssText('color: ;');
    expect(result.error).toBeDefined();
    expect(result.error).toContain('empty value');
  });

  it('should round-trip through serialize and parse', () => {
    const original: Record<string, string | number> = {
      'background-color': 'blue',
      'color': 'red',
      'opacity': 0.5,
      'padding': '16px',
    };
    const text = stylesToCssText(original);
    const result = parseCssText(text);
    expect(result).toEqual({ styles: original });
  });
});
