import { useCallback, useState } from 'react';

import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import type { HostConciergeContext } from '@/modules/valmax-map';
import { getLineup } from '@/services/api/lineup.api';
import { getMyProgress } from '@/services/api/users.api';

export function useConciergeHostContext(signedIn: boolean): HostConciergeContext | undefined {
  const [context, setContext] = useState<HostConciergeContext>();

  const load = useCallback(async () => {
    if (!signedIn) return;
    const [lineup, progress] = await Promise.allSettled([getLineup(), getMyProgress()]);
    setContext({
      coins: progress.status === 'fulfilled' ? progress.value.coins : null,
      lineup:
        lineup.status === 'fulfilled'
          ? lineup.value.artists.map((artist) => ({ id: artist.id, artist: artist.name, genre: artist.genre, stage: artist.stage, startsAt: artist.startsAt }))
          : [],
    });
  }, [signedIn]);

  useLoadOnFocus(load);
  return signedIn ? context : undefined;
}
