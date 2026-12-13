import React, { memo, useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, FadeIn, FadeOut, cancelAnimation, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { screenX, screenY, type MapCamera } from '../components/mapCamera';
import type { MapPoint } from '../components/MapViewport';
import { FONT, VX } from '../theme';
import { SELLY_COPY } from './sellyScript';

export interface SellySpotlightProps {
  camera: MapCamera;
  point: MapPoint;
}

const BOX = 140;
const CORE = 58;

export const SellySpotlight = memo(function SellySpotlight({ camera, point }: SellySpotlightProps) {
  const { tx, ty, scale, frame } = camera;
  const { xPercent, yPercent } = point;
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }), -1, false);
    return () => cancelAnimation(pulse);
  }, [pulse]);

  const place = useAnimatedStyle(() => ({
    transform: [
      { translateX: screenX(frame.value, tx.value, scale.value, xPercent) - BOX / 2 },
      { translateY: screenY(frame.value, ty.value, scale.value, yPercent) - BOX / 2 },
    ],
  }));
  const outer = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 0.15, 1], [0, 0.95, 0]),
    transform: [{ scale: interpolate(pulse.value, [0, 1], [0.4, 1]) }],
  }));
  const inner = useAnimatedStyle(() => {
    const p = (pulse.value + 0.5) % 1;
    return {
      opacity: interpolate(p, [0, 0.15, 1], [0, 0.8, 0]),
      transform: [{ scale: interpolate(p, [0, 1], [0.4, 1]) }],
    };
  });

  return (
    <Animated.View pointerEvents="none" style={[styles.box, place]}>
      <Animated.View entering={FadeIn.duration(400)} exiting={FadeOut.duration(300)} style={styles.fill}>
        <Animated.View style={[styles.ring, styles.magenta, outer]} />
        <Animated.View style={[styles.ring, styles.cyan, inner]} />
        <View style={styles.core} />
        <View style={styles.tag}>
          <Text style={styles.tagText}>{SELLY_COPY.spotlight}</Text>
        </View>
      </Animated.View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  box: { position: 'absolute', left: 0, top: 0, width: BOX, height: BOX },
  fill: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: BOX,
    height: BOX,
    borderRadius: BOX / 2,
    borderWidth: 2.5,
    shadowOpacity: 1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  magenta: { borderColor: VX.magenta, shadowColor: VX.magenta },
  cyan: { borderColor: VX.cyan, shadowColor: VX.cyan },
  core: {
    width: CORE,
    height: CORE,
    borderRadius: CORE / 2,
    borderWidth: 2,
    borderColor: VX.cyan,
    backgroundColor: 'rgba(0, 240, 255, 0.10)',
    shadowColor: VX.cyan,
    shadowOpacity: 0.9,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  tag: {
    position: 'absolute',
    top: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: VX.magenta,
    backgroundColor: 'rgba(10, 8, 20, 0.92)',
  },
  tagText: { color: VX.magenta, fontSize: 9, fontWeight: '900', letterSpacing: 1.4, fontFamily: FONT.body },
});
