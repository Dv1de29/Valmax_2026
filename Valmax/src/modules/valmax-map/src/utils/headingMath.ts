export type Vector = { x: number; y: number };

export const DEG = 180 / Math.PI;

export function shortestTurn(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

export function normalizeDegrees(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

export function vectorToMapAngle(dx: number, dy: number): number {
  return normalizeDegrees(Math.atan2(dy, dx) * DEG + 90);
}

export function blendUnit(previous: Vector | null, next: Vector, weight: number): Vector {
  if (!previous || weight >= 1) return next;
  const x = previous.x + weight * (next.x - previous.x);
  const y = previous.y + weight * (next.y - previous.y);
  const length = Math.hypot(x, y);
  return length > 1e-6 ? { x: x / length, y: y / length } : next;
}
