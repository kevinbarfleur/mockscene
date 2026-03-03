import type { MocksceneNode } from '@/types/document';

interface TextContentProps {
  node: MocksceneNode;
}

function TextContent({ node }: TextContentProps) {
  return (
    <span className="pointer-events-none block select-none">
      {node.textContent ?? ''}
    </span>
  );
}

export { TextContent };
