import { X } from 'lucide-react';
import { useDocumentStore } from '@/stores/document';
import { useViewModeStore } from '@/stores/viewMode';
import { ScenePreviewCanvas } from './ScenePreviewCanvas';

interface ScenePreviewPanelProps {
  sceneId: string;
}

const EMPTY_NODES: Record<string, import('@/types/document').MocksceneNode> = {};

function ScenePreviewPanel({ sceneId }: ScenePreviewPanelProps) {
  const setPreviewSceneId = useViewModeStore((s) => s.setPreviewSceneId);
  const nodes = useDocumentStore(
    (s) => s.document.pages[s.activePageIndex]?.nodes ?? EMPTY_NODES,
  );
  const scene = nodes[sceneId];
  const sceneName = scene?.name ?? 'Scene';

  return (
    <div className="flex w-[520px] shrink-0 flex-col border-l border-border bg-background">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <span className="max-w-[440px] truncate text-sm font-medium text-foreground">
          {sceneName}
        </span>
        <button
          type="button"
          onClick={() => setPreviewSceneId(null)}
          className="flex h-6 w-6 items-center justify-center rounded text-muted-foreground hover:bg-accent hover:text-accent-foreground"
          aria-label="Close preview"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Preview canvas */}
      <div className="flex-1 overflow-hidden">
        <ScenePreviewCanvas sceneId={sceneId} />
      </div>
    </div>
  );
}

export { ScenePreviewPanel };
