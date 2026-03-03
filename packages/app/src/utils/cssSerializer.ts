/**
 * CSS serialization utilities.
 *
 * Two directions:
 * - stylesToCssText: store → display (read-only, never throws)
 * - parseCssText: user input → store (validates, returns error if invalid)
 */

/**
 * Serialize a styles Record to CSS text.
 * Properties are sorted alphabetically, one per line.
 */
function stylesToCssText(styles: Record<string, string | number>): string {
  const entries = Object.entries(styles);
  if (entries.length === 0) return '';
  return entries
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([prop, val]) => `${prop}: ${val};`)
    .join('\n');
}

interface ParseSuccess {
  styles: Record<string, string | number>;
  error?: undefined;
}

interface ParseError {
  styles?: undefined;
  error: string;
}

type ParseResult = ParseSuccess | ParseError;

/**
 * Parse CSS text into a styles Record.
 * Returns an error message if the text contains invalid declarations.
 * Empty/whitespace-only lines are tolerated.
 */
function parseCssText(text: string): ParseResult {
  const trimmed = text.trim();
  if (trimmed === '') return { styles: {} };

  const styles: Record<string, string | number> = {};
  const lines = trimmed.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    if (rawLine === undefined) continue;
    const line = rawLine.trim();
    if (line === '') continue;

    const colonIndex = line.indexOf(':');
    if (colonIndex === -1) {
      return { error: `Line ${i + 1}: missing ":" in "${line}"` };
    }

    const property = line.slice(0, colonIndex).trim();
    if (property === '') {
      return { error: `Line ${i + 1}: empty property name` };
    }

    // Remove trailing semicolon and whitespace from value
    let value = line.slice(colonIndex + 1).trim();
    if (value.endsWith(';')) {
      value = value.slice(0, -1).trim();
    }

    if (value === '') {
      return { error: `Line ${i + 1}: empty value for "${property}"` };
    }

    // Try to parse numeric values
    const num = Number(value);
    styles[property] = !Number.isNaN(num) && value !== '' && !/\s/.test(value) ? num : value;
  }

  return { styles };
}

export { stylesToCssText, parseCssText };
export type { ParseResult };
