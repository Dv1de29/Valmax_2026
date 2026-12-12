import { useIsFocused } from 'expo-router';
import { StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarScroll } from '@/components/tab-bar/TabBarCollapse';
import { ThemedView } from '@/components/ThemedView';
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
  // As a tab, the floating tab bar sits over the bottom of the map (bottomSpace = safe area + bar + gaps).
  const { bottomSpace } = useTabBarScroll();
  const tabBarOverlay = pushed ? 0 : Math.max(0, bottomSpace - insets.bottom);
  const focused = useIsFocused();

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title="Map" showBack={pushed} />
      {/* ScreenHeader clears the notch. The map runs under the floating tab bar (it can be dragged clear of it),
          and its bottom sheet opens in a modal above the bar, padded for the system navigation bar. */}
      <ValmaxFestivalMap safeAreaInsets={{ top: 0, bottom: insets.bottom }} bottomOverlay={tabBarOverlay} active={focused} />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
