import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { DEFAULT_MAP_MODEL, valmaxMapApi } from '@/modules/valmax-map';
import { COMPLETE_AT_PERCENT } from '@/modules/valmax-map/src/config';
import { computeDiscoveredPercent } from '@/modules/valmax-map/src/logic/discovery';
import { revealCirclesFor } from '@/modules/valmax-map/src/logic/reveal';

export interface MapDiscovery {
  /**
   * How much of the map is uncovered by unlocked zones and packages, 0-100, measured like the Map tab's HUD.
   * The HUD also counts the trail walked in walk mode, which only lives on the Map screen, so it can read higher.
   */
  percent: number;
  /** Names of the unlocked places, most recent first. */
  places: string[];
}

/**
 * How far the player has explored the festival map, for Home's map card. Reads the map module's
 * state (its own demo backend for now) and refreshes when Home regains focus, e.g. after visiting the Map tab.
 */
export function useMapDiscovery(): MapDiscovery | null {
  const [discovery, setDiscovery] = useState<MapDiscovery | null>(null);

  const load = useCallback(async () => {
    try {
      const state = await valmaxMapApi.getMapState();
      const unlocked = new Set(state.unlockedPinIds);
      const circles = revealCirclesFor(DEFAULT_MAP_MODEL, unlocked, state.drops);
      const places = [...state.unlockedPinIds]
        .reverse()
        .map((id) => DEFAULT_MAP_MODEL.pinById[id]?.name)
        .filter((name): name is string => Boolean(name));
      const raw = computeDiscoveredPercent(DEFAULT_MAP_MODEL.domain, circles);
      // Same snap as the Map tab's HUD (useExploration): near the end counts as the whole map.
      setDiscovery({ percent: raw >= COMPLETE_AT_PERCENT ? 100 : raw, places });
    } catch {
      // The card still works without numbers: it just hides them.
      setDiscovery(null);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return discovery;
}
