# Skill : Design System (coss ui)

## Vue d'ensemble

L'UI de l'application Mockscene utilise **coss.com/ui** :
- Fondation : **Base UI** (MUI team) — primitives accessibles
- Styling : **Tailwind CSS v4** — `@theme inline`, CSS variables
- Pattern : copy-paste ownership (comme shadcn/ui)
- CLI : `npx shadcn@latest add @coss/<component>`

## Installation d'un composant

```bash
# Installer un composant
npx shadcn@latest add @coss/button
npx shadcn@latest add @coss/dialog
npx shadcn@latest add @coss/sidebar

# Installer tous les composants
npx shadcn@latest add @coss/ui
```

Les fichiers sont copiés dans `src/components/ui/`.

## Dépendances requises

| Package | Usage |
|---------|-------|
| `@base-ui/react` | Primitives accessibles |
| `class-variance-authority` | Variants (cva) |
| `clsx` | Composition de classes |
| `tailwind-merge` | Merge intelligent Tailwind |
| `lucide-react` | Icônes |
| `tailwindcss` v4 | Framework CSS |

## Utilitaire cn()

```typescript
// src/lib/utils.ts
import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

## Patterns de composants

### Pattern simple (useRender)

```tsx
"use client";
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const variants = cva('base-classes', {
  variants: { size: { sm: '...', md: '...' } },
  defaultVariants: { size: 'md' },
});

interface Props extends React.HTMLAttributes<HTMLDivElement> {
  size?: VariantProps<typeof variants>['size'];
}

function MyComponent({ className, size, ...props }: Props) {
  return <div className={cn(variants({ size }), className)} {...props} />;
}

export { MyComponent };
```

### Pattern compound (Dialog, Select, etc.)

```tsx
import {
  Dialog, DialogTrigger, DialogPopup,
  DialogHeader, DialogTitle, DialogDescription,
  DialogPanel, DialogFooter, DialogClose,
} from '@/components/ui/dialog';

<Dialog>
  <DialogTrigger>Open</DialogTrigger>
  <DialogPopup>
    <DialogHeader>
      <DialogTitle>Title</DialogTitle>
      <DialogDescription>Description</DialogDescription>
    </DialogHeader>
    <DialogPanel>Content</DialogPanel>
    <DialogFooter>
      <DialogClose>Cancel</DialogClose>
    </DialogFooter>
  </DialogPopup>
</Dialog>
```

### Polymorphisme (render prop, PAS asChild)

```tsx
// coss ui utilise le pattern render de Base UI
<Button render={<a href="/about" />}>About</Button>

// PAS le pattern asChild de Radix
// <Button asChild><a href="/about">About</a></Button>  ← INTERDIT
```

## Tokens CSS

### Définition (globals.css)

```css
@import "tailwindcss";
@custom-variant dark (&:is(.dark *));

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  /* ... tous les tokens ... */
}

:root {
  --radius: 0.625rem;
  --background: var(--color-white);
  --foreground: var(--color-neutral-800);
  --primary: var(--color-neutral-800);
  --primary-foreground: var(--color-neutral-50);
  --border: --alpha(var(--color-black) / 8%);
  --input: --alpha(var(--color-black) / 10%);
  /* ... */
}

.dark {
  --background: color-mix(in srgb, var(--color-neutral-950) 96%, var(--color-white));
  --foreground: var(--color-neutral-100);
  --primary: var(--color-neutral-100);
  --primary-foreground: var(--color-neutral-800);
  --border: --alpha(var(--color-white) / 6%);
  /* ... */
}
```

### Usage dans les composants

```tsx
// TOUJOURS utiliser les tokens
<div className="bg-background text-foreground border-border" />
<span className="text-muted-foreground" />
<button className="bg-primary text-primary-foreground" />
<div className="bg-destructive text-destructive-foreground" />

// JAMAIS de couleurs hardcodées
// ❌ className="bg-white text-gray-900"
// ❌ style={{ color: '#333' }}
```

## Dark mode

- Class-based : `.dark` sur `<html>`
- Compatible `next-themes` ou implémentation custom
- Custom variant : `@custom-variant dark (&:is(.dark *))`
- Test obligatoire des deux modes après chaque modification UI

## Composants pertinents pour Mockscene

| Composant | Usage |
|-----------|-------|
| Sidebar | Panels gauche/droite |
| Scroll Area | Conteneurs scrollables |
| Tabs | Onglets properties panel |
| Input / Number Field | Édition propriétés |
| Select | Sélection font, align, etc. |
| Button | Actions toolbar |
| Tooltip | Labels boutons |
| Menu | Context menu (clic droit) |
| Dialog | Confirmations |
| Separator | Divisions de sections |
| Toggle / Toggle Group | Outils toolbar |
| Kbd | Raccourcis dans les menus |
| Slider | Opacity, rotation |
| Popover | Color picker, etc. |

## Attributs data-slot

Tous les composants coss ui utilisent `data-slot` pour l'identification :
```html
<button data-slot="button" />
<input data-slot="input" />
<div data-slot="dialog-popup" />
```

Ne PAS supprimer ces attributs — ils sont utilisés pour le styling et le debug.
