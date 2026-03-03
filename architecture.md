# Architecture Mockscene

## Vue d'ensemble

Mockscene est un outil de design professionnel open-source, gratuit, avec une intégration MCP native. L'architecture est un monorepo pnpm composé de deux packages principaux qui communiquent via WebSocket.

```
Claude Code ──(stdio)── MCP Server ──(WS)── Relay ──(WS)── Browser App
                         bridge.ts       wsRelayPlugin.ts    bridgeClient.ts
```

Le MCP Server est le point d'entrée : il lance automatiquement la web app si nécessaire, établit la connexion WS, et expose 21 outils MCP vers le client AI.

---

## MCP Server (`packages/mcp-server/`)

### Cycle de vie (`server.ts`)

Au démarrage, le serveur suit cette séquence :

1. **Résolution du relay** — Trois stratégies en cascade :
   - `MOCKSCENE_WS_URL` explicite (backward compat)
   - Auto-launch : probe le relay, lance Vite si absent
   - Fallback : `ws://localhost:5174`
2. **Création serveur MCP** — `McpServer` (SDK officiel) sur transport stdio
3. **Création Bridge** — Client WS vers le relay
4. **Enregistrement des 21 tools** — Boucle sur le tableau `tools[]`, chaque tool reçoit `(args, bridge)`
5. **Cleanup handlers** — SIGTERM, SIGINT, exit : déconnecte le bridge, kill le child process

### Auto-Launch (`launcher.ts`)

Le launcher permet au MCP de fonctionner sans setup manuel :

| Fonction | Rôle |
|----------|------|
| `findFreePort(preferred)` | Teste le port préféré, fallback sur port aléatoire via `net.createServer().listen(0)` |
| `isRelayRunning(url)` | Tentative WS connect avec timeout 2s |
| `waitForHttp(url)` | Poll HTTP GET toutes les 500ms, max 30s |
| `launchApp(options)` | Spawn `pnpm dev` dans `packages/app/` avec env vars `MOCKSCENE_WEB_PORT` + `MOCKSCENE_RELAY_PORT` |
| `openBrowser(url)` | Platform-aware (`open` / `start` / `xdg-open`) |
| `cleanupApp(child)` | SIGTERM sur le child process |

Le child process utilise `stdio: ['ignore', 'pipe', 'pipe']` — stdout/stderr sont redirigés vers `process.stderr` du MCP pour ne pas polluer le transport stdio.

#### Variables d'environnement

| Variable | Default | Description |
|----------|---------|-------------|
| `MOCKSCENE_WS_URL` | — | URL relay explicite (bypass auto-launch) |
| `MOCKSCENE_AUTO_LAUNCH` | `'true'` | Désactiver avec `'false'` |
| `MOCKSCENE_WEB_PORT` | `5173` | Port du serveur Vite |
| `MOCKSCENE_RELAY_PORT` | `5174` | Port du relay WebSocket |
| `MOCKSCENE_NO_OPEN` | `'false'` | `'true'` pour ne pas ouvrir le navigateur |

### Bridge (`bridge.ts`)

Client WebSocket vers le relay. Responsabilités :

- **Request/Response** : Chaque appel tool → `bridge.request(method, params)` → UUID requestId → WS send → attente réponse corrélée
- **Timeout** : 30s par défaut, configurable par tool (ex: ping = 5s)
- **Queue de requêtes** : Si déconnecté, les requêtes sont mises en queue (max 20). Flush automatique au reconnect
- **Reconnexion** : Backoff exponentiel 1s → 2s → 4s → ... → 30s max
- **Getters publics** : `connectionState`, `queueSize`, `relayUrl` (utilisés par le tool `mockscene_connection_status`)

#### Diagramme de séquence Request/Response

```
Tool                 Bridge                    Relay              Browser
  │                    │                         │                   │
  ├─request(method)──> │                         │                   │
  │                    ├─UUID + WS.send────────> │                   │
  │                    │                         ├─forward────────> │
  │                    │                         │                   ├─handler()
  │                    │                         │ <──WS.send─────── │
  │                    │ <──forward───────────── │                   │
  │ <──resolve(result) │                         │                   │
```

#### States de connexion

```
disconnected ──connect()──> connecting ──ws.open──> connected
     ^                                                  │
     └──────────ws.close──> scheduleReconnect()────────┘
```

### Protocol de messages (`types.ts`)

Types identiques côté MCP et côté browser.

**BridgeRequest** (MCP → Browser) :
```typescript
{ requestId: string, method: string, params: Record<string, unknown> }
```

**BridgeResponse** (Browser → MCP) :
```typescript
{ requestId: string, result?: unknown, error?: { code: string, message: string } }
```

**Handshake** (premier message après connexion WS) :
```typescript
{ role: 'mcp' | 'browser' }
```

### Tools MCP (21 outils)

Chaque tool est un fichier dans `tools/` suivant un pattern uniforme :

```typescript
const myTool = {
  name: 'mockscene_tool_name',           // Préfixe mockscene_ systématique
  description: '...',               // Description MCP
  inputSchema: z.object({ ... }),   // Validation Zod
  handler: async (params, bridge) => bridge.request('methodName', params),
};
```

18 tools sont des **proxies purs** vers `bridge.request()`. 3 exceptions justifiées :

| Tool | Exception | Raison |
|------|-----------|--------|
| `mockscene_get_screenshot` | Transformation réponse | Convertit `{ data, mimeType }` en format image MCP |
| `mockscene_ping` | Timeout custom | 5s au lieu de 30s pour diagnostic rapide |
| `mockscene_connection_status` | Lecture directe bridge | Retourne `connectionState`, `relayUrl`, `queueSize` sans passer par le browser |

#### Inventaire complet

**Lecture (8)** : `get_basic_info`, `get_selection`, `get_tree_summary`, `get_children`, `get_node_info`, `get_computed_styles`, `get_screenshot`, `get_jsx`

**Ecriture (7)** : `create_scene`, `write_html`, `update_styles`, `set_text_content`, `delete_nodes`, `duplicate_nodes`, `rename_nodes`

**Utilitaires (3)** : `finish_working`, `ping`, `connection_status`

**Annotations (3)** : `get_annotations`, `reply_annotation`, `resolve_annotation`

---

## WebSocket Relay (`packages/app/src/vite/wsRelayPlugin.ts`)

Plugin Vite qui crée un `WebSocketServer` indépendant du dev server. Il route les messages entre le MCP et le browser via un handshake basé sur le rôle.

### Routage

```
MCP connecte → envoie { role: 'mcp' } → identifié comme mcpClient
Browser connecte → envoie { role: 'browser' } → identifié comme browserClient

mcpClient.message → forward to browserClient
browserClient.message → forward to mcpClient
```

### Buffer de messages

Si le browser n'est pas connecté quand un message MCP arrive :
- Le message est bufferisé avec un timer de **15 secondes**
- Si le browser se connecte avant le timeout → flush du buffer
- Si le timeout expire → erreur `BROWSER_UNAVAILABLE` renvoyée au MCP

### Heartbeat dual-mode

| Direction | Mécanisme | Intervalle | Timeout |
|-----------|-----------|------------|---------|
| Relay → MCP | WS native `ping()` | 20s | Géré par la lib `ws` |
| Relay → Browser | App-level `{"type":"heartbeat"}` | 20s | 20s (ferme connexion si pas d'ack) |

Le browser natif ne supporte pas les frames ping/pong WS, d'où le heartbeat applicatif. Le browser répond avec `{"type":"heartbeat_ack"}`.

---

## Bridge Client (`packages/app/src/bridge/`)

### `bridgeClient.ts`

Client WS côté browser :

- Connexion à `ws://localhost:<port>` (port injecté par Vite `define` : `__MOCKSCENE_RELAY_PORT__`)
- Handshake : envoie `{ role: 'browser' }`
- **Registre de handlers** : `Map<string, Handler>` — chaque méthode MCP a un handler correspondant
- **Heartbeat** : intercepte `{"type":"heartbeat"}` avant le parsing BridgeRequest, répond `{"type":"heartbeat_ack"}`
- **Status tracking** : `BridgeStatus = 'connected' | 'disconnected' | 'connecting'` exposé via `useSyncExternalStore`
- **Reconnexion** : Backoff exponentiel 1s → 30s (identique au bridge MCP)

### `handlers.ts` (19 handlers)

Les handlers exécutent la logique métier côté browser :

**Read handlers (6)** : Lecture des stores Zustand (document, selection, viewport, annotations), construction de réponses JSON.

**Write handlers (7)** : Mutation des stores via le **Command pattern** (undo/redo). Chaque write handler est wrappé avec `withPersist()` qui déclenche un `saveNow()` fire-and-forget après l'exécution.

**Screenshot handler** : Clone le noeud DOM off-screen, strip les transforms/contain CSS, détache les stylesheets (workaround oklch/oklab), capture via html2canvas, timeout 15s.

**JSX export handler** : Exporte un sous-arbre de noeuds en JSX string (format Tailwind ou inline-styles).

**Annotation handlers (3)** : CRUD sur le store d'annotations.

### `init.ts`

Initialisation du bridge au démarrage de l'app :
1. `registerAllHandlers()` — Re-enregistre les handlers (HMR safe : écrase les entrées existantes)
2. `connect()` — Connexion WS unique (guard `if (!connected)`)

---

## Persistence

### Couche serveur (`inkPersistencePlugin.ts`)

Plugin Vite exposant une API REST :

| Endpoint | Méthode | Description |
|----------|---------|-------------|
| `/api/mockscene-document` | GET | Lit `design.mockscene` à la racine du monorepo |
| `/api/mockscene-document` | POST | Ecrit `design.mockscene` (valide le JSON avant écriture) |

Accepte `application/json` (fetch) et `text/plain` (sendBeacon).

### Couche client (`persistence.ts`)

| Fonction | Rôle |
|----------|------|
| `loadFromDisk()` | GET `/api/mockscene-document` → `replaceDocument()` dans le store |
| `saveToDisk()` | POST le document sérialisé |
| `scheduleSave()` | Debounce 1s avant `saveToDisk()` |
| `startAutoSave()` | Subscribe Zustand → `scheduleSave()` à chaque mutation (idempotent, HMR safe) |
| `saveNow()` | Clear debounce + save immédiat (utilisé par `withPersist`) |

### HMR Guard (`hmrGuard.ts`)

Sauvegarde le document avant que Vite ne remplace les modules en hot reload :

```
import.meta.hot.on('vite:beforeUpdate')
  → useDocumentStore.getState().document
  → navigator.sendBeacon('/api/mockscene-document', blob)
```

`sendBeacon` est utilisé car il survit aux teardowns de page, contrairement à `fetch`.

### Chaîne de persistence complète

```
MCP write tool
  → bridge.request()
  → browser handler (mutation Zustand + Command pattern)
  → withPersist() → saveNow() → POST /api/mockscene-document → design.mockscene
  │
  └── En parallèle : auto-save (debounce 1s) surveille toute mutation du store
  └── Avant HMR : hmrGuard.ts → sendBeacon
```

---

## Timeouts

| Composant | Timeout | Fichier |
|-----------|---------|---------|
| Bridge request (MCP→Browser) | 30s | `bridge.ts` |
| Relay buffer (browser absent) | 15s | `wsRelayPlugin.ts` |
| Handler execution (browser) | 25s | `bridgeClient.ts` |
| Screenshot capture | 15s | `handlers.ts` |
| Auto-save debounce | 1s | `persistence.ts` |
| Reconnect backoff | 1s → 30s | `bridge.ts`, `bridgeClient.ts` |
| Heartbeat interval | 20s | `wsRelayPlugin.ts` |
| Heartbeat timeout | 20s | `wsRelayPlugin.ts` |
| Relay probe (auto-launch) | 2s | `launcher.ts` |
| HTTP readiness poll | 30s (poll 500ms) | `launcher.ts` |

Les timeouts sont empilés : handler (25s) < bridge (30s), ce qui garantit que le browser renvoie une erreur avant que le MCP ne timeout.

---

## Configuration MCP (`.mcp.json`)

```json
{
  "mcpServers": {
    "mockscene": {
      "command": "node",
      "args": ["packages/mcp-server/dist/server.js"]
    }
  }
}
```

Aucune variable d'environnement requise. L'auto-launch gère tout.

Pour override : ajouter `"env": { "MOCKSCENE_WS_URL": "ws://...", "MOCKSCENE_NO_OPEN": "true" }`.

---

## DX (Developer Experience)

### Status UI (Toolbar)

Le composant `Toolbar.tsx` affiche un dot coloré à côté du nom du document :

| Status | Couleur | Signification |
|--------|---------|---------------|
| `connected` | Vert (emerald-500) | Bridge WS connecté au relay |
| `connecting` | Ambre (amber-500) | Tentative de connexion en cours |
| `disconnected` | Rouge (red-500) | Déconnecté, reconnexion planifiée |

Le hook `useBridgeStatus()` utilise `useSyncExternalStore` pour une mise à jour React réactive.

### Tool de diagnostic (`mockscene_connection_status`)

Retourne en temps réel :
- `state` : connected / disconnected / connecting
- `relayUrl` : URL du relay WS
- `queuedRequests` : Nombre de requêtes en queue

---

## Garanties et limites connues

### Garanties

- **Proxy pur** : Le MCP server ne contient aucune logique métier, toute la logique est côté browser
- **Idempotence** : Les handlers read sont sans effet de bord, les handlers write utilisent le Command pattern pour undo/redo
- **Résilience** : Reconnexion auto des deux côtés (MCP et browser), queue de requêtes côté MCP, buffer côté relay
- **Persistence** : Triple filet — auto-save debounce, `withPersist` sur chaque write, HMR guard

### Limites connues

- **sendBeacon non-bloquant** : Le HMR guard ne garantit pas que la sauvegarde est terminée avant le module replacement (race condition acceptable en single-user)
- **saveNow fire-and-forget** : Les write handlers retournent avant que la sauvegarde disk ne soit confirmée
- **Status UI décalé** : Le browser peut afficher "connected" alors que le relay a déjà fermé la connexion (détecté au prochain message ou heartbeat)
- **Single-user** : Aucune gestion de conflits, un seul client MCP et un seul browser à la fois

---

## Web App (`packages/app/`)

> Section en cours de rédaction. Sera documentée dans une prochaine itération.
>
> Couvrira : stores Zustand, moteur de rendu DOM, canvas viewer, composants UI (coss.com/ui), spatial index, et modèle de données MocksceneNode.
