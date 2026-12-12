import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { apiErrorMessage } from '@/services/api/api-error';
import type { LineupArtistApiResponse, PlayerProgressApiResponse, SquadApiResponse } from '@/services/api/api.types';
import { getLineup, saveSet, unsaveSet } from '@/services/api/lineup.api';
import { getMySquad } from '@/services/api/squads.api';
import { getMyProgress } from '@/services/api/users.api';
import { getWheel } from '@/services/api/wheel.api';

/**
 * Data for Home: progress (hero), whether today's wheel spin is waiting, the line-up and my squad.
 * Reloads whenever Home regains focus (after a spin, a purchase, …), quietly once it has data.
 * `toggleSave` saves / un-saves a set optimistically and rolls back on failure.
 */
export function useHome() {
  const [progress, setProgress] = useState<PlayerProgressApiResponse | null>(null);
  const [canSpin, setCanSpin] = useState(false);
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
      const [nextProgress, wheel, nextLineup, mySquad] = await Promise.all([
        getMyProgress(),
        getWheel(),
        getLineup(),
        getMySquad(),
      ]);
      setProgress(nextProgress);
      setCanSpin(wheel.canSpin);
      setLineup(nextLineup.artists);
      setSquad(mySquad);
      hasLoaded.current = true;
    } catch (e) {
      setError(apiErrorMessage(e, "Couldn't load Home."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const toggleSave = useCallback(async (artist: LineupArtistApiResponse) => {
    const setSaved = (saved: boolean) =>
      setLineup((current) => current.map((a) => (a.id === artist.id ? { ...a, saved } : a)));
    setSaved(!artist.saved);
    try {
      await (artist.saved ? unsaveSet(artist.id) : saveSet(artist.id));
    } catch {
      setSaved(artist.saved);
    }
  }, []);

  return { progress, canSpin, lineup, squad, isLoading, error, reload, toggleSave };
}
