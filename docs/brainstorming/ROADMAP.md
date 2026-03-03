# Mockscene — Roadmap V1

## Pourquoi Mockscene ?

Paper est un outil de design professionnel avec un serveur MCP qui permet a Claude de lire, creer et modifier des designs via des outils standardises. C'est puissant, mais c'est payant.

**Mockscene est l'alternative gratuite et open-source.**

L'idee : un outil de design qui tourne 100% en local, avec son propre serveur MCP. Un dev lance `mockscene`, ouvre son navigateur, et Claude Code peut creer des maquettes, modifier des layouts, exporter du JSX — exactement comme avec Paper, mais sans payer.

Ce n'est pas un clone de Figma. C'est un outil **MCP-first, dev-oriented** : l'IA est le designer principal, l'interface humaine est la pour visualiser, ajuster et valider.

---

## Philosophie V1 : 50% du travail, 80% du resultat

On ne cherche pas la parite complete avec Figma. On cherche un outil **fonctionnel et utilisable** qui couvre le workflow principal :

```
Claude Code → MCP → cree/modifie des nodes → le dev voit le resultat → ajuste → exporte
```

### Raccourcis deliberes

| Aspect           | Figma/Paper                                                             | Mockscene V1                                                                  |
| ---------------- | ----------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Properties panel | Inputs visuels pour chaque propriete (color picker, sliders, dropdowns) | **Editeur CSS/Tailwind brut** — un textarea avec les classes ou styles inline |
| Composants       | Systeme de composants avec variants, instances, overrides               | Pas de composants — chaque node est independant                               |
| Collaboration    | Temps reel, curseurs multiples, commentaires                            | Single-user, offline                                                          |
| Prototyping      | Transitions, interactions, flows                                        | Pas de prototyping                                                            |
| Auto-layout      | Systeme complet avec contraintes                                        | Flexbox/Grid natif via CSS (le navigateur fait le travail)                    |
| Exports          | PNG, SVG, PDF, multi-format                                             | JSX (Tailwind) uniquement — c'est ce que les devs veulent                     |
| Fonts            | Gestion complete des polices                                            | System fonts + Google Fonts basiques                                          |
| Images           | Upload, crop, filters                                                   | URL externe ou base64, pas de manipulation                                    |

---

## Milestones

### M0 — Scaffolding + App Shell ✅

> Monorepo fonctionnel, dev server, layout de base, quality gate.

- [x] Monorepo pnpm (app + mcp-server)
- [x] Vite + React 19 + TypeScript strict
- [x] Tailwind CSS 4 + coss.com/ui setup
- [x] Zustand stores (document, selection, viewport, history)
- [x] Layout shell (toolbar + sidebars + canvas placeholder)
- [x] MCP server skeleton + WebSocket bridge
- [x] Quality gate (typecheck + test + lint)

---

### M1 — Canvas interactif ✅

> L'utilisateur peut naviguer dans un espace infini et voir des nodes.

**Canvas engine :**

- [x] Zoom (wheel + pinch) centre sur le curseur
- [x] Pan (middle-click drag ou space+drag)
- [x] Camera state → CSS transform sur canvas-layer
- [x] Viewport culling (rbush R-tree + visibility:hidden)

**Node rendering :**

- [x] Renderer DOM : MocksceneNode → element HTML positionne
- [x] Support des 5 types : scene, frame, text, image, svg
- [x] Styles appliques (background, border, border-radius, opacity, etc.)
- [x] Nesting : les enfants sont positionnes relativement au parent

**Selection :**

- [x] Click pour selectionner un node
- [x] Shift+click pour toggle
- [x] Escape pour deselectionner
- [x] Overlay de selection (bordure bleue)
- ~~Rubber band (rectangle de selection)~~ — retire, viewer-only by design

---

### M2 — Manipulation directe ⏭️ SKIP

> Deliberement supprime. Mockscene est un **viewer MCP** — toute modification passe par le MCP, pas par manipulation directe.

- ~~Drag pour deplacer les nodes selectionnes~~ — viewer-only
- ~~Handles de resize~~ — viewer-only
- ~~Snap to grid~~ — viewer-only
- [x] Undo/redo fonctionnel (Command pattern) — via MCP operations
- [x] Raccourcis clavier : Ctrl+Z, Ctrl+Shift+Z, Escape
- ~~Multi-selection drag~~ — viewer-only

---

### M3 — Sidebar gauche (Layer tree) 🟡 ~80%

> L'utilisateur voit la hierarchie des nodes et peut la manipuler.

- [x] Arbre de layers avec indentation (DFS flatten)
- [x] Nom du node + icone par type
- [x] Click pour selectionner (synchro avec canvas)
- [x] Expand/collapse des parents
- [x] Auto-expand des ancetres a la selection
- [x] Toggle visibilite (oeil) — hover reveal
- [x] Toggle lock (cadenas) — hover reveal
- [x] Badges d'annotations (compteur threads ouverts)
- [ ] Virtualisation pour 500+ nodes (@tanstack/virtual)

---

### M4 — Sidebar droite (Properties) ✅

> L'utilisateur peut voir et editer les styles d'un node selectionne.

- [x] Panel read-only avec categories (dimensions, styles, texte)
- [x] Affichage des proprietes du node selectionne
- [x] **Section "Info" editable** : nom du node (double-click), dimensions (x, y, w, h)
- [x] **Styles editables** : edition par propriete individuelle (click sur valeur, commit on blur, undo/redo)
- [x] **CSS editor** : section textarea CSS brut pour edition bulk (ajout/suppression/modification de styles en une fois, validation avant commit, undo/redo)
- [x] Preview : chaque modification met a jour le node en temps reel via le store Zustand
- [ ] Autocompletion basique des classes Tailwind (nice-to-have V2)

---

### M5 — HTML Parser + Write ✅

> Le coeur du MCP : convertir du HTML en nodes design.

- [x] Parser HTML → arbre MocksceneNode (div→frame, p/span→text, img→image, svg→svg)
- [x] Resolution des styles CSS inline → proprietes MocksceneNode
- [x] Insertion dans un parent (scene ou frame)
- [x] Mode "replace children" et "append"
- [x] Flow layout (flexbox via CSS natif)
- [x] Resolution des classes Tailwind (`class="..."`) — corrige, le parser supporte pleinement les classes

---

### M6 — MCP Bridge complet ✅

> La web app et le MCP server communiquent en temps reel.

- [x] WebSocket relay (Vite plugin en dev, integre au CLI en prod)
- [x] Handler de messages : route method → action store
- [x] Reponse avec les donnees demandees
- [x] Gestion d'erreurs explicites
- [x] Reconnexion automatique avec backoff exponentiel (200ms base, 10s max)
- [x] Heartbeat (relay ping + browser-level heartbeat/ack)
- [x] Buffer timeout (35s relay, 45s MCP, cascade de timeouts)
- [x] Request queue (20 requests max quand deconnecte, flush safe)
- [x] Readiness protocol (browser envoie 'ready' apres hydration)
- [x] Auto-launch (MCP detecte et lance l'app si absente)

---

### M7 — Outils MCP P0 ✅

> Les outils essentiels pour le workflow de base.

| Outil                           | Status                       |
| ------------------------------- | ---------------------------- |
| `mockscene_get_basic_info`      | ✅ + activeBoard, boardCount |
| `mockscene_get_selection`       | ✅                           |
| `mockscene_get_tree_summary`    | ✅                           |
| `mockscene_get_children`        | ✅                           |
| `mockscene_get_node_info`       | ✅                           |
| `mockscene_get_computed_styles` | ✅ batch support             |
| `mockscene_create_scene`        | ✅                           |
| `mockscene_write_html`          | ✅ insert-children + replace |
| `mockscene_update_styles`       | ✅ batch support             |
| `mockscene_set_text_content`    | ✅ batch support             |
| `mockscene_delete_nodes`        | ✅                           |

---

### M8 — Outils MCP P1 ✅

> Les outils enrichis pour un workflow confortable.

| Outil                       | Status                          |
| --------------------------- | ------------------------------- |
| `mockscene_get_screenshot`  | ✅ html2canvas                  |
| `mockscene_get_jsx`         | ✅ tailwind + inline-styles     |
| `mockscene_duplicate_nodes` | ✅ deep clone + descendantIdMap |
| `mockscene_rename_nodes`    | ✅ batch support                |
| `mockscene_finish_working`  | ✅ no-op                        |
| `mockscene_ping`            | ✅                              |

---

### M9 — Polish V1 🟡 ~80%

> Finitions pour une experience utilisable.

- ~~Toolbar fonctionnelle : outil Select, outil Frame, outil Text~~ — viewer-only, pas d'outils d'edition
- [x] Raccourcis clavier : Ctrl+0 (fit), Ctrl+1 (100%), Ctrl+=/- (zoom in/out), Space+drag (pan), Escape (deselect), Ctrl+Z/Shift+Z (undo/redo)
- ~~Double-click pour editer le texte inline~~ — viewer-only
- ~~Copy/paste de nodes (Ctrl+C/V)~~ — viewer-only
- [x] Zoom to fit (Ctrl+0) + zoom in/out (Ctrl+=/-)
- [x] Dark mode toggle (light/dark/system, localStorage persistence)
- [x] Save/load JSON (persistence automatique `.mockscene/` directory)
- [x] README avec instructions d'installation et usage
- [ ] Demo GIF/video

---

### M10 — Flow View (toggle canvas ↔ graphe de flow) ✅

> L'utilisateur peut basculer entre la vue canvas classique et une vue structuree du flow sous forme de node graph.

#### Motivation

Le canvas avec flow arrows montre les connexions entre scenes, mais a ses limites :

- Sur un storyboard complexe (10+ scenes), les fleches deviennent difficiles a suivre
- Pas de vue d'ensemble "logique" du parcours utilisateur
- Impossible de voir la structure du flow independamment du layout spatial des scenes

La Flow View offre une vue graphe auto-layoutee ou chaque scene est un node compact avec preview, et les connexions sont des edges lisibles. Au hover, un tooltip montre une preview plus grande de la frame.

#### Recherche

**Outils existants etudies :**

| Outil                    | Approche                                                            | Points cles                                                               |
| ------------------------ | ------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| **Overflow.io**          | Gold standard — bird's-eye + screen-by-screen toggle (Enter/Escape) | Connecteurs customisables, subflows, decision shapes, import Figma/Sketch |
| **Justinmind**           | Module User Flows **separe** du module Prototype                    | Le plus proche de notre vision : flow structuree distincte du canvas      |
| **Figma**                | Basique — Shift+E toggle visibility des prototype connections       | Plugins comblent le manque (FlowTrace dessine des courbes sur le canvas)  |
| **Penpot** (open-source) | Connections basiques entre boards, **pas de flow view**             | Opportunite de differenciation pour Mockscene                             |
| **Whimsical**            | Smart connectors + auto-layout, switchable views                    | Clavier-first, flowcharts rapides                                         |
| **FlowMapp**             | Specialise IA + user flows, liens logiques entre items              | Bonne reference pour la structuration                                     |

**Patterns de visualisation compares :**

| Pattern                 | Forces                        | Faiblesses                   | Verdict                                    |
| ----------------------- | ----------------------------- | ---------------------------- | ------------------------------------------ |
| Node Graph (DAG)        | Flexible, branching, standard | Peut devenir messy           | **✅ Retenu** — les flows sont des graphes |
| Liste d'etapes lineaire | Simple, scannable             | Pas de branching             | ❌ Trop limitatif                          |
| Swimlane                | Multi-acteur, responsabilites | Complexe, gourmand en espace | ❌ Over-engineered                         |
| Tree view               | Hierarchie claire             | Pas de boucles, single-root  | ❌ Trop rigide                             |

**Librairie retenue — React Flow (xyflow) :**

- MIT license, React 19 + Tailwind 4 compatible (recemment mis a jour)
- **NodeTooltip** built-in : affiche n'importe quel contenu React au hover (parfait pour les previews de scenes)
- **Custom nodes** : composants React classiques → on peut rendre des thumbnails dans les nodes
- Auto-layout via librairies tierces :
  - **dagre** (retenu P0) : rapide, config minimale, ideal pour DAG/tree
  - **elkjs** (P2) : plus configurable, sous-flows, routage d'edges
  - d3-hierarchy, d3-force : alternatives pour cas specifiques
- Actif, bien documente, grosse communaute

**Sources :**

- [Overflow.io](https://overflow.io/) | [Features](https://overflow.io/features/)
- [Justinmind User Flows](https://www.justinmind.com/features/user-flow-diagramming)
- [Figma Prototype Flows](https://help.figma.com/hc/en-us/articles/360039823894)
- [Penpot](https://penpot.app/) | [GitHub](https://github.com/penpot/penpot)
- [React Flow](https://reactflow.dev/) | [NodeTooltip](https://reactflow.dev/ui/components/node-tooltip) | [Dagre Example](https://reactflow.dev/examples/layout/dagre)
- [Wireflow](https://wireflow.co/) (open-source flow charts)
- [xyflow/awesome-node-based-uis](https://github.com/xyflow/awesome-node-based-uis)

#### Decision

**Node graph React Flow + dagre auto-layout**, toggle via radio button dans la toolbar.

Justification :

1. Les user flows sont des **graphes** (branching, merge, boucles) — une liste lineaire ne suffit pas
2. React Flow est mature, MIT, et compatible avec notre stack exacte (React 19, TW4)
3. dagre donne un layout propre par defaut pour les DAG, sans config complexe
4. Le NodeTooltip built-in couvre exactement le besoin de preview au hover
5. Penpot n'a pas cette feature → differenciation claire pour Mockscene

#### Plan d'implementation

**P0 — Vue Flow de base :**

- [x] Toggle UI : radio button / segmented control dans la toolbar (Canvas | Flow)
- [x] Composant `FlowView.tsx` avec React Flow, chaque scene = un node custom
- [x] Edges derives des `FlowArrow[]` existants (meme source de donnees que le canvas)
- [x] Auto-layout dagre (horizontal left-to-right par defaut)
- [x] Nom + dimensions de la scene dans chaque node
- [x] Dependance : `pnpm add @xyflow/react dagre @types/dagre`

**P1 — Previews & navigation :**

- [ ] Thumbnails de scenes dans les nodes Flow (capture DOM via `dom-to-image-more` ou `html-to-image`)
- [ ] NodeTooltip au hover : preview plus grande (300px) de la frame
- [ ] Click sur un node → retour a la vue Canvas, camera centree sur la scene
- [ ] Labels des arrows affiches sur les edges
- [ ] Outils MCP : `mockscene_get_flow` (retourne structure du flow), `mockscene_set_flow_view` (toggle la vue)

**P2 — Avance :**

- [ ] Sous-flows (grouper des scenes liees dans un cluster)
- [ ] Layout elkjs (plus configurable, routage d'edges ameliore)
- [ ] Export de la vue flow en image (PNG/SVG)
- [ ] Nodes conditionnels (decision shapes pour les branches if/else)
- [ ] Multiple named flows par storyboard (comme Figma : "onboarding", "checkout", etc.)

#### Outils MCP prevus

| Outil                     | Description                                                     | Priorite |
| ------------------------- | --------------------------------------------------------------- | -------- |
| `mockscene_get_flow`      | Retourne la structure du flow (scenes, connexions, entry point) | P1       |
| `mockscene_set_flow_view` | Toggle entre vue Canvas et vue Flow                             | P1       |

---

### M11 — Storyboard Versioning & A/B Comparison 📋

> L'utilisateur peut creer des versions de ses storyboards, iterer avec l'IA sans perdre le travail precedent, et comparer deux versions cote a cote.

#### Motivation

Le workflow actuel avec l'IA est destructif : quand Claude modifie un storyboard via MCP, l'etat precedent est perdu (sauf undo). Ca pose probleme quand :

- L'utilisateur veut essayer une direction differente mais garder la version actuelle
- L'IA propose une modification dont l'utilisateur n'est pas sur
- On veut comparer deux approches visuellement (A/B testing de designs)

Le versioning permet un workflow d'iteration non-destructif :

```
User decrit ce qu'il veut
  → AI cree Version A (via MCP write_html)
  → User review, donne du feedback
  → AI fork → Version B (modification)
  → User compare A vs B cote a cote
  → User choisit B (ou revient a A)
  → AI itere sur la version choisie → Version C
  → Repeat
```

#### Recherche

**Outils existants etudies :**

| Outil                    | Approche                                                         | Points cles                                                                                     |
| ------------------------ | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| **Figma**                | Version history lineaire + branching (Enterprise/Org only)       | Merge artboard-level (all-or-nothing), labels "Added/Edited/Removed", side-by-side comparison   |
| **Abstract**             | Git sous le capot, GUI designer-friendly                         | Commits explicites (pas auto-save), visual diffs side-by-side, branches + "Update from Main"    |
| **Kactus** (open-source) | Transforme Sketch en JSON par layer → diffable avec git standard | Insight cle : decomposer en fichiers individuels rend le diff significatif. Limite : bruit JSON |
| **Plant**                | Lineaire simple, pas de branching                                | Choix delibere : branching = trop de complexite pour les designers                              |
| **Penpot** (open-source) | SVG natif, version history, pas de branching                     | Format ouvert diffable, mais pas de comparaison visuelle                                        |

**Key insight de Kactus :** Mockscene stocke deja les nodes dans un flat map JSON-serializable → le format est **deja git-friendly**. Le defi est la UX de comparaison visuelle, pas le stockage.

**Key insight d'Abstract :** Les designers veulent "save a copy, iterate, maybe go back" — pas rebase/cherry-pick. Les conflits se resolvent au niveau visuel (artboard), pas au niveau propriete (JSON).

**Modes de comparaison visuelle etudies :**

GitHub a defini les 4 patterns standard de diff visuel, adoptes par la plupart des outils :

| Mode                 | Description                                         | Forces                              | Complexite     | Priorite |
| -------------------- | --------------------------------------------------- | ----------------------------------- | -------------- | -------- |
| **Overlay Toggle**   | Tab pour basculer entre A et B                      | Rapide, intuitif, differences "pop" | Basse          | **P0**   |
| **Side-by-Side**     | Deux viewports synchronises cote a cote             | Vue d'ensemble, layout diffs        | Basse-Moyenne  | **P0**   |
| **Swipe/Slider**     | Diviseur vertical draggable, A a gauche, B a droite | Pixel-level, changements subtils    | Moyenne        | P1       |
| **Onion Skin**       | Opacity slider, les deux layers superposes          | Shifts positionnels, alignement     | Moyenne        | P1       |
| **Difference Blend** | Highlight des pixels changes (blend mode)           | Trouver les micro-changements       | Haute (canvas) | P2       |

**Librairies open-source utiles :**

- `react-compare-slider` — compare deux **composants React** (pas juste des images) avec un slider draggable, zero deps
- `pixelmatch` — ~150 lignes, diff pixel-level pour calculer les differences visuelles
- `diffsite` — comparaison de sites avec onion/swipe/blend modes (reference UX)
- `image-diff-view` — implementation vanilla JS des modes GitHub (swipe, fade, difference)

**Sources :**

- [Figma Version History](https://help.figma.com/hc/en-us/articles/360038006754)
- [Figma Branching Guide](https://help.figma.com/hc/en-us/articles/360063144053)
- [Figma Branching Best Practices](https://www.figma.com/best-practices/branching-in-figma/)
- [Abstract — Design Version Control](https://www.abstract.com/design-version-control)
- [Kactus GitHub](https://github.com/kactus-io/kactus)
- [Abstract vs Kactus vs Plant](https://blog.prototypr.io/abstract-vs-kactus-vs-plant-a-guide-of-version-control-solutions-for-sketch-7da0a8ab5105)
- [GitHub Image View Modes](https://github.blog/news-insights/behold-image-view-modes/)
- [react-compare-slider](https://github.com/nerdyman/react-compare-slider)
- [diffsite](https://github.com/pianomister/diffsite)
- [pixelmatch](https://github.com/mapbox/pixelmatch)

#### Decision

**Full snapshot par version** (simple, auto-suffisant), **pas de merge en v1** (l'utilisateur choisit une version, l'IA regenere si besoin).

Comparaison : **overlay toggle (P0) + side-by-side (P0)**, swipe/onion skin en P1.

Granularite progressive : **storyboard entier en P0**, per-scene en P1/P2.

Justification :

1. Full snapshot est trivial a implementer et comparer — chaque version est independante
2. Le merge ajoute de la complexite pour peu de valeur dans un workflow AI (l'IA peut regenerer)
3. Overlay toggle est le mode le plus intuitif pour voir les differences instantanement
4. Side-by-side couvre le cas "je veux voir les deux en meme temps"
5. Storyboard-level d'abord car c'est le cas d'usage principal (iterer sur l'ensemble)

#### Data Model

```typescript
// Nouvelle interface — version d'un storyboard
interface StoryboardVersion {
  id: string; // UUID unique
  storyboardId: string; // Lien vers le storyboard parent
  name: string; // "v1", "Dark Theme", "AI Iteration #3"
  parentVersionId: string | null; // Lignee (forkee de quelle version)
  createdAt: number; // Timestamp
  createdBy: 'user' | 'ai'; // Qui a cree la version
  aiPrompt?: string; // Si creee par l'IA, le prompt utilise
  description?: string; // Note optionnelle de l'utilisateur
  // Snapshot complet du storyboard a ce moment
  nodes: Record<string, MocksceneNode>;
  rootIds: string[];
  arrows?: FlowArrow[];
}

// Extension du modele storyboard existant
interface StoryboardFile {
  // ... champs existants ...
  versions?: StoryboardVersion[]; // Historique des versions
  activeVersionId?: string; // Version courante affichee
}
```

**Stockage :** Les versions sont sauvegardees dans le meme fichier JSON du storyboard (`.mockscene/<slug>.json`). Pour eviter des fichiers trop lourds, on pourra optimiser avec du structural sharing (references aux nodes non-modifies) en P2.

#### Plan d'implementation

**P0 — Versioning de base (storyboard entier) :**

- [ ] Data model : `StoryboardVersion` interface + extension de `StoryboardFile`
- [ ] Store : `useVersionStore` (Zustand) — versions list, active version, CRUD
- [ ] Action "Save as New Version" (snapshot l'etat courant du storyboard)
- [ ] Version list panel dans la sidebar gauche (sous le layer tree, collapsible)
- [ ] Switch entre versions (click dans la liste → charge le snapshot)
- [ ] Overlay toggle comparison : Tab pour flip entre version A et B
- [ ] Indicateur visuel de la version active dans la toolbar

**P1 — Comparaison avancee + MCP :**

- [ ] Side-by-side split view : deux canvas synchronises (shared camera state)
- [ ] Change detection badges : scenes "Added" / "Edited" / "Removed" (diff de rootIds + node hashes)
- [ ] Per-scene versioning : variantes individuelles de scenes au sein d'une version storyboard
- [ ] Fork version : creer une nouvelle version a partir d'une existante (avant que l'IA ne modifie)
- [ ] 6 outils MCP :
  - `mockscene_create_version` — snapshot du storyboard courant
  - `mockscene_fork_version` — fork depuis une version existante + switch
  - `mockscene_switch_version` — changer la version active
  - `mockscene_list_versions` — lister les versions du storyboard
  - `mockscene_compare_versions` — entrer en mode comparaison entre deux versions
  - `mockscene_delete_version` — supprimer une version

**P2 — Polish & avance :**

- [ ] Swipe slider comparison (`react-compare-slider`)
- [ ] Onion skin comparison (opacity slider)
- [ ] Version lineage tree (visualisation de la lignee des forks)
- [ ] AI metadata enrichi : modele utilise, prompt complet, duree de generation
- [ ] Structural sharing pour optimiser le stockage (ne stocker que les deltas)
- [ ] Per-scene comparison : zoomer sur une scene specifique pour comparer ses variantes
- [ ] Export de la comparaison en image

#### Outils MCP prevus

| Outil                        | Description                                      | Priorite |
| ---------------------------- | ------------------------------------------------ | -------- |
| `mockscene_create_version`   | Snapshot du storyboard courant en version nommee | P1       |
| `mockscene_fork_version`     | Fork + switch depuis une version existante       | P1       |
| `mockscene_switch_version`   | Changer la version active du storyboard          | P1       |
| `mockscene_list_versions`    | Lister toutes les versions d'un storyboard       | P1       |
| `mockscene_compare_versions` | Entrer en mode comparaison A/B                   | P1       |
| `mockscene_delete_version`   | Supprimer une version                            | P1       |

#### Workflow AI attendu

```
1. User ouvre un storyboard existant
2. User demande a Claude : "propose une variante dark theme"
3. Claude appelle mockscene_create_version("Before dark theme") → snapshot
4. Claude appelle mockscene_fork_version("Dark theme variant") → nouvelle version
5. Claude modifie via write_html, update_styles, etc. sur la version forkee
6. User compare via mockscene_compare_versions(versionA, versionB) ou Tab toggle
7. User choisit la version preferee via mockscene_switch_version
8. Repeat pour d'autres iterations
```

---

## Features hors-roadmap implementees

Ces features n'etaient pas dans la roadmap originale mais ont ete ajoutees pendant le developpement.

### CLI Package `mockscene-design` ✅

- Package npm `mockscene-design`, binary global `mockscene`
- Serveur unifie : HTTP static + WS relay + MCP stdio, port 5100
- Build : `pnpm run build:cli`

### Multi-storyboard ✅

- Directory `.mockscene/` avec 1 fichier JSON par storyboard
- REST API (Vite plugin) : CRUD storyboards, active storyboard tracking
- Storyboard switcher UI dans la toolbar (Select coss ui)
- 5 outils MCP : `mockscene_list_storyboards`, `mockscene_switch_storyboard`, `mockscene_create_storyboard`, `mockscene_delete_storyboard`, `mockscene_rename_storyboard`

### Annotations ✅

- Threads par node avec messages
- Badges canvas (compteur threads ouverts)
- Panel annotations
- 3 outils MCP : `mockscene_get_annotations`, `mockscene_reply_annotation`, `mockscene_resolve_annotation`

### Connection diagnostics ✅

- Status dot UI (vert/ambre/rouge) dans la toolbar
- Hook `useBridgeStatus` avec `useSyncExternalStore`
- 1 outil MCP : `mockscene_connection_status`

### HMR resilience ✅

- `navigator.sendBeacon` saves avant HMR update
- `hmrGuard.ts` ecoute `vite:beforeUpdate`
- `withPersist` wrapper sur les handlers d'ecriture MCP

### Flow Arrows (connexions entre scenes) ✅

Systeme complet de fleches de flow entre scenes/frames pour representer les parcours utilisateur.

**Types & donnees :**

- `FlowArrow` interface (`packages/app/src/types/arrows.ts`) : sourceId, targetId, label, description, color, animated, bidirectional
- `ArrowColor` : presets semantiques (`default`, `success`, `error`, `warning`, `info`) + hex custom
- Stockage : tableau `arrows` dans `MockscenePage` (persistance JSON par storyboard)

**Engine :**

- `flowGraph.ts` : traversal du graphe de scenes (lift endpoints to ancestor scene, BFS transitive neighbors)
- `autoLayout.ts` : algorithme de layout automatique — tri topologique (Kahn), layer assignment (longest-path), minimisation de croisements (barycenter heuristic 4 passes), composantes connexes isolees, direction horizontal/vertical configurable

**Rendu :**

- `FlowArrowsOverlay.tsx` : overlay SVG dans la couche canvas overlay (pas transforme par le zoom)
- Courbes Bezier cubiques avec ancrage sur les bords des nodes (edge-anchor geometry)
- Animation marching ants (tirets animes configurable)
- Labels au point milieu dans des SVG foreignObject
- Support bidirectionnel (pointes aux deux extremites)
- Presets de couleur mappes aux CSS variables du design system

**5 outils MCP :**

- `mockscene_create_arrow` : creer une fleche entre deux nodes
- `mockscene_update_arrow` : modifier proprietes (label, color, animated, bidirectional)
- `mockscene_delete_arrow` : supprimer une fleche par ID
- `mockscene_get_arrows` : lister toutes les fleches ou filtrer par node
- `mockscene_auto_layout` : arranger les scenes selon le graphe de flow (direction + gap)

---

## Bilan MCP

**36 outils MCP total** (vs 19 Paper → depassement parite significatif)

| Categorie           | Outils                                                                                            |
| ------------------- | ------------------------------------------------------------------------------------------------- |
| P0 Read (6)         | get_basic_info, get_selection, get_tree_summary, get_children, get_node_info, get_computed_styles |
| P1 Read (2)         | get_screenshot, get_jsx                                                                           |
| P0 Write (5)        | create_scene, write_html, update_styles, set_text_content, delete_nodes                           |
| P1 Write (2)        | duplicate_nodes, rename_nodes                                                                     |
| P1 Misc (2)         | finish_working, ping                                                                              |
| Annotations (3)     | get_annotations, reply_annotation, resolve_annotation                                             |
| Storyboard mgmt (5) | list_storyboards, switch_storyboard, create_storyboard, delete_storyboard, rename_storyboard      |
| Flow Arrows (5)     | create_arrow, update_arrow, delete_arrow, get_arrows, auto_layout                                 |
| Diagnostics (1)     | connection_status                                                                                 |
| **P2 (manquants)**  | **get_fill_image, get_font_family_info, get_guide**                                               |

---

## Ce qui reste

### Moyenne priorite

~~2. **Tailwind class support** (M5 bug)~~ — Corrige
~~3. **README + documentation** (M9)~~ — Fait
~~4. **M10 — Flow View**~~ — Fait (P0)

### Nouvelles features V1 (post-M9)

5. **M11 — Storyboard Versioning & A/B** — Versions snapshot, fork pour iteration AI, comparaison overlay toggle + side-by-side. Granularite progressive (storyboard → scene). +6 outils MCP.

### Basse priorite

6. Drag & drop layers (M3) — reorder/reparenter dans l'arbre
7. Layers virtualisation (M3) — @tanstack/virtual si 500+ nodes
8. MCP P2 tools — get_fill_image, get_font_family_info, get_guide
9. Bug fixes — JSX double-wrap, duplicateNodes undo, screenshot scale clamp
10. Publish npm — `cd packages/cli && npm publish`
11. Demo GIF/video

---

## Ce qui est explicitement HORS V1

- Collaboration temps reel
- Composants/instances/variants
- Backend cloud / auth / base de donnees
- Electron / app desktop
- Support mobile
- Gestion avancee des fonts
- Manipulation d'images (crop, filters)
- Plugin system
- Export PNG/SVG/PDF (seulement JSX)
- Manipulation directe (drag/resize nodes) — viewer-only, tout passe par MCP

---

## Architecture finale

```
mockscene/
├── packages/
│   ├── app/                    # Web app React (Vite + React 19)
│   ├── mcp-server/             # Serveur MCP (SDK officiel)
│   └── cli/                    # Package npm `mockscene-design`
├── .mockscene/                       # Storyboards JSON (persistence)
└── .mcp.json                   # Config MCP pour Claude Code
```

```
Flux : Claude Code ←→ MCP (stdio) ←→ WebSocket ←→ Web App (React)
```

---

_Derniere mise a jour : 2026-03-03_
