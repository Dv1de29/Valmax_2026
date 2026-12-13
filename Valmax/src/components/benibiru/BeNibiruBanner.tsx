import { Zap } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BENIBIRU_COPY } from '@/constants/benibiru';
import { Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { formatMinutesSeconds, useCountdown } from '@/hooks/use-countdown';
import { PressableScale } from '@/ui-components';

type BeNibiruBannerProps = {
  deadline: number;
  onCapture: () => void;
  onLater: () => void;
};

const SPRING = { damping: 16, stiffness: 180 };

export function BeNibiruBanner({ deadline, onCapture, onLater }: BeNibiruBannerProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const seconds = useCountdown(new Date(deadline).toISOString()) ?? 0;
  const shown = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    shown.set(withSpring(1, SPRING));
  }, [shown]);

  const animated = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: (1 - shown.get()) * -40 }],
  }));

  return (
    <Animated.View
      accessibilityRole="alert"
      style={[
        styles.banner,
        {
          top: insets.top + Spacing.two,
          backgroundColor: colors.festival.night,
          borderColor: colors.festival.cyan,
          shadowColor: colors.festival.neon,
        },
        animated,
      ]}>
      <View style={styles.header}>
        <View style={[styles.bolt, { backgroundColor: colors.festival.neon }]}>
          <Zap color={colors.festival.onArt} size={18} fill={colors.festival.onArt} />
        </View>
        <Text style={[styles.title, { color: colors.festival.onArt }]} numberOfLines={1}>
          {BENIBIRU_COPY.title}
        </Text>
        <Text style={[styles.countdown, { color: colors.festival.cyan }]} accessibilityLabel={`${seconds} secunde rămase`}>
          {formatMinutesSeconds(seconds)}
        </Text>
      </View>
      <Text style={[Type.caption, { color: colors.festival.onArtMuted }]}>Poză față + spate pentru prietenii tăi din Nibiru.</Text>
      <View style={styles.actions}>
        <PressableScale
          haptic
          onPress={onCapture}
          outerStyle={styles.flex}
          style={[styles.button, { backgroundColor: colors.festival.cyan }]}
          accessibilityRole="button">
          <Text style={[Type.button, { color: colors.festival.night }]}>Fă poza</Text>
        </PressableScale>
        <PressableScale
          onPress={onLater}
          outerStyle={styles.flex}
          style={[styles.button, { backgroundColor: colors.festival.glass, borderColor: colors.festival.veil }, styles.outline]}
          accessibilityRole="button">
          <Text style={[Type.button, { color: colors.festival.onArt }]}>Mai târziu</Text>
        </PressableScale>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  banner: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    padding: Spacing.three,
    gap: Spacing.two,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    shadowOpacity: 0.55,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 0 },
    elevation: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  bolt: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...Type.subheading,
    flex: 1,
    fontWeight: '900',
    fontStyle: 'italic',
  },
  countdown: {
    fontSize: 22,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.one,
  },
  flex: {
    flex: 1,
  },
  button: {
    height: 44,
    borderRadius: Radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outline: {
    borderWidth: 1,
  },
});
