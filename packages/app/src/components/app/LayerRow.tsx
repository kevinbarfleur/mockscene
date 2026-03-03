import { memo, useCallback } from 'react';
import {
  ChevronRight,
  ChevronDown,
  MessageCircle,
  Eye,
  EyeOff,
  Lock,
  Unlock,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { NODE_TYPE_ICONS } from './nodeIcons';
import type { MocksceneNode } from '@/types/document';

interface LayerRowProps {
  node: MocksceneNode;
  depth: number;
  hasChildren: boolean;
  isCollapsed: boolean;
  isSelected: boolean;
  annotationCount: number;
  onClick: (id: string, e: React.MouseEvent) => void;
  onToggleCollapse: (id: string) => void;
  onToggleVisible: (id: string) => void;
  onToggleLock: (id: string) => void;
}

const INDENT_PX = 16;

const LayerRow = memo(function LayerRow({
  node,
  depth,
  hasChildren,
  isCollapsed,
  isSelected,
  annotationCount,
  onClick,
  onToggleCollapse,
  onToggleVisible,
  onToggleLock,
}: LayerRowProps) {
  const Icon = NODE_TYPE_ICONS[node.type];

  const handleChevronClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onToggleCollapse(node.id);
    },
    [node.id, onToggleCollapse],
  );

  const handleRowClick = useCallback(
    (e: React.MouseEvent) => {
      onClick(node.id, e);
    },
    [node.id, onClick],
  );

  const handleVisibleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onToggleVisible(node.id);
    },
    [node.id, onToggleVisible],
  );

  const handleLockClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      onToggleLock(node.id);
    },
    [node.id, onToggleLock],
  );

  return (
    <button
      type="button"
      onClick={handleRowClick}
      className={cn(
        'group/row flex h-7 w-full items-center gap-1 px-2 text-left text-xs',
        'transition-colors',
        isSelected && 'bg-selected text-selected-foreground',
        !isSelected && 'text-sidebar-foreground hover:bg-hover',
        !node.visible && 'opacity-40',
      )}
      style={{ paddingLeft: depth * INDENT_PX + 8 }}
      data-testid={`layer-row-${node.id}`}
      data-layer-id={node.id}
      aria-selected={isSelected}
    >
      {/* Expand/collapse chevron */}
      {hasChildren ? (
        <span
          role="button"
          tabIndex={-1}
          onClick={handleChevronClick}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.stopPropagation();
              onToggleCollapse(node.id);
            }
          }}
          className="flex h-4 w-4 shrink-0 items-center justify-center rounded hover:bg-accent"
        >
          {isCollapsed ? (
            <ChevronRight className="h-3 w-3" />
          ) : (
            <ChevronDown className="h-3 w-3" />
          )}
        </span>
      ) : (
        <span className="h-4 w-4 shrink-0" />
      )}

      {/* Node type icon */}
      <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />

      {/* Node name */}
      <span className="min-w-0 flex-1 truncate">{node.name}</span>

      {/* Open annotation count */}
      {annotationCount > 0 && (
        <span
          className={cn(
            'flex h-4 shrink-0 items-center gap-0.5 rounded-full px-1',
            'bg-warning/20 text-[10px] font-medium text-warning',
          )}
        >
          <MessageCircle className="h-2.5 w-2.5" />
          {annotationCount}
        </span>
      )}

      <span
        role="button"
        tabIndex={-1}
        onClick={handleVisibleClick}
        className={cn(
          'flex h-4 w-4 shrink-0 items-center justify-center rounded',
          'text-muted-foreground hover:text-foreground',
          node.visible
            ? 'opacity-0 group-hover/row:opacity-100'
            : 'opacity-100',
        )}
        aria-label={node.visible ? 'Hide layer' : 'Show layer'}
      >
        {node.visible ? (
          <Eye className="h-3 w-3" />
        ) : (
          <EyeOff className="h-3 w-3" />
        )}
      </span>

      <span
        role="button"
        tabIndex={-1}
        onClick={handleLockClick}
        className={cn(
          'flex h-4 w-4 shrink-0 items-center justify-center rounded',
          'text-muted-foreground hover:text-foreground',
          node.locked
            ? 'opacity-100'
            : 'opacity-0 group-hover/row:opacity-100',
        )}
        aria-label={node.locked ? 'Unlock layer' : 'Lock layer'}
      >
        {node.locked ? (
          <Lock className="h-3 w-3" />
        ) : (
          <Unlock className="h-3 w-3" />
        )}
      </span>
    </button>
  );
});

export { LayerRow };
