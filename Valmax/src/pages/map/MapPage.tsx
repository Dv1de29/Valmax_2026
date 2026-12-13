import { useIsFocused, useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBeNibiru } from '@/components/benibiru/benibiru-context';
import { useTabBarScroll } from '@/components/tab-bar/TabBarCollapse';
import { ThemedView } from '@/components/ThemedView';
import { BENIBIRU } from '@/constants/benibiru';
import { Spacing } from '@/constants/theme';
import { type MapDemoActionGroup, ValmaxFestivalMap } from '@/modules/valmax-map';
import { IconButton } from '@/ui-components';

type MapPageProps = {
  /** Pushed over the stack (Developer menu shortcut) instead of shown as a tab: back button, no tab bar to clear. */
  pushed?: boolean;
};

/**
 * Nibiru 2026 festival map, edge to edge: fog of war, quests, hidden packages. No title bar: the
 * map's own floating HUD sits right under the status bar, so the map fills the whole screen.
 * Runs on the module's in-memory demo backend (`USE_MOCK_API` in
 * `modules/valmax-map/src/services/valmaxMapApi.ts`), so it needs no login or Spring.
 */
export function MapPage({ pushed = false }: MapPageProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  // As a tab, the floating tab bar sits over the bottom of the map (bottomSpace = safe area + bar + gaps).
  const { bottomSpace } = useTabBarScroll();
  const tabBarOverlay = pushed ? 0 : Math.max(0, bottomSpace - insets.bottom);
  const focused = useIsFocused();
  // Pushed: move the HUD down below the floating back button.
  const top = insets.top + Spacing.two + (pushed ? 48 : 0);
  const { enabled, triggerNow, notifyIn, resetDemo } = useBeNibiru();
  const demoActions = useMemo<MapDemoActionGroup | undefined>(
    () =>
      enabled
        ? {
            title: 'BENIBIRU · STAGE DEMO',
            actions: [
              { key: 'trigger', label: 'TRIGGER BENIBIRU NOW', onPress: triggerNow },
              { key: 'notify', label: `NOTIFY BENIBIRU IN ${BENIBIRU.demoNotifyMs / 1000}S`, variant: 'secondary', onPress: () => notifyIn(BENIBIRU.demoNotifyMs) },
              { key: 'reset', label: 'RESET DEMO INSTANTS', variant: 'ghost', onPress: resetDemo },
            ],
          }
        : undefined,
    [enabled, triggerNow, notifyIn, resetDemo],
  );

  return (
    <ThemedView style={styles.container}>
      {/* The map runs under the floating tab bar (it can be dragged clear of it), and its bottom sheet
          opens in a modal above the bar, padded for the system navigation bar. */}
      <ValmaxFestivalMap safeAreaInsets={{ top, bottom: insets.bottom }} bottomOverlay={tabBarOverlay} active={focused} demoActions={demoActions} />
      {pushed ? (
        <View style={[styles.back, { top: insets.top + Spacing.two }]}>
          <IconButton
            variant="filled"
            size={40}
            icon={(color) => <ChevronLeft color={color} size={22} />}
            accessibilityLabel="Back"
            onPress={() => router.back()}
          />
        </View>
      ) : null}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  back: {
    position: 'absolute',
    left: Spacing.three,
  },
});
