import { useCallback, useState } from 'react';

import { useLoadOnFocus } from '@/hooks/use-load-on-focus';

import { DEFAULT_MAP_MODEL, loadSavedExploration, valmaxMapApi } from '@/modules/valmax-map';
import { COMPLETE_AT_PERCENT } from '@/modules/valmax-map/src/config';
import { computeDiscoveredPercent } from '@/modules/valmax-map/src/logic/discovery';
import { revealCirclesFor } from '@/modules/valmax-map/src/logic/reveal';

export interface MapDiscovery {
  /**
   * How much of the map is uncovered, 0-100: unlocked zones, collected packages and the trail walked
   * on the Map tab (saved on the device), measured exactly like the Map tab's HUD.
   */
  percent: number;
  /** Names of the unlocked places, most recent first. */
  places: string[];
}

/**
 * How far the player has explored the festival map, for Home's map card. Reads the map module's
 * state (its own demo backend for now) and the walked trail the Map tab saved, on mount and whenever
 * Home regains focus, e.g. after visiting the Map tab.
 */
export function useMapDiscovery(): MapDiscovery | null {
  const [discovery, setDiscovery] = useState<MapDiscovery | null>(null);

  const load = useCallback(async () => {
    try {
      const [state, saved] = await Promise.all([valmaxMapApi.getMapState(), loadSavedExploration(DEFAULT_MAP_MODEL)]);
      const zones = revealCirclesFor(DEFAULT_MAP_MODEL, new Set(state.unlockedPinIds), state.drops);
      const raw = computeDiscoveredPercent(DEFAULT_MAP_MODEL.domain, [...zones, ...(saved?.trail ?? [])]);
      // Same rule as the HUD (useExploration): "Unlock 100 %" or near the end counts as the whole map.
      const complete = Boolean(saved?.revealedAll) || raw >= COMPLETE_AT_PERCENT;
      const places = [...state.unlockedPinIds]
        .reverse()
        .map((id) => DEFAULT_MAP_MODEL.pinById[id]?.name)
        .filter((name): name is string => Boolean(name));
      setDiscovery({ percent: complete ? 100 : raw, places });
    } catch {
      // The card still works without numbers: it just hides them.
      setDiscovery(null);
    }
  }, []);

  useLoadOnFocus(load);

  return discovery;
}
