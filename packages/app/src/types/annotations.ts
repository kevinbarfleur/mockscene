export const ANNOTATION_STATUSES = ['open', 'resolved'] as const;
export type AnnotationStatus = (typeof ANNOTATION_STATUSES)[number];

export const MESSAGE_ROLES = ['user', 'assistant'] as const;
export type MessageRole = (typeof MESSAGE_ROLES)[number];

export interface AnnotationMessage {
  id: string;
  role: MessageRole;
  content: string;
  createdAt: number;
}

export interface AnnotationThread {
  id: string;
  nodeId: string;
  status: AnnotationStatus;
  messages: AnnotationMessage[];
  createdAt: number;
  updatedAt: number;
}
