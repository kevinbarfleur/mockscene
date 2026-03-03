import { useDocumentStore } from '@/stores/document';
import { useHistoryStore } from '@/stores/history';
import type { Command } from '@/stores/history';

let commandCounter = 0;
function nextCommandId(prefix: string): string {
  commandCounter += 1;
  return `${prefix}-${commandCounter}`;
}

/**
 * Commit a dimension edit (x, y, width, height) with undo/redo.
 */
function commitDimensionEdit(
  nodeId: string,
  field: 'x' | 'y' | 'width' | 'height',
  oldVal: number,
  newVal: number,
): void {
  if (oldVal === newVal) return;
  const { updateNode } = useDocumentStore.getState();
  const command: Command = {
    id: nextCommandId('dim'),
    description: `Change ${field} from ${oldVal} to ${newVal}`,
    execute: () => updateNode(nodeId, { [field]: newVal }),
    undo: () => updateNode(nodeId, { [field]: oldVal }),
  };
  useHistoryStore.getState().execute(command);
}

/**
 * Commit a CSS style edit with undo/redo.
 * When sourceProperties is provided (shorthand collapsed from longhands),
 * the edit expands the shorthand value back to the individual longhands.
 */
function commitStyleEdit(
  nodeId: string,
  property: string,
  oldValue: string,
  newValue: string,
  sourceProperties?: string[],
): void {
  if (oldValue === newValue) return;
  const { updateNode } = useDocumentStore.getState();

  function applyStyleValue(prop: string, val: string, sources?: string[]): void {
    const page = useDocumentStore.getState().document.pages[
      useDocumentStore.getState().activePageIndex
    ];
    const node = page?.nodes[nodeId];
    if (!node) return;

    if (val === '') {
      // Remove property — handle shorthand expansion
      const propsToRemove = sources ?? [prop];
      const newStyles = { ...node.styles };
      for (const p of propsToRemove) {
        // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
        delete newStyles[p];
      }
      updateNode(nodeId, { styles: newStyles });
    } else if (sources && sources.length > 1) {
      // Shorthand collapsed from longhands — expand back
      const values = val.split(/\s+/);
      const newStyles = { ...node.styles };
      for (let i = 0; i < sources.length; i++) {
        const v = values.length === 1
          ? values[0]
          : values[i % values.length];
        if (v !== undefined) {
          newStyles[sources[i] as string] = v;
        }
      }
      updateNode(nodeId, { styles: newStyles });
    } else {
      updateNode(nodeId, { styles: { ...node.styles, [prop]: val } });
    }
  }

  const command: Command = {
    id: nextCommandId('style'),
    description: `Change ${property}`,
    execute: () => applyStyleValue(property, newValue, sourceProperties),
    undo: () => applyStyleValue(property, oldValue, sourceProperties),
  };
  useHistoryStore.getState().execute(command);
}

/**
 * Commit a node name edit with undo/redo.
 */
function commitNameEdit(
  nodeId: string,
  oldName: string,
  newName: string,
): void {
  if (oldName === newName) return;
  const { updateNode } = useDocumentStore.getState();
  const command: Command = {
    id: nextCommandId('name'),
    description: `Rename to "${newName}"`,
    execute: () => updateNode(nodeId, { name: newName }),
    undo: () => updateNode(nodeId, { name: oldName }),
  };
  useHistoryStore.getState().execute(command);
}

/**
 * Commit a bulk style replacement with undo/redo.
 * Replaces the entire styles object (used by the CSS editor section).
 */
function commitBulkStyleEdit(
  nodeId: string,
  oldStyles: Record<string, string | number>,
  newStyles: Record<string, string | number>,
): void {
  // Quick shallow equality check
  const oldKeys = Object.keys(oldStyles);
  const newKeys = Object.keys(newStyles);
  if (
    oldKeys.length === newKeys.length &&
    oldKeys.every((k) => oldStyles[k] === newStyles[k])
  ) {
    return;
  }

  const { updateNode } = useDocumentStore.getState();
  const command: Command = {
    id: nextCommandId('bulk-style'),
    description: 'Bulk style edit',
    execute: () => updateNode(nodeId, { styles: newStyles }),
    undo: () => updateNode(nodeId, { styles: oldStyles }),
  };
  useHistoryStore.getState().execute(command);
}

/**
 * Commit a text content edit with undo/redo.
 */
function commitTextContentEdit(
  nodeId: string,
  oldContent: string,
  newContent: string,
): void {
  if (oldContent === newContent) return;
  const { updateNode } = useDocumentStore.getState();
  const command: Command = {
    id: nextCommandId('text'),
    description: 'Edit text content',
    execute: () => updateNode(nodeId, { textContent: newContent }),
    undo: () => updateNode(nodeId, { textContent: oldContent }),
  };
  useHistoryStore.getState().execute(command);
}

/**
 * Commit a className edit with undo/redo.
 * Empty/whitespace-only className is stored as undefined (removed).
 */
function commitClassNameEdit(
  nodeId: string,
  oldClassName: string | undefined,
  newClassName: string | undefined,
): void {
  // Normalize: empty/whitespace → undefined
  const normalizedNew = newClassName?.trim() || undefined;
  if (oldClassName === normalizedNew) return;
  const { updateNode } = useDocumentStore.getState();
  const command: Command = {
    id: nextCommandId('class'),
    description: 'Edit className',
    execute: () => updateNode(nodeId, { className: normalizedNew }),
    undo: () => updateNode(nodeId, { className: oldClassName }),
  };
  useHistoryStore.getState().execute(command);
}

export {
  commitDimensionEdit,
  commitStyleEdit,
  commitNameEdit,
  commitBulkStyleEdit,
  commitTextContentEdit,
  commitClassNameEdit,
};
