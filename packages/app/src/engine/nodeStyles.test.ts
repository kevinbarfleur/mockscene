import { describe, it, expect } from 'vitest';
import { computeNodeStyles } from './nodeStyles';

describe('computeNodeStyles', () => {
  it('should convert kebab-case to camelCase', () => {
    const result = computeNodeStyles({ 'background-color': 'red' });
    expect(result).toEqual({ backgroundColor: 'red' });
  });

  it('should handle multiple styles', () => {
    const result = computeNodeStyles({
      'font-size': '16px',
      'border-radius': '8px',
      color: 'blue',
    });
    expect(result).toEqual({
      fontSize: '16px',
      borderRadius: '8px',
      color: 'blue',
    });
  });

  it('should skip empty string values', () => {
    const result = computeNodeStyles({
      color: 'red',
      'background-color': '',
    });
    expect(result).toEqual({ color: 'red' });
  });

  it('should handle numeric values', () => {
    const result = computeNodeStyles({ opacity: 0.5, 'z-index': 10 });
    expect(result).toEqual({ opacity: 0.5, zIndex: 10 });
  });

  it('should return empty object for empty input', () => {
    const result = computeNodeStyles({});
    expect(result).toEqual({});
  });

  it('should handle already camelCase keys', () => {
    const result = computeNodeStyles({ display: 'flex' });
    expect(result).toEqual({ display: 'flex' });
  });
});
