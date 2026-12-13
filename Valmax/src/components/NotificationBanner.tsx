import { router } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeOut, SlideInUp, SlideOutUp, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { Elevation, IconSize, Radius, ScreenPadding, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { type AppNotification, onInAppNotification } from '@/services/notifications/in-app-notifications';

const VISIBLE_MS = 4_000;

/**
 * The in-app notification banner (root layout, above every screen): slides down from the top with the
 * latest `showInAppNotification` message, hides after 4 s, and opens the message's `href` when tapped.
 * A newer message replaces the one showing.
 */
export function NotificationBanner() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [current, setCurrent] = useState<(AppNotification & { id: number }) | null>(null);

  useEffect(() => {
    let nextId = 0;
    return onInAppNotification((notification) => setCurrent({ ...notification, id: ++nextId }));
  }, []);

  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => setCurrent(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [current]);

  if (!current) return null;

  const open = () => {
    setCurrent(null);
    if (current.href) router.push(current.href);
  };
  // Web freezes entering animations half-way (see rules), and reduced motion means none.
  const animate = Platform.OS !== 'web' && !reduceMotion;

  return (
    <View pointerEvents="box-none" style={[styles.host, { top: insets.top + Spacing.two }]}>
      <Animated.View
        key={current.id}
        entering={animate ? SlideInUp.springify().damping(18) : undefined}
        exiting={animate ? SlideOutUp : FadeOut}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${current.title}. ${current.body}`}
          onPress={open}
          style={({ pressed }) => [
            styles.banner,
            Elevation.high,
            { backgroundColor: colors.surface.top, borderColor: colors.border.default, shadowColor: colors.text.primary },
            pressed && styles.pressed,
          ]}>
          <View style={[styles.icon, { backgroundColor: colors.accent.surface }]}>
            <Bell color={colors.accent.text} size={IconSize.md} />
          </View>
          <View style={styles.text}>
            <ThemedText type="smallBold" numberOfLines={1}>
              {current.title}
            </ThemedText>
            <ThemedText type="small" themeColor="secondary" numberOfLines={2}>
              {current.body}
            </ThemedText>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: ScreenPadding,
    right: ScreenPadding,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  icon: {
    width: IconSize.md + 16,
    height: IconSize.md + 16,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  pressed: {
    opacity: 0.85,
  },
});
