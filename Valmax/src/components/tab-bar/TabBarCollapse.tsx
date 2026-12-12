import { createContext, type ReactNode, useCallback, useContext, useMemo, useRef } from 'react';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { type SharedValue, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Scrolled less than this from the top, the bar is always open. */
const TOP_ZONE = 40;
/** Ignore tiny moves (finger jitter) before changing state. */
const MIN_DELTA = 8;
const DURATION_MS = 220;

interface TabBarCollapseValue {
  /** 0 = open (icons + labels), 1 = collapsed (icons only, narrower). */
  progress: SharedValue<number>;
  setCollapsed: (collapsed: boolean) => void;
}

const TabBarCollapseContext = createContext<TabBarCollapseValue | null>(null);

/** Holds whether the floating tab bar is collapsed. `AppTabs` puts it around the tab screens. */
export function TabBarCollapseProvider({ children }: { children: ReactNode }) {
  const progress = useSharedValue(0);
  const isCollapsed = useRef(false);
  const setCollapsed = useCallback(
    (collapsed: boolean) => {
      if (isCollapsed.current === collapsed) return;
      isCollapsed.current = collapsed;
      progress.set(withTiming(collapsed ? 1 : 0, { duration: DURATION_MS }));
    },
    [progress],
  );
  const value = useMemo(() => ({ progress, setCollapsed }), [progress, setCollapsed]);
  return <TabBarCollapseContext.Provider value={value}>{children}</TabBarCollapseContext.Provider>;
}

/** The bar's collapse progress, for the bar itself. `null` outside the provider (e.g. the web layout). */
export function useTabBarCollapse(): TabBarCollapseValue | null {
  return useContext(TabBarCollapseContext);
}

/** Height of the open bar and its gap above the screen's bottom edge (safe area added on top). */
export const TAB_BAR_HEIGHT = 64;
export const TAB_BAR_GAP = 12;

/**
 * For a tab screen's main `ScrollView` / `FlatList`:
 * - `scrollProps`: scrolling down collapses the floating tab bar, scrolling up (or reaching the top) opens it;
 * - `bottomSpace`: bottom padding so the last item can scroll clear of the bar.
 * Outside the tab bar (web) the handler does nothing and `bottomSpace` is 0.
 *
 * @example
 * const { scrollProps, bottomSpace } = useTabBarScroll();
 * <ScrollView {...scrollProps} contentContainerStyle={{ paddingBottom: bottomSpace }}>…</ScrollView>
 */
export function useTabBarScroll() {
  const context = useContext(TabBarCollapseContext);
  const insets = useSafeAreaInsets();
  const lastY = useRef(0);

  const onScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!context) return;
      const y = event.nativeEvent.contentOffset.y;
      const delta = y - lastY.current;
      if (Math.abs(delta) < MIN_DELTA) return;
      lastY.current = y;
      context.setCollapsed(y > TOP_ZONE && delta > 0);
    },
    [context],
  );

  const bottomSpace = context ? insets.bottom + TAB_BAR_GAP + TAB_BAR_HEIGHT + TAB_BAR_GAP : 0;
  return { scrollProps: { onScroll, scrollEventThrottle: 16 }, bottomSpace };
}
