import type { FlowArrow } from './arrows';

export const NODE_TYPES = ['scene', 'frame', 'text', 'image', 'svg'] as const;
export type NodeType = (typeof NODE_TYPES)[number];

export interface MocksceneNode {
  id: string;
  type: NodeType;
  name: string;
  parentId: string | null;
  childrenIds: string[];
  styles: Record<string, string | number>;
  visible: boolean;
  locked: boolean;
  layoutMode?: 'flow' | 'absolute';
  className?: string;
  textContent?: string;
  imageSrc?: string;
  note?: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface GlobalNote {
  id: string;
  title: string;
  content: string;
  createdAt: number;
  updatedAt: number;
}

export interface MockscenePage {
  id: string;
  name: string;
  nodes: Record<string, MocksceneNode>;
  rootIds: string[];
  arrows?: FlowArrow[];
  flowPositions?: Record<string, { x: number; y: number }>;
  globalNotes?: GlobalNote[];
}

export interface MocksceneDocument {
  id: string;
  name: string;
  pages: MockscenePage[];
  fonts: string[];
}
