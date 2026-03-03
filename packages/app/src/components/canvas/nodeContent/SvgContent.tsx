import type { MocksceneNode } from '@/types/document';

interface SvgContentProps {
  node: MocksceneNode;
}

function SvgContent({ node }: SvgContentProps) {
  if (!node.textContent) return null;

  return (
    <div
      className="pointer-events-none h-full w-full select-none"
      dangerouslySetInnerHTML={{ __html: node.textContent }}
    />
  );
}

export { SvgContent };
