import { describe, it, expect, beforeEach } from 'vitest';
import { useViewportStore, screenToCanvas, canvasToScreen } from './viewport';

beforeEach(() => {
  useViewportStore.setState({
    camera: { x: 0, y: 0, z: 1 },
  });
});

describe('screenToCanvas', () => {
  it('should return identity at default camera', () => {
    const result = screenToCanvas({ x: 100, y: 200 }, { x: 0, y: 0, z: 1 });
    expect(result).toEqual({ x: 100, y: 200 });
  });

  it('should account for zoom', () => {
    const result = screenToCanvas({ x: 200, y: 400 }, { x: 0, y: 0, z: 2 });
    expect(result).toEqual({ x: 100, y: 200 });
  });

  it('should account for pan', () => {
    const result = screenToCanvas({ x: 100, y: 100 }, { x: -50, y: -50, z: 1 });
    expect(result).toEqual({ x: 150, y: 150 });
  });

  it('should account for zoom + pan', () => {
    const result = screenToCanvas({ x: 100, y: 100 }, { x: -50, y: -50, z: 2 });
    expect(result).toEqual({ x: 100, y: 100 });
  });
});

describe('canvasToScreen', () => {
  it('should return identity at default camera', () => {
    const result = canvasToScreen({ x: 100, y: 200 }, { x: 0, y: 0, z: 1 });
    expect(result).toEqual({ x: 100, y: 200 });
  });

  it('should account for zoom', () => {
    const result = canvasToScreen({ x: 100, y: 200 }, { x: 0, y: 0, z: 2 });
    expect(result).toEqual({ x: 200, y: 400 });
  });

  it('should roundtrip with screenToCanvas', () => {
    const camera = { x: -30, y: 20, z: 1.5 };
    const screen = { x: 250, y: 180 };
    const canvas = screenToCanvas(screen, camera);
    const back = canvasToScreen(canvas, camera);
    expect(back.x).toBeCloseTo(screen.x);
    expect(back.y).toBeCloseTo(screen.y);
  });
});

describe('ViewportStore', () => {
  describe('pan', () => {
    it('should offset camera by dx/dy', () => {
      useViewportStore.getState().pan(10, -20);
      const { camera } = useViewportStore.getState();
      expect(camera).toEqual({ x: 10, y: -20, z: 1 });
    });

    it('should accumulate multiple pans', () => {
      useViewportStore.getState().pan(10, 10);
      useViewportStore.getState().pan(-5, 3);
      const { camera } = useViewportStore.getState();
      expect(camera).toEqual({ x: 5, y: 13, z: 1 });
    });
  });

  describe('zoomTo', () => {
    it('should clamp zoom to min', () => {
      useViewportStore.getState().zoomTo(0.01);
      expect(useViewportStore.getState().camera.z).toBe(0.1);
    });

    it('should clamp zoom to max', () => {
      useViewportStore.getState().zoomTo(20);
      expect(useViewportStore.getState().camera.z).toBe(10);
    });

    it('should zoom without center', () => {
      useViewportStore.getState().zoomTo(2);
      const { camera } = useViewportStore.getState();
      expect(camera).toEqual({ x: 0, y: 0, z: 2 });
    });

    it('should keep the canvas point under the cursor fixed', () => {
      // Camera (0,0,1), cursor at screen (100,100)
      // Canvas point under cursor = screenToCanvas({100,100}, {0,0,1}) = (100,100)
      const cursorScreen = { x: 100, y: 100 };
      const canvasBefore = screenToCanvas(cursorScreen, { x: 0, y: 0, z: 1 });

      useViewportStore.getState().zoomTo(2, cursorScreen);
      const { camera } = useViewportStore.getState();

      // After zoom, the same screen point should map to the same canvas point
      const canvasAfter = screenToCanvas(cursorScreen, camera);
      expect(canvasAfter.x).toBeCloseTo(canvasBefore.x);
      expect(canvasAfter.y).toBeCloseTo(canvasBefore.y);
    });

    it('should keep cursor-fixed point at non-origin camera', () => {
      useViewportStore.setState({ camera: { x: -200, y: -100, z: 1.5 } });
      const cursorScreen = { x: 300, y: 250 };
      const cameraBefore = useViewportStore.getState().camera;
      const canvasBefore = screenToCanvas(cursorScreen, cameraBefore);

      useViewportStore.getState().zoomTo(3, cursorScreen);
      const cameraAfter = useViewportStore.getState().camera;
      const canvasAfter = screenToCanvas(cursorScreen, cameraAfter);

      expect(canvasAfter.x).toBeCloseTo(canvasBefore.x);
      expect(canvasAfter.y).toBeCloseTo(canvasBefore.y);
    });

    it('should keep cursor-fixed point when zooming out', () => {
      useViewportStore.setState({ camera: { x: 0, y: 0, z: 2 } });
      const cursorScreen = { x: 150, y: 150 };
      const cameraBefore = useViewportStore.getState().camera;
      const canvasBefore = screenToCanvas(cursorScreen, cameraBefore);

      useViewportStore.getState().zoomTo(0.5, cursorScreen);
      const cameraAfter = useViewportStore.getState().camera;
      const canvasAfter = screenToCanvas(cursorScreen, cameraAfter);

      expect(canvasAfter.x).toBeCloseTo(canvasBefore.x);
      expect(canvasAfter.y).toBeCloseTo(canvasBefore.y);
    });
  });

  describe('resetCamera', () => {
    it('should reset to default', () => {
      useViewportStore.getState().pan(50, 50);
      useViewportStore.getState().zoomTo(3);
      useViewportStore.getState().resetCamera();
      expect(useViewportStore.getState().camera).toEqual({ x: 0, y: 0, z: 1 });
    });
  });
});
