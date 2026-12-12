import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/ThemedView';
import { BottomTabInset } from '@/constants/theme';
import { ValmaxFestivalMap } from '@/modules/valmax-map';
import { ScreenHeader } from '@/ui-components';

type MapPageProps = {
  /** Pushed over the stack (Developer menu shortcut) instead of shown as a tab: back button, no tab bar to clear. */
  pushed?: boolean;
};

/**
 * Nibiru 2026 festival map: fog of war, quests, hidden packages.
 * Runs on the module's in-memory demo backend (`USE_MOCK_API` in
 * `modules/valmax-map/src/services/valmaxMapApi.ts`), so it needs no login or Spring.
 */
export function MapPage({ pushed = false }: MapPageProps) {
  const insets = useSafeAreaInsets();

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title="Map" showBack={pushed} />
      {/* ScreenHeader already clears the notch, so the map's HUD needs no top inset. */}
      <ValmaxFestivalMap safeAreaInsets={{ top: 0, bottom: insets.bottom + (pushed ? 0 : BottomTabInset) }} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
