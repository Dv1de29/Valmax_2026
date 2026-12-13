import type { SharedValue } from 'react-native-reanimated';

/**
 * The canvas on screen at zero translation: size, centre, and the unobstructed area (screen px) its edges may be
 * dragged to. The canvas transform is translate, then scale around its own centre.
 */
export interface CanvasFrame {
  cw: number;
  ch: number;
  cx: number;
  cy: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * The map's live pan / zoom, for screen-space overlays: markers drawn at native scale (crisp text and icons at any
 * zoom) and positioned on the UI thread from these values, never inside the scaled canvas.
 */
export interface MapCamera {
  tx: SharedValue<number>;
  ty: SharedValue<number>;
  scale: SharedValue<number>;
  frame: SharedValue<CanvasFrame>;
}

/** Screen x of a map point given as a percent of the image width. */
export function screenX(f: CanvasFrame, tx: number, s: number, xPercent: number): number {
  'worklet';
  return f.cx + tx + s * (xPercent / 100 - 0.5) * f.cw;
}

/** Screen y of a map point given as a percent of the image height. */
export function screenY(f: CanvasFrame, ty: number, s: number, yPercent: number): number {
  'worklet';
  return f.cy + ty + s * (yPercent / 100 - 0.5) * f.ch;
}
