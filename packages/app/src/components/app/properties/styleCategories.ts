export interface StyleEntry {
  property: string;
  value: string | number;
  inherited: boolean;
  /** When a shorthand was collapsed from longhands, lists the source property names. */
  sourceProperties?: string[];
}

export interface StyleCategory {
  title: string;
  entries: StyleEntry[];
}

const CATEGORY_MAP: Record<string, string> = {
  // Typography
  'font-family': 'Typography',
  'font-size': 'Typography',
  'font-weight': 'Typography',
  'font-style': 'Typography',
  'line-height': 'Typography',
  'letter-spacing': 'Typography',
  'text-align': 'Typography',
  'text-transform': 'Typography',
  'text-decoration': 'Typography',
  'white-space': 'Typography',
  'word-spacing': 'Typography',
  color: 'Typography',

  // Spacing
  padding: 'Spacing',
  'padding-top': 'Spacing',
  'padding-right': 'Spacing',
  'padding-bottom': 'Spacing',
  'padding-left': 'Spacing',
  gap: 'Spacing',
  'row-gap': 'Spacing',
  'column-gap': 'Spacing',

  // Fill
  background: 'Fill',
  'background-color': 'Fill',
  opacity: 'Fill',

  // Border
  border: 'Border',
  'border-width': 'Border',
  'border-color': 'Border',
  'border-style': 'Border',
  'border-radius': 'Border',
  'border-top': 'Border',
  'border-right': 'Border',
  'border-bottom': 'Border',
  'border-left': 'Border',
  'border-top-left-radius': 'Border',
  'border-top-right-radius': 'Border',
  'border-bottom-left-radius': 'Border',
  'border-bottom-right-radius': 'Border',
  'border-top-width': 'Border',
  'border-right-width': 'Border',
  'border-bottom-width': 'Border',
  'border-left-width': 'Border',
  'border-top-color': 'Border',
  'border-right-color': 'Border',
  'border-bottom-color': 'Border',
  'border-left-color': 'Border',
  'border-top-style': 'Border',
  'border-right-style': 'Border',
  'border-bottom-style': 'Border',
  'border-left-style': 'Border',

  // Layout
  display: 'Layout',
  'flex-direction': 'Layout',
  'justify-content': 'Layout',
  'align-items': 'Layout',
  'align-self': 'Layout',
  'flex-wrap': 'Layout',
  'flex-grow': 'Layout',
  'flex-shrink': 'Layout',
  'flex-basis': 'Layout',
  overflow: 'Layout',
  'overflow-x': 'Layout',
  'overflow-y': 'Layout',
  position: 'Layout',
};

const CATEGORY_ORDER = [
  'Layout',
  'Typography',
  'Spacing',
  'Fill',
  'Border',
  'Other',
  'Variables',
];

/**
 * Groups of longhand properties that can be collapsed into a shorthand.
 */
interface ShorthandGroup {
  shorthand: string;
  longhands: string[];
}

const SHORTHAND_GROUPS: ShorthandGroup[] = [
  {
    shorthand: 'padding',
    longhands: [
      'padding-top',
      'padding-right',
      'padding-bottom',
      'padding-left',
    ],
  },
  {
    shorthand: 'border-radius',
    longhands: [
      'border-top-left-radius',
      'border-top-right-radius',
      'border-bottom-right-radius',
      'border-bottom-left-radius',
    ],
  },
  {
    shorthand: 'border-width',
    longhands: [
      'border-top-width',
      'border-right-width',
      'border-bottom-width',
      'border-left-width',
    ],
  },
  {
    shorthand: 'border-color',
    longhands: [
      'border-top-color',
      'border-right-color',
      'border-bottom-color',
      'border-left-color',
    ],
  },
  {
    shorthand: 'border-style',
    longhands: [
      'border-top-style',
      'border-right-style',
      'border-bottom-style',
      'border-left-style',
    ],
  },
  {
    shorthand: 'gap',
    longhands: ['row-gap', 'column-gap'],
  },
  {
    shorthand: 'overflow',
    longhands: ['overflow-x', 'overflow-y'],
  },
];

/**
 * Collapse longhand CSS entries into their shorthand equivalent.
 * e.g. padding-top/right/bottom/left all "10px" → padding: "10px"
 * e.g. padding-top "10px", padding-right "20px", ... → padding: "10px 20px 10px 20px"
 */
function collapseShorthands(entries: StyleEntry[]): StyleEntry[] {
  const result = [...entries];

  for (const group of SHORTHAND_GROUPS) {
    const longhandEntries = group.longhands.map((lh) =>
      result.find((e) => e.property === lh),
    );

    // All longhands must be present to collapse
    const allPresent = longhandEntries.every(
      (e): e is StyleEntry => e !== undefined,
    );
    if (!allPresent) continue;

    const values = longhandEntries.map((e) => String(e.value));
    const allInherited = longhandEntries.every((e) => e.inherited);

    // Build shorthand value
    let shorthandValue: string;
    if (values.every((v) => v === values[0])) {
      // All same → single value
      shorthandValue = values[0] ?? '';
    } else if (group.longhands.length === 4) {
      // 4-value shorthand (top right bottom left)
      shorthandValue = values.join(' ');
    } else {
      // 2-value shorthand (row column)
      shorthandValue = values.join(' ');
    }

    // Remove longhands from result
    for (const lh of group.longhands) {
      const idx = result.findIndex((e) => e.property === lh);
      if (idx !== -1) result.splice(idx, 1);
    }

    // Add collapsed shorthand
    result.push({
      property: group.shorthand,
      value: shorthandValue,
      inherited: allInherited,
      sourceProperties: [...group.longhands],
    });
  }

  return result;
}

/**
 * Categorize resolved CSS styles into display groups.
 * Marks each entry as inherited (present in resolved but not in own styles).
 * Collapses longhand properties into shorthands when possible.
 */
function categorizeStyles(
  ownStyles: Record<string, string | number>,
  resolvedStyles: Record<string, string | number>,
): StyleCategory[] {
  const groups: Record<string, StyleEntry[]> = {};

  for (const [prop, value] of Object.entries(resolvedStyles)) {
    if (value === '' || value === undefined) continue;

    // CSS custom properties → Variables category
    const category = prop.startsWith('--')
      ? 'Variables'
      : (CATEGORY_MAP[prop] ?? 'Other');
    const bucket = groups[category] ?? (groups[category] = []);
    bucket.push({
      property: prop,
      value,
      inherited: !(prop in ownStyles),
    });
  }

  // Collapse shorthands within each category
  for (const cat of Object.keys(groups)) {
    const entries = groups[cat];
    if (entries) {
      groups[cat] = collapseShorthands(entries);
    }
  }

  return CATEGORY_ORDER.filter((cat) => groups[cat]?.length).map((cat) => ({
    title: cat,
    entries: groups[cat] ?? [],
  }));
}

export { categorizeStyles, collapseShorthands, CATEGORY_MAP, CATEGORY_ORDER };
