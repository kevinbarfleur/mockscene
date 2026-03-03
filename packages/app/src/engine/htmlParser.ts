import type { MocksceneNode, NodeType } from '@/types/document';
import { resolveTailwindClasses } from '@/utils/tailwindResolver';

function generateId(): string {
  return `node-${crypto.randomUUID()}`;
}

const TAG_TO_TYPE: Record<string, NodeType> = {
  div: 'frame',
  section: 'frame',
  header: 'frame',
  footer: 'frame',
  main: 'frame',
  nav: 'frame',
  article: 'frame',
  aside: 'frame',
  span: 'frame',
  p: 'text',
  h1: 'text',
  h2: 'text',
  h3: 'text',
  h4: 'text',
  h5: 'text',
  h6: 'text',
  img: 'image',
  svg: 'svg',
};

function getNodeType(el: Element): NodeType {
  const tag = el.tagName.toLowerCase();
  return TAG_TO_TYPE[tag] ?? 'frame';
}

function getNodeName(el: Element, _type: NodeType): string {
  const tag = el.tagName.toLowerCase();
  // Use data-name attribute if present
  const dataName = el.getAttribute('data-name');
  if (dataName) return dataName;

  // Generate a meaningful name
  const id = el.getAttribute('id');
  if (id) return id;

  const className = el.getAttribute('class');
  if (className) {
    const first = className.split(/\s+/)[0];
    if (first) return first;
  }

  return tag.charAt(0).toUpperCase() + tag.slice(1);
}

function extractStyles(el: Element): Record<string, string | number> {
  const styles: Record<string, string | number> = {};
  const inline = (el as HTMLElement).style;
  if (!inline) return styles;

  for (let i = 0; i < inline.length; i++) {
    const prop = inline[i];
    if (prop) {
      const val = inline.getPropertyValue(prop);
      if (val) styles[prop] = val;
    }
  }
  return styles;
}

function parseDimension(value: string | null, fallback: number): number {
  if (!value) return fallback;
  const num = parseFloat(value);
  return Number.isFinite(num) ? num : fallback;
}

interface ParseContext {
  parentId: string | null;
}

function parseElement(el: Element, ctx: ParseContext): MocksceneNode[] {
  const type = getNodeType(el);
  const id = generateId();
  const results: MocksceneNode[] = [];

  // Resolve Tailwind classes to CSS, then merge with inline styles (inline wins)
  const classAttr = el.getAttribute('class') ?? '';
  const tailwindStyles = classAttr ? resolveTailwindClasses(classAttr) : {};
  const inlineStyles = extractStyles(el);
  const styles = { ...tailwindStyles, ...inlineStyles };
  const className = classAttr || undefined;

  // Use layer-name attribute (Paper compat) or data-name for naming
  const layerName = el.getAttribute('layer-name');
  const name = layerName ?? getNodeName(el, type);

  // Flow mode: dimensions from inline styles if present, else 0 (auto-size)
  const width = parseDimension(
    (el as HTMLElement).style?.width || el.getAttribute('width'),
    0,
  );
  const height = parseDimension(
    (el as HTMLElement).style?.height || el.getAttribute('height'),
    0,
  );

  // All flow children use x:0, y:0 — CSS flow handles positioning
  const x = 0;
  const y = 0;

  // Handle SVG nodes
  if (type === 'svg') {
    const node: MocksceneNode = {
      id,
      type: 'svg',
      name,
      parentId: ctx.parentId,
      childrenIds: [],
      styles,
      visible: true,
      locked: false,
      layoutMode: 'flow',
      className,
      x,
      y,
      width,
      height,
      textContent: el.outerHTML,
    };
    results.push(node);
    return results;
  }

  // Handle image nodes
  if (type === 'image') {
    const src = el.getAttribute('src') ?? '';
    const node: MocksceneNode = {
      id,
      type: 'image',
      name,
      parentId: ctx.parentId,
      childrenIds: [],
      styles,
      visible: true,
      locked: false,
      layoutMode: 'flow',
      className,
      x,
      y,
      width,
      height,
      imageSrc: src,
    };
    results.push(node);
    return results;
  }

  // Handle text nodes (p, h1-h6)
  if (type === 'text') {
    const node: MocksceneNode = {
      id,
      type: 'text',
      name,
      parentId: ctx.parentId,
      childrenIds: [],
      styles,
      visible: true,
      locked: false,
      layoutMode: 'flow',
      className,
      x,
      y,
      width,
      height,
      textContent: el.textContent ?? '',
    };
    results.push(node);
    return results;
  }

  // Frame type — recurse into children
  const childrenIds: string[] = [];
  const childNodes: MocksceneNode[] = [];

  for (let i = 0; i < el.children.length; i++) {
    const child = el.children[i];
    if (!child) continue;

    const childResults = parseElement(child, {
      parentId: id,
    });

    for (const childNode of childResults) {
      if (childNode.parentId === id) {
        childrenIds.push(childNode.id);
      }
    }
    childNodes.push(...childResults);
  }

  // If frame has no element children but has text content, treat as text
  if (el.children.length === 0 && el.textContent?.trim()) {
    const node: MocksceneNode = {
      id,
      type: 'text',
      name: layerName ?? getNodeName(el, 'text'),
      parentId: ctx.parentId,
      childrenIds: [],
      styles,
      visible: true,
      locked: false,
      layoutMode: 'flow',
      className,
      x,
      y,
      width,
      height: 0,
      textContent: el.textContent.trim(),
    };
    results.push(node);
    return results;
  }

  const node: MocksceneNode = {
    id,
    type: 'frame',
    name,
    parentId: ctx.parentId,
    childrenIds,
    styles,
    visible: true,
    locked: false,
    layoutMode: 'flow',
    className,
    x,
    y,
    width,
    height,
  };

  results.push(node, ...childNodes);
  return results;
}

/**
 * Parse an HTML string into MocksceneNode[] using the browser's DOMParser.
 * Top-level elements become direct children of the specified parent.
 * All parsed nodes receive layoutMode: 'flow' — CSS flow handles positioning.
 *
 * @param _offsetX Legacy parameter, kept for API compat but ignored (flow mode)
 * @param _offsetY Legacy parameter, kept for API compat but ignored (flow mode)
 */
function parseHTML(
  html: string,
  parentId: string | null,
  _offsetX: number,
  _offsetY: number,
): MocksceneNode[] {
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  const results: MocksceneNode[] = [];

  for (let i = 0; i < doc.body.children.length; i++) {
    const el = doc.body.children[i];
    if (!el) continue;

    const nodes = parseElement(el, {
      parentId,
    });

    results.push(...nodes);
  }

  return results;
}

export { parseHTML };
