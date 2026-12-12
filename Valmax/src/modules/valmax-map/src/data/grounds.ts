/** A closed polygon in source-image pixels. */
export type Polygon = ReadonlyArray<readonly [x: number, y: number]>;

/**
 * Festival fence (the playable grounds) on the 2400×1500 render, clockwise from the north entrance.
 * Exact geometry: the `FEST` polygon of nibiru_build.py (world metres, ground plane z = 0.15) projected through the
 * render's orthographic camera (fitted on nibiru_pins.json world → px, 0.04 px RMS). It hugs the fence, so the
 * railway, streets, car parks and the Black Sea are all outside. % DISCOVERED is measured inside it.
 */
export const FESTIVAL_GROUNDS: Polygon = [
  [58.0, 541.9],
  [209.3, 474.5],
  [376.0, 402.7],
  [557.8, 334.8],
  [709.0, 287.4],
  [793.0, 296.7],
  [823.8, 310.9],
  [968.8, 256.0],
  [1147.5, 184.3],
  [1325.1, 111.4],
  [1469.1, 55.4],
  [1558.6, 42.6],
  [1624.7, 59.1],
  [1754.2, 209.1],
  [1701.5, 263.3],
  [1677.4, 294.5],
  [1823.4, 475.9],
  [1978.2, 662.1],
  [1991.2, 706.5],
  [1970.5, 744.6],
  [1706.6, 857.1],
  [1349.2, 1000.4],
  [1172.6, 1074.6],
  [996.0, 1148.7],
  [857.2, 1211.0],
  [754.8, 1245.5],
  [684.7, 1247.1],
  [635.6, 1225.4],
];
