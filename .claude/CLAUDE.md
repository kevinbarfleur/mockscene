# Mockscene — Alternative gratuite à Paper

## Identité

**Mockscene** est un outil de design professionnel open-source et gratuit, alternative à Paper.
C'est une web app qui se lance sur un serveur local avec un serveur MCP associé, permettant à Claude Code (ou tout client MCP) de lire, créer et modifier des designs via des outils standardisés.

> "Design freely. Pay nothing."

## Contexte & Motivation

Paper est un outil de design professionnel avec un MCP qui permet à l'IA de :
- Lire la hiérarchie de nodes d'un design (scenes, frames, éléments)
- Capturer des screenshots de nodes
- Écrire du HTML converti en nodes design
- Modifier les styles CSS, le texte, dupliquer/supprimer des nodes
- Exporter en JSX (Tailwind ou inline styles)

Mockscene réplique cette expérience **gratuitement** via une web app avec son propre serveur MCP.

## Stack Technique

| Couche | Technologie | Justification |
|--------|-------------|---------------|
| Framework | React 19 + TypeScript | Écosystème riche, familiarité |
| Build | Vite | Rapide, moderne, HMR |
| State | Zustand + Immer | Léger, flat map + mutations immutables |
| Design System | coss.com/ui (Base UI + Tailwind) | Copy-paste, accessible, light/dark |
| Styling | Tailwind CSS 4 | Requis par coss ui |
| Canvas | DOM-based rendering | HTML/CSS → nodes, comme Paper/tldraw |
| Spatial Index | rbush (R-tree) | Viewport culling O(log n) |
| Undo/Redo | Command Pattern | Mémoire efficace, MCP operations |
| Serveur | Node.js + Express | Serveur web + API |
| MCP | @modelcontextprotocol/sdk | SDK officiel MCP |
| Tests | Vitest + Playwright | Unit + E2E |
| Linting | ESLint + Prettier | Qualité de code |
| Monorepo | pnpm workspaces | Séparer app et mcp-server |

## Architecture Cible

```
mockscene/
├── packages/
│   ├── app/                    # Web app React
│   │   ├── src/
│   │   │   ├── components/     # Composants UI
│   │   │   │   ├── canvas/     # Canvas central (viewport, zoom, pan)
│   │   │   │   ├── sidebar/    # Sidebars gauche (tree) et droite (properties)
│   │   │   │   ├── toolbar/    # Toolbar supérieure
│   │   │   │   └── shared/     # Composants partagés
│   │   │   ├── stores/         # Zustand stores
│   │   │   │   ├── document.ts # Document state (nodes, scenes)
│   │   │   │   ├── selection.ts # Sélection courante
│   │   │   │   ├── viewport.ts # Zoom, pan, scroll
│   │   │   │   └── history.ts  # Undo/redo
│   │   │   ├── engine/         # Moteur de rendu
│   │   │   │   ├── nodes/      # Types de nodes (Frame, Text, Image, SVG)
│   │   │   │   ├── renderer.ts # DOM renderer
│   │   │   │   ├── parser.ts   # HTML → Node tree
│   │   │   │   └── styles.ts   # CSS computation
│   │   │   ├── hooks/          # Custom React hooks
│   │   │   ├── utils/          # Utilitaires
│   │   │   └── types/          # Types TypeScript partagés
│   │   └── index.html
│   └── mcp-server/             # Serveur MCP
│       ├── src/
│       │   ├── tools/          # Implémentation des 19 outils MCP
│       │   ├── server.ts       # Point d'entrée MCP
│       │   └── bridge.ts       # Communication web app ↔ MCP
│       └── package.json
├── .claude/                    # Configuration Claude Code
├── package.json                # Root package
└── turbo.json                  # Config Turborepo
```

## Principes NON-NÉGOCIABLES

1. **Gratuit & Open-Source** — Pas de paywall, pas de freemium, MIT License
2. **Parité MCP avec Paper** — Les 19 outils Paper doivent avoir un équivalent fonctionnel
3. **Offline-First** — Fonctionne entièrement en local, aucun service cloud requis
4. **Performance** — Le canvas doit rester fluide avec 500+ nodes
5. **Standards Web** — HTML/CSS comme format natif, pas de format propriétaire
6. **TypeScript Strict** — `strict: true`, zéro `any`, zéro `@ts-ignore`
7. **Incrémental** — Le MCP écrit du HTML en petits morceaux, comme Paper

## Design System — coss.com/ui

L'UI de l'application (sidebars, toolbar, panneaux, dialogues) utilise **coss ui** :
- Basé sur **Base UI** (MUI team) — primitives accessibles non-stylisées
- Stylisé avec **Tailwind CSS v4** — `@theme inline`, CSS variables
- Pattern **copy-paste** — composants copiés dans `src/components/ui/`
- **Light/dark mode** via class-based toggling (`next-themes` ou équivalent Vite)
- Utilitaire `cn()` = `twMerge(clsx(...))` pour composition de classes
- Variants via `cva` (class-variance-authority)
- Pattern `render` prop (Base UI) au lieu de `asChild` (Radix)
- 51 composants disponibles (Button, Dialog, Select, Sidebar, Tabs, Tooltip, etc.)

### Tokens CSS (variables)

```
--background, --foreground, --primary, --primary-foreground
--secondary, --muted, --accent, --destructive, --border, --input, --ring
--info, --success, --warning (+ foreground variants)
--sidebar, --card, --popover (+ foreground variants)
```

### Règles d'usage

- **TOUJOURS** importer depuis `@/components/ui/<nom>`
- **TOUJOURS** utiliser les tokens CSS, jamais de couleurs hardcodées
- **TOUJOURS** utiliser `cn()` pour merger les classes
- **JAMAIS** modifier les composants ui/ directement — créer un wrapper si besoin
- **JAMAIS** utiliser de composants tiers (Radix, shadcn, MUI) en plus de coss ui

## Fonctionnalités BLOQUÉES

- Backend cloud / auth / base de données distante
- Collaboration temps réel (v1 = single user)
- Formats propriétaires (tout est HTML/CSS/JSON)
- Canvas 2D / WebGL pour le rendu — DOM only (comme tldraw)
- Electron / desktop wrapper (web app pure)
- Composants UI tiers en dehors de coss ui

## Mapping MCP Paper → Mockscene

| Paper Tool | Mockscene Equivalent | Priorité |
|------------|----------------|----------|
| `get_basic_info` | `mockscene_get_basic_info` | P0 |
| `get_selection` | `mockscene_get_selection` | P0 |
| `get_tree_summary` | `mockscene_get_tree_summary` | P0 |
| `get_children` | `mockscene_get_children` | P0 |
| `get_node_info` | `mockscene_get_node_info` | P0 |
| `get_screenshot` | `mockscene_get_screenshot` | P1 |
| `get_jsx` | `mockscene_get_jsx` | P1 |
| `get_computed_styles` | `mockscene_get_computed_styles` | P0 |
| `get_fill_image` | `mockscene_get_fill_image` | P2 |
| `get_font_family_info` | `mockscene_get_font_family_info` | P2 |
| `get_guide` | `mockscene_get_guide` | P2 |
| `create_scene` | `mockscene_create_scene` | P0 |
| `write_html` | `mockscene_write_html` | P0 |
| `update_styles` | `mockscene_update_styles` | P0 |
| `set_text_content` | `mockscene_set_text_content` | P0 |
| `duplicate_nodes` | `mockscene_duplicate_nodes` | P1 |
| `delete_nodes` | `mockscene_delete_nodes` | P0 |
| `rename_nodes` | `mockscene_rename_nodes` | P1 |
| `finish_working_on_nodes` | `mockscene_finish_working` | P1 |

## Modèle de Données

```typescript
interface MocksceneDocument {
  id: string;
  name: string;
  pages: MockscenePage[];
  fonts: string[];
}

interface MockscenePage {
  id: string;
  name: string;
  nodes: Map<string, MocksceneNode>;
  rootIds: string[]; // IDs des scenes
}

interface MocksceneNode {
  id: string;
  type: 'scene' | 'frame' | 'text' | 'image' | 'svg';
  name: string;
  parentId: string | null;
  childrenIds: string[];
  styles: Record<string, string | number>;
  visible: boolean;
  locked: boolean;
  // Text nodes
  textContent?: string;
  // Image nodes
  imageSrc?: string;
  // Position absolue sur le canvas
  x: number;
  y: number;
  width: number;
  height: number;
}
```

## Communication Web App ↔ MCP

```
Claude Code ←→ MCP Server (stdio/SSE) ←→ WebSocket ←→ Web App (React)
```

Le serveur MCP communique avec la web app via WebSocket.
Chaque outil MCP envoie une commande WS et attend la réponse de la web app.

## Quality Gate

Avant tout push :
```bash
pnpm typecheck    # tsc --noEmit sur tous les packages
pnpm test         # vitest run
pnpm lint         # eslint
```

## Gestion des Tâches — OBLIGATOIRE

**Pour TOUTE tâche, petite ou grande, TOUJOURS créer une to-do list structurée** via l'outil `TodoWrite` dès le début de la tâche.

### Pourquoi c'est obligatoire

Lors des `/compact` et des nettoyages de contexte, le fil de pensée et les décisions prises sont perdus. La to-do list sert de **source de vérité persistante** qui permet de :
- Reprendre une tâche interrompue sans perdre le fil
- Garder une trace du "pourquoi" et du "comment" de chaque étape
- Éviter de refaire du travail déjà accompli ou d'oublier des étapes critiques
- Maintenir une vision globale de la progression même après un compact

### Règles de la to-do list

1. **Créer la liste AVANT de coder** — Analyser la tâche, décomposer en étapes, puis commencer
2. **Chaque tâche doit être détaillée et contextualisée** :
   - **Quoi** : Description précise de ce qui doit être fait
   - **Pourquoi** : La raison derrière cette étape (quel problème elle résout, quel objectif elle sert)
   - **Comment** : L'approche technique choisie et les fichiers/modules concernés
   - **Dépendances** : Ce qui doit être fait avant ou après
3. **Mettre à jour le statut en temps réel** — Marquer `in_progress` quand on commence, `completed` quand c'est fini
4. **Granularité adaptée** — Même une tâche "simple" de 2-3 étapes mérite sa to-do list pour garder le contexte
5. **Ne JAMAIS terminer son tour avec des tâches `in_progress` ou `pending`** — Tout doit être complété ou explicitement reporté

### Exemple de bonne to-do list

```
1. [in_progress] Ajouter le store Zustand pour le viewport
   → Pourquoi : Le canvas a besoin de gérer zoom/pan de manière centralisée
   → Comment : Créer packages/app/src/stores/viewport.ts avec Zustand + Immer
   → Dépendances : Le store document.ts doit exister (✓ fait)

2. [pending] Connecter le viewport au composant Canvas
   → Pourquoi : Le renderer doit appliquer la transformation CSS selon le zoom/pan
   → Comment : Hook useViewport() dans Canvas.tsx, transform CSS sur le conteneur
   → Fichiers : Canvas.tsx, useViewport.ts

3. [pending] Ajouter les event handlers souris pour pan/zoom
   → Pourquoi : L'utilisateur doit pouvoir naviguer dans le canvas
   → Comment : wheel → zoom, middle-click drag → pan, dans Canvas.tsx
```

## Conventions

- **Commits** : `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`
- **Branches** : `main`, `dev`, `feat/*`, `fix/*`
- **Fichiers** : PascalCase composants, camelCase hooks/utils, kebab-case fichiers config
- **Langue** : Code et commentaires en anglais, docs en français

## Références

- [Rules](.claude/rules/) — Règles détaillées par domaine
- [Agents](.claude/agents/) — Agents spécialisés
- [Commands](.claude/commands/) — Commandes de workflow
- [Skills](.claude/skills/) — Modules de connaissances
