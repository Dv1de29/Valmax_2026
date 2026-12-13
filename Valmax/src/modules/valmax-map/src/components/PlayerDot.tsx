import React, { memo, useEffect, useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';
import type { PlayerHeading } from '../hooks/usePlayerHeading';
import { FONT, VX } from '../theme';
import type { LocationSource } from '../types';
import type { MapCamera } from './mapCamera';

export interface PlayerDotProps {
  /** Player position in source-image px (from useFestivalLocation). */
  x: SharedValue<number>;
  y: SharedValue<number>;
  /** Live pan / zoom: the dot sits in screen space at native scale, placed on the UI thread. */
  camera: MapCamera;
  /** Source image size (2400 × 1500) that `x` / `y` are measured in. */
  imageWidth: number;
  imageHeight: number;
  heading: PlayerHeading;
  source: LocationSource;
}

const BOX = 84;
const AVATAR = 20;
const C = BOX / 2;
const CONE_R = C - 2;
const CONE_HALF_DEG = 30;
const CHEVRON = { tip: 33, wing: 19, notch: 23, half: 9 };

const point = (r: number, deg: number) => `${(C + r * Math.sin((deg * Math.PI) / 180)).toFixed(2)} ${(C - r * Math.cos((deg * Math.PI) / 180)).toFixed(2)}`;
const CONE_PATH = `M ${C} ${C} L ${point(CONE_R, -CONE_HALF_DEG)} A ${CONE_R} ${CONE_R} 0 0 1 ${point(CONE_R, CONE_HALF_DEG)} Z`;
const CHEVRON_PATH =
  `M ${C} ${C - CHEVRON.tip} L ${C + CHEVRON.half} ${C - CHEVRON.wing} L ${C} ${C - CHEVRON.notch} ` +
  `L ${C - CHEVRON.half} ${C - CHEVRON.wing} Z`;

/** Vice City player marker: magenta-ringed cyan avatar with a pulsing radar ring. Never blocks taps. */
export const PlayerDot = memo(function PlayerDot({ x, y, camera, imageWidth, imageHeight, heading, source }: PlayerDotProps) {
  const { tx, ty, scale, frame } = camera;
  const pulse = useSharedValue(0);
  const coneId = `vxCone${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1600, easing: Easing.out(Easing.quad) }), -1, false);
    return () => cancelAnimation(pulse);
  }, [pulse]);

  const place = useAnimatedStyle(() => {
    const f = frame.value;
    const s = scale.value;
    return {
      transform: [
        { translateX: f.cx + tx.value + s * (x.value / imageWidth - 0.5) * f.cw - BOX / 2 },
        { translateY: f.cy + ty.value + s * (y.value / imageHeight - 0.5) * f.ch - BOX / 2 },
      ],
    };
  });
  const ring = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 0.15, 1], [0, 0.9, 0]),
    transform: [{ scale: interpolate(pulse.value, [0, 1], [0.3, 1]) }],
  }));
  const aim = useAnimatedStyle(() => ({
    opacity: heading.shown.value,
    transform: [{ rotate: `${heading.angle.value}deg` }],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.box, place]}>
      <Animated.View style={[styles.ring, ring]} />
      <Animated.View style={[styles.heading, aim]}>
        <Svg width={BOX} height={BOX} viewBox={`0 0 ${BOX} ${BOX}`} pointerEvents="none">
          <Defs>
            <RadialGradient id={coneId} cx={C} cy={C} r={CONE_R} fx={C} fy={C} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={VX.cyan} stopOpacity={0.55} />
              <Stop offset="0.45" stopColor={VX.cyan} stopOpacity={0.28} />
              <Stop offset="1" stopColor={VX.cyan} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Path d={CONE_PATH} fill={`url(#${coneId})`} />
          <Path d={CHEVRON_PATH} fill="none" stroke={VX.cyan} strokeOpacity={0.35} strokeWidth={5} strokeLinejoin="round" />
          <Path d={CHEVRON_PATH} fill={VX.cyan} stroke={VX.obsidian} strokeWidth={1.5} strokeLinejoin="round" />
        </Svg>
      </Animated.View>
      <View style={styles.halo} />
      <View style={styles.avatar}>
        <View style={styles.core} />
      </View>
      <View style={styles.tag}>
        <Text style={styles.tagText}>{source === 'gps' ? 'YOU · GPS' : 'YOU'}</Text>
      </View>
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  box: { position: 'absolute', left: 0, top: 0, width: BOX, height: BOX, alignItems: 'center', justifyContent: 'center' },
  ring: {
    position: 'absolute',
    width: BOX - 8,
    height: BOX - 8,
    borderRadius: (BOX - 8) / 2,
    borderWidth: 2,
    borderColor: VX.cyan,
    shadowColor: VX.cyan,
    shadowOpacity: 0.9,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  heading: { position: 'absolute', left: 0, top: 0, width: BOX, height: BOX },
  halo: {
    position: 'absolute',
    width: AVATAR + 16,
    height: AVATAR + 16,
    borderRadius: (AVATAR + 16) / 2,
    backgroundColor: 'rgba(255, 46, 147, 0.28)',
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    borderWidth: 3,
    borderColor: VX.magenta,
    backgroundColor: VX.cyan,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: VX.magenta,
    shadowOpacity: 1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  core: { width: 6, height: 6, borderRadius: 3, backgroundColor: VX.white },
  tag: {
    position: 'absolute',
    top: BOX / 2 + AVATAR / 2 + 6,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: VX.cyan,
    backgroundColor: 'rgba(10, 8, 20, 0.9)',
  },
  tagText: { color: VX.cyan, fontSize: 8, fontWeight: '900', letterSpacing: 1, fontFamily: FONT.body },
});
