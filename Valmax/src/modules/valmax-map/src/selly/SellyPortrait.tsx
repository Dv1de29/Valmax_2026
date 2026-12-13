import React, { memo, useEffect } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, cancelAnimation, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import { FONT, VX } from '../theme';
import { SELLY_AVATAR } from './sellyAssets';

export interface SellyPortraitProps {
  size: number;
  speaking?: boolean;
}

const GAP = 4;

function circle(size: number, inset = 0) {
  return { left: inset, top: inset, width: size, height: size, borderRadius: size / 2 };
}

export const SellyPortrait = memo(function SellyPortrait({ size, speaking = false }: SellyPortraitProps) {
  const wave = useSharedValue(0);
  const photo = size - GAP * 2;

  useEffect(() => {
    if (speaking) wave.value = withRepeat(withTiming(1, { duration: 1100, easing: Easing.out(Easing.quad) }), -1, false);
    else wave.value = withTiming(0, { duration: 200 });
  }, [speaking, wave]);
  useEffect(() => () => cancelAnimation(wave), [wave]);

  const ring = useAnimatedStyle(() => ({
    opacity: interpolate(wave.value, [0, 0.1, 1], [0, 0.85, 0]),
    transform: [{ scale: interpolate(wave.value, [0, 1], [1, 1.45]) }],
  }));

  return (
    <View style={{ width: size, height: size }}>
      <Animated.View pointerEvents="none" style={[styles.wave, circle(size), ring]} />
      <View style={[styles.halo, circle(size)]} />
      {SELLY_AVATAR ? (
        <View style={[styles.photo, circle(photo, GAP)]}>
          <Image source={SELLY_AVATAR} resizeMode="cover" style={circle(photo)} accessibilityIgnoresInvertColors />
        </View>
      ) : (
        <View style={[styles.initials, circle(size)]}>
          <Text style={[styles.initialsText, { fontSize: size * 0.44 }]}>S</Text>
        </View>
      )}
      <View pointerEvents="none" style={[styles.innerRing, circle(photo, GAP)]} />
    </View>
  );
});

const styles = StyleSheet.create({
  wave: { position: 'absolute', borderWidth: 2, borderColor: VX.cyan },
  halo: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: VX.cyan,
    backgroundColor: 'rgba(255, 46, 147, 0.24)',
    shadowColor: VX.cyan,
    shadowOpacity: 0.9,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  photo: { position: 'absolute', overflow: 'hidden', backgroundColor: VX.obsidian },
  innerRing: { position: 'absolute', borderWidth: 1.5, borderColor: 'rgba(255, 46, 147, 0.85)' },
  initials: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  initialsText: {
    color: VX.white,
    fontWeight: '900',
    fontStyle: 'italic',
    fontFamily: FONT.display,
    textShadowColor: VX.magenta,
    textShadowRadius: 10,
    textShadowOffset: { width: 0, height: 0 },
  },
});
