import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { FlowArrow } from '@/types/arrows';
import type { GlobalNote, MocksceneDocument, MocksceneNode, MockscenePage } from '@/types/document';

function createDefaultPage(): MockscenePage {
  return {
    id: 'page-1',
    name: 'Page 1',
    nodes: {},
    rootIds: [],
    arrows: [],
  };
}

function createDefaultDocument(): MocksceneDocument {
  return {
    id: 'doc-1',
    name: 'Untitled',
    pages: [createDefaultPage()],
    fonts: [],
  };
}

interface NodeUpdate {
  id: string;
  changes: Partial<MocksceneNode>;
}

interface DocumentState {
  document: MocksceneDocument;
  activePageIndex: number;

  // Node CRUD
  addNode: (node: MocksceneNode) => void;
  removeNode: (id: string) => void;
  updateNode: (id: string, updates: Partial<MocksceneNode>) => void;
  updateNodes: (updates: NodeUpdate[]) => void;

  // Arrow CRUD
  addArrow: (arrow: FlowArrow) => void;
  updateArrow: (id: string, changes: Partial<FlowArrow>) => void;
  removeArrow: (ids: string[]) => void;

  // Flow positions
  setFlowPosition: (sceneId: string, x: number, y: number) => void;

  // Node notes
  setNodeNote: (nodeId: string, note: string | undefined) => void;

  // Global notes
  addGlobalNote: (note: GlobalNote) => void;
  updateGlobalNote: (id: string, changes: Partial<Pick<GlobalNote, 'title' | 'content'>>) => void;
  removeGlobalNote: (id: string) => void;

  // Document
  setDocumentName: (name: string) => void;
  replaceDocument: (doc: MocksceneDocument) => void;

  // Page
  activePage: () => MockscenePage | undefined;
}

const useDocumentStore = create<DocumentState>()(
  immer((set, get) => ({
    document: createDefaultDocument(),
    activePageIndex: 0,

    addNode: (node) =>
      set((state) => {
        const page = state.document.pages[state.activePageIndex];
        if (!page) return;
        page.nodes[node.id] = node;
        if (node.parentId === null) {
          page.rootIds.push(node.id);
        }
      }),

    removeNode: (id) =>
      set((state) => {
        const page = state.document.pages[state.activePageIndex];
        if (!page) return;
        const node = page.nodes[id];
        if (!node) return;

        // Remove from parent's children
        if (node.parentId) {
          const parent = page.nodes[node.parentId];
          if (parent) {
            parent.childrenIds = parent.childrenIds.filter((cid) => cid !== id);
          }
        }

        // Remove from rootIds if root node
        page.rootIds = page.rootIds.filter((rid) => rid !== id);

        // Orphan cleanup: remove arrows referencing this node
        if (page.arrows) {
          page.arrows = page.arrows.filter(
            (a) => a.sourceId !== id && a.targetId !== id,
          );
        }

        // eslint-disable-next-line @typescript-eslint/no-dynamic-delete -- Immer draft mutation
        delete page.nodes[id];
      }),

    updateNode: (id, updates) =>
      set((state) => {
        const page = state.document.pages[state.activePageIndex];
        if (!page) return;
        const node = page.nodes[id];
        if (!node) return;
        Object.assign(node, updates);
      }),

    updateNodes: (updates) =>
      set((state) => {
        const page = state.document.pages[state.activePageIndex];
        if (!page) return;
        for (const { id, changes } of updates) {
          const node = page.nodes[id];
          if (node) {
            Object.assign(node, changes);
          }
        }
      }),

    addArrow: (arrow) =>
      set((state) => {
        const page = state.document.pages[state.activePageIndex];
        if (!page) return;
        if (!page.arrows) page.arrows = [];
        page.arrows.push(arrow);
      }),

    updateArrow: (id, changes) =>
      set((state) => {
        const page = state.document.pages[state.activePageIndex];
        if (!page?.arrows) return;
        const arrow = page.arrows.find((a) => a.id === id);
        if (arrow) Object.assign(arrow, changes);
      }),

    removeArrow: (ids) =>
      set((state) => {
        const page = state.document.pages[state.activePageIndex];
        if (!page?.arrows) return;
        const idsSet = new Set(ids);
        page.arrows = page.arrows.filter((a) => !idsSet.has(a.id));
      }),

    setFlowPosition: (sceneId, x, y) =>
      set((state) => {
        const page = state.document.pages[state.activePageIndex];
        if (!page) return;
        if (!page.flowPositions) page.flowPositions = {};
        page.flowPositions[sceneId] = { x, y };
      }),

    setNodeNote: (nodeId, note) =>
      set((state) => {
        const page = state.document.pages[state.activePageIndex];
        if (!page) return;
        const node = page.nodes[nodeId];
        if (!node) return;
        if (note) {
          node.note = note;
        } else {
          delete node.note;
        }
      }),

    addGlobalNote: (note) =>
      set((state) => {
        const page = state.document.pages[state.activePageIndex];
        if (!page) return;
        if (!page.globalNotes) page.globalNotes = [];
        page.globalNotes.push(note);
      }),

    updateGlobalNote: (id, changes) =>
      set((state) => {
        const page = state.document.pages[state.activePageIndex];
        if (!page?.globalNotes) return;
        const note = page.globalNotes.find((n) => n.id === id);
        if (!note) return;
        Object.assign(note, changes, { updatedAt: Date.now() });
      }),

    removeGlobalNote: (id) =>
      set((state) => {
        const page = state.document.pages[state.activePageIndex];
        if (!page?.globalNotes) return;
        page.globalNotes = page.globalNotes.filter((n) => n.id !== id);
      }),

    setDocumentName: (name) =>
      set((state) => {
        state.document.name = name;
      }),

    replaceDocument: (doc) =>
      set((state) => {
        state.document = doc;
      }),

    activePage: () => {
      const state = get();
      return state.document.pages[state.activePageIndex];
    },
  })),
);

function seedDevData() {
  // Only seed if the store is empty (no scenes yet).
  // This prevents HMR reloads from wiping MCP-created data.
  const state = useDocumentStore.getState();
  const page = state.document.pages[0];
  if (page && page.rootIds.length > 0) return;

  const { addNode } = state;

  // ──────────────────────────────────────────────
  // Scene 1 — Dashstoryboard (800×600 @ 100,100)
  // ──────────────────────────────────────────────

  addNode({
    id: 'scene-1',
    type: 'scene',
    name: 'Dashstoryboard',
    parentId: null,
    childrenIds: ['header', 'sidebar', 'content'],
    styles: {},
    visible: true,
    locked: false,
    x: 100,
    y: 100,
    width: 800,
    height: 600,
  });

  // Header bar
  addNode({
    id: 'header',
    type: 'frame',
    name: 'Header',
    parentId: 'scene-1',
    childrenIds: ['header-title'],
    styles: { 'background-color': '#1e293b' },
    visible: true,
    locked: false,
    x: 100,
    y: 100,
    width: 800,
    height: 60,
  });

  addNode({
    id: 'header-title',
    type: 'text',
    name: 'Header Title',
    parentId: 'header',
    childrenIds: [],
    styles: { color: '#ffffff', 'font-size': '20px', 'font-weight': '700' },
    visible: true,
    locked: false,
    x: 120,
    y: 115,
    width: 200,
    height: 30,
    textContent: 'Dashstoryboard',
  });

  // Sidebar
  addNode({
    id: 'sidebar',
    type: 'frame',
    name: 'Sidebar',
    parentId: 'scene-1',
    childrenIds: ['menu-1', 'menu-2', 'menu-3'],
    styles: { 'background-color': '#f8fafc' },
    visible: true,
    locked: false,
    x: 100,
    y: 160,
    width: 180,
    height: 440,
  });

  addNode({
    id: 'menu-1',
    type: 'text',
    name: 'Menu Overview',
    parentId: 'sidebar',
    childrenIds: [],
    styles: { color: '#334155', 'font-size': '14px' },
    visible: true,
    locked: false,
    x: 116,
    y: 180,
    width: 148,
    height: 24,
    textContent: 'Overview',
  });

  addNode({
    id: 'menu-2',
    type: 'text',
    name: 'Menu Analytics',
    parentId: 'sidebar',
    childrenIds: [],
    styles: { color: '#3b82f6', 'font-size': '14px', 'font-weight': '700' },
    visible: true,
    locked: false,
    x: 116,
    y: 212,
    width: 148,
    height: 24,
    textContent: 'Analytics',
  });

  addNode({
    id: 'menu-3',
    type: 'text',
    name: 'Menu Settings',
    parentId: 'sidebar',
    childrenIds: [],
    styles: { color: '#334155', 'font-size': '14px' },
    visible: true,
    locked: false,
    x: 116,
    y: 244,
    width: 148,
    height: 24,
    textContent: 'Settings',
  });

  // Content area
  addNode({
    id: 'content',
    type: 'frame',
    name: 'Content',
    parentId: 'scene-1',
    childrenIds: ['card-1', 'card-2', 'chart-area'],
    styles: { 'background-color': '#ffffff' },
    visible: true,
    locked: false,
    x: 296,
    y: 176,
    width: 588,
    height: 408,
  });

  // Card 1 — Revenue
  addNode({
    id: 'card-1',
    type: 'frame',
    name: 'Card Revenue',
    parentId: 'content',
    childrenIds: ['card-1-title', 'card-1-value'],
    styles: { 'background-color': '#ecfdf5', 'border-radius': '12px' },
    visible: true,
    locked: false,
    x: 312,
    y: 192,
    width: 270,
    height: 180,
  });

  addNode({
    id: 'card-1-title',
    type: 'text',
    name: 'Revenue Label',
    parentId: 'card-1',
    childrenIds: [],
    styles: { color: '#065f46', 'font-size': '16px', 'font-weight': '700' },
    visible: true,
    locked: false,
    x: 328,
    y: 208,
    width: 200,
    height: 24,
    textContent: 'Revenue',
  });

  addNode({
    id: 'card-1-value',
    type: 'text',
    name: 'Revenue Value',
    parentId: 'card-1',
    childrenIds: [],
    styles: { color: '#059669', 'font-size': '32px', 'font-weight': '700' },
    visible: true,
    locked: false,
    x: 328,
    y: 248,
    width: 200,
    height: 40,
    textContent: '$12,450',
  });

  // Card 2 — Users
  addNode({
    id: 'card-2',
    type: 'frame',
    name: 'Card Users',
    parentId: 'content',
    childrenIds: ['card-2-title', 'card-2-value'],
    styles: { 'background-color': '#fff7ed', 'border-radius': '12px' },
    visible: true,
    locked: false,
    x: 598,
    y: 192,
    width: 270,
    height: 180,
  });

  addNode({
    id: 'card-2-title',
    type: 'text',
    name: 'Users Label',
    parentId: 'card-2',
    childrenIds: [],
    styles: { color: '#9a3412', 'font-size': '16px', 'font-weight': '700' },
    visible: true,
    locked: false,
    x: 614,
    y: 208,
    width: 200,
    height: 24,
    textContent: 'Users',
  });

  addNode({
    id: 'card-2-value',
    type: 'text',
    name: 'Users Value',
    parentId: 'card-2',
    childrenIds: [],
    styles: { color: '#ea580c', 'font-size': '32px', 'font-weight': '700' },
    visible: true,
    locked: false,
    x: 614,
    y: 248,
    width: 200,
    height: 40,
    textContent: '3,287',
  });

  // Chart area
  addNode({
    id: 'chart-area',
    type: 'frame',
    name: 'Chart Area',
    parentId: 'content',
    childrenIds: ['chart-label'],
    styles: { 'background-color': '#f1f5f9', 'border-radius': '8px' },
    visible: true,
    locked: false,
    x: 312,
    y: 388,
    width: 556,
    height: 180,
  });

  addNode({
    id: 'chart-label',
    type: 'text',
    name: 'Chart Label',
    parentId: 'chart-area',
    childrenIds: [],
    styles: { color: '#64748b', 'font-size': '12px' },
    visible: true,
    locked: false,
    x: 328,
    y: 404,
    width: 200,
    height: 20,
    textContent: 'Monthly Trend',
  });

  // ──────────────────────────────────────────────
  // Scene 2 — Nesting Test (500×400 @ 1000,100)
  // ──────────────────────────────────────────────

  addNode({
    id: 'scene-2',
    type: 'scene',
    name: 'Nesting Test',
    parentId: null,
    childrenIds: ['outer'],
    styles: {},
    visible: true,
    locked: false,
    x: 1000,
    y: 100,
    width: 500,
    height: 400,
  });

  // 3-level nesting: outer > middle > inner > deep-text
  addNode({
    id: 'outer',
    type: 'frame',
    name: 'Outer',
    parentId: 'scene-2',
    childrenIds: ['middle', 'overflow-frame'],
    styles: { 'background-color': '#ede9fe', 'border-radius': '16px' },
    visible: true,
    locked: false,
    x: 1020,
    y: 120,
    width: 460,
    height: 360,
  });

  addNode({
    id: 'middle',
    type: 'frame',
    name: 'Middle',
    parentId: 'outer',
    childrenIds: ['inner'],
    styles: { 'background-color': '#c4b5fd', 'border-radius': '12px' },
    visible: true,
    locked: false,
    x: 1040,
    y: 140,
    width: 300,
    height: 280,
  });

  addNode({
    id: 'inner',
    type: 'frame',
    name: 'Inner',
    parentId: 'middle',
    childrenIds: ['deep-text'],
    styles: { 'background-color': '#8b5cf6', 'border-radius': '8px' },
    visible: true,
    locked: false,
    x: 1060,
    y: 160,
    width: 200,
    height: 200,
  });

  addNode({
    id: 'deep-text',
    type: 'text',
    name: 'Deep Text',
    parentId: 'inner',
    childrenIds: [],
    styles: { color: '#ffffff', 'font-size': '18px', 'font-weight': '700' },
    visible: true,
    locked: false,
    x: 1080,
    y: 220,
    width: 160,
    height: 40,
    textContent: 'Deep nested',
  });

  // Overflow test — this frame extends beyond `outer` bounds
  // outer bottom = 120 + 360 = 480 (relative to scene)
  // overflow-frame bottom = 340 + 200 = 540 → clipped at 480
  addNode({
    id: 'overflow-frame',
    type: 'frame',
    name: 'Overflow Frame',
    parentId: 'outer',
    childrenIds: ['overflow-text'],
    styles: { 'background-color': '#fbbf24', 'border-radius': '8px' },
    visible: true,
    locked: false,
    x: 1060,
    y: 340,
    width: 300,
    height: 200,
  });

  addNode({
    id: 'overflow-text',
    type: 'text',
    name: 'Overflow Text',
    parentId: 'overflow-frame',
    childrenIds: [],
    styles: { color: '#78350f', 'font-size': '14px' },
    visible: true,
    locked: false,
    x: 1080,
    y: 380,
    width: 200,
    height: 30,
    textContent: "I'm clipped!",
  });

  // ──────────────────────────────────────────────
  // Scene 3 — Mixed Types (400×300 @ 1000,560)
  // ──────────────────────────────────────────────

  addNode({
    id: 'scene-3',
    type: 'scene',
    name: 'Mixed Types',
    parentId: null,
    childrenIds: ['svg-node', 'img-node', 'caption'],
    styles: {},
    visible: true,
    locked: false,
    x: 1000,
    y: 560,
    width: 400,
    height: 300,
  });

  addNode({
    id: 'svg-node',
    type: 'svg',
    name: 'Circle SVG',
    parentId: 'scene-3',
    childrenIds: [],
    styles: {},
    visible: true,
    locked: false,
    x: 1020,
    y: 580,
    width: 100,
    height: 100,
    textContent:
      '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><circle cx="50" cy="50" r="40" fill="#6366f1"/><circle cx="50" cy="50" r="20" fill="#a5b4fc"/></svg>',
  });

  addNode({
    id: 'img-node',
    type: 'image',
    name: 'Placeholder Image',
    parentId: 'scene-3',
    childrenIds: [],
    styles: { 'border-radius': '8px' },
    visible: true,
    locked: false,
    x: 1140,
    y: 580,
    width: 120,
    height: 100,
    imageSrc:
      'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22120%22 height=%22100%22%3E%3Cdefs%3E%3ClinearGradient id=%22g%22 x1=%220%22 y1=%220%22 x2=%221%22 y2=%221%22%3E%3Cstop offset=%220%25%22 stop-color=%22%23f472b6%22/%3E%3Cstop offset=%22100%25%22 stop-color=%22%23818cf8%22/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width=%22120%22 height=%22100%22 fill=%22url(%23g)%22 rx=%228%22/%3E%3C/svg%3E',
  });

  addNode({
    id: 'caption',
    type: 'text',
    name: 'Caption',
    parentId: 'scene-3',
    childrenIds: [],
    styles: { color: '#475569', 'font-size': '14px', 'text-align': 'center' },
    visible: true,
    locked: false,
    x: 1020,
    y: 700,
    width: 360,
    height: 30,
    textContent: 'SVG and Image nodes',
  });

  // ──────────────────────────────────────────────
  // Standalone nodes (no scene parent)
  // ──────────────────────────────────────────────

  addNode({
    id: 'lone-frame',
    type: 'frame',
    name: 'Lone Frame',
    parentId: null,
    childrenIds: [],
    styles: { 'background-color': '#fecaca', 'border-radius': '8px' },
    visible: true,
    locked: false,
    x: 1550,
    y: 150,
    width: 200,
    height: 120,
  });

  addNode({
    id: 'lone-text',
    type: 'text',
    name: 'Lone Text',
    parentId: null,
    childrenIds: [],
    styles: { color: '#dc2626', 'font-size': '16px', 'font-weight': '700' },
    visible: true,
    locked: false,
    x: 1550,
    y: 320,
    width: 180,
    height: 40,
    textContent: 'Sample text',
  });

  // ──────────────────────────────────────────────
  // Scene 4 — CSS Stress Test (900×1200 @ 100,800)
  // Tests all edge cases for the Properties panel
  // ──────────────────────────────────────────────

  addNode({
    id: 'stress-scene',
    type: 'scene',
    name: 'CSS Stress Test',
    parentId: null,
    childrenIds: [
      'stress-typo',
      'stress-gradient',
      'stress-spacing',
      'stress-flex',
      'stress-vars',
      'stress-named-colors',
      'stress-data-img',
      'stress-svg',
      'stress-empty',
      'stress-inherit-parent',
    ],
    styles: { color: '#1e293b', 'font-size': '14px', 'font-family': 'Inter, sans-serif' },
    visible: true,
    locked: false,
    x: 100,
    y: 800,
    width: 900,
    height: 1200,
  });

  // Node 1 — Typography Showcase (text)
  addNode({
    id: 'stress-typo',
    type: 'text',
    name: 'Typography Showcase with a Very Long Name That Should Be Truncated in the Panel',
    parentId: 'stress-scene',
    childrenIds: [],
    styles: {
      'font-family': '"Helvetica Neue", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      'font-size': '18px',
      'font-weight': '600',
      'font-style': 'italic',
      'line-height': '1.6',
      'letter-spacing': '0.02em',
      'text-align': 'left',
      'text-transform': 'uppercase',
      'text-decoration': 'underline',
      'white-space': 'normal',
      'word-spacing': '2px',
      color: '#334155',
    },
    visible: true,
    locked: false,
    x: 120,
    y: 820,
    width: 860,
    height: 100,
    textContent: 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo. Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit, sed quia consequuntur magni dolores eos qui ratione voluptatem sequi nesciunt.',
  });

  // Node 2 — Gradient & Shadows (frame)
  addNode({
    id: 'stress-gradient',
    type: 'frame',
    name: 'Gradient & Shadows',
    parentId: 'stress-scene',
    childrenIds: [],
    styles: {
      background: 'linear-gradient(135deg, #667eea 0%, #764ba2 50%, #f093fb 100%)',
      'box-shadow': 'inset 0 0 5px rgba(0,0,0,0.1), 0 4px 8px rgba(0,0,0,0.2), 0 2px 3px rgba(0,0,0,0.15)',
      opacity: 0.85,
      'border-radius': '16px',
    },
    visible: true,
    locked: false,
    x: 120,
    y: 940,
    width: 400,
    height: 120,
  });

  // Node 3 — Spacing & Borders (frame) — tests shorthand collapse
  addNode({
    id: 'stress-spacing',
    type: 'frame',
    name: 'Spacing & Borders',
    parentId: 'stress-scene',
    childrenIds: [],
    styles: {
      'padding-top': '12px',
      'padding-right': '24px',
      'padding-bottom': '12px',
      'padding-left': '24px',
      'border-top-left-radius': '4px',
      'border-top-right-radius': '8px',
      'border-bottom-right-radius': '12px',
      'border-bottom-left-radius': '16px',
      'border-top-width': '2px',
      'border-right-width': '2px',
      'border-bottom-width': '2px',
      'border-left-width': '2px',
      'border-top-color': '#e11d48',
      'border-right-color': '#e11d48',
      'border-bottom-color': '#e11d48',
      'border-left-color': '#e11d48',
      'border-top-style': 'solid',
      'border-right-style': 'solid',
      'border-bottom-style': 'solid',
      'border-left-style': 'solid',
      'row-gap': '8px',
      'column-gap': '16px',
      'background-color': '#fef2f2',
    },
    visible: true,
    locked: false,
    x: 540,
    y: 940,
    width: 340,
    height: 120,
  });

  // Node 4 — Layout Flex (frame, flow mode)
  addNode({
    id: 'stress-flex',
    type: 'frame',
    name: 'Layout Flex',
    parentId: 'stress-scene',
    childrenIds: [],
    styles: {
      display: 'flex',
      'flex-direction': 'row',
      'justify-content': 'space-between',
      'align-items': 'center',
      'flex-wrap': 'wrap',
      'flex-grow': '1',
      'flex-shrink': '0',
      'flex-basis': 'auto',
      'overflow-x': 'hidden',
      'overflow-y': 'auto',
      position: 'relative',
      'background-color': '#f0fdf4',
    },
    visible: true,
    locked: false,
    layoutMode: 'flow',
    x: 120,
    y: 1080,
    width: 400,
    height: 100,
  });

  // Node 5 — CSS Variables (frame)
  addNode({
    id: 'stress-vars',
    type: 'frame',
    name: 'CSS Variables',
    parentId: 'stress-scene',
    childrenIds: [],
    styles: {
      '--primary': '#667eea',
      '--spacing': '16px',
      '--font-stack': '"Inter", sans-serif',
      '--border-radius': '8px',
      '--shadow': '0 2px 8px rgba(0,0,0,0.12)',
      color: 'var(--primary)',
      'background-color': '#eef2ff',
      'border-radius': '8px',
    },
    visible: true,
    locked: false,
    x: 540,
    y: 1080,
    width: 340,
    height: 100,
  });

  // Node 6 — Named Colors (frame)
  addNode({
    id: 'stress-named-colors',
    type: 'frame',
    name: 'Named Colors',
    parentId: 'stress-scene',
    childrenIds: [],
    styles: {
      'background-color': 'coral',
      color: 'navy',
      'border-top-width': '3px',
      'border-right-width': '3px',
      'border-bottom-width': '3px',
      'border-left-width': '3px',
      'border-top-color': 'crimson',
      'border-right-color': 'crimson',
      'border-bottom-color': 'crimson',
      'border-left-color': 'crimson',
      'border-top-style': 'solid',
      'border-right-style': 'solid',
      'border-bottom-style': 'solid',
      'border-left-style': 'solid',
      'border-radius': '12px',
    },
    visible: true,
    locked: false,
    x: 120,
    y: 1200,
    width: 400,
    height: 100,
  });

  // Node 7 — Image with Data URL
  addNode({
    id: 'stress-data-img',
    type: 'image',
    name: 'Image with Data URL',
    parentId: 'stress-scene',
    childrenIds: [],
    styles: { 'border-radius': '8px', 'box-shadow': '0 2px 4px rgba(0,0,0,0.1)' },
    visible: true,
    locked: false,
    x: 540,
    y: 1200,
    width: 160,
    height: 100,
    imageSrc: 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22160%22 height=%22100%22%3E%3Crect width=%22160%22 height=%22100%22 fill=%22%23818cf8%22 rx=%228%22/%3E%3Ctext x=%2280%22 y=%2255%22 text-anchor=%22middle%22 fill=%22white%22 font-size=%2214%22%3EData URL%3C/text%3E%3C/svg%3E',
  });

  // Node 8 — SVG Content
  addNode({
    id: 'stress-svg',
    type: 'svg',
    name: 'SVG Content',
    parentId: 'stress-scene',
    childrenIds: [],
    styles: {},
    visible: true,
    locked: false,
    x: 720,
    y: 1200,
    width: 100,
    height: 100,
    textContent: '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" fill="none" stroke="#6366f1" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  });

  // Node 9 — Empty Node (zero styles)
  addNode({
    id: 'stress-empty',
    type: 'frame',
    name: 'Empty Node',
    parentId: 'stress-scene',
    childrenIds: [],
    styles: {},
    visible: true,
    locked: false,
    x: 120,
    y: 1320,
    width: 200,
    height: 80,
  });

  // Node 10 — Deep Nested (inherits from stress-scene)
  addNode({
    id: 'stress-inherit-parent',
    type: 'frame',
    name: 'Inherit Parent',
    parentId: 'stress-scene',
    childrenIds: ['stress-inherit-child'],
    styles: { 'font-weight': '700', 'background-color': '#faf5ff' },
    visible: true,
    locked: false,
    x: 340,
    y: 1320,
    width: 300,
    height: 80,
  });

  addNode({
    id: 'stress-inherit-child',
    type: 'text',
    name: 'Deep Inherited Text',
    parentId: 'stress-inherit-parent',
    childrenIds: [],
    styles: { 'font-size': '16px' },
    visible: true,
    locked: false,
    x: 360,
    y: 1340,
    width: 260,
    height: 40,
    textContent: 'I inherit color, font-family, font-weight from ancestors',
  });
}

export { useDocumentStore, createDefaultDocument, createDefaultPage, seedDevData };
