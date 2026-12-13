import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { startTransition, useEffect, useMemo, useRef } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  cancelAnimation,
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { Elevation } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { TABS } from '@/navigation/tabs';

import { TAB_BAR_GAP, TAB_BAR_HEIGHT, useTabBarCollapse } from './TabBarCollapse';

/** Collapsed bar: icons only, each this wide, inside this much padding. */
const COLLAPSED_HEIGHT = 48;
const COLLAPSED_ITEM_WIDTH = 44;
const PADDING = 6;
const ICON_SIZE = 22;
const EDGE_RADIUS = TAB_BAR_HEIGHT / 2;
const INNER_RADIUS = 10;

const SLIDE_SPRING = {
  damping: 22,
  stiffness: 260,
  mass: 0.75,
};

/**
 * Floating pill tab bar on a translucent surface. Open: icon + label per tab; a single solid pink
 * pill smoothly slides behind the active tab on the UI thread (starting immediately on touch so
 * first-time tab mounts never delay the slide).
 * Scrolling down a tab screen (see `useTabBarScroll`) shrinks it to a narrow icons-only pill;
 * scrolling up opens it again. Switching tabs always opens it.
 */
export function FloatingTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const colors = useColors();
  const { width: screenWidth } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  const collapse = useTabBarCollapse();
  const progress = collapse?.progress;
  const setCollapsed = collapse?.setCollapsed;

  const visibleRoutes = useMemo(
    () =>
      state.routes
        .map((route, originalIndex) => ({
          route,
          originalIndex,
          tab: TABS.find((t) => t.name === route.name),
        }))
        .filter(
          (
            entry,
          ): entry is {
            route: (typeof state.routes)[number];
            originalIndex: number;
            tab: (typeof TABS)[number];
          } => Boolean(entry.tab),
        ),
    [state.routes],
  );

  const visibleCount = Math.max(1, visibleRoutes.length);
  const activeVisibleIndex = Math.max(
    0,
    visibleRoutes.findIndex((entry) => entry.originalIndex === state.index),
  );

  const slideIndex = useSharedValue(activeVisibleIndex);
  const lastAnimatedIndex = useRef(activeVisibleIndex);

  const animateSlideTo = (targetIndex: number) => {
    if (lastAnimatedIndex.current === targetIndex) return;
    lastAnimatedIndex.current = targetIndex;
    slideIndex.set(
      reduceMotion
        ? withTiming(targetIndex, { duration: 120 })
        : withSpring(targetIndex, SLIDE_SPRING),
    );
  };

  // Sync programmatic navigation (e.g. ExploreCard -> Map tab) without firing a redundant spring on mount.
  useEffect(() => {
    animateSlideTo(activeVisibleIndex);
  }, [activeVisibleIndex, reduceMotion]);

  // Cancel any in-flight spring if the tab bar unmounts (e.g. sign-out).
  useEffect(() => () => cancelAnimation(slideIndex), [slideIndex]);

  // A new tab starts at its top, so show the full bar.
  useEffect(() => {
    setCollapsed?.(false);
  }, [state.index, setCollapsed]);

  const openWidth = screenWidth - TAB_BAR_GAP * 2;
  const collapsedWidth = visibleCount * COLLAPSED_ITEM_WIDTH + PADDING * 2;
  const openItemWidth = (openWidth - PADDING * 2) / visibleCount;

  const barStyle = useAnimatedStyle(() => {
    const p = progress?.get() ?? 0;
    return {
      width: interpolate(p, [0, 1], [openWidth, collapsedWidth]),
      height: interpolate(p, [0, 1], [TAB_BAR_HEIGHT, COLLAPSED_HEIGHT]),
    };
  }, [openWidth, collapsedWidth, progress]);

  // Width only updates during scroll collapse — never triggers Yoga layout during normal tab slides.
  const pillWidthStyle = useAnimatedStyle(() => {
    const p = progress?.get() ?? 0;
    return {
      width: interpolate(p, [0, 1], [openItemWidth, COLLAPSED_ITEM_WIDTH]),
    };
  }, [openItemWidth, progress]);

  // Pure GPU transform for the horizontal slide + smooth circle (edges) <-> cube (inner) morph.
  const pillSlideStyle = useAnimatedStyle(() => {
    const p = progress?.get() ?? 0;
    const itemWidth = interpolate(p, [0, 1], [openItemWidth, COLLAPSED_ITEM_WIDTH]);
    const idx = slideIndex.get();
    const lastIdx = visibleCount - 1;
    const borderRadius =
      visibleCount >= 4
        ? interpolate(
            idx,
            [0, 1, lastIdx - 1, lastIdx],
            [EDGE_RADIUS, INNER_RADIUS, INNER_RADIUS, EDGE_RADIUS],
            Extrapolation.CLAMP,
          )
        : visibleCount === 3
          ? interpolate(idx, [0, 1, 2], [EDGE_RADIUS, INNER_RADIUS, EDGE_RADIUS], Extrapolation.CLAMP)
          : EDGE_RADIUS;
    return {
      borderRadius,
      transform: [{ translateX: idx * itemWidth }],
    };
  }, [openItemWidth, progress, slideIndex, visibleCount]);

  return (
    <View style={[styles.wrapper, { bottom: insets.bottom + TAB_BAR_GAP }]}>
      <Animated.View
        role="tablist"
        style={[
          styles.bar,
          { backgroundColor: colors.brand.glass, borderColor: colors.border.strong, shadowColor: colors.shadow.dark },
          barStyle,
        ]}>
        <Animated.View
          pointerEvents="none"
          style={[styles.activePill, { backgroundColor: colors.streak.solid }, pillWidthStyle, pillSlideStyle]}
        />

        {visibleRoutes.map(({ route, originalIndex, tab }, visibleIdx) => {
          const isFocused = originalIndex === state.index;
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!isFocused && !event.defaultPrevented) {
              // Start the UI-thread slide immediately before the destination screen mounts on JS.
              animateSlideTo(visibleIdx);
              Haptics.selectionAsync();
              startTransition(() => {
                navigateToTab(route.key);
              });
            }
          };
          return (
            <TabItem
              key={route.key}
              title={tab.title}
              Icon={tab.icon}
              isFocused={isFocused}
              progress={progress}
              accessibilityLabel={descriptors[route.key]?.options.tabBarAccessibilityLabel ?? tab.title}
              onPress={onPress}
            />
          );
        })}
      </Animated.View>
    </View>
  );
}

interface TabItemProps {
  title: string;
  Icon: (typeof TABS)[number]['icon'];
  isFocused: boolean;
  progress: SharedValue<number> | undefined;
  accessibilityLabel: string;
  onPress: () => void;
}

function TabItem({ title, Icon, isFocused, progress, accessibilityLabel, onPress }: TabItemProps) {
  const colors = useColors();
  const iconColor = isFocused ? colors.streak.onSolid : colors.text.secondary;
  const labelColor = iconColor;

  const labelStyle = useAnimatedStyle(() => {
    const p = progress?.get() ?? 0;
    return {
      opacity: interpolate(p, [0, 0.5], [1, 0], Extrapolation.CLAMP),
      height: interpolate(p, [0, 1], [14, 0]),
      marginTop: interpolate(p, [0, 1], [2, 0]),
    };
  }, [progress]);

  return (
    <Pressable
      role="tab"
      aria-selected={isFocused}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={styles.item}>
      <View style={styles.bubble}>
        <Icon color={iconColor} size={ICON_SIZE} strokeWidth={isFocused ? 2.3 : 1.9} />
        <Animated.Text
          numberOfLines={1}
          style={[styles.label, { color: labelColor }, isFocused && styles.labelFocused, labelStyle]}>
          {title}
        </Animated.Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    // Touches outside the pill reach the screen behind it.
    pointerEvents: 'box-none',
  },
  bar: {
    flexDirection: 'row',
    padding: PADDING,
    borderRadius: TAB_BAR_HEIGHT / 2,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    ...Elevation.high,
  },
  activePill: {
    position: 'absolute',
    top: PADDING,
    bottom: PADDING,
    left: PADDING,
    borderRadius: TAB_BAR_HEIGHT / 2,
  },
  item: {
    flex: 1,
  },
  bubble: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: TAB_BAR_HEIGHT / 2,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
    overflow: 'hidden',
  },
  labelFocused: {
    fontWeight: '700',
  },
});
