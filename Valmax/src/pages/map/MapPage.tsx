import { useIsFocused, useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useBeNibiru } from '@/components/benibiru/benibiru-context';
import { useTabBarScroll } from '@/components/tab-bar/TabBarCollapse';
import { ThemedView } from '@/components/ThemedView';
import { BENIBIRU } from '@/constants/benibiru';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { useSocketEvent } from '@/hooks/use-socket-event';
import { type FestivalTaskDto, type MapDemoActionGroup, type MapPin, type SheetPalette, ValmaxFestivalMap } from '@/modules/valmax-map';
import { ROUTES } from '@/navigation/routes';
import { valmaxAi } from '@/services/ai/valmax-ai';
import { useQuestBoard } from '@/pages/quests/use-quest-board';
import { FestivalMapApi, parseMapTaskId } from '@/services/map/festival-map-api';
import { useAppSelector } from '@/store';
import { selectCurrentUser } from '@/store/auth/auth.slice';
import { IconButton } from '@/ui-components';

import { PinQuests } from './components/PinQuests';
import { useConciergeHostContext } from './use-concierge-host-context';

type MapPageProps = {
  /** Pushed over the stack (Developer menu shortcut) instead of shown as a tab: back button, no tab bar to clear. */
  pushed?: boolean;
  /** A pin to glide to and open, e.g. from a quest's "Show on map" (see `ROUTES.mapPin`). */
  focusPin?: { pinId: string; key: string } | null;
};

/**
 * Nibiru 2026 festival map, edge to edge: fog of war, tasks on pins, hidden packages. No title bar: the
 * map's own floating HUD sits right under the status bar, so the map fills the whole screen.
 *
 * Signed in, it runs on `FestivalMapApi`, all from the backend: unlocked places and pin XP, the shared hidden
 * packages, and the QR tasks and activities on their pins. A pin's sheet lists its quests with the Quests tab's
 * own cards (`PinQuests`, from the quest board), so both show the same quests and actions. Without a profile (dev demo session, offline) it falls back to the module's on-phone demo
 * backend.
 */
export function MapPage({ pushed = false, focusPin = null }: MapPageProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const user = useAppSelector(selectCurrentUser);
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

  const userId = user?.id;
  const api = useMemo(() => (userId ? new FestivalMapApi() : undefined), [userId]);
  const hostContext = useConciergeHostContext(Boolean(userId));

  // Back on the map (e.g. after scanning a task's QR), staff confirmed my activity, or a package appeared or
  // was taken by someone: reload, so the map shows it.
  const [refreshSignal, setRefreshSignal] = useState(0);
  const refresh = useCallback(() => setRefreshSignal((signal) => signal + 1), []);
  useLoadOnFocus(refresh, { onMount: false });
  useSocketEvent(['TASK_COMPLETED', 'DROP_SPAWNED', 'DROP_COLLECTED'], refresh);

  // Defer mounting the heavy festival map by a frame so the tab switch & sliding navbar
  // animation paint immediately without blocking the JS thread on first visit.
  const [mapReady, setMapReady] = useState(false);
  useEffect(() => {
    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      raf2 = requestAnimationFrame(() => setMapReady(true));
    });
    return () => {
      cancelAnimationFrame(raf1);
      if (raf2) cancelAnimationFrame(raf2);
    };
  }, []);

  // The venue sheet in the app's own light / dark quest colours, so it matches the Quests tab.
  const colors = useColors();
  const sheetPalette = useMemo<SheetPalette>(() => {
    const q = colors.quest;
    return {
      background: q.night,
      surface: q.panel,
      border: q.line,
      text: q.text,
      textMuted: q.textMuted,
      textFaint: q.textFaint,
      accent: q.pink,
      onAccent: q.onPink,
      accentSoft: q.pinkSoft,
      info: q.sky,
      infoSoft: q.skySoft,
      success: q.success,
      successSoft: q.successSoft,
      scrim: colors.overlay.scrim,
    };
  }, [colors]);

  // The same quests as the Quests tab, on their pins (`pinId`), with the same cards.
  const { board } = useQuestBoard();
  const renderPinQuests = useCallback(
    (pin: MapPin, leave: (go: () => void) => void) => (
      <PinQuests quests={board ? board.quests.filter((quest) => quest.pinId === pin.id) : null} onAction={leave} />
    ),
    [board],
  );

  const openTask = useCallback(
    (task: FestivalTaskDto) => {
      const ref = parseMapTaskId(task.id);
      if (!ref) return;
      router.push(ref.kind === 'QR_CODE' ? ROUTES.taskScan : ROUTES.activity(ref.taskId));
    },
    [router],
  );

  return (
    <ThemedView style={styles.container}>
      {/* The map runs under the floating tab bar (it can be dragged clear of it), and its bottom sheet
          opens in a modal above the bar, padded for the system navigation bar. */}
      {mapReady ? (
        <ValmaxFestivalMap
          api={api}
          onOpenTask={api ? openTask : undefined}
          refreshSignal={refreshSignal}
          safeAreaInsets={{ top, bottom: insets.bottom }}
          bottomOverlay={tabBarOverlay}
          active={focused}
          demoActions={demoActions}
          renderPinQuests={api ? renderPinQuests : undefined}
          sheetPalette={sheetPalette}
          focusPin={focusPin}
          ai={valmaxAi}
          hostContext={hostContext}
        />
      ) : (
        <View style={[styles.placeholder, { backgroundColor: colors.festival.night }]}>
          <ActivityIndicator color={colors.streak.solid} />
        </View>
      )}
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
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  back: {
    position: 'absolute',
    left: Spacing.three,
  },
});
