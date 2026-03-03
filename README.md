# Mockscene

**Design freely. Pay nothing.**

Mockscene is a free, open-source, local-first design tool with a built-in MCP server. It lets AI assistants (Claude Code, or any MCP client) create, read, and modify designs through standardized tools — no cloud, no paywall.

Think of it as an open-source alternative to [Paper](https://paper.design) that runs entirely on your machine.

## Features

- **36 MCP tools** — Full parity (and beyond) with Paper's 19 tools
- **DOM-based canvas** — HTML/CSS rendered as design nodes, infinite zoom/pan
- **HTML parser** — Write HTML (inline styles or Tailwind classes) → design nodes
- **Flow arrows** — Connect scenes with animated arrows to visualize user flows
- **Flow view** — Toggle between canvas and a dagre-layouted node graph
- **Multi-storyboard** — Multiple `.mockscene/*.json` files per project
- **Annotations** — Threaded comments on any node, manageable via MCP
- **JSX export** — Export any subtree as Tailwind or inline-style JSX
- **Screenshots** — Capture any node as a base64 PNG via MCP
- **Dark mode** — Light / dark / system, persisted in localStorage
- **Offline-first** — Zero network calls, everything stays local

## Quick Start

### Prerequisites

- **Node.js** >= 18
- **pnpm** >= 9

### Development

```bash
# Clone and install
git clone https://github.com/kevinbarfleur/mockscene.git
cd mockscene
pnpm install

# Start the dev server (web app + WebSocket relay)
pnpm dev
# Open http://localhost:5173
```

### With Claude Code (MCP)

Add to your `.mcp.json`:

```json
{
  "mcpServers": {
    "mockscene": {
      "command": "node",
      "args": ["packages/mcp-server/dist/index.js"],
      "env": {
        "MOCKSCENE_WS_URL": "ws://localhost:5173/__mockscene_ws__"
      }
    }
  }
}
```

Then use any `mockscene_*` tool from Claude Code.

### CLI (production)

```bash
pnpm build:cli
npx mockscene-design
# Serves the app + MCP server on port 5100
```

## Architecture

```
mockscene/
├── packages/
│   ├── app/            # React 19 web app (Vite)
│   ├── mcp-server/     # MCP server (SDK + WebSocket bridge)
│   └── cli/            # Unified server (HTTP + WS + MCP stdio)
├── .mockscene/         # Storyboard JSON files (auto-created)
└── .mcp.json           # MCP config for Claude Code
```

**Data flow:**

```
Claude Code ←→ MCP Server (stdio) ←→ WebSocket ←→ Web App (React/Zustand)
```

## MCP Tools (36)

### Read (8)

| Tool | Description |
|------|-------------|
| `mockscene_get_basic_info` | Document name, pages, scene count, fonts, annotations |
| `mockscene_get_selection` | Currently selected node IDs |
| `mockscene_get_tree_summary` | Hierarchical tree with types, names, dimensions |
| `mockscene_get_children` | Direct children of a node |
| `mockscene_get_node_info` | Full node details (styles, position, text) |
| `mockscene_get_computed_styles` | Resolved CSS for one or more nodes (batch) |
| `mockscene_get_screenshot` | PNG screenshot of a node (base64) |
| `mockscene_get_jsx` | JSX export (Tailwind or inline styles) |

### Write (7)

| Tool | Description |
|------|-------------|
| `mockscene_create_scene` | Create a new scene at position/size |
| `mockscene_write_html` | Parse HTML into design nodes (append/replace) |
| `mockscene_update_styles` | Update CSS styles on nodes (batch) |
| `mockscene_set_text_content` | Update text content (batch) |
| `mockscene_delete_nodes` | Delete nodes and descendants |
| `mockscene_duplicate_nodes` | Deep clone with descendant ID map |
| `mockscene_rename_nodes` | Rename layers (batch) |

### Flow Arrows (5)

| Tool | Description |
|------|-------------|
| `mockscene_create_arrow` | Create a flow arrow between nodes |
| `mockscene_update_arrow` | Update arrow properties |
| `mockscene_delete_arrow` | Delete arrows |
| `mockscene_get_arrows` | List arrows (optionally filtered by node) |
| `mockscene_auto_layout` | Arrange scenes based on flow graph |

### Storyboards (5)

| Tool | Description |
|------|-------------|
| `mockscene_list_storyboards` | List all storyboards |
| `mockscene_switch_storyboard` | Switch active storyboard |
| `mockscene_create_storyboard` | Create a new storyboard |
| `mockscene_delete_storyboard` | Delete a storyboard |
| `mockscene_rename_storyboard` | Rename a storyboard |

### Annotations (3)

| Tool | Description |
|------|-------------|
| `mockscene_get_annotations` | Get annotation threads |
| `mockscene_reply_annotation` | Reply to a thread |
| `mockscene_resolve_annotation` | Mark thread as resolved |

### Diagnostics (2)

| Tool | Description |
|------|-------------|
| `mockscene_connection_status` | Health check (MCP ↔ relay ↔ browser) |
| `mockscene_ping` | Simple ping/pong |

### Utility (1)

| Tool | Description |
|------|-------------|
| `mockscene_finish_working` | Clear working indicators |

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 19 + TypeScript (strict) |
| Build | Vite 6 |
| State | Zustand 5 + Immer |
| Design System | coss.com/ui (Base UI + Tailwind 4) |
| Canvas | DOM-based rendering (CSS transforms) |
| Spatial Index | rbush (R-tree viewport culling) |
| Flow View | @xyflow/react + dagre |
| MCP | @modelcontextprotocol/sdk |
| Tests | Vitest + @testing-library/react |

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `MOCKSCENE_WS_URL` | `ws://localhost:5173/__mockscene_ws__` | WebSocket relay URL |
| `MOCKSCENE_PORT` | `5100` | CLI server port |
| `MOCKSCENE_DIR` | `.mockscene/` | Storyboard storage directory |

## Development

```bash
# Type checking
pnpm typecheck

# Run tests
pnpm test

# Lint
pnpm lint

# Format
pnpm format
```

### Quality Gate

All three must pass before committing:

```bash
pnpm typecheck && pnpm test && pnpm lint
```

### Project Structure (app)

```
packages/app/src/
├── components/
│   ├── canvas/     # Canvas viewport, node rendering, overlays
│   ├── flow/       # Flow view (React Flow graph)
│   ├── sidebar/    # Left (layers) and right (properties) panels
│   ├── app/        # Layout, toolbar, sidebars
│   └── ui/         # coss.com/ui components (do not modify)
├── stores/         # Zustand stores (document, selection, viewport, history, viewMode)
├── engine/         # HTML parser, style computation, flow graph, auto-layout
├── hooks/          # Custom React hooks
├── types/          # TypeScript interfaces
└── bridge/         # WebSocket bridge handlers
```

## License

[MIT](LICENSE)
