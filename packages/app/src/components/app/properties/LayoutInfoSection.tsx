import { Eye, EyeOff, Lock, Unlock, Layers } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { MocksceneNode } from '@/types/document';

interface LayoutInfoSectionProps {
  node: MocksceneNode;
}

function InfoRow({
  icon: Icon,
  label,
  muted,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  muted?: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <Icon
        className={cn(
          'h-3 w-3 shrink-0',
          muted ? 'text-muted-foreground/50' : 'text-muted-foreground',
        )}
      />
      <span
        className={cn(
          'text-[11px]',
          muted ? 'text-muted-foreground/50' : 'text-foreground',
        )}
      >
        {label}
      </span>
    </div>
  );
}

function LayoutInfoSection({ node }: LayoutInfoSectionProps) {
  const layoutMode = node.layoutMode ?? 'absolute';

  return (
    <div className="flex flex-col gap-1.5 px-3 py-2.5">
      {/* Layout mode badge */}
      <div className="flex items-center gap-2">
        <span
          className={cn(
            'rounded px-1.5 py-0.5 text-[10px] font-medium',
            layoutMode === 'flow'
              ? 'bg-info/15 text-info-foreground'
              : 'bg-muted text-muted-foreground',
          )}
        >
          {layoutMode === 'flow' ? 'Flow' : 'Absolute'}
        </span>
        {node.childrenIds.length > 0 && (
          <div className="flex items-center gap-1 text-muted-foreground">
            <Layers className="h-3 w-3" />
            <span className="text-[10px]">
              {node.childrenIds.length} children
            </span>
          </div>
        )}
      </div>

      {/* Visibility + Lock */}
      <div className="flex items-center gap-4">
        <InfoRow
          icon={node.visible ? Eye : EyeOff}
          label={node.visible ? 'Visible' : 'Hidden'}
          muted={!node.visible}
        />
        <InfoRow
          icon={node.locked ? Lock : Unlock}
          label={node.locked ? 'Locked' : 'Unlocked'}
          muted={!node.locked}
        />
      </div>
    </div>
  );
}

export { LayoutInfoSection };
