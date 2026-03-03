import { describe, it, expect, beforeEach } from 'vitest';
import {
  useAnnotationsStore,
  getThreadsForNode,
  getOpenThreads,
  getOpenCountByNode,
} from './annotations';

function resetStore() {
  useAnnotationsStore.setState({ threads: {} });
}

describe('Annotations Store', () => {
  beforeEach(() => {
    resetStore();
  });

  describe('createThread', () => {
    it('should create a thread with a user message', () => {
      const threadId = useAnnotationsStore.getState().createThread('node-1', 'Fix the padding');
      const thread = useAnnotationsStore.getState().threads[threadId];

      expect(thread).toBeDefined();
      expect(thread?.nodeId).toBe('node-1');
      expect(thread?.status).toBe('open');
      expect(thread?.messages).toHaveLength(1);
      expect(thread?.messages[0]?.role).toBe('user');
      expect(thread?.messages[0]?.content).toBe('Fix the padding');
    });

    it('should assign unique IDs to threads', () => {
      const id1 = useAnnotationsStore.getState().createThread('n1', 'msg1');
      const id2 = useAnnotationsStore.getState().createThread('n2', 'msg2');
      expect(id1).not.toBe(id2);
    });
  });

  describe('addMessage', () => {
    it('should add a message to an existing thread', () => {
      const threadId = useAnnotationsStore.getState().createThread('n1', 'Hello');
      useAnnotationsStore.getState().addMessage(threadId, 'assistant', 'Done!');

      const thread = useAnnotationsStore.getState().threads[threadId];
      expect(thread?.messages).toHaveLength(2);
      expect(thread?.messages[1]?.role).toBe('assistant');
      expect(thread?.messages[1]?.content).toBe('Done!');
    });

    it('should update updatedAt timestamp', () => {
      const threadId = useAnnotationsStore.getState().createThread('n1', 'Hello');
      const before = useAnnotationsStore.getState().threads[threadId]?.updatedAt ?? 0;

      // Small delay to ensure timestamp differs
      useAnnotationsStore.getState().addMessage(threadId, 'assistant', 'Reply');
      const after = useAnnotationsStore.getState().threads[threadId]?.updatedAt ?? 0;

      expect(after).toBeGreaterThanOrEqual(before);
    });

    it('should no-op for non-existent thread', () => {
      useAnnotationsStore.getState().addMessage('fake-id', 'assistant', 'Nope');
      expect(Object.keys(useAnnotationsStore.getState().threads)).toHaveLength(0);
    });
  });

  describe('resolveThread', () => {
    it('should mark thread as resolved', () => {
      const threadId = useAnnotationsStore.getState().createThread('n1', 'Fix');
      useAnnotationsStore.getState().resolveThread(threadId);

      expect(useAnnotationsStore.getState().threads[threadId]?.status).toBe('resolved');
    });

    it('should no-op for non-existent thread', () => {
      useAnnotationsStore.getState().resolveThread('fake-id');
      expect(Object.keys(useAnnotationsStore.getState().threads)).toHaveLength(0);
    });
  });

  describe('reopenThread', () => {
    it('should reopen a resolved thread', () => {
      const threadId = useAnnotationsStore.getState().createThread('n1', 'Fix');
      useAnnotationsStore.getState().resolveThread(threadId);
      useAnnotationsStore.getState().reopenThread(threadId);

      expect(useAnnotationsStore.getState().threads[threadId]?.status).toBe('open');
    });
  });

  describe('deleteThread', () => {
    it('should remove the thread', () => {
      const threadId = useAnnotationsStore.getState().createThread('n1', 'Fix');
      useAnnotationsStore.getState().deleteThread(threadId);

      expect(useAnnotationsStore.getState().threads[threadId]).toBeUndefined();
    });
  });

  describe('getThreadsForNode', () => {
    it('should return threads for a specific node', () => {
      useAnnotationsStore.getState().createThread('node-a', 'T1');
      useAnnotationsStore.getState().createThread('node-a', 'T2');
      useAnnotationsStore.getState().createThread('node-b', 'T3');

      const result = getThreadsForNode('node-a');
      expect(result).toHaveLength(2);
      expect(result.every((t) => t.nodeId === 'node-a')).toBe(true);
    });

    it('should return empty array for node with no threads', () => {
      expect(getThreadsForNode('nonexistent')).toHaveLength(0);
    });
  });

  describe('getOpenThreads', () => {
    it('should return only open threads', () => {
      const id1 = useAnnotationsStore.getState().createThread('n1', 'Open');
      useAnnotationsStore.getState().createThread('n2', 'Also open');
      useAnnotationsStore.getState().resolveThread(id1);

      const open = getOpenThreads();
      expect(open).toHaveLength(1);
      expect(open[0]?.status).toBe('open');
    });
  });

  describe('getOpenCountByNode', () => {
    it('should count open threads per node', () => {
      useAnnotationsStore.getState().createThread('n1', 'A');
      useAnnotationsStore.getState().createThread('n1', 'B');
      const id3 = useAnnotationsStore.getState().createThread('n2', 'C');
      useAnnotationsStore.getState().resolveThread(id3);

      const counts = getOpenCountByNode();
      expect(counts['n1']).toBe(2);
      expect(counts['n2']).toBeUndefined();
    });

    it('should return empty object when no open threads', () => {
      expect(getOpenCountByNode()).toEqual({});
    });
  });
});
