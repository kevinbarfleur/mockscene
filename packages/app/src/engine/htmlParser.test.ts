import { describe, it, expect } from 'vitest';
import { parseHTML } from './htmlParser';

describe('parseHTML', () => {
  it('should parse a simple div as a frame', () => {
    const nodes = parseHTML('<div style="width:200px;height:100px"></div>', null, 0, 0);
    expect(nodes).toHaveLength(1);
    expect(nodes[0]?.type).toBe('frame');
    expect(nodes[0]?.parentId).toBeNull();
  });

  it('should parse a p tag as a text node', () => {
    const nodes = parseHTML('<p>Hello world</p>', null, 0, 0);
    expect(nodes).toHaveLength(1);
    expect(nodes[0]?.type).toBe('text');
    expect(nodes[0]?.textContent).toBe('Hello world');
  });

  it('should parse h1-h6 as text nodes', () => {
    const nodes = parseHTML('<h1>Title</h1>', null, 10, 20);
    expect(nodes).toHaveLength(1);
    expect(nodes[0]?.type).toBe('text');
    expect(nodes[0]?.textContent).toBe('Title');
    // Flow mode: x and y are always 0
    expect(nodes[0]?.x).toBe(0);
    expect(nodes[0]?.y).toBe(0);
  });

  it('should parse img as image node', () => {
    const nodes = parseHTML(
      '<img src="https://example.com/img.png" style="width:100px;height:80px" />',
      'parent-1',
      50,
      50,
    );
    expect(nodes).toHaveLength(1);
    expect(nodes[0]?.type).toBe('image');
    expect(nodes[0]?.imageSrc).toBe('https://example.com/img.png');
    expect(nodes[0]?.parentId).toBe('parent-1');
  });

  it('should parse svg as svg node with outerHTML', () => {
    const svg = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="red"/></svg>';
    const nodes = parseHTML(svg, null, 0, 0);
    expect(nodes).toHaveLength(1);
    expect(nodes[0]?.type).toBe('svg');
    expect(nodes[0]?.textContent).toContain('<svg');
    expect(nodes[0]?.textContent).toContain('circle');
  });

  it('should handle nested elements', () => {
    const html = '<div style="width:300px;height:200px"><p>Inner text</p></div>';
    const nodes = parseHTML(html, null, 0, 0);

    // Should have at least 2 nodes: frame + text child
    expect(nodes.length).toBeGreaterThanOrEqual(2);

    const frame = nodes.find((n) => n.type === 'frame');
    const text = nodes.find((n) => n.type === 'text');
    expect(frame).toBeDefined();
    expect(text).toBeDefined();
    expect(text?.parentId).toBe(frame?.id);
    expect(frame?.childrenIds).toContain(text?.id);
  });

  it('should parse multiple top-level elements', () => {
    const html = '<p>First</p><p>Second</p>';
    const nodes = parseHTML(html, 'root', 0, 0);
    expect(nodes).toHaveLength(2);
    expect(nodes[0]?.parentId).toBe('root');
    expect(nodes[1]?.parentId).toBe('root');
  });

  it('should extract inline styles', () => {
    const nodes = parseHTML(
      '<div style="width:100px;height:50px;background-color:red;border-radius:8px"></div>',
      null,
      0,
      0,
    );
    expect(nodes).toHaveLength(1);
    const styles = nodes[0]?.styles ?? {};
    expect(styles['background-color']).toBe('red');
    expect(styles['border-radius']).toBe('8px');
  });

  it('should use data-name attribute for node name', () => {
    const nodes = parseHTML('<div data-name="MyCard" style="width:100px;height:100px"></div>', null, 0, 0);
    expect(nodes[0]?.name).toBe('MyCard');
  });

  it('should handle div with only text content as text node', () => {
    const nodes = parseHTML('<div style="width:100px;height:30px">Just text</div>', null, 0, 0);
    expect(nodes).toHaveLength(1);
    expect(nodes[0]?.type).toBe('text');
    expect(nodes[0]?.textContent).toBe('Just text');
  });

  it('should handle semantic HTML tags as frames', () => {
    const tags = ['section', 'header', 'footer', 'nav', 'main', 'article', 'aside'];
    for (const tag of tags) {
      const nodes = parseHTML(
        `<${tag} style="width:200px;height:100px"><p>Content</p></${tag}>`,
        null,
        0,
        0,
      );
      const frame = nodes.find((n) => n.type === 'frame');
      expect(frame).toBeDefined();
    }
  });

  it('should assign unique IDs to all nodes', () => {
    const nodes = parseHTML('<div style="width:100px;height:100px"><p>A</p><p>B</p></div>', null, 0, 0);
    const ids = nodes.map((n) => n.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(ids.length);
  });

  // ─── Flow layout tests ──────────────────────────────────

  it('should set layoutMode to flow on all parsed nodes', () => {
    const nodes = parseHTML(
      '<div style="width:300px;height:200px"><p>Child text</p></div>',
      null,
      0,
      0,
    );
    for (const node of nodes) {
      expect(node.layoutMode).toBe('flow');
    }
  });

  it('should set x:0 and y:0 on all flow children', () => {
    const nodes = parseHTML(
      '<div style="display:flex;gap:16px"><p>A</p><p>B</p></div>',
      'parent',
      100,
      200,
    );
    for (const node of nodes) {
      expect(node.x).toBe(0);
      expect(node.y).toBe(0);
    }
  });

  it('should preserve flex styles from inline CSS', () => {
    const nodes = parseHTML(
      '<div style="display:flex;flex-direction:row;gap:16px;padding:20px;align-items:center;justify-content:space-between"></div>',
      null,
      0,
      0,
    );
    expect(nodes).toHaveLength(1);
    const styles = nodes[0]?.styles ?? {};
    expect(styles['display']).toBe('flex');
    expect(styles['flex-direction']).toBe('row');
    expect(styles['gap']).toBe('16px');
    expect(styles['padding']).toBe('20px');
    expect(styles['align-items']).toBe('center');
    expect(styles['justify-content']).toBe('space-between');
  });

  it('should use layer-name attribute for node name (Paper compat)', () => {
    const nodes = parseHTML(
      '<div layer-name="Hero Section" style="width:400px;height:300px"></div>',
      null,
      0,
      0,
    );
    expect(nodes[0]?.name).toBe('Hero Section');
  });

  it('should use 0 as default dimensions when no size specified', () => {
    const nodes = parseHTML('<div><p>Auto-sized</p></div>', null, 0, 0);
    const frame = nodes.find((n) => n.type === 'frame');
    expect(frame?.width).toBe(0);
    expect(frame?.height).toBe(0);
  });

  // ─── Tailwind CSS class support ──────────────────────────

  it('should resolve Tailwind classes to CSS styles', () => {
    const nodes = parseHTML(
      '<div class="flex items-center gap-4 p-6 bg-white rounded-lg"></div>',
      null,
      0,
      0,
    );
    expect(nodes).toHaveLength(1);
    const styles = nodes[0]?.styles ?? {};
    expect(styles['display']).toBe('flex');
    expect(styles['align-items']).toBe('center');
    expect(styles['gap']).toBe('1rem');
    expect(styles['padding']).toBe('1.5rem');
    expect(styles['background-color']).toBe('#ffffff');
    expect(styles['border-radius']).toBe('0.5rem');
  });

  it('should store className on the node', () => {
    const nodes = parseHTML(
      '<div class="flex items-center gap-4"></div>',
      null,
      0,
      0,
    );
    expect(nodes[0]?.className).toBe('flex items-center gap-4');
  });

  it('should not set className when no class attribute', () => {
    const nodes = parseHTML(
      '<div style="display:flex"></div>',
      null,
      0,
      0,
    );
    expect(nodes[0]?.className).toBeUndefined();
  });

  it('should merge Tailwind classes with inline styles (inline wins)', () => {
    const nodes = parseHTML(
      '<div class="p-4 bg-red-500" style="padding:20px"></div>',
      null,
      0,
      0,
    );
    expect(nodes).toHaveLength(1);
    const styles = nodes[0]?.styles ?? {};
    // Inline padding should override Tailwind p-4
    expect(styles['padding']).toBe('20px');
    // Tailwind bg-red-500 should be present (no inline override)
    expect(styles['background-color']).toBe('#ef4444');
  });

  it('should store className on text nodes with Tailwind classes', () => {
    const nodes = parseHTML(
      '<p class="text-lg font-bold text-blue-600">Hello</p>',
      null,
      0,
      0,
    );
    expect(nodes[0]?.className).toBe('text-lg font-bold text-blue-600');
    expect(nodes[0]?.type).toBe('text');
    const styles = nodes[0]?.styles ?? {};
    expect(styles['font-weight']).toBe('700');
  });

  it('should handle class + style + layer-name together', () => {
    const nodes = parseHTML(
      '<div class="flex gap-2" style="background-color:red" layer-name="Card"></div>',
      null,
      0,
      0,
    );
    expect(nodes[0]?.name).toBe('Card');
    expect(nodes[0]?.className).toBe('flex gap-2');
    expect(nodes[0]?.styles['display']).toBe('flex');
    expect(nodes[0]?.styles['background-color']).toBe('red');
  });
});
