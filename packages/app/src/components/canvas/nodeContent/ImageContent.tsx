import type { MocksceneNode } from '@/types/document';

interface ImageContentProps {
  node: MocksceneNode;
}

function ImageContent({ node }: ImageContentProps) {
  if (!node.imageSrc) return null;

  return (
    <img
      src={node.imageSrc}
      alt={node.name}
      className="pointer-events-none block h-full w-full object-cover select-none"
      draggable={false}
    />
  );
}

export { ImageContent };
