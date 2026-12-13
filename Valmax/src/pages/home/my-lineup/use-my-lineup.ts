import { useCallback, useState } from 'react';

import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { apiErrorMessage } from '@/services/api/api-error';
import type { LineupArtistApiResponse } from '@/services/api/api.types';
import { getLineup, unsaveSet } from '@/services/api/lineup.api';

/** A saved set, with its place in the whole lineup (the card's artwork follows it, as on Home). */
export interface SavedSet {
  artist: LineupArtistApiResponse;
  variant: number;
}

/**
 * My saved sets, in time order, reloaded each time the screen is shown. Un-saving is optimistic: the card
 * goes at once and comes back if the request fails.
 */
export function useMyLineup() {
  const [sets, setSets] = useState<SavedSet[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const { artists } = await getLineup();
      setSets(artists.flatMap((artist, variant) => (artist.saved ? [{ artist, variant }] : [])));
      setError(null);
    } catch (cause) {
      setError(apiErrorMessage(cause, "Couldn't load your saved sets."));
    }
  }, []);
  useLoadOnFocus(load);

  const unsave = useCallback(
    async (removed: SavedSet) => {
      setSets((current) => current?.filter((set) => set.artist.id !== removed.artist.id) ?? null);
      try {
        await unsaveSet(removed.artist.id);
      } catch {
        void load();
      }
    },
    [load],
  );

  return { sets, error, reload: load, unsave };
}
