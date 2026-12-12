/** Point at `distance` from the centre, `degrees` clockwise from the top. */
export function pointAt(center: number, distance: number, degrees: number) {
  const rad = (degrees * Math.PI) / 180;
  return { x: center + distance * Math.sin(rad), y: center - distance * Math.cos(rad) };
}

/** SVG path of one pie slice between two angles (degrees clockwise from the top). */
export function slicePath(center: number, radius: number, from: number, to: number): string {
  const start = pointAt(center, radius, from);
  const end = pointAt(center, radius, to);
  const largeArc = to - from > 180 ? 1 : 0;
  return `M ${center} ${center} L ${start.x} ${start.y} A ${radius} ${radius} 0 ${largeArc} 1 ${end.x} ${end.y} Z`;
}
