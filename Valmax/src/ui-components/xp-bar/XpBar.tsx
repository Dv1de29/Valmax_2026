import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';

import { Radius } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

import { GradientFill } from '../gradient-fill';

export interface XpBarProps {
  /** 0 to 1. */
  progress: number;
  height?: number;
  /** Track color; defaults to a subtle surface. */
  trackColor?: string;
}

/** Progress toward the next level: a gradient fill that eases in when it changes. */
export function XpBar({ progress, height = 8, trackColor }: XpBarProps) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const clamped = Math.max(0, Math.min(1, progress));
  const width = useSharedValue(reduceMotion ? clamped : 0);

  useEffect(() => {
    width.set(reduceMotion ? clamped : withTiming(clamped, { duration: 900, easing: Easing.out(Easing.cubic) }));
  }, [clamped, reduceMotion, width]);

  const fillStyle = useAnimatedStyle(() => ({ width: `${width.get() * 100}%` }));

  return (
    <View
      style={[styles.track, { height, borderRadius: height / 2, backgroundColor: trackColor ?? colors.surface.selected }]}
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped * 100) }}>
      <Animated.View style={[styles.fill, { borderRadius: height / 2 }, fillStyle]}>
        <GradientFill from={colors.brand.gradientStart} to={colors.brand.gradientEnd} direction="horizontal" />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    alignSelf: 'stretch',
    overflow: 'hidden',
    borderRadius: Radius.pill,
  },
  fill: {
    height: '100%',
    overflow: 'hidden',
  },
});
