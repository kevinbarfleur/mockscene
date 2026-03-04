import { useCallback, useEffect, useMemo } from 'react';
import {
  ReactFlow,
  useNodesState,
  useEdgesState,
  useReactFlow,
} from '@xyflow/react';
import type { Node, Edge, OnSelectionChangeParams } from '@xyflow/react';
import dagre from 'dagre';
import '@xyflow/react/dist/style.css';
import './flowTheme.css';
import { useDocumentStore } from '@/stores/document';
import { useSelectionStore } from '@/stores/selection';
import { useViewModeStore } from '@/stores/viewMode';
import { getAncestorScene } from '@/engine/flowGraph';
import { resolveArrowColor } from '@/types/arrows';
import type { MocksceneNode } from '@/types/document';
import { SceneFlowNode } from './SceneFlowNode';
import type { SceneNodeData } from './SceneFlowNode';

type SceneNode = Node<SceneNodeData, 'scene'>;

function hasDescendantNotes(
  sceneId: string,
  nodes: Record<string, MocksceneNode>,
): boolean {
  const scene = nodes[sceneId];
  if (!scene) return false;
  if (scene.note) return true;
  const stack = [...scene.childrenIds];
  while (stack.length > 0) {
    const id = stack.pop();
    if (!id) continue;
    const child = nodes[id];
    if (!child) continue;
    if (child.note) return true;
    stack.push(...child.childrenIds);
  }
  return false;
}

const NODE_TYPES = { scene: SceneFlowNode } as const;

const NODE_WIDTH = 160;
const NODE_HEIGHT = 100;

function layoutWithDagre(nodes: SceneNode[], edges: Edge[]): SceneNode[] {
  const g = new dagre.graphlib.Graph();
  g.setDefaultEdgeLabel(() => ({}));
  g.setGraph({ rankdir: 'LR', ranksep: 80, nodesep: 40 });

  for (const node of nodes) {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT });
  }
  for (const edge of edges) {
    g.setEdge(edge.source, edge.target);
  }

  dagre.layout(g);

  return nodes.map((node) => {
    const pos = g.node(node.id);
    return {
      ...node,
      position: {
        x: pos.x - NODE_WIDTH / 2,
        y: pos.y - NODE_HEIGHT / 2,
      },
    };
  });
}

const EMPTY_NODES: Record<string, import('@/types/document').MocksceneNode> = {};

/** Register ReactFlow's fitView into the viewMode store so the toolbar can call it. */
function FlowFitViewRegistrar() {
  const { fitView } = useReactFlow();
  const setFlowFitView = useViewModeStore((s) => s.setFlowFitView);

  useEffect(() => {
    setFlowFitView(() => fitView({ padding: 0.1 }));
    return () => setFlowFitView(null);
  }, [fitView, setFlowFitView]);

  return null;
}

function FlowView() {
  const allNodes = useDocumentStore(
    (s) => s.document.pages[s.activePageIndex]?.nodes ?? EMPTY_NODES,
  );
  const arrows = useDocumentStore(
    (s) => s.document.pages[s.activePageIndex]?.arrows ?? [],
  );
  const flowPositions = useDocumentStore(
    (s) => s.document.pages[s.activePageIndex]?.flowPositions,
  );
  const setFlowPosition = useDocumentStore((s) => s.setFlowPosition);
  const select = useSelectionStore((s) => s.select);
  const clearSelection = useSelectionStore((s) => s.clearSelection);
  const setPreviewSceneId = useViewModeStore((s) => s.setPreviewSceneId);

  const { initialNodes, initialEdges } = useMemo(() => {
    // Collect scene nodes
    const scenes: SceneNode[] = [];
    for (const node of Object.values(allNodes)) {
      if (node.type !== 'scene') continue;
      scenes.push({
        id: node.id,
        type: 'scene',
        position: { x: 0, y: 0 },
        data: {
          label: node.name,
          width: node.width,
          height: node.height,
          hasNotes: hasDescendantNotes(node.id, allNodes),
        },
      });
    }

    // Build edges from arrows, lifted to scene level
    const edgeMap = new Map<string, Edge>();
    for (const arrow of arrows) {
      const srcScene = getAncestorScene(arrow.sourceId, allNodes);
      const tgtScene = getAncestorScene(arrow.targetId, allNodes);
      if (!srcScene || !tgtScene || srcScene === tgtScene) continue;
      const key = `${srcScene}->${tgtScene}`;
      if (edgeMap.has(key)) continue;
      edgeMap.set(key, {
        id: arrow.id,
        source: srcScene,
        target: tgtScene,
        label: arrow.label,
        style: { stroke: resolveArrowColor(arrow.color) },
        animated: arrow.animated !== false,
      });
    }
    const edges = [...edgeMap.values()];

    // Layout with dagre as fallback
    const laidOut = layoutWithDagre(scenes, edges);

    // Override with persisted flow positions where available
    if (flowPositions) {
      for (const node of laidOut) {
        const saved = flowPositions[node.id];
        if (saved) {
          node.position = { x: saved.x, y: saved.y };
        }
      }
    }

    return { initialNodes: laidOut, initialEdges: edges };
  }, [allNodes, arrows, flowPositions]);

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Sync when data changes
  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [initialNodes, initialEdges, setNodes, setEdges]);

  const handleSelectionChange = useCallback(
    (params: OnSelectionChangeParams) => {
      const selectedNodeIds = params.nodes.map((n) => n.id);
      if (selectedNodeIds.length === 0) {
        clearSelection();
      } else if (selectedNodeIds.length === 1 && selectedNodeIds[0]) {
        select(selectedNodeIds[0]);
      }
    },
    [select, clearSelection],
  );

  const handleNodeClick = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      select(node.id);
      setPreviewSceneId(node.id);
    },
    [select, setPreviewSceneId],
  );

  const handleNodeDragStop = useCallback(
    (_event: React.MouseEvent, node: Node) => {
      setFlowPosition(node.id, node.position.x, node.position.y);
    },
    [setFlowPosition],
  );

  return (
    <div className="mockscene-flow flex-1 h-full min-w-0">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onSelectionChange={handleSelectionChange}
        onNodeClick={handleNodeClick}
        onNodeDragStop={handleNodeDragStop}
        nodeTypes={NODE_TYPES}
        fitView
        proOptions={{ hideAttribution: true }}
        nodesConnectable={false}
        edgesFocusable={false}
        panOnScroll
        zoomOnScroll={false}
        zoomActivationKeyCode="Meta"
      >
        <FlowFitViewRegistrar />
      </ReactFlow>
    </div>
  );
}

export { FlowView };
