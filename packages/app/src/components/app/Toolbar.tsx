import { useCallback, useEffect, useState } from 'react';
import {
  CheckIcon,
  KeyboardIcon,
  LoaderIcon,
  Maximize2Icon,
  PlusIcon,
  SunIcon,
  MoonIcon,
  MonitorIcon,
  SquareIcon,
  WorkflowIcon,
} from 'lucide-react';
import { useBridgeStatus } from '@/hooks/useBridgeStatus';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/utils';
import { useDocumentStore } from '@/stores/document';
import { useStoryboardStore } from '@/stores/storyboard';
import { useViewModeStore } from '@/stores/viewMode';
import { useViewportStore } from '@/stores/viewport';
import { useShortcutsDialogStore } from '@/stores/shortcuts';
import type { ViewMode } from '@/stores/viewMode';
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectPopup,
  SelectItem,
  SelectSeparator,
} from '@/components/ui/select';

const STATUS_COLORS = {
  connected: 'bg-success',
  connecting: 'bg-warning',
  disconnected: 'bg-destructive',
} as const;

const THEME_ICONS = {
  light: SunIcon,
  dark: MoonIcon,
  system: MonitorIcon,
} as const;

const THEME_LABELS = {
  light: 'Light mode',
  dark: 'Dark mode',
  system: 'System theme',
} as const;

const STATUS_LABELS = {
  connected: 'MCP connected',
  connecting: 'MCP connecting…',
  disconnected: 'MCP disconnected',
} as const;

interface ToolbarProps {
  className?: string;
}

function Toolbar({ className }: ToolbarProps) {
  const storyboards = useStoryboardStore((s) => s.storyboards);
  const activeSlug = useStoryboardStore((s) => s.activeSlug);
  const switching = useStoryboardStore((s) => s.switching);
  const isSaving = useStoryboardStore((s) => s.isSaving);
  const lastSaved = useStoryboardStore((s) => s.lastSaved);
  const bridgeStatus = useBridgeStatus();
  const { mode, cycleTheme } = useTheme();
  const ThemeIcon = THEME_ICONS[mode];
  const viewMode = useViewModeStore((s) => s.mode);
  const setViewMode = useViewModeStore((s) => s.setMode);
  const zoom = useViewportStore((s) => s.camera.z);
  const zoomToActual = useViewportStore((s) => s.zoomToActual);
  // Show "Saved" for 2s after each save
  const [showSaved, setShowSaved] = useState(false);
  useEffect(() => {
    if (!lastSaved) return;
    setShowSaved(true);
    const timer = setTimeout(() => setShowSaved(false), 2_000);
    return () => clearTimeout(timer);
  }, [lastSaved]);

  const handleViewModeChange = useCallback(
    (nextMode: ViewMode) => {
      setViewMode(nextMode);
    },
    [setViewMode],
  );

  const handleFitView = useCallback(() => {
    if (viewMode === 'flow') {
      const flowFitView = useViewModeStore.getState().flowFitView;
      if (flowFitView) flowFitView();
      return;
    }
    // Canvas mode: compute bounding box of all scenes, then fit
    const viewport = document.querySelector<HTMLElement>('[data-testid="canvas-viewport"]');
    if (!viewport) return;
    const rect = viewport.getBoundingClientRect();
    const state = useDocumentStore.getState();
    const page = state.document.pages[state.activePageIndex];
    if (!page) return;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const node of Object.values(page.nodes)) {
      if (node.type !== 'scene') continue;
      minX = Math.min(minX, node.x);
      minY = Math.min(minY, node.y);
      maxX = Math.max(maxX, node.x + node.width);
      maxY = Math.max(maxY, node.y + node.height);
    }
    if (minX < Infinity) {
      useViewportStore.getState().zoomToFit(rect.width, rect.height, { minX, minY, maxX, maxY });
    }
  }, [viewMode]);

  const handleStoryboardChange = useCallback(async (value: string | null) => {
    if (!value) return;
    if (value === '__new__') {
      const { createStoryboard, switchStoryboard } = await import('@/stores/persistence');
      const slug = await createStoryboard('Untitled');
      if (slug) {
        await switchStoryboard(slug);
      }
      return;
    }
    const { switchStoryboard } = await import('@/stores/persistence');
    await switchStoryboard(value);
  }, []);

  return (
    <header
      className={cn(
        'flex h-10 items-center border-b border-border bg-background px-3',
        className,
      )}
      data-testid="toolbar"
    >
      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold tracking-tight">Mockscene</span>
        <span className="text-muted-foreground text-xs">/</span>
        <Select
          value={activeSlug ?? ''}
          onValueChange={handleStoryboardChange}
          disabled={switching}
        >
          <SelectTrigger
            size="sm"
            className="h-6 min-h-0 min-w-24 max-w-48 border-none bg-transparent px-1.5 shadow-none"
          >
            <SelectValue placeholder="Select storyboard" />
          </SelectTrigger>
          <SelectPopup>
            {storyboards.map((storyboard) => (
              <SelectItem key={storyboard.slug} value={storyboard.slug}>
                {storyboard.name}
              </SelectItem>
            ))}
            {storyboards.length > 0 && <SelectSeparator />}
            <SelectItem value="__new__">
              <span className="flex items-center gap-1.5">
                <PlusIcon className="size-3.5" />
                New storyboard
              </span>
            </SelectItem>
          </SelectPopup>
        </Select>
        <span
          className={cn('h-2 w-2 rounded-full', STATUS_COLORS[bridgeStatus])}
          title={STATUS_LABELS[bridgeStatus]}
          aria-label={STATUS_LABELS[bridgeStatus]}
        />
        {isSaving && (
          <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
            <LoaderIcon className="size-3 animate-spin" />
            Saving…
          </span>
        )}
        {!isSaving && showSaved && (
          <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
            <CheckIcon className="size-3" />
            Saved
          </span>
        )}
      </div>

      <div className="ml-auto flex items-center gap-0.5">
        <div className="bg-muted flex items-center gap-0 rounded-md p-0.5" role="radiogroup" aria-label="View mode">
          <button
            type="button"
            role="radio"
            aria-checked={viewMode === 'canvas'}
            className={cn(
              'inline-flex size-6 cursor-pointer items-center justify-center rounded transition-colors',
              viewMode === 'canvas'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
            onClick={() => handleViewModeChange('canvas')}
            title="Canvas view"
            aria-label="Canvas view"
          >
            <SquareIcon className="size-3" />
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={viewMode === 'flow'}
            className={cn(
              'inline-flex size-6 cursor-pointer items-center justify-center rounded transition-colors',
              viewMode === 'flow'
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
            onClick={() => handleViewModeChange('flow')}
            title="Flow view"
            aria-label="Flow view"
          >
            <WorkflowIcon className="size-3" />
          </button>
        </div>
        <div className="bg-border mx-1 h-4 w-px" />
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground inline-flex min-w-[3.5rem] cursor-pointer items-center justify-center rounded-md px-1.5 text-xs tabular-nums transition-colors"
          onClick={() => zoomToActual()}
          title="Reset to 100%"
          aria-label={`Zoom: ${String(Math.round(zoom * 100))}%`}
        >
          {Math.round(zoom * 100)}%
        </button>
        <div className="bg-border mx-1 h-4 w-px" />
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground inline-flex size-7 cursor-pointer items-center justify-center rounded-md transition-colors"
          onClick={handleFitView}
          title="Fit view"
          aria-label="Fit view"
        >
          <Maximize2Icon className="size-3.5" />
        </button>
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground inline-flex size-7 cursor-pointer items-center justify-center rounded-md transition-colors"
          onClick={cycleTheme}
          title={THEME_LABELS[mode]}
          aria-label={THEME_LABELS[mode]}
        >
          <ThemeIcon className="size-3.5" />
        </button>
        <button
          type="button"
          className="text-muted-foreground hover:text-foreground inline-flex size-7 cursor-pointer items-center justify-center rounded-md transition-colors"
          onClick={useShortcutsDialogStore.getState().toggle}
          title="Keyboard shortcuts (?)"
          aria-label="Keyboard shortcuts"
        >
          <KeyboardIcon className="size-3.5" />
        </button>
      </div>
    </header>
  );
}

export { Toolbar };
