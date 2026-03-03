# MCP Protocol — Règles

## Architecture de communication

```
Claude Code ←→ MCP Server (stdio) ←→ WebSocket ←→ Web App (React)
```

Le MCP server est un processus Node.js séparé qui :
1. Expose les outils via le protocole MCP (stdio ou SSE)
2. Se connecte à la web app via WebSocket
3. Traduit chaque appel d'outil en commande WS, attend la réponse

## Nommage des outils

Préfixe `mockscene_` pour tous les outils :
- `mockscene_get_basic_info`, `mockscene_create_scene`, `mockscene_write_html`, etc.
- Descriptions claires et concises en anglais
- Paramètres identiques ou compatibles avec Paper quand possible

## Implémentation des outils

Chaque outil est un fichier dans `packages/mcp-server/src/tools/` :

```typescript
// tools/getBasicInfo.ts
import { z } from 'zod';

export const getBasicInfoTool = {
  name: 'mockscene_get_basic_info',
  description: 'Get essential context about the current design...',
  inputSchema: z.object({}),
  handler: async (params, bridge) => {
    return bridge.request('getBasicInfo', params);
  },
};
```

## Bridge WebSocket

- Le bridge maintient une connexion WS persistante avec la web app
- Chaque requête a un `requestId` unique pour corréler les réponses
- Timeout de 30s par requête
- Reconnexion automatique avec backoff exponentiel

## Parité avec Paper

Les 19 outils doivent respecter le même contrat que Paper :
- Mêmes paramètres d'entrée (ou compatible)
- Même structure de réponse (ou compatible)
- Mêmes comportements (insert-children, replace, batch updates)

## Priorités d'implémentation

- **P0** : Les outils qui permettent le workflow de base (create, write, read, update, delete)
- **P1** : Les outils enrichis (screenshot, jsx, duplicate, rename)
- **P2** : Les outils de support (font info, guides, fill image)

## Règles strictes

- **JAMAIS** de logique métier dans le MCP server — c'est un proxy vers la web app
- **JAMAIS** de state dans le MCP server — la source de vérité est la web app
- **TOUJOURS** valider les inputs avec Zod avant de les transmettre
- **TOUJOURS** retourner des erreurs explicites avec des messages utiles
- **TOUJOURS** documenter les outils avec des descriptions MCP complètes
