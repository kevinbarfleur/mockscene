import { memo } from 'react';
import type { MocksceneNode } from '@/types/document';
import { computeNodeStyles } from '@/engine/nodeStyles';
import { SceneContent } from './nodeContent/SceneContent';
import { FrameContent } from './nodeContent/FrameContent';
import { TextContent } from './nodeContent/TextContent';
import { ImageContent } from './nodeContent/ImageContent';
import { SvgContent } from './nodeContent/SvgContent';

interface DesignNodeProps {
  node: MocksceneNode;
  nodes: Record<string, MocksceneNode>;
  parentX?: number;
  parentY?: number;
  parentLayoutMode?: 'flow' | 'absolute';
}

const NODE_CONTENT = {
  scene: SceneContent,
  frame: FrameContent,
  text: TextContent,
  image: ImageContent,
  svg: SvgContent,
} as const;

const CLIPPING_TYPES = new Set(['scene', 'frame']);

const DesignNode = memo(function DesignNode({
  node,
  nodes,
  parentX = 0,
  parentY = 0,
  parentLayoutMode,
}: DesignNodeProps) {
  if (!node.visible) return null;

  const Content = NODE_CONTENT[node.type];
  const userStyles = computeNodeStyles(node.styles);

  const isFlowChild = parentLayoutMode === 'flow';
  const isFlowContainer = node.layoutMode === 'flow';

  const clipsChildren = CLIPPING_TYPES.has(node.type);

  // Build style object based on layout mode
  const style: React.CSSProperties = {};

  if (isFlowChild) {
    // Flow child: no absolute positioning, no translate, no contain
    // Width/height from styles if present, else auto
    if (node.width > 0) style.width = node.width;
    if (node.height > 0) style.height = node.height;
    if (clipsChildren) style.overflow = 'hidden';
  } else {
    // Absolute child (default): position absolute + translate3d
    const relX = node.x - parentX;
    const relY = node.y - parentY;
    style.position = 'absolute';
    style.contain = 'layout style paint';
    style.transform = `translate3d(${relX}px, ${relY}px, 0)`;
    style.width = node.width;
    style.height = node.height;
    if (clipsChildren) style.overflow = 'hidden';
  }

  // Flow container defaults: only frames and scenes become flex containers.
  // Scenes default to column (vertical stacking of artboard content).
  // Frames default to row (CSS spec default for display:flex).
  if (isFlowContainer && (node.type === 'frame' || node.type === 'scene')) {
    style.display = 'flex';
    if (node.type === 'scene') {
      style.flexDirection = 'column';
    }
  }

  // User styles spread LAST so inline HTML styles override defaults
  Object.assign(style, userStyles);

  // Determine child layout mode
  const childLayoutMode = isFlowContainer ? 'flow' : undefined;

  return (
    <div
      data-node-id={node.id}
      data-testid={`node-${node.id}`}
      style={style}
    >
      <Content node={node} />
      {node.childrenIds.map((childId) => {
        const child = nodes[childId];
        if (!child) return null;
        return (
          <DesignNode
            key={childId}
            node={child}
            nodes={nodes}
            parentX={node.x}
            parentY={node.y}
            parentLayoutMode={childLayoutMode}
          />
        );
      })}
    </div>
  );
});

export { DesignNode };
