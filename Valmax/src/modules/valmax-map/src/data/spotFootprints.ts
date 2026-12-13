/**
 * Secondary spots whose building is much bigger than a stall, with the reveal radius (source-image px) that covers
 * the whole footprint, measured on the 2400×1500 render. Every other minor spot gets a small radius clamped by
 * the distance to its neighbours (see logic/spotFootprints.ts).
 */
export const SPOT_FOOTPRINT_PX: Record<string, number> = {
  big_top: 95, // circus tent
  gara: 100, // Costinești station building
  epava: 115, // shipwreck
  camping: 130, // camping field (outside the fence)
  geo_park: 130, // X-path park plaza
  E_kart: 90, // Hype Play kart track
  P_E: 75, // Magazin Lidl building
  E_dome: 40, // Hype Play geodesic dome
};
