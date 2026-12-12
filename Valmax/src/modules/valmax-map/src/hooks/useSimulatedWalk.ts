import { useCallback, useEffect, useMemo, useRef, type RefObject } from 'react';
import { Platform } from 'react-native';
import type { SharedValue } from 'react-native-reanimated';
import { EXPLORE } from '../config';
import type { MapModel } from '../data/pins';
import type { Point } from '../logic/geometry';

export interface UseSimulatedWalkOptions {
  model: MapModel;
  /** Player dot position (source-image px), shared with the GPS hook. */
  x: SharedValue<number>;
  y: SharedValue<number>;
  pos: RefObject<Point>;
  /** Called with every simulated step. */
  onStep: (p: Point) => void;
  /** Arrow keys / WASD walk the player (web). */
  keyboard: boolean;
}

export interface SimulatedWalk {
  /** Walk in a straight line to (x, y) at EXPLORE.walkSpeed. */
  walkTo: (x: number, y: number) => void;
  /** Stop walking (GPS took over, teleport). */
  stop: () => void;
  clamp: (p: Point) => Point;
}

/** Longest frame the walker integrates; the trail and proximity checks cover the whole step, so big steps are safe. */
const MAX_FRAME_S = 0.25;
const KEY_DIRS: Record<string, readonly [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  w: [0, -1],
  s: [0, 1],
  a: [-1, 0],
  d: [1, 0],
};

function keyOf(e: KeyboardEvent): string {
  return e.key.length === 1 ? e.key.toLowerCase() : e.key;
}

function isTyping(e: KeyboardEvent): boolean {
  const t = e.target;
  return t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));
}

/** Demo walking for PC testing and pitches: a frame loop on the JS thread moves the dot towards a target or keys. */
export function useSimulatedWalk({ model, x, y, pos, onStep, keyboard }: UseSimulatedWalkOptions): SimulatedWalk {
  const target = useRef<Point | null>(null);
  const keys = useRef(new Set<string>());
  const onStepRef = useRef(onStep);
  useEffect(() => {
    onStepRef.current = onStep;
  });

  const clamp = useCallback(
    (p: Point): Point => ({ x: Math.min(Math.max(p.x, 0), model.width), y: Math.min(Math.max(p.y, 0), model.height) }),
    [model.width, model.height],
  );

  const loop = useMemo(() => {
    const speed = EXPLORE.walkSpeed * model.shortSide;
    let frameId: number | null = null;
    let last = 0;
    const tick = () => {
      const now = performance.now();
      // time-based so slow frames don't slow the walk; capped so a stalled tab doesn't teleport the player
      const step = speed * Math.min(MAX_FRAME_S, (now - last) / 1000);
      last = now;
      const p = pos.current;
      let dx = 0;
      let dy = 0;
      for (const k of keys.current) {
        const dir = KEY_DIRS[k];
        if (dir) {
          dx += dir[0];
          dy += dir[1];
        }
      }
      let next: Point | null = null;
      if (dx !== 0 || dy !== 0) {
        target.current = null;
        const len = Math.hypot(dx, dy);
        next = { x: p.x + (dx / len) * step, y: p.y + (dy / len) * step };
      } else if (target.current) {
        const t = target.current;
        const dist = Math.hypot(t.x - p.x, t.y - p.y);
        if (dist <= step) {
          next = t;
          target.current = null;
        } else {
          next = { x: p.x + ((t.x - p.x) / dist) * step, y: p.y + ((t.y - p.y) / dist) * step };
        }
      }
      if (next) {
        const c = clamp(next);
        x.value = c.x;
        y.value = c.y;
        onStepRef.current(c);
      }
      frameId = keys.current.size > 0 || target.current ? requestAnimationFrame(tick) : null;
    };
    return {
      start: () => {
        if (frameId !== null) return;
        last = performance.now();
        frameId = requestAnimationFrame(tick);
      },
      stop: () => {
        target.current = null;
        if (frameId !== null) cancelAnimationFrame(frameId);
        frameId = null;
      },
    };
  }, [model.shortSide, clamp, pos, x, y]);

  useEffect(() => loop.stop, [loop]);

  const walkTo = useCallback(
    (tx: number, ty: number) => {
      target.current = clamp({ x: tx, y: ty });
      loop.start();
    },
    [clamp, loop],
  );

  useEffect(() => {
    if (!keyboard || Platform.OS !== 'web' || typeof window === 'undefined') return;
    const held = keys.current;
    const down = (e: KeyboardEvent) => {
      const k = keyOf(e);
      if (!KEY_DIRS[k] || isTyping(e) || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      held.add(k);
      loop.start();
    };
    const up = (e: KeyboardEvent) => {
      held.delete(keyOf(e));
    };
    const clear = () => held.clear();
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', clear);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', clear);
      held.clear();
    };
  }, [keyboard, loop]);

  return { walkTo, stop: loop.stop, clamp };
}
