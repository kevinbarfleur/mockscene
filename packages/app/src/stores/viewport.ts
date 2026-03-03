import { create } from 'zustand';
import type { Camera, Point } from '@/types/viewport';
import { DEFAULT_CAMERA, MAX_ZOOM, MIN_ZOOM } from '@/types/viewport';

interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

const FIT_PADDING = 64;

/**
 * Pure function to compute a camera that fits the given bounds into a viewport.
 * Reusable by zoomToFit (global canvas) and ScenePreviewCanvas (local camera).
 */
export function computeFitCamera(
  viewportWidth: number,
  viewportHeight: number,
  bounds: BoundingBox,
  padding: number = FIT_PADDING,
): Camera {
  const contentW = bounds.maxX - bounds.minX;
  const contentH = bounds.maxY - bounds.minY;
  if (contentW <= 0 || contentH <= 0) return DEFAULT_CAMERA;

  const scaleX = (viewportWidth - padding * 2) / contentW;
  const scaleY = (viewportHeight - padding * 2) / contentH;
  const z = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.min(scaleX, scaleY)));

  const centerX = (bounds.minX + bounds.maxX) / 2;
  const centerY = (bounds.minY + bounds.maxY) / 2;

  return {
    x: viewportWidth / (2 * z) - centerX,
    y: viewportHeight / (2 * z) - centerY,
    z,
  };
}
const ZOOM_STEP = 1.25;

interface ViewportState {
  camera: Camera;
  setCamera: (camera: Camera) => void;
  pan: (dx: number, dy: number) => void;
  zoomTo: (z: number, center?: Point) => void;
  zoomToFit: (
    viewportWidth: number,
    viewportHeight: number,
    bounds: BoundingBox,
  ) => void;
  zoomIn: (center?: Point) => void;
  zoomOut: (center?: Point) => void;
  zoomToActual: (center?: Point) => void;
  resetCamera: () => void;
}

const useViewportStore = create<ViewportState>()((set) => ({
  camera: DEFAULT_CAMERA,

  setCamera: (camera) => set({ camera }),

  pan: (dx, dy) =>
    set((state) => ({
      camera: {
        ...state.camera,
        x: state.camera.x + dx,
        y: state.camera.y + dy,
      },
    })),

  zoomTo: (z, center) =>
    set((state) => {
      const clampedZ = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z));
      if (!center) {
        return { camera: { ...state.camera, z: clampedZ } };
      }
      // Zoom centered on cursor: keep the canvas point under the cursor fixed
      const { x, y, z: oldZ } = state.camera;
      return {
        camera: {
          x: center.x / clampedZ - center.x / oldZ + x,
          y: center.y / clampedZ - center.y / oldZ + y,
          z: clampedZ,
        },
      };
    }),

  zoomToFit: (viewportWidth, viewportHeight, bounds) =>
    set(() => ({
      camera: computeFitCamera(viewportWidth, viewportHeight, bounds),
    })),

  zoomIn: (center) =>
    set((state) => {
      const newZ = Math.min(MAX_ZOOM, state.camera.z * ZOOM_STEP);
      if (!center) return { camera: { ...state.camera, z: newZ } };
      const { x, y, z: oldZ } = state.camera;
      return {
        camera: {
          x: center.x / newZ - center.x / oldZ + x,
          y: center.y / newZ - center.y / oldZ + y,
          z: newZ,
        },
      };
    }),

  zoomOut: (center) =>
    set((state) => {
      const newZ = Math.max(MIN_ZOOM, state.camera.z / ZOOM_STEP);
      if (!center) return { camera: { ...state.camera, z: newZ } };
      const { x, y, z: oldZ } = state.camera;
      return {
        camera: {
          x: center.x / newZ - center.x / oldZ + x,
          y: center.y / newZ - center.y / oldZ + y,
          z: newZ,
        },
      };
    }),

  zoomToActual: (center) =>
    set((state) => {
      const newZ = 1;
      if (!center) return { camera: { ...state.camera, z: newZ } };
      const { x, y, z: oldZ } = state.camera;
      return {
        camera: {
          x: center.x / newZ - center.x / oldZ + x,
          y: center.y / newZ - center.y / oldZ + y,
          z: newZ,
        },
      };
    }),

  resetCamera: () => set({ camera: DEFAULT_CAMERA }),
}));

export function screenToCanvas(point: Point, camera: Camera): Point {
  return {
    x: point.x / camera.z - camera.x,
    y: point.y / camera.z - camera.y,
  };
}

export function canvasToScreen(point: Point, camera: Camera): Point {
  return {
    x: (point.x + camera.x) * camera.z,
    y: (point.y + camera.y) * camera.z,
  };
}

export { useViewportStore };
