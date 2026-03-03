# Skill : MCP Protocol

## Vue d'ensemble

Le serveur MCP Mockscene expose 19 outils qui répliquent les fonctionnalités de Paper.
Il communique avec la web app via WebSocket.

## Architecture

```
Client MCP (Claude Code, etc.)
    ↕ stdio / SSE
MCP Server (Node.js)
    ↕ WebSocket
Web App (React)
```

## Bridge WebSocket

```typescript
interface BridgeRequest {
  id: string;        // nanoid pour corréler req/res
  method: string;    // Nom de la commande
  params: unknown;   // Paramètres
}

interface BridgeResponse {
  id: string;        // Même ID que la requête
  result?: unknown;  // Résultat en cas de succès
  error?: {          // Erreur en cas d'échec
    code: string;
    message: string;
  };
}
```

### Gestion de connexion

- La web app lance un serveur WS sur un port configurable (default: 3001)
- Le MCP server se connecte en tant que client WS
- Reconnexion automatique avec backoff : 1s, 2s, 4s, 8s, max 30s
- Heartbeat toutes les 10s pour détecter les déconnexions
- Timeout par requête : 30s (configurable)

## Spécification des 19 outils

### 1. mockscene_get_basic_info
```
Input: {}
Output: {
  fileName: string,
  pageName: string,
  nodeCount: number,
  scenes: Array<{ id: string, name: string, width: number, height: number }>,
  fonts: string[]
}
```

### 2. mockscene_get_selection
```
Input: {}
Output: {
  nodes: Array<{
    id: string, name: string, componentType: string,
    width: number, height: number, artboardId: string | null
  }>
}
```

### 3. mockscene_get_tree_summary
```
Input: { nodeId: string, depth?: number (default 3, max 10) }
Output: { summary: string } // Indented text tree
```

### 4. mockscene_get_children
```
Input: { nodeId: string }
Output: {
  children: Array<{
    id: string, name: string, componentType: string, childCount: number
  }>
}
```

### 5. mockscene_get_node_info
```
Input: { nodeId: string }
Output: {
  id: string, name: string, type: string,
  width: number, height: number, x: number, y: number,
  visible: boolean, locked: boolean,
  parentId: string | null, childrenIds: string[],
  textContent?: string
}
```

### 6. mockscene_get_screenshot
```
Input: { nodeId: string, scale?: number (1|2), transparent?: boolean }
Output: { image: string } // base64 JPEG or PNG
```

### 7. mockscene_get_jsx
```
Input: { nodeId: string, format?: 'tailwind' | 'inline-styles' }
Output: { jsx: string }
```

### 8. mockscene_get_computed_styles
```
Input: { nodeIds: string[] }
Output: Record<string, CSSProperties>
```

### 9. mockscene_get_fill_image
```
Input: { nodeId: string }
Output: { image: string, url?: string } // base64 JPEG
```

### 10. mockscene_get_font_family_info
```
Input: { familyNames: string[] }
Output: Record<string, { available: boolean, weights: number[], styles: string[] }>
```

### 11. mockscene_get_guide
```
Input: { topic: string }
Output: { content: string } // Markdown
```

### 12. mockscene_create_scene
```
Input: {
  name: string,
  styles?: Record<string, string | number>,
  relatedNodeId?: string
}
Output: { nodeId: string }
```

### 13. mockscene_write_html
```
Input: {
  html: string,
  targetNodeId: string,
  mode: 'insert-children' | 'replace'
}
Output: {
  nodes: Array<{ id: string, name: string, componentType: string }>
}
```

### 14. mockscene_update_styles
```
Input: {
  updates: Array<{
    nodeIds: string[],
    styles: Record<string, string | number>
  }>
}
Output: { success: boolean }
```

### 15. mockscene_set_text_content
```
Input: {
  updates: Array<{ nodeId: string, textContent: string }>
}
Output: { success: boolean }
```

### 16. mockscene_duplicate_nodes
```
Input: {
  nodes: Array<{ id: string, parentId?: string }>
}
Output: {
  duplicates: Array<{
    sourceId: string, newId: string,
    descendantIdMap: Record<string, string>
  }>
}
```

### 17. mockscene_delete_nodes
```
Input: { nodeIds: string[] }
Output: { success: boolean }
```

### 18. mockscene_rename_nodes
```
Input: {
  updates: Array<{ nodeId: string, name: string }>
}
Output: { success: boolean }
```

### 19. mockscene_finish_working
```
Input: { nodeIds?: string[] }
Output: { success: boolean }
```
