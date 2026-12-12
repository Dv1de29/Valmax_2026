import * as Haptics from 'expo-haptics';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { useEffect } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { Extrapolation, interpolate, type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { Elevation } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { TABS } from '@/navigation/tabs';

import { TAB_BAR_GAP, TAB_BAR_HEIGHT, useTabBarCollapse } from './TabBarCollapse';

/** Collapsed bar: icons only, each this wide, inside this much padding. */
const COLLAPSED_HEIGHT = 48;
const COLLAPSED_ITEM_WIDTH = 44;
const PADDING = 6;
const ICON_SIZE = 22;

/**
 * Floating pill tab bar on a dark translucent surface. Open: icon + label per tab; the active tab
 * sits in a violet bubble with an accent icon, so it reads at a glance.
 * Scrolling down a tab screen (see `useTabBarScroll`) shrinks it to a narrow icons-only pill;
 * scrolling up opens it again. Switching tabs always opens it.
 */
export function FloatingTabBar({ state, descriptors, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const colors = useColors();
  const { width: screenWidth } = useWindowDimensions();
  const collapse = useTabBarCollapse();
  const progress = collapse?.progress;
  const setCollapsed = collapse?.setCollapsed;

  // A new tab starts at its top, so show the full bar.
  useEffect(() => {
    setCollapsed?.(false);
  }, [state.index, setCollapsed]);

  const openWidth = screenWidth - TAB_BAR_GAP * 2;
  const collapsedWidth = state.routes.length * COLLAPSED_ITEM_WIDTH + PADDING * 2;

  const barStyle = useAnimatedStyle(() => {
    const p = progress?.get() ?? 0;
    return {
      width: interpolate(p, [0, 1], [openWidth, collapsedWidth]),
      height: interpolate(p, [0, 1], [TAB_BAR_HEIGHT, COLLAPSED_HEIGHT]),
    };
  });

  return (
    <View style={[styles.wrapper, { bottom: insets.bottom + TAB_BAR_GAP }]}>
      <Animated.View
        role="tablist"
        style={[
          styles.bar,
          { backgroundColor: colors.brand.glass, borderColor: colors.border.strong, shadowColor: colors.shadow.dark },
          barStyle,
        ]}>
        {state.routes.map((route, index) => {
          const tab = TABS.find((t) => t.name === route.name);
          if (!tab) return null;
          const isFocused = index === state.index;
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!isFocused && !event.defaultPrevented) {
              Haptics.selectionAsync();
              navigateToTab(route.key);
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
  // The selected tab is a solid pink pill with white icon and label.
  const iconColor = isFocused ? colors.streak.onSolid : colors.text.secondary;
  const labelColor = iconColor;

  const labelStyle = useAnimatedStyle(() => {
    const p = progress?.get() ?? 0;
    return {
      opacity: interpolate(p, [0, 0.5], [1, 0], Extrapolation.CLAMP),
      height: interpolate(p, [0, 1], [14, 0]),
      marginTop: interpolate(p, [0, 1], [2, 0]),
    };
  });

  return (
    <Pressable
      role="tab"
      aria-selected={isFocused}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={styles.item}>
      <View style={[styles.bubble, isFocused && { backgroundColor: colors.streak.solid }]}>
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
