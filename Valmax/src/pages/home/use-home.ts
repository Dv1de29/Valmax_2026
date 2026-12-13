import { useCallback, useRef, useState } from 'react';

import { useLoadOnFocus } from '@/hooks/use-load-on-focus';

import { apiErrorMessage } from '@/services/api/api-error';
import type { LineupArtistApiResponse, PlayerProgressApiResponse, SquadApiResponse } from '@/services/api/api.types';
import { getLineup, saveSet, unsaveSet } from '@/services/api/lineup.api';
import { getMyPrizes } from '@/services/api/prizes.api';
import { getMySquad } from '@/services/api/squads.api';
import { getMyProgress, syncMyProfileType } from '@/services/api/users.api';
import { getWheel } from '@/services/api/wheel.api';

/**
 * Data for Home: progress (hero), today's wheel spin, active vouchers, the line-up and my squad.
 * Loads on mount and reloads whenever Home regains focus (after a spin, a purchase, …), quietly once it has data.
 * `toggleSave` saves / un-saves a set optimistically and rolls back on failure.
 */
export function useHome() {
  const [progress, setProgress] = useState<PlayerProgressApiResponse | null>(null);
  const [canSpin, setCanSpin] = useState(false);
  /** When the next spin unlocks, while today's is used. */
  const [nextSpinAt, setNextSpinAt] = useState<string | null>(null);
  /** Vouchers still to redeem (wheel prizes and shop purchases). */
  const [activePrizes, setActivePrizes] = useState(0);
  const [lineup, setLineup] = useState<LineupArtistApiResponse[]>([]);
  /** `null` when not in a squad. */
  const [squad, setSquad] = useState<SquadApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasLoaded = useRef(false);

  const reload = useCallback(async () => {
    if (!hasLoaded.current) setIsLoading(true);
    setError(null);
    try {
      const [nextProgress, wheel, nextLineup, mySquad, prizes] = await Promise.all([
        getMyProgress(),
        getWheel(),
        getLineup(),
        getMySquad(),
        getMyPrizes(0, 50),
      ]);
      setProgress(nextProgress);
      setCanSpin(wheel.canSpin);
      setNextSpinAt(wheel.nextSpinAt);
      setActivePrizes(prizes.items.filter((prize) => prize.status === 'ACTIVE').length);
      setLineup(nextLineup.artists);
      setSquad(mySquad);
      hasLoaded.current = true;
    } catch (e) {
      setError(apiErrorMessage(e, "Couldn't load Home."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useLoadOnFocus(reload);

  const toggleSave = useCallback(async (artist: LineupArtistApiResponse) => {
    const setSaved = (saved: boolean) =>
      setLineup((current) => current.map((a) => (a.id === artist.id ? { ...a, saved } : a)));
    setSaved(!artist.saved);
    try {
      await (artist.saved ? unsaveSet(artist.id) : saveSet(artist.id));
      const { profileType } = await syncMyProfileType();
      setProgress((current) => (current ? { ...current, profileType } : current));
    } catch {
      setSaved(artist.saved);
    }
  }, []);

  return { progress, canSpin, nextSpinAt, activePrizes, lineup, squad, isLoading, error, reload, toggleSave };
}
