export interface Point {
  x: number;
  y: number;
}

export interface Camera {
  x: number;
  y: number;
  z: number;
}

export const MIN_ZOOM = 0.1;
export const MAX_ZOOM = 10;
export const DEFAULT_CAMERA: Camera = { x: 0, y: 0, z: 1 };
