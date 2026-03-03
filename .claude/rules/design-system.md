# Design System — Règles (coss ui)

## Source de vérité

L'UI de l'application Mockscene utilise **coss.com/ui** exclusivement.
Aucun autre système de composants (shadcn, Radix direct, MUI, Ant) n'est autorisé.

## Architecture des composants

```
src/components/
  ui/          ← Composants coss ui copiés (NE PAS MODIFIER)
  app/         ← Composants applicatifs Mockscene (utilisent ui/)
  canvas/      ← Composants canvas (ne dépendent PAS de coss ui)
```

### Composants ui/ (coss ui)

- Copiés via `npx shadcn@latest add @coss/<nom>`
- **NE JAMAIS MODIFIER** directement ces fichiers
- Si besoin de customisation : créer un wrapper dans `components/app/`
- Tous utilisent `"use client"` directive
- Tous utilisent `data-slot` pour l'identification
- Pattern `render` prop pour le polymorphisme (pas `asChild`)

### Import convention

```tsx
// OUI
import { Button } from '@/components/ui/button';
import { Dialog, DialogTrigger, DialogPopup } from '@/components/ui/dialog';

// NON
import { Button } from '@base-ui/react';
import { Button } from 'some-other-lib';
```

## Theming

### Tokens CSS obligatoires

Utiliser UNIQUEMENT les tokens CSS variables pour les couleurs :

```tsx
// OUI
className="bg-background text-foreground border-border"
className="text-muted-foreground"
className="bg-destructive text-destructive-foreground"

// NON
className="bg-white text-gray-900 border-gray-200"
style={{ color: '#333' }}
```

### Tokens disponibles

| Token | Usage |
|-------|-------|
| `background` / `foreground` | Fond et texte principal |
| `primary` / `primary-foreground` | Actions principales |
| `secondary` / `secondary-foreground` | Actions secondaires |
| `muted` / `muted-foreground` | Éléments atténués |
| `accent` / `accent-foreground` | Surbrillance hover |
| `destructive` / `destructive-foreground` | Actions destructives |
| `info` / `success` / `warning` | Statuts (+ foreground) |
| `border` / `input` / `ring` | Bordures et focus |
| `sidebar` / `card` / `popover` | Surfaces (+ foreground) |

### Light/Dark mode

- Implémenté via class-based toggling (`.dark` sur `<html>`)
- Utiliser `next-themes` ou équivalent compatible Vite
- Custom variant Tailwind : `@custom-variant dark (&:is(.dark *))`
- **TOUJOURS** tester les deux modes après une modification UI

## Utilitaire cn()

```typescript
import { cn } from '@/lib/utils';

// Toujours utiliser cn() pour merger les classes
<div className={cn('base-classes', conditional && 'conditional-class', className)} />
```

## Variants (cva)

Pour les composants applicatifs avec des variantes :

```typescript
import { cva, type VariantProps } from 'class-variance-authority';

const panelVariants = cva('base-classes', {
  variants: {
    position: { left: '...', right: '...' },
    size: { sm: '...', md: '...', lg: '...' },
  },
  defaultVariants: { position: 'left', size: 'md' },
});
```

## Obligation d'utiliser les composants coss ui existants

**NON-NÉGOCIABLE** : Quand un composant coss.com/ui existe pour un besoin donné (Collapsible, Accordion, Dialog, Tabs, etc.), il **DOIT** être utilisé. Pas de CSS custom, pas de réimplémentation maison, même si c'est "plus simple" ou "plus léger".

- Si le composant n'est pas encore installé → l'installer via `pnpm dlx shadcn@latest add @coss/<nom>`
- Si le composant nécessite des dépendances → les installer sans hésiter
- La cohérence du projet prime sur la légèreté

### Composants disponibles (51)

Accordion, Alert, Alert Dialog, Autocomplete, Avatar, Badge, Breadcrumb, Button, Calendar, Card, Checkbox, Checkbox Group, Collapsible, Combobox, Command, Date Picker, Dialog, Empty, Field, Fieldset, Form, Frame, Group, Input, Input Group, Kbd, Label, Menu, Meter, Number Field, Pagination, Popover, Preview Card, Progress, Radio Group, Scroll Area, Select, Separator, Sheet, Sidebar, Skeleton, Spinner, Switch, Table, Tabs, Textarea, Toast, Toggle, Toggle Group, Toolbar, Tooltip

## Icônes

- **lucide-react** uniquement (déjà inclus dans coss ui)
- Pas d'emojis comme icônes
- Pas de bibliothèques d'icônes supplémentaires

## Responsive

- Desktop-first (l'app est un outil desktop)
- Breakpoint `sm:` pour ajustements si nécessaire
- Pas de design mobile en v1

## Accessibilité

- Les composants coss ui gèrent l'accessibilité via Base UI
- **TOUJOURS** fournir des labels ARIA sur les boutons icon-only
- **TOUJOURS** supporter la navigation clavier dans les panneaux
- Contraste WCAG AA minimum sur tout le texte
