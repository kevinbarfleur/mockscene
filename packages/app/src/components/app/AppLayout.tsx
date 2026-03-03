import { lazy, Suspense } from 'react';
import { Canvas } from '@/components/canvas/Canvas';
import { LeftSidebar } from '@/components/app/LeftSidebar';
import { RightSidebar } from '@/components/app/RightSidebar';
import { Toolbar } from '@/components/app/Toolbar';
import { useViewModeStore } from '@/stores/viewMode';
import { ScenePreviewPanel } from '@/components/flow/ScenePreviewPanel';

const LazyFlowView = lazy(() =>
  import('@/components/flow/FlowView').then((m) => ({ default: m.FlowView })),
);

function AppLayout() {
  const viewMode = useViewModeStore((s) => s.mode);
  const previewSceneId = useViewModeStore((s) => s.previewSceneId);

  return (
    <div className="flex h-screen w-screen flex-col">
      <Toolbar />
      <div className="flex flex-1 overflow-hidden">
        <LeftSidebar />
        {viewMode === 'canvas' ? (
          <Canvas className="flex-1" />
        ) : (
          <Suspense
            fallback={
              <div className="bg-background text-muted-foreground flex flex-1 items-center justify-center text-sm">
                Loading flow view...
              </div>
            }
          >
            <LazyFlowView />
          </Suspense>
        )}
        {viewMode === 'flow' && previewSceneId && (
          <ScenePreviewPanel sceneId={previewSceneId} />
        )}
        <RightSidebar />
      </div>
    </div>
  );
}

export { AppLayout };
