import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';

import { MapPage } from '@/pages/map/MapPage';

/** Route `/map` — the festival map tab. `?pin=<pinId>&at=<time>` focuses that pin ("Show on map" on a quest). */
export default function MapRoute() {
  const { pin, at } = useLocalSearchParams<{ pin?: string; at?: string }>();
  const focusPin = useMemo(() => (pin ? { pinId: pin, key: at ?? pin } : null), [pin, at]);
  return <MapPage focusPin={focusPin} />;
}
