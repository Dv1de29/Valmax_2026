import React, { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, interpolate, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import type { RippleItem } from '../types';

export interface UnlockRippleProps {
  ripple: RippleItem;
  canvasWidth: number;
  canvasHeight: number;
  imageWidth: number;
  onDone: (id: string) => void;
}

/** Neon shockwave played where a zone unlocks or a package is collected (two rings + a flash). */
export const UnlockRipple = memo(function UnlockRipple({ ripple, canvasWidth, canvasHeight, imageWidth, onDone }: UnlockRippleProps) {
  const size = Math.max(40, ripple.radiusPx * (canvasWidth / imageWidth) * 2);
  const ring = Math.max(2, size * 0.014);
  const p1 = useSharedValue(0);
  const p2 = useSharedValue(0);

  useEffect(() => {
    const id = ripple.id;
    p2.value = withDelay(180, withTiming(1, { duration: 1100, easing: Easing.out(Easing.cubic) }));
    p1.value = withTiming(1, { duration: 1250, easing: Easing.out(Easing.cubic) }, (finished) => {
      if (finished) runOnJS(onDone)(id);
    });
  }, [onDone, p1, p2, ripple.id]);

  const ring1 = useAnimatedStyle(() => ({
    opacity: interpolate(p1.value, [0, 0.12, 1], [0, 1, 0]),
    transform: [{ scale: interpolate(p1.value, [0, 1], [0.06, 1]) }],
  }));
  const ring2 = useAnimatedStyle(() => ({
    opacity: interpolate(p2.value, [0, 0.15, 1], [0, 0.8, 0]),
    transform: [{ scale: interpolate(p2.value, [0, 1], [0.04, 0.72]) }],
  }));
  const flash = useAnimatedStyle(() => ({
    opacity: interpolate(p1.value, [0, 0.08, 0.5], [0, 0.45, 0]),
    transform: [{ scale: interpolate(p1.value, [0, 0.5], [0.1, 0.55]) }],
  }));

  const box = {
    left: (ripple.xPercent / 100) * canvasWidth - size / 2,
    top: (ripple.yPercent / 100) * canvasHeight - size / 2,
    width: size,
    height: size,
  };

  return (
    <View pointerEvents="none" style={[styles.abs, box]}>
      <Animated.View style={[styles.fill, { borderRadius: size / 2, backgroundColor: ripple.color }, flash]} />
      <Animated.View
        style={[styles.fill, { borderRadius: size / 2, borderWidth: ring, borderColor: ripple.color, shadowColor: ripple.color }, styles.glow, ring1]}
      />
      <Animated.View style={[styles.fill, { borderRadius: size / 2, borderWidth: ring * 0.6, borderColor: '#FFFFFF' }, ring2]} />
    </View>
  );
});

const styles = StyleSheet.create({
  abs: { position: 'absolute' },
  fill: { ...StyleSheet.absoluteFill },
  glow: { shadowOpacity: 0.9, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } },
});
