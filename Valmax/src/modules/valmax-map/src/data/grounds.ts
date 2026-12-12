/** A closed polygon in source-image pixels. */
export type Polygon = ReadonlyArray<readonly [x: number, y: number]>;

/**
 * Festival fence (the playable grounds) traced on the 2400×1500 render, clockwise from the north entrance.
 * % DISCOVERED is measured inside it, so the sea, roads, car parks and the station never count.
 */
export const FESTIVAL_GROUNDS: Polygon = [
  [36, 524],
  [820, 248],
  [1236, 96],
  [1612, 8],
  [1692, 28],
  [1716, 200],
  [1700, 300],
  [1980, 660],
  [2080, 744],
  [2080, 776],
  [700, 1288],
  [36, 584],
];
