/**
 * Hidden Package spots in under-visited parts of the festival. Each is anchored to an official pin from
 * nibiru_pins.json and offset a little so the "?" beacon never sits exactly on the building it hides.
 */
export interface DropSpot {
  key: string;
  areaName: string;
  anchorPinId: string;
  dxPercent: number;
  dyPercent: number;
  /** Used if the anchor pin is missing from the JSON. */
  fallback: { xPercent: number; yPercent: number };
}

export const DROP_SPOTS: DropSpot[] = [
  { key: 'planet-park', areaName: 'PLANET PARK', anchorPinId: 'G', dxPercent: -7.2, dyPercent: 6.8, fallback: { xPercent: 33.5, yPercent: 58.5 } },
  { key: 'zone-c', areaName: 'ZONE C // BERĂRIA', anchorPinId: 'C', dxPercent: 1.6, dyPercent: -3.6, fallback: { xPercent: 16.8, yPercent: 37.5 } },
  { key: 'funfair', areaName: 'FUNFAIR // ZONE F', anchorPinId: 'F', dxPercent: 3.6, dyPercent: -1.2, fallback: { xPercent: 22.7, yPercent: 27.3 } },
  { key: 'east-strip', areaName: 'LIDL // EAST STRIP', anchorPinId: 'food_E', dxPercent: 1.6, dyPercent: 4.2, fallback: { xPercent: 69.3, yPercent: 28.1 } },
  { key: 'big-top', areaName: 'BIG TOP', anchorPinId: 'big_top', dxPercent: 3.2, dyPercent: -2.4, fallback: { xPercent: 35.4, yPercent: 68.6 } },
  { key: 'lidl', areaName: 'MAGAZIN LIDL', anchorPinId: 'P_E', dxPercent: -2.4, dyPercent: 3.4, fallback: { xPercent: 65.0, yPercent: 14.1 } },
];

/** Packages already hidden when a fresh session starts. */
export const SEED_DROP_KEYS = ['planet-park', 'funfair', 'east-strip'];
