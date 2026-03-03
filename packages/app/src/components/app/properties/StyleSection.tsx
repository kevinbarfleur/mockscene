import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsiblePanel,
} from '@/components/ui/collapsible';
import { commitStyleEdit } from '@/hooks/usePropertyCommit';
import type { StyleEntry } from './styleCategories';

// --- CSS Variable hover-highlight context ---

interface HoveredVariableState {
  hovered: string | null;
  setHovered: (v: string | null) => void;
}

const HoveredVariableContext = createContext<HoveredVariableState>({
  hovered: null,
  setHovered: () => {},
});

function HoveredVariableProvider({ children }: { children: React.ReactNode }) {
  const [hovered, setHovered] = useState<string | null>(null);
  return (
    <HoveredVariableContext value={{ hovered, setHovered }}>
      {children}
    </HoveredVariableContext>
  );
}

/** Extract `--name` from `var(--name)` or `var(--name, fallback)`. Returns null if not a var(). */
function extractVarName(value: string | number): string | null {
  if (typeof value !== 'string') return null;
  const match = /^var\(\s*(--[\w-]+)/.exec(value.trim());
  return match?.[1] ?? null;
}

interface StyleSectionProps {
  title: string;
  entries: StyleEntry[];
  nodeId: string;
  locked: boolean;
}

const COLOR_FUNC_RE = /^(#|rgb|rgba|hsl|hsla|oklch|oklab|var\(--)/;
const NAMED_COLORS = new Set([
  'transparent', 'currentcolor', 'inherit',
  'red', 'blue', 'green', 'yellow', 'orange', 'purple', 'pink',
  'brown', 'black', 'white', 'gray', 'grey', 'cyan', 'magenta',
  'navy', 'teal', 'aqua', 'coral', 'crimson', 'gold', 'indigo',
  'lime', 'maroon', 'olive', 'salmon', 'silver', 'tan', 'violet',
]);

/**
 * Detect if a CSS value looks like a color.
 * Returns { isColor, canRender } — var() values are color-like but can't render a swatch.
 */
function colorInfo(value: string | number): { isColor: boolean; canRender: boolean } {
  if (typeof value !== 'string') return { isColor: false, canRender: false };
  const trimmed = value.trim().toLowerCase();
  if (NAMED_COLORS.has(trimmed)) return { isColor: true, canRender: true };
  if (trimmed.startsWith('var(--')) return { isColor: true, canRender: false };
  if (COLOR_FUNC_RE.test(trimmed)) return { isColor: true, canRender: true };
  return { isColor: false, canRender: false };
}

interface StyleRowProps {
  entry: StyleEntry;
  nodeId: string;
  locked: boolean;
}

const StyleRow = React.memo(function StyleRow({ entry, nodeId, locked }: StyleRowProps) {
  const valueStr = String(entry.value);
  const color = colorInfo(entry.value);
  const { hovered, setHovered } = useContext(HoveredVariableContext);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(valueStr);
  const snapshotRef = useRef(valueStr);
  const inputRef = useRef<HTMLInputElement>(null);
  const editable = !entry.inherited && !locked;

  // Sync from external changes (undo/redo, MCP)
  useEffect(() => {
    if (!editing) {
      setDraft(valueStr);
    }
  }, [valueStr, editing]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const commit = useCallback(() => {
    commitStyleEdit(nodeId, entry.property, snapshotRef.current, draft.trim(), entry.sourceProperties);
    setEditing(false);
  }, [draft, nodeId, entry.property, entry.sourceProperties]);

  const handleValueClick = useCallback(() => {
    if (!editable) return;
    snapshotRef.current = valueStr;
    setDraft(valueStr);
    setEditing(true);
  }, [editable, valueStr]);

  const handleBlur = useCallback(() => {
    commit();
  }, [commit]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.currentTarget.blur();
      } else if (e.key === 'Escape') {
        setDraft(snapshotRef.current);
        setEditing(false);
      }
    },
    [],
  );

  // Determine if this row defines or references a CSS variable
  const isDefinition = entry.property.startsWith('--');
  const varRef = extractVarName(entry.value);
  const varName = isDefinition ? entry.property : varRef;

  // Is this row highlighted because of the currently hovered variable?
  const isHighlighted =
    hovered !== null &&
    ((isDefinition && entry.property === hovered) ||
      (varRef !== null && varRef === hovered));

  const handleMouseEnter = varName
    ? () => setHovered(varName)
    : undefined;

  const handleMouseLeave = varName
    ? () => setHovered(null)
    : undefined;

  return (
    <div
      className={cn(
        'flex items-center justify-between gap-2 py-0.5 transition-colors duration-75',
        entry.inherited && 'opacity-50',
        isHighlighted && 'bg-muted rounded-sm',
      )}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="flex shrink-0 items-center gap-1">
        <span className="text-[10px] text-muted-foreground" title={entry.property}>
          {entry.property}
        </span>
        {entry.inherited && (
          <span className="rounded bg-muted px-1 py-px text-[8px] text-muted-foreground">
            inherited
          </span>
        )}
      </div>
      <div className="flex min-w-0 items-center gap-1">
        {color.isColor && color.canRender && (
          <span
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm border border-border"
            style={{ backgroundColor: valueStr }}
          />
        )}
        {editing ? (
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            className={cn(
              'min-w-0 flex-1 rounded px-1 py-0.5 font-mono text-[10px] outline-none',
              'bg-muted text-foreground ring-1 ring-ring',
            )}
          />
        ) : (
          <span
            className={cn(
              'truncate font-mono text-[10px] text-foreground',
              editable && 'cursor-text',
            )}
            title={valueStr}
            onClick={handleValueClick}
          >
            {valueStr}
          </span>
        )}
      </div>
    </div>
  );
});

function StyleSection({ title, entries, nodeId, locked }: StyleSectionProps) {
  return (
    <Collapsible defaultOpen>
      <CollapsibleTrigger
        className={cn(
          'flex w-full items-center justify-between px-3 py-1.5',
          'hover:bg-accent/50',
        )}
      >
        <span className="text-[11px] font-medium text-muted-foreground">
          {title}
        </span>
        <ChevronRight className="h-3 w-3 text-muted-foreground transition-transform duration-200 data-[panel-open]:rotate-90" />
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <div className="flex flex-col px-3 pb-2">
          {entries.map((entry) => (
            <StyleRow key={entry.property} entry={entry} nodeId={nodeId} locked={locked} />
          ))}
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
}

export { StyleSection, HoveredVariableProvider };
