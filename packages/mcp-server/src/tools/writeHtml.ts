import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const writeHtmlTool = {
  name: 'mockscene_write_html',
  description: `Write HTML content into a node. The HTML is parsed and converted to Mockscene design nodes.

IMPORTANT — Write incrementally. The human watches each writeHTML call render on their canvas in real-time. Write in small pieces so they see steady visual progress every few seconds — never a long wait followed by everything appearing at once.

Size rule: each writeHTML call should produce roughly ONE visual group — a header, a single list row, a button bar, a card shell, or a paragraph block. If a component has multiple sections (e.g. a card with a header, 4 rows, and a footer), that is 6+ separate writeHTML calls, not one.

Pattern for repeated elements: create the container with append mode, then add each item as a separate call or use mockscene_duplicate_nodes after the first child is inserted.

HTML and CSS rules:
- Supports both inline styles (style="...") and Tailwind CSS classes (class="..."). Tailwind classes are resolved to CSS at parse time. Inline styles take priority over Tailwind-resolved styles.
- Use display: flex as the primary layout mode. Flexbox, padding, and gap are the core layout tools.
- Absolute positioning is supported for decorative elements.
- Do NOT use display: inline, display: grid, margins, or HTML tables — they are not supported.
- Assume border-box sizing. Use <pre> or white-space: pre for preformatted text.
- Do NOT use emojis as icons. Use SVG or placeholder images instead.
- Set layer-name attribute for semantic naming (e.g., <div layer-name="Hero">).
- All Google Fonts are available via font-family. Locally installed fonts also work.`,
  inputSchema: z.object({
    nodeId: z.string().describe('The target parent node ID'),
    html: z.string().describe('HTML string to parse and insert'),
    mode: z
      .enum(['append', 'replace'])
      .optional()
      .describe(
        "Insert mode: 'append' adds to existing children, 'replace' removes existing children first. Defaults to 'append'.",
      ),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('writeHtml', params);
  },
};

export { writeHtmlTool };
