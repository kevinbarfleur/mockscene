import { describe, it, expect } from 'vitest';
import { resolveTailwindClasses } from '../tailwindResolver';

describe('resolveTailwindClasses', () => {
  // ─── Static maps ───

  it('should resolve display utilities', () => {
    expect(resolveTailwindClasses('flex')).toEqual({ display: 'flex' });
    expect(resolveTailwindClasses('hidden')).toEqual({ display: 'none' });
    expect(resolveTailwindClasses('block')).toEqual({ display: 'block' });
  });

  it('should resolve flex direction', () => {
    expect(resolveTailwindClasses('flex-col')).toEqual({ 'flex-direction': 'column' });
    expect(resolveTailwindClasses('flex-row')).toEqual({ 'flex-direction': 'row' });
  });

  it('should resolve align-items and justify-content', () => {
    expect(resolveTailwindClasses('items-center')).toEqual({ 'align-items': 'center' });
    expect(resolveTailwindClasses('justify-between')).toEqual({ 'justify-content': 'space-between' });
  });

  it('should resolve position utilities', () => {
    expect(resolveTailwindClasses('absolute')).toEqual({ position: 'absolute' });
    expect(resolveTailwindClasses('relative')).toEqual({ position: 'relative' });
  });

  it('should resolve text-align', () => {
    expect(resolveTailwindClasses('text-center')).toEqual({ 'text-align': 'center' });
  });

  it('should resolve overflow', () => {
    expect(resolveTailwindClasses('overflow-hidden')).toEqual({ overflow: 'hidden' });
  });

  it('should resolve text transform', () => {
    expect(resolveTailwindClasses('uppercase')).toEqual({ 'text-transform': 'uppercase' });
  });

  it('should resolve truncate (multi-property)', () => {
    const result = resolveTailwindClasses('truncate');
    expect(result).toEqual({
      overflow: 'hidden',
      'text-overflow': 'ellipsis',
      'white-space': 'nowrap',
    });
  });

  // ─── Spacing ───

  it('should resolve padding utilities', () => {
    expect(resolveTailwindClasses('p-4')).toEqual({ padding: '1rem' });
    expect(resolveTailwindClasses('px-6')).toEqual({
      'padding-left': '1.5rem',
      'padding-right': '1.5rem',
    });
    expect(resolveTailwindClasses('py-2')).toEqual({
      'padding-top': '0.5rem',
      'padding-bottom': '0.5rem',
    });
    expect(resolveTailwindClasses('pt-8')).toEqual({ 'padding-top': '2rem' });
  });

  it('should resolve gap utilities', () => {
    expect(resolveTailwindClasses('gap-4')).toEqual({ gap: '1rem' });
    expect(resolveTailwindClasses('gap-x-2')).toEqual({ 'column-gap': '0.5rem' });
    expect(resolveTailwindClasses('gap-y-3')).toEqual({ 'row-gap': '0.75rem' });
  });

  it('should resolve spacing with px unit', () => {
    expect(resolveTailwindClasses('p-px')).toEqual({ padding: '1px' });
  });

  it('should resolve spacing with decimal values', () => {
    expect(resolveTailwindClasses('p-0.5')).toEqual({ padding: '0.125rem' });
    expect(resolveTailwindClasses('p-1.5')).toEqual({ padding: '0.375rem' });
  });

  // ─── Colors ───

  it('should resolve background colors', () => {
    expect(resolveTailwindClasses('bg-red-500')).toEqual({ 'background-color': '#ef4444' });
    expect(resolveTailwindClasses('bg-white')).toEqual({ 'background-color': '#ffffff' });
    expect(resolveTailwindClasses('bg-black')).toEqual({ 'background-color': '#000000' });
  });

  it('should resolve text colors', () => {
    expect(resolveTailwindClasses('text-blue-600')).toEqual({ color: '#2563eb' });
    expect(resolveTailwindClasses('text-white')).toEqual({ color: '#ffffff' });
  });

  it('should resolve border colors', () => {
    expect(resolveTailwindClasses('border-gray-300')).toEqual({ 'border-color': '#d1d5db' });
  });

  // ─── Sizing ───

  it('should resolve width utilities', () => {
    expect(resolveTailwindClasses('w-full')).toEqual({ width: '100%' });
    expect(resolveTailwindClasses('w-1/2')).toEqual({ width: '50%' });
    expect(resolveTailwindClasses('w-64')).toEqual({ width: '16rem' });
    expect(resolveTailwindClasses('w-auto')).toEqual({ width: 'auto' });
  });

  it('should resolve height utilities', () => {
    expect(resolveTailwindClasses('h-full')).toEqual({ height: '100%' });
    expect(resolveTailwindClasses('h-screen')).toEqual({ height: '100vh' });
    expect(resolveTailwindClasses('h-10')).toEqual({ height: '2.5rem' });
  });

  it('should resolve min/max width', () => {
    expect(resolveTailwindClasses('max-w-lg')).toEqual({ 'max-width': '32rem' });
    expect(resolveTailwindClasses('min-w-0')).toEqual({ 'min-width': '0px' });
  });

  // ─── Typography ───

  it('should resolve font-size with line-height', () => {
    const result = resolveTailwindClasses('text-sm');
    expect(result).toEqual({ 'font-size': '0.875rem', 'line-height': '1.25rem' });
  });

  it('should resolve font-size for larger sizes', () => {
    const result = resolveTailwindClasses('text-4xl');
    expect(result).toEqual({ 'font-size': '2.25rem', 'line-height': '2.5rem' });
  });

  it('should resolve font weight', () => {
    expect(resolveTailwindClasses('font-bold')).toEqual({ 'font-weight': '700' });
    expect(resolveTailwindClasses('font-medium')).toEqual({ 'font-weight': '500' });
    expect(resolveTailwindClasses('font-semibold')).toEqual({ 'font-weight': '600' });
  });

  it('should resolve line-height', () => {
    expect(resolveTailwindClasses('leading-tight')).toEqual({ 'line-height': '1.25' });
    expect(resolveTailwindClasses('leading-relaxed')).toEqual({ 'line-height': '1.625' });
  });

  it('should resolve letter-spacing', () => {
    expect(resolveTailwindClasses('tracking-tight')).toEqual({ 'letter-spacing': '-0.025em' });
    expect(resolveTailwindClasses('tracking-wide')).toEqual({ 'letter-spacing': '0.025em' });
  });

  // ─── Borders ───

  it('should resolve border with default width', () => {
    expect(resolveTailwindClasses('border')).toEqual({
      'border-width': '1px',
      'border-style': 'solid',
    });
  });

  it('should resolve border width', () => {
    expect(resolveTailwindClasses('border-2')).toEqual({ 'border-width': '2px' });
    expect(resolveTailwindClasses('border-4')).toEqual({ 'border-width': '4px' });
  });

  it('should resolve border-radius', () => {
    expect(resolveTailwindClasses('rounded')).toEqual({ 'border-radius': '0.25rem' });
    expect(resolveTailwindClasses('rounded-lg')).toEqual({ 'border-radius': '0.5rem' });
    expect(resolveTailwindClasses('rounded-full')).toEqual({ 'border-radius': '9999px' });
    expect(resolveTailwindClasses('rounded-none')).toEqual({ 'border-radius': '0px' });
  });

  it('should resolve directional border-radius', () => {
    const result = resolveTailwindClasses('rounded-t-lg');
    expect(result).toEqual({
      'border-top-left-radius': '0.5rem',
      'border-top-right-radius': '0.5rem',
    });
  });

  // ─── Box Shadow ───

  it('should resolve box-shadow', () => {
    const result = resolveTailwindClasses('shadow');
    expect(result['box-shadow']).toBeTruthy();

    const md = resolveTailwindClasses('shadow-md');
    expect(md['box-shadow']).toBeTruthy();

    expect(resolveTailwindClasses('shadow-none')).toEqual({ 'box-shadow': '0 0 #0000' });
  });

  // ─── Opacity ───

  it('should resolve opacity', () => {
    expect(resolveTailwindClasses('opacity-50')).toEqual({ opacity: '0.5' });
    expect(resolveTailwindClasses('opacity-100')).toEqual({ opacity: '1' });
    expect(resolveTailwindClasses('opacity-0')).toEqual({ opacity: '0' });
  });

  // ─── Arbitrary values ───

  it('should resolve arbitrary padding', () => {
    expect(resolveTailwindClasses('p-[20px]')).toEqual({ padding: '20px' });
    expect(resolveTailwindClasses('px-[1.5rem]')).toEqual({
      'padding-left': '1.5rem',
      'padding-right': '1.5rem',
    });
  });

  it('should resolve arbitrary width/height', () => {
    expect(resolveTailwindClasses('w-[300px]')).toEqual({ width: '300px' });
    expect(resolveTailwindClasses('h-[50vh]')).toEqual({ height: '50vh' });
  });

  it('should resolve arbitrary colors', () => {
    expect(resolveTailwindClasses('bg-[#ff6600]')).toEqual({ 'background-color': '#ff6600' });
    expect(resolveTailwindClasses('text-[rgb(255,0,0)]')).toEqual({ color: 'rgb(255,0,0)' });
  });

  it('should resolve arbitrary border-radius', () => {
    expect(resolveTailwindClasses('rounded-[12px]')).toEqual({ 'border-radius': '12px' });
  });

  // ─── Variant prefixes are stripped ───

  it('should strip hover: prefix and resolve base utility', () => {
    expect(resolveTailwindClasses('hover:bg-red-500')).toEqual({ 'background-color': '#ef4444' });
  });

  it('should strip sm: responsive prefix', () => {
    expect(resolveTailwindClasses('sm:flex')).toEqual({ display: 'flex' });
  });

  it('should strip dark: prefix', () => {
    expect(resolveTailwindClasses('dark:text-white')).toEqual({ color: '#ffffff' });
  });

  it('should strip chained prefixes', () => {
    expect(resolveTailwindClasses('hover:focus:bg-blue-500')).toEqual({ 'background-color': '#3b82f6' });
  });

  // ─── Multiple classes ───

  it('should resolve multiple classes and merge', () => {
    const result = resolveTailwindClasses('flex items-center gap-4 p-6 bg-white rounded-lg');
    expect(result).toEqual({
      display: 'flex',
      'align-items': 'center',
      gap: '1rem',
      padding: '1.5rem',
      'background-color': '#ffffff',
      'border-radius': '0.5rem',
    });
  });

  it('should handle last-wins for conflicting classes', () => {
    const result = resolveTailwindClasses('p-4 p-8');
    expect(result).toEqual({ padding: '2rem' });
  });

  // ─── Edge cases ───

  it('should return empty object for empty string', () => {
    expect(resolveTailwindClasses('')).toEqual({});
  });

  it('should return empty object for whitespace only', () => {
    expect(resolveTailwindClasses('   ')).toEqual({});
  });

  it('should skip unknown classes gracefully', () => {
    const result = resolveTailwindClasses('flex unknown-class p-4');
    expect(result).toEqual({
      display: 'flex',
      padding: '1rem',
    });
  });

  it('should handle z-index', () => {
    expect(resolveTailwindClasses('z-10')).toEqual({ 'z-index': '10' });
    expect(resolveTailwindClasses('z-50')).toEqual({ 'z-index': '50' });
  });

  it('should handle flex shorthand', () => {
    expect(resolveTailwindClasses('flex-1')).toEqual({ flex: '1 1 0%' });
    expect(resolveTailwindClasses('flex-none')).toEqual({ flex: 'none' });
  });

  it('should handle grow/shrink', () => {
    expect(resolveTailwindClasses('grow')).toEqual({ 'flex-grow': '1' });
    expect(resolveTailwindClasses('shrink-0')).toEqual({ 'flex-shrink': '0' });
  });
});
