# TypeScript — Règles

## Configuration

- `strict: true` obligatoire
- `noUncheckedIndexedAccess: true`
- Target : `ES2022`
- Module : `ESNext`

## Interdictions absolues

- `any` — utiliser `unknown` puis type guard
- `@ts-ignore` / `@ts-expect-error` — corriger le type
- `as` cast sauf pour les retours de `document.querySelector` et cas DOM avérés
- `enum` — utiliser `as const` + type union
- `namespace` — utiliser des modules ES

## Conventions de nommage

| Élément | Convention | Exemple |
|---------|-----------|---------|
| Types/Interfaces | PascalCase | `MocksceneNode`, `CanvasState` |
| Fonctions | camelCase | `createNode`, `updateStyles` |
| Constantes | SCREAMING_SNAKE | `MAX_ZOOM`, `DEFAULT_ARTBOARD_WIDTH` |
| Hooks | useXxx | `useSelection`, `useCamera` |
| Fichiers composants | PascalCase.tsx | `LayersPanel.tsx` |
| Fichiers utils/hooks | camelCase.ts | `useCamera.ts`, `coordinates.ts` |
| Fichiers types | camelCase.ts | `nodes.ts`, `document.ts` |

## Types vs Interfaces

- `interface` pour les shapes d'objets extensibles (nodes, store state)
- `type` pour les unions, intersections, et types utilitaires
- Jamais plus de 2 interfaces par fichier

## Generics

- Nommer les generics explicitement : `TNode`, `TCommand`, pas `T`, `U`
- Maximum 2 niveaux de generics imbriqués

## Imports

- Pas d'imports circulaires — le linter le détecte
- Imports de types avec `import type { ... }`
- Barrel exports (`index.ts`) uniquement aux boundaries de packages
