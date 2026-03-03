import type { MocksceneNode } from '@/types/document';

type JsxFormat = 'tailwind' | 'inline-styles';

/**
 * Common CSS property → Tailwind class mappings.
 * Only covers the most frequent properties; everything else falls back to inline.
 */
const CSS_TO_TW: Record<string, (v: string) => string | null> = {
  display: (v) => {
    if (v === 'flex') return 'flex';
    if (v === 'block') return 'block';
    if (v === 'none') return 'hidden';
    return null;
  },
  'flex-direction': (v) => {
    if (v === 'column') return 'flex-col';
    if (v === 'row') return 'flex-row';
    return null;
  },
  'align-items': (v) => {
    if (v === 'center') return 'items-center';
    if (v === 'flex-start') return 'items-start';
    if (v === 'flex-end') return 'items-end';
    if (v === 'stretch') return 'items-stretch';
    return null;
  },
  'justify-content': (v) => {
    if (v === 'center') return 'justify-center';
    if (v === 'flex-start') return 'justify-start';
    if (v === 'flex-end') return 'justify-end';
    if (v === 'space-between') return 'justify-between';
    if (v === 'space-around') return 'justify-around';
    return null;
  },
  overflow: (v) => {
    if (v === 'hidden') return 'overflow-hidden';
    if (v === 'auto') return 'overflow-auto';
    if (v === 'scroll') return 'overflow-scroll';
    return null;
  },
  position: (v) => {
    if (v === 'absolute') return 'absolute';
    if (v === 'relative') return 'relative';
    if (v === 'fixed') return 'fixed';
    return null;
  },
  'text-align': (v) => {
    if (v === 'center') return 'text-center';
    if (v === 'left') return 'text-left';
    if (v === 'right') return 'text-right';
    return null;
  },
  'font-weight': (v) => {
    const map: Record<string, string> = { '100': 'font-thin', '200': 'font-extralight', '300': 'font-light', '400': 'font-normal', '500': 'font-medium', '600': 'font-semibold', '700': 'font-bold', '800': 'font-extrabold', '900': 'font-black', bold: 'font-bold', normal: 'font-normal' };
    return map[v] ?? null;
  },
};

function kebabToCamel(str: string): string {
  return str.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
}

function escapeJsx(text: string): string {
  return text.replace(/[{}<>&"]/g, (c) => {
    const map: Record<string, string> = { '{': '&#123;', '}': '&#125;', '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' };
    return map[c] ?? c;
  });
}

function indent(str: string, level: number): string {
  const spaces = '  '.repeat(level);
  return str.split('\n').map((line) => spaces + line).join('\n');
}

function stylesToTailwind(styles: Record<string, string | number>): { classes: string[]; inlineStyles: Record<string, string | number> } {
  const classes: string[] = [];
  const inlineStyles: Record<string, string | number> = {};

  for (const [key, value] of Object.entries(styles)) {
    if (value === '' || value === undefined) continue;
    const mapper = CSS_TO_TW[key];
    if (mapper) {
      const tw = mapper(String(value));
      if (tw) {
        classes.push(tw);
        continue;
      }
    }
    inlineStyles[key] = value;
  }

  return { classes, inlineStyles };
}

function stylesToInline(styles: Record<string, string | number>): Record<string, string | number> {
  const result: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(styles)) {
    if (value === '' || value === undefined) continue;
    result[kebabToCamel(key)] = value;
  }
  return result;
}

function formatStyleObject(styles: Record<string, string | number>): string {
  const camel: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(styles)) {
    camel[kebabToCamel(key)] = value;
  }
  const entries = Object.entries(camel).map(([k, v]) =>
    typeof v === 'number' ? `${k}: ${v}` : `${k}: "${v}"`,
  );
  return `{ ${entries.join(', ')} }`;
}

function nodeToJsx(
  node: MocksceneNode,
  nodes: Record<string, MocksceneNode>,
  format: JsxFormat,
  depth: number,
): string {
  const tag = node.type === 'text' ? 'p' : node.type === 'image' ? 'img' : 'div';
  const attrs: string[] = [];

  // id attribute for reference
  attrs.push(`id="${node.id}"`);

  // Styles
  if (format === 'tailwind') {
    // If the node has original Tailwind classes, use them directly
    if (node.className) {
      attrs.push(`className="${node.className}"`);
      // Only output inline styles that were NOT from Tailwind resolution
      const { inlineStyles } = stylesToTailwind(node.styles);
      if (Object.keys(inlineStyles).length > 0) {
        attrs.push(`style={${formatStyleObject(inlineStyles)}}`);
      }
    } else {
      const { classes, inlineStyles } = stylesToTailwind(node.styles);
      if (classes.length > 0) {
        attrs.push(`className="${classes.join(' ')}"`);
      }
      if (Object.keys(inlineStyles).length > 0) {
        attrs.push(`style={${formatStyleObject(inlineStyles)}}`);
      }
    }
  } else {
    const inline = stylesToInline(node.styles);
    if (Object.keys(inline).length > 0) {
      attrs.push(`style={${formatStyleObject(node.styles)}}`);
    }
  }

  // Image src
  if (node.type === 'image' && node.imageSrc) {
    attrs.push(`src="${node.imageSrc}"`);
    attrs.push(`alt="${escapeJsx(node.name)}"`);
  }

  const attrStr = attrs.length > 0 ? ' ' + attrs.join(' ') : '';

  // Self-closing for images
  if (node.type === 'image') {
    return `<${tag}${attrStr} />`;
  }

  // Text content
  if (node.type === 'text' && node.textContent) {
    return `<${tag}${attrStr}>${escapeJsx(node.textContent)}</${tag}>`;
  }

  // SVG — output as-is
  if (node.type === 'svg' && node.textContent) {
    return `<div${attrStr} dangerouslySetInnerHTML={{ __html: \`${node.textContent.replace(/`/g, '\\`')}\` }} />`;
  }

  // Container with children
  if (node.childrenIds.length === 0) {
    return `<${tag}${attrStr} />`;
  }

  const children = node.childrenIds
    .map((childId) => {
      const child = nodes[childId];
      if (!child) return null;
      return indent(nodeToJsx(child, nodes, format, depth + 1), 1);
    })
    .filter(Boolean)
    .join('\n');

  return `<${tag}${attrStr}>\n${children}\n</${tag}>`;
}

/**
 * Export a node subtree as JSX string.
 */
export function exportJsx(
  nodeId: string,
  nodes: Record<string, MocksceneNode>,
  format: JsxFormat = 'tailwind',
): string {
  const node = nodes[nodeId];
  if (!node) return '';
  return nodeToJsx(node, nodes, format, 0);
}
