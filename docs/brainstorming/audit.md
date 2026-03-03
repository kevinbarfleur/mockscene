## Périmètre

Audit statique complet du repo `mockscene` (lecture seule), avec focus renforcé sur MCP/bridge.

- Code audité: `packages/app/src` (74 fichiers TS/TSX), `packages/mcp-server/src` (31 fichiers TS), configs racine, docs d’architecture/roadmap.
- Tests existants: 10 fichiers côté app, 0 test côté `mcp-server`.
- Limite assumée: pas d’exécution runtime/E2E dans ce tour, donc les constats sont issus du code et des contrats déclarés.

## Findings Critiques

- **[CRITICAL] Risque de perte de données au switch de storyboard** dans `packages/app/src/stores/persistence.ts`: `switchBoard()` active `switching` avant `saveNow()`, mais `saveNow()` quitte immédiatement si `switching=true`, donc le save “pré-switch” est sauté.

```202:207:packages/app/src/stores/persistence.ts
  setBoardSwitchLock(true);
  setSwitching(true);
  try {
    // 1. Save current storyboard
    await saveNow();
```

```295:302:packages/app/src/stores/persistence.ts
async function saveNow(): Promise<void> {
  if (useBoardStore.getState().switching) return;
  if (saveTimer !== null) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  await saveToDisk();
```

- **[CRITICAL] Relay WS sans authentification ni contrôle d’origine** dans `packages/app/src/vite/wsRelayPlugin.ts`: n’importe quel client local (ou réseau selon binding) peut se déclarer `mcp`/`browser` et injecter/intercepter du trafic.

```51:53:packages/app/src/vite/wsRelayPlugin.ts
      const wss = new WebSocketServer({ port: RELAY_PORT });

      console.log(`[ws-relay] Listening on port ${RELAY_PORT}`);
```

```123:126:packages/app/src/vite/wsRelayPlugin.ts
            const role = getStringField(msg, 'role');

            if (role === 'mcp') {
```

- **[CRITICAL] Requêtes “fantômes” possibles après reconnexion**: le buffer relay est rejoué au `ready` browser, mais n’est pas purgé explicitement quand l’ancien client MCP part; risque d’exécution tardive d’anciennes writes.

```135:139:packages/app/src/vite/wsRelayPlugin.ts
              ws.on('close', () => {
                mcpClient = null;
                stopMcpHeartbeat();
                console.log('[ws-relay] MCP client disconnected');
```

```215:227:packages/app/src/vite/wsRelayPlugin.ts
            if (msg && getStringField(msg, 'type') === 'ready') {
              browserReady = true;
              console.log('[ws-relay] Browser ready');
              // Flush buffered MCP requests now that browser can handle them
              for (const item of buffered) {
                clearTimeout(item.timer);
                if (browserClient && browserClient.readyState === 1) {
                  browserClient.send(item.data);
                }
              }
              buffered.length = 0;
```

- **[CRITICAL] Isolation annotations inter-storyboard cassée**: documents créés avec `id` fixe `doc-1`, et persistance annotations indexée par `docId` (`localStorage`), donc collisions entre storyboards.

```14:20:packages/app/src/stores/document.ts
function createDefaultDocument(): MocksceneDocument {
  return {
    id: 'doc-1',
    name: 'Untitled',
    pages: [createDefaultPage()],
    fonts: [],
```

```90:93:packages/app/src/stores/persistence.ts
  const doc = createDefaultDocument();
  doc.name = boardName;
```

```128:136:packages/app/src/stores/annotations.ts
function storageKey(docId: string): string {
  return `mockscene-annotations-${docId}`;
}

function loadAnnotations(docId: string): void {
  try {
    const raw = localStorage.getItem(storageKey(docId));
```

## Findings Élevés

- **[HIGH] Undo/Redo cassé pour `duplicateNodes`** (`packages/app/src/bridge/handlers.ts`): l’action est faite avant l’historique, puis `execute()` est vide; `redo()` ne recrée pas les duplicats.

```633:639:packages/app/src/bridge/handlers.ts
  const command: Command = {
    id: `duplicate-${++commandCounter}`,
    description: `Duplicate ${nodesParam.length} node(s)`,
    execute: () => { /* Already executed above */ },
    undo: () => {
```

```44:49:packages/app/src/stores/history.ts
  redo: () => {
    const { redoStack } = get();
    const command = redoStack[redoStack.length - 1];
    if (!command) return;
    command.execute();
```

- **[HIGH] `get_jsx` peut générer du JSX invalide** (`packages/app/src/engine/jsxExport.ts`): `formatStyleObject()` renvoie déjà `{{...}}`, puis est ré-encapsulé dans `style={...}`.

```105:114:packages/app/src/engine/jsxExport.ts
function formatStyleObject(styles: Record<string, string | number>): string {
  const camel: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(styles)) {
    camel[kebabToCamel(key)] = value;
  }
  const entries = Object.entries(camel).map(([k, v]) =>
    typeof v === 'number' ? `${k}: ${v}` : `${k}: "${v}"`,
  );
  return `{{ ${entries.join(', ')} }}`;
```

```134:140:packages/app/src/engine/jsxExport.ts
    if (Object.keys(inlineStyles).length > 0) {
      attrs.push(`style={${formatStyleObject(inlineStyles)}}`);
    }
  } else {
    const inline = stylesToInline(node.styles);
    if (Object.keys(inline).length > 0) {
      attrs.push(`style={${formatStyleObject(node.styles)}}`);
```

- **[HIGH] Drift de parité MCP vs objectif produit**: docs internes annoncent des équivalents Paper (`fill_image`, `font_family_info`, `guide`) non implémentés dans le serveur actuel.

```136:138:.claude/CLAUDE.md
| `get_fill_image` | `mockscene_get_fill_image` | P2 |
| `get_font_family_info` | `mockscene_get_font_family_info` | P2 |
| `get_guide` | `mockscene_get_guide` | P2 |
```

```28:55:packages/mcp-server/src/tools/index.ts
const tools = [
  getBasicInfoTool,
  getSelectionTool,
  getTreeSummaryTool,
  getChildrenTool,
  getNodeInfoTool,
  getComputedStylesTool,
  getScreenshotTool,
  getJsxTool,
  createArtboardTool,
  writeHtmlTool,
  updateStylesTool,
  setTextContentTool,
  deleteNodesTool,
  duplicateNodesTool,
  renameNodesTool,
  finishWorkingTool,
  pingTool,
  getAnnotationsTool,
  replyAnnotationTool,
  resolveAnnotationTool,
  connectionStatusTool,
  listBoardsTool,
  switchBoardTool,
  createBoardTool,
  deleteBoardTool,
  renameBoardTool,
];
```

- **[HIGH] Race au démarrage bridge (`ready` envoyé trop tôt)**: `bridgeClient` envoie `ready` dès `ws.open`, puis `App` le renvoie après hydratation. Des calls MCP peuvent partir avant l’état final.

```71:74:packages/app/src/bridge/bridgeClient.ts
    // Re-send ready on reconnect (HMR) — handlers are already registered
    queueMicrotask(() => {
      sendReady();
    });
```

```7:13:packages/app/src/App.tsx
if (import.meta.env.DEV) {
  // 1. Connect bridge WS immediately (parallel to store hydration)
  initBridge();

  // 2. Hydrate stores, then signal readiness
  loadBoardList().then(async () => {
```

```20:23:packages/app/src/App.tsx
    // 3. Signal browser ready AFTER stores hydrated + handlers registered
    const { sendReady } = await import('@/bridge/bridgeClient');
    sendReady();
  }).catch(async (err: unknown) => {
```

- **[HIGH] `write_html` ne résout pas les classes CSS/Tailwind** malgré la cible produit: parser ne lit que styles inline (`HTMLElement.style`), donc classes ignorées.

```52:64:packages/app/src/engine/htmlParser.ts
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
```

```138:141:docs/brainstorming/ROADMAP.md
- [ ] Parser HTML → arbre MocksceneNode (div→frame, p/span→text, img→image, svg→svg)
- [ ] Resolution des styles CSS inline → proprietes MocksceneNode
- [ ] Resolution des classes Tailwind → styles computes
- [ ] Insertion dans un parent (scene ou frame)
```

- **[HIGH] `mockscene_get_screenshot` non borné sur `scale`**: risque freeze/OOM avec valeur très haute (pas de clamp dans tool ni handler).

```9:11:packages/mcp-server/src/tools/getScreenshot.ts
    nodeId: z.string().describe('The ID of the node to capture'),
    scale: z.number().optional().describe('Render scale factor. 1 (default) for layout checks, 2 for fine details.'),
    transparent: z.boolean().optional().describe('Whether to return PNG with transparent background (default: false, returns JPEG).'),
```

```728:729:packages/app/src/bridge/handlers.ts
  const scale = typeof params['scale'] === 'number' ? params['scale'] : 1;
  const transparent = params['transparent'] === true;
```

- **[HIGH] Robustesse persistence incomplète**: plusieurs chemins `fetch` ne vérifient pas `res.ok` (création/sauvegarde/rename), ce qui peut donner de faux succès.

```58:63:packages/app/src/stores/persistence.ts
    await fetch(`/api/mockscene-storyboards/${targetSlug}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(doc),
    });
```

```94:101:packages/app/src/stores/persistence.ts
    await fetch(`/api/mockscene-storyboards/${finalSlug}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(doc),
    });
    await loadBoardList();
    console.log(`[persistence] Created storyboard: ${finalSlug}`);
```

## Findings Moyens

- **[MEDIUM] Lifecycle bridge MCP fragile** (`packages/mcp-server/src/bridge.ts`): sur `close`, les requêtes pending ne sont pas rejetées immédiatement; `disconnect()` intentionnel peut relancer une reconnexion via handler `close`.

```137:142:packages/mcp-server/src/bridge.ts
    this.ws.on('close', () => {
      this._connectionState = 'disconnected';
      this.resetBrowserReady();
      console.error('[bridge] Disconnected, scheduling reconnect...');
      this.scheduleReconnect();
    });
```

- **[MEDIUM] `finish_working` est un no-op côté app**: l’outil annonce un comportement, mais le handler ne fait rien.

```689:692:packages/app/src/bridge/handlers.ts
function handleFinishWorking(): Promise<unknown> {
  // No-op — reserved for future visual indicator
  return Promise.resolve({ status: 'ok' });
}
```

- **[MEDIUM] Re-init annotations ne purge pas explicitement l’état en mémoire**: si aucun store local n’existe pour le doc courant, l’état précédent peut persister.

```132:137:packages/app/src/stores/annotations.ts
function loadAnnotations(docId: string): void {
  try {
    const raw = localStorage.getItem(storageKey(docId));
    if (!raw) return;
    const threads = JSON.parse(raw) as Record<string, AnnotationThread>;
    useAnnotationsStore.getState().loadThreads(threads);
```

- **[MEDIUM] `releasePointerCapture` non protégé** dans `useCanvasEvents`: appelé même si capture non posée.

```123:127:packages/app/src/hooks/useCanvasEvents.ts
      if (e.button === 1 || (e.button === 0 && spaceDownRef.current)) {
        modeRef.current = 'panning';
        viewport.style.cursor = 'grabbing';
        viewport.setPointerCapture(e.pointerId);
        return;
```

```184:185:packages/app/src/hooks/useCanvasEvents.ts
      viewport.releasePointerCapture(e.pointerId);
```

- **[MEDIUM] Risque de multi-subscriptions autosave en HMR**: `startAutoSave()` ne garde pas d’unsubscribe, uniquement un flag module local.

```313:321:packages/app/src/stores/persistence.ts
function startAutoSave(): void {
  if (subscribed) return;
  subscribed = true;

  useDocumentStore.subscribe(() => {
    // Don't auto-save during storyboard switch
    if (useBoardStore.getState().switching) return;
    scheduleSave();
  });
```

- **[MEDIUM] Qualité d’ingénierie MCP incomplète**: pas de tests `mcp-server`, build racine ne produit pas `dist/server.js` alors que `.mcp.json` le requiert.

```4:7:packages/mcp-server/vitest.config.ts
  test: {
    name: 'mcp-server',
    include: ['src/**/*.test.ts'],
  },
```

```9:10:package.json
    "dev": "pnpm --filter @mockscene/app dev",
    "build": "pnpm --filter @mockscene/app build",
```

```4:5:.mcp.json
      "command": "node",
      "args": ["packages/mcp-server/dist/server.js"]
```

## Focus MCP — Conformité rapide

- **`listTools`**: OK (registry centralisé, noms `mockscene_*` cohérents) dans `packages/mcp-server/src/tools/index.ts`.
- **Validation d’entrée**: Partielle (Zod présent partout, mais schémas permissifs/non bornés).
- **Gestion d’erreurs**: Partielle (codes relay présents, mais écrasés en message texte côté bridge MCP).
- **Sécurité transport**: KO (pas d’auth, pas d’origin policy, host relay non restreint).
- **Compatibilité Paper annoncée**: Partielle (objectif “parité 19 outils” déclaré, mais couverture réelle différente + contrats non strictement alignés).
- **Observabilité**: correcte (outils `mockscene_ping`, `mockscene_connection_status` utiles).

## Points forts observés

- Architecture globalement bien découpée (`stores` / `engine` / `bridge` / `vite plugins`).
- TypeScript strict propre, pas de `any`/`ts-ignore` problématiques dans le code métier.
- Socle de tests unitaires app solide sur parser/store/handlers principaux.
- Bons mécanismes de résilience de base (timeouts, heartbeat, reconnect, lock de switch storyboard).
- Rendu canvas pragmatique (culling + index spatial + mesure DOM ciblée pour flow layout).

## Plan de remédiation recommandé (ordre d’impact)

- **P0 (immédiat)**: corriger `switchBoard/saveNow`, sécuriser relay WS (localhost + token/session), purger buffer relay à déconnexion/remplacement MCP, corriger `duplicateNodes` (redo), corriger JSX `style`.
- **P0 (MCP)**: borner `scale` screenshot, implémenter ou assumer explicitement les tools manquants par rapport au contrat cible, clarifier `finish_working`.
- **P1**: fiabiliser persistence (`res.ok` partout + retours d’erreur), générer `document.id` unique par storyboard et migrer les existants, clear annotations explicite lors de reinit.
- **P1**: ajouter tests côté `mcp-server` (bridge/reconnect/tools), tests intégration relay↔browser↔MCP sur scénarios de reconnect et buffer.
- **P2**: aligner docs (`architecture.md`, roadmap, CLAUDE) avec l’implémentation réelle et supprimer les promesses obsolètes.
- **P2**: améliorer DX/process (README, CI minimale, script build MCP explicite).

Si vous voulez, je peux vous fournir juste après une **matrice effort/impact** très concrète (tickets P0/P1/P2 prêts à implémenter, avec critères d’acceptation et tests à écrire pour chaque fix).
