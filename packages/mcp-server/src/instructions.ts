/**
 * Server-level instructions sent to MCP clients during initialization.
 * These guide AI agents on how to use Mockscene tools effectively.
 *
 * This is a static string template — no runtime logic, no I/O.
 * It uses the standard MCP protocol `instructions` field from ServerOptions.
 */
function buildInstructions(appUrl: string): string {
  return `Mockscene is a free, open-source, local-first design tool. The user sees every change you make in real-time at ${appUrl}.

## Getting Started — Connection Check

The Mockscene web app is launched automatically by the MCP server, but the browser is NOT opened automatically. The user needs to open ${appUrl} themselves to connect.

ALWAYS call \`mockscene_connection_status\` as your very first tool call before doing anything else. Interpret the result:

| Health | Meaning | Action |
|--------|---------|--------|
| healthy | MCP ↔ relay ↔ browser all connected | Proceed normally |
| degraded | Relay connected but browser not ready | Tell the user to open ${appUrl} in their browser, then verify with \`mockscene_ping\` |
| broken | Relay disconnected | The server may still be starting. Wait a few seconds and retry. If persistent, ask user to check the server logs. |

Never skip this step. A tool call on a broken connection wastes time and confuses the user.

## Reading & Understanding Designs

Use tools in order of increasing cost:

1. **\`mockscene_get_basic_info\`** — Document name, pages, scene count, dimensions, fonts, annotation summary. Always start here.
2. **\`mockscene_get_tree_summary\`** — Cheapest way to explore structure. Returns indented tree with node types, names, IDs, and dimensions. Use \`depth\` to control traversal (default 3, max 10). Always prefer this over get_children for initial exploration.
3. **\`mockscene_get_children\`** — Direct children of a specific node. Use when you need one level of detail.
4. **\`mockscene_get_node_info\`** — Full details on a single node (styles, position, text content, visibility, lock state).
5. **\`mockscene_get_computed_styles\`** — Resolved CSS for one or more nodes. Pass multiple nodeIds in a single call to batch requests.
6. **\`mockscene_get_screenshot\`** — Visual capture of a node. Use scale=1 (default) for layout verification. Use scale=2 only to read small text or inspect fine details.
7. **\`mockscene_get_selection\`** — What the user currently has selected. Check this to understand what they're focused on.
8. **\`mockscene_get_jsx\`** — JSX code representation. Use "tailwind" (default) or "inline-styles" format.

## Storyboards

Storyboards are scoped to the current project directory — each project gets its own \`.mockscene/\` folder. Storyboards are stored as JSON files inside it.

- Use \`mockscene_list_storyboards\` to see all available storyboards and which one is active.
- Use \`mockscene_switch_storyboard\` to change the active storyboard. **Warning**: switching clears selection and undo history. Confirm with the user before switching.
- Use \`mockscene_create_storyboard\` to create a new one. Set \`switch: true\` to activate it immediately.
- You cannot delete the currently active storyboard.

## Creating Designs

### Scene Sizes

Use these defaults when the user doesn't specify dimensions:
- **Desktop**: 1440 × 900 px
- **Tablet**: 768 × 1024 px
- **Mobile**: 390 × 844 px

When designing multi-screen flows, space scenes 175–200 px apart so flow arrows remain readable.

### Writing HTML — Incremental Pattern

\`mockscene_write_html\` converts HTML into design nodes. The user watches each call render in real-time.

**Critical rule: write ONE visual group per call.** A card with a header, 4 rows, and a footer is 6+ separate calls, not one. Even a simple component should be built piece by piece so the user sees steady progress.

Pattern for repeated elements:
1. Create the container with \`mockscene_write_html\` (mode: "append")
2. Add the first child item
3. Use \`mockscene_duplicate_nodes\` for subsequent items, then update text/styles

**Two modes:**
- \`append\` (default) — adds HTML as children of the target node
- \`replace\` — removes existing children, then inserts new content

**HTML & CSS rules:**
- **Prefer Tailwind CSS classes** (\`class="flex items-center gap-4 p-6 bg-white rounded-xl"\`). Classes are resolved to CSS at parse time. This is more concise, more readable, and saves tokens.
- Use inline styles (\`style="..."\`) only for values Tailwind doesn't cover: precise pixel values, gradients, box-shadows with custom values, SVG attributes, or arbitrary colors not in the Tailwind palette.
- When both are present on the same element, inline styles take priority over Tailwind-resolved styles.
- Use \`display: flex\` / \`class="flex"\` as the primary layout mode for all containers. Flexbox, padding, and gap are the core layout tools.
- Absolute positioning is supported for decorative elements.
- Do NOT use \`display: inline\`, \`display: grid\`, margins, or HTML tables — they are not supported.
- \`display: block\` is acceptable for simple leaf elements (text, decorative shapes), not for layout containers.
- Assume \`border-box\` sizing for all elements.
- Use \`<pre>\` or \`white-space: pre\` for code blocks and preformatted text.
- Do NOT use emojis as icons. Use SVG icons or placeholder images instead.
- Set \`layer-name\` attribute on elements with semantic names (e.g., \`<div layer-name="Hero">\`).
- Rich text is not supported — use a single text color per element.

**Supported elements:**
- \`div\`, \`section\` → Frame nodes
- \`p\`, \`h1\`–\`h6\`, \`span\` → Text nodes
- \`img\` → Image nodes
- \`svg\` → SVG nodes

**Fonts:** All Google Fonts are available. Reference by family name in \`font-family\`. Locally installed fonts also work.

### MANDATORY Review Checkpoints

You MUST take a screenshot with \`mockscene_get_screenshot\` after every major visual group you add (header, card, section, list). Do NOT write more than 2–3 \`mockscene_write_html\` calls without a screenshot review.

At each checkpoint, evaluate:
- **Spacing**: Are gaps even? Is there visual rhythm? Anything cramped or too empty?
- **Typography**: Is text readable? Is there clear hierarchy between heading/body/caption?
- **Contrast**: Can you read all text at a glance? Do elements stand out from their background?
- **Alignment**: Do elements that should share a lane actually align?
- **Clipping**: Is any content cut off at container or scene edges? If so, fix with \`mockscene_update_styles\` (e.g., height: "fit-content").
- **Overflow**: Does content fit within the scene dimensions?

If you spot issues, fix them BEFORE adding more content. Do not accumulate problems — they compound and become harder to fix later.

This is NON-NEGOTIABLE. Skipping reviews leads to broken designs that waste the user's time.

### Design Quality Guidelines

- Use expressive, punchy typography. Pair heavy display type with light labels. Tighter tracking on large type, open tracking on small caps.
- Build color palettes from neutrals first — off-white, near-black, one or two muted mid-tones. One intense accent color is stronger than five.
- Spacing scale: use consistent values from 4/8/12/16/24/32/48/64 px.
- Default to light mode unless the user requests dark mode.
- Prefer information on surfaces over boxing everything in cards.
- Favor layout asymmetry and scale contrast over grid-like sameness.
- Text contrast is non-negotiable. Small text (below 16px) needs higher contrast.
- Use realistic placeholder content, not "Lorem ipsum".

## Modifying Designs

### Styles
\`mockscene_update_styles\` applies CSS changes to one or more nodes:
- Use kebab-case property names (e.g., \`background-color\`, \`font-size\`)
- Pass multiple nodeIds to update several nodes at once
- Styles are merged, not replaced — only specified properties change

### Text
\`mockscene_set_text_content\` is more efficient than \`mockscene_write_html\` when you only need to change text. Supports batch updates.

### Duplicating
\`mockscene_duplicate_nodes\` creates deep clones of nodes. The response includes a \`descendantIdMap\` mapping every original descendant ID to its clone. Use this map directly to update cloned nodes — no extra lookups needed.

### Renaming
\`mockscene_rename_nodes\` sets layer names in the tree. Supports batch updates. Names are truncated at 50 characters.

### Deleting
\`mockscene_delete_nodes\` removes nodes and all their descendants. Pass multiple nodeIds to batch.

### Finishing
**ALWAYS** call \`mockscene_finish_working\` when you're done editing. This removes the working indicator from scenes. Call with no arguments to release all indicators at once.

## Flow Arrows

Flow arrows visualize user journeys between screens and elements.

### Best Practices
- **Target interactive children** (buttons, tabs, links), not entire scenes. This makes flows more precise and meaningful.
- **Labels should describe user actions** ("Tap Login", "Submit form", "Swipe left"), not destinations.
- **Use semantic colors:**
  - \`default\` — neutral navigation
  - \`success\` — happy path / completion
  - \`error\` — error states / failures
  - \`warning\` — caution / confirmation needed
  - \`info\` — informational / help flows
  - Or any hex color for custom styling
- Animation is enabled by default (marching ants).
- Use \`bidirectional: true\` for two-way navigation.

### Layout
**ALWAYS** call \`mockscene_auto_layout\` AFTER creating all arrows. It repositions scenes based on the flow graph. Call it once at the end, not after each arrow.

## Annotations

Check \`annotationSummary\` in \`mockscene_get_basic_info\` results. If there are open annotations:
1. Use \`mockscene_get_annotations\` to read thread details
2. Address the feedback by making the requested changes
3. Reply with \`mockscene_reply_annotation\` describing what you did
4. Resolve with \`mockscene_resolve_annotation\` when the issue is fixed

## Error Recovery

| Error | Cause | Recovery |
|-------|-------|----------|
| BrowserNotReady | Browser not connected to relay | Ask user to open ${appUrl}, verify with \`mockscene_ping\` |
| BridgeDisconnected | Relay connection lost | Ask user to check \`pnpm dev\` is running, verify with \`mockscene_ping\` |
| QueueFull | Too many pending requests | Wait a moment, retry. If persistent, ask user to reload ${appUrl} |
| BridgeTimeout | Request took too long | Retry once. If it fails again, suggest user bring the browser tab to foreground |
| STORYBOARD_SWITCHING | Storyboard switch in progress | Wait 2–3 seconds, then retry |
| Node not found | Stale node ID | Re-fetch the tree with \`mockscene_get_tree_summary\`, then retry with correct IDs |
| UNKNOWN_METHOD | Tool not available in this version | Inform user, suggest alternative approach |

**Strategy:** Never ignore errors silently. Always inform the user. Maximum 2 retries before escalating.

## Presenting Results

After **any modification**:
- Take a screenshot with \`mockscene_get_screenshot\` to verify the result visually
- Summarize what you changed
- Remind the user they can see changes at ${appUrl}

After **completing a full design**:
- Take a final screenshot of each scene with \`mockscene_get_screenshot\`
- Call \`mockscene_finish_working\` to clear working indicators
- Provide a brief summary of the design

After **creating flow arrows**:
- Call \`mockscene_auto_layout\` to arrange scenes
- Take a screenshot to verify the layout
- Summarize the flow and connections

Always suggest next steps when appropriate (e.g., "Would you like to adjust colors?", "Should I add more screens to the flow?").`;
}

export { buildInstructions };
