# Skill : Mockscene Architecture

## Stack complète

| Couche | Technologie | Version |
|--------|-------------|---------|
| React | react + react-dom | 19.x |
| TypeScript | typescript | 5.x |
| Build | vite | 6.x |
| State | zustand + immer | 5.x |
| Design System | coss.com/ui | latest |
| CSS | tailwindcss | 4.x |
| Spatial Index | rbush | 4.x |
| IDs | nanoid | 5.x |
| Icons | lucide-react | latest |
| Class Utils | clsx + tailwind-merge + cva | latest |
| MCP SDK | @modelcontextprotocol/sdk | latest |
| Validation | zod | 3.x |
| Tests | vitest + @testing-library/react + playwright | latest |
| Linting | eslint + prettier | latest |

## Structure du projet

```
mockscene/
├── packages/
│   ├── app/                         # Web app React
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── ui/              # coss ui (NE PAS MODIFIER)
│   │   │   │   ├── canvas/          # Canvas viewport + renderer
│   │   │   │   │   ├── Canvas.tsx           # Outer viewport
│   │   │   │   │   ├── CanvasLayer.tsx      # Inner transformed container
│   │   │   │   │   ├── NodeRenderer.tsx     # Dispatch par type de node
│   │   │   │   │   ├── SelectionOverlay.tsx # Sélection, handles, rubber band
│   │   │   │   │   └── nodes/              # Composants par type
│   │   │   │   │       ├── FrameNode.tsx
│   │   │   │   │       ├── TextNode.tsx
│   │   │   │   │       ├── ImageNode.tsx
│   │   │   │   │       └── SvgNode.tsx
│   │   │   │   ├── sidebar/         # Panels latéraux
│   │   │   │   │   ├── LayersPanel.tsx      # Arbre de nodes (virtualisé)
│   │   │   │   │   ├── PropertiesPanel.tsx  # Éditeur de propriétés
│   │   │   │   │   └── panels/             # Sous-panels properties
│   │   │   │   │       ├── DesignPanel.tsx   # x, y, w, h, rotation, opacity
│   │   │   │   │       ├── StylePanel.tsx    # bg, border, shadow, radius
│   │   │   │   │       ├── TextPanel.tsx     # font, size, weight, color
│   │   │   │   │       └── LayoutPanel.tsx   # flex, gap, padding, align
│   │   │   │   ├── toolbar/         # Barre d'outils supérieure
│   │   │   │   │   ├── Toolbar.tsx
│   │   │   │   │   └── ZoomControls.tsx
│   │   │   │   └── app/             # Composants applicatifs (wrappers)
│   │   │   ├── stores/              # Zustand stores
│   │   │   │   ├── document.ts      # Nodes flat map, CRUD
│   │   │   │   ├── selection.ts     # Sélection courante
│   │   │   │   ├── viewport.ts      # Camera (zoom, pan)
│   │   │   │   └── history.ts       # Undo/redo (Command stack)
│   │   │   ├── engine/              # Moteur de rendu
│   │   │   │   ├── parser.ts        # HTML → MocksceneNode[]
│   │   │   │   ├── renderer.ts      # MocksceneNode → DOM
│   │   │   │   ├── styles.ts        # Computation de styles CSS
│   │   │   │   ├── spatial.ts       # rbush wrapper
│   │   │   │   └── commands/        # Command pattern
│   │   │   │       ├── Command.ts           # Interface
│   │   │   │       ├── MoveCommand.ts
│   │   │   │       ├── ResizeCommand.ts
│   │   │   │       ├── StyleCommand.ts
│   │   │   │       ├── DeleteCommand.ts
│   │   │   │       └── AddCommand.ts
│   │   │   ├── hooks/               # Custom hooks
│   │   │   │   ├── useCamera.ts     # Zoom/pan logic
│   │   │   │   ├── useSelection.ts  # Click/shift/rubber band
│   │   │   │   ├── useKeyboard.ts   # Keyboard shortcuts
│   │   │   │   ├── useSpatialIndex.ts
│   │   │   │   └── useWebSocket.ts  # Connexion MCP bridge
│   │   │   ├── lib/                 # Utilitaires
│   │   │   │   ├── utils.ts         # cn() utility
│   │   │   │   ├── coordinates.ts   # screenToCanvas, canvasToScreen
│   │   │   │   ├── geometry.ts      # Rect intersection, bounds
│   │   │   │   └── ids.ts           # nanoid wrappers
│   │   │   └── types/               # Types partagés
│   │   │       ├── nodes.ts         # MocksceneNode, MocksceneDocument, etc.
│   │   │       └── commands.ts      # Command interface
│   │   ├── index.html
│   │   ├── vite.config.ts
│   │   ├── tailwind.config.ts
│   │   ├── tsconfig.json
│   │   └── package.json
│   └── mcp-server/                  # Serveur MCP
│       ├── src/
│       │   ├── server.ts            # Point d'entrée MCP (stdio)
│       │   ├── bridge.ts            # WebSocket client → web app
│       │   └── tools/               # 19 outils
│       │       ├── index.ts         # Registry
│       │       ├── getBasicInfo.ts
│       │       ├── getSelection.ts
│       │       ├── getTreeSummary.ts
│       │       ├── getChildren.ts
│       │       ├── getNodeInfo.ts
│       │       ├── getScreenshot.ts
│       │       ├── getJsx.ts
│       │       ├── getComputedStyles.ts
│       │       ├── getFillImage.ts
│       │       ├── getFontFamilyInfo.ts
│       │       ├── getGuide.ts
│       │       ├── createArtboard.ts
│       │       ├── writeHtml.ts
│       │       ├── updateStyles.ts
│       │       ├── setTextContent.ts
│       │       ├── duplicateNodes.ts
│       │       ├── deleteNodes.ts
│       │       ├── renameNodes.ts
│       │       └── finishWorking.ts
│       ├── tsconfig.json
│       └── package.json
├── .claude/                         # Configuration Claude Code
├── package.json                     # Root (pnpm workspace)
├── pnpm-workspace.yaml
└── .gitignore
```

## Invariants architecturaux

1. **Flat map** pour les nodes : `Record<string, MocksceneNode>` — O(1) access
2. **Zustand + Immer** pour les mutations — pas de spread imbriqué
3. **CSS transforms** pour le positionnement — jamais `top`/`left` dynamique
4. **DOM-based rendering** — pas de Canvas 2D, pas de WebGL
5. **MCP server = proxy** — zéro logique métier, zéro state
6. **coss ui exclusif** pour l'UI applicative
7. **WebSocket** pour la communication MCP server ↔ web app
