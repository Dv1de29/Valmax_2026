import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';

import type { ColorMode } from '@/theme/colors';

function subscribe(onStoreChange: () => void) {
  const subscription = Appearance.addChangeListener(onStoreChange);
  return () => subscription.remove();
}

const getSnapshot = (): ColorMode => (Appearance.getColorScheme() === 'dark' ? 'dark' : 'light');

/** Web: the browser's light/dark mode. Renders `light` on the server so hydration matches. */
export function useSystemColorMode(): ColorMode {
  return useSyncExternalStore(subscribe, getSnapshot, () => 'light');
}
