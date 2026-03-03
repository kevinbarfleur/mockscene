import type { MocksceneNode } from '@/types/document';

interface SceneContentProps {
  node: MocksceneNode;
}

function SceneContent({ node }: SceneContentProps) {
  return (
    <>
      <div
        className="pointer-events-none absolute -top-6 left-0 truncate text-xs text-foreground/60 select-none"
        style={{ maxWidth: node.width }}
      >
        {node.name}
      </div>
      <div
        className="absolute inset-0 -z-10 rounded-sm shadow-md"
        style={{ backgroundColor: node.styles['background-color'] as string ?? '#ffffff' }}
      />
    </>
  );
}

export { SceneContent };
