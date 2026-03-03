import { useCallback } from 'react';
import {
  LayoutDashboardIcon,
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
import { useStoryboardStore } from '@/stores/storyboard';
import { useViewModeStore } from '@/stores/viewMode';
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
  const bridgeStatus = useBridgeStatus();
  const { mode, cycleTheme } = useTheme();
  const ThemeIcon = THEME_ICONS[mode];
  const viewMode = useViewModeStore((s) => s.mode);
  const setViewMode = useViewModeStore((s) => s.setMode);

  const handleViewModeChange = useCallback(
    (nextMode: ViewMode) => {
      setViewMode(nextMode);
    },
    [setViewMode],
  );

  const handleAutoArrange = useCallback(async () => {
    const { handleAutoLayout } = await import('@/bridge/handlers');
    await handleAutoLayout({});
  }, []);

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
          className="text-muted-foreground hover:text-foreground inline-flex size-7 cursor-pointer items-center justify-center rounded-md transition-colors"
          onClick={handleAutoArrange}
          title="Auto-arrange scenes"
          aria-label="Auto-arrange scenes"
        >
          <LayoutDashboardIcon className="size-3.5" />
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
      </div>
    </header>
  );
}

export { Toolbar };
