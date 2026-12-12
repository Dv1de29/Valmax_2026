import React, { memo, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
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
import { FONT, VX } from '../theme';
import type { SecretDropDto } from '../types';
import { screenX, screenY, type MapCamera } from './mapCamera';

export interface SecretDropsLayerProps {
  /** ACTIVE drops only. They render above the fog so they pull people into still-fogged areas. */
  drops: SecretDropDto[];
  /** Live pan / zoom: badges sit in screen space at native scale, placed on the UI thread. */
  camera: MapCamera;
  selectedDropId: string | null;
  onPressDrop: (drop: SecretDropDto) => void;
}

/** Hidden Packages: compact pulsing radar badges with a "?" (no text banner); the building underneath stays hidden. */
export const SecretDropsLayer = memo(function SecretDropsLayer({ drops, camera, selectedDropId, onPressDrop }: SecretDropsLayerProps) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {drops.map((d) => (
        <DropBeacon
          key={d.id}
          drop={d}
          camera={camera}
          selected={d.id === selectedDropId}
          onPress={onPressDrop}
        />
      ))}
    </View>
  );
});

const BOX = 76;
const RADAR = 56;
const CORE = 24;

interface DropBeaconProps {
  drop: SecretDropDto;
  camera: MapCamera;
  selected: boolean;
  onPress: (drop: SecretDropDto) => void;
}

const DropBeacon = memo(function DropBeacon({ drop, camera, selected, onPress }: DropBeaconProps) {
  const hot = drop.reason !== 'SEED';
  const ring = hot ? VX.magenta : VX.cyan;
  const core = hot ? VX.amber : VX.magenta;
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: hot ? 1400 : 2000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(pulse);
  }, [hot, pulse]);

  const { tx, ty, scale, frame } = camera;
  const { xPercent, yPercent } = drop;
  const place = useAnimatedStyle(() => ({
    transform: [
      { translateX: screenX(frame.value, tx.value, scale.value, xPercent) - BOX / 2 },
      { translateY: screenY(frame.value, ty.value, scale.value, yPercent) - BOX / 2 },
    ],
  }));
  const bob = useAnimatedStyle(() => ({
    transform: [{ rotate: '45deg' }, { scale: interpolate(Math.sin(pulse.value * Math.PI * 2), [-1, 1], [0.94, 1.06]) }],
  }));

  return (
    <Animated.View pointerEvents="box-none" style={[styles.box, place]}>
      <RadarRing pulse={pulse} offset={0} color={ring} />
      <RadarRing pulse={pulse} offset={0.5} color={ring} />
      <Pressable
        onPress={() => onPress(drop)}
        hitSlop={14}
        accessibilityRole="button"
        accessibilityLabel={`${hot ? 'Secret drop' : 'Hidden package'} in ${drop.areaName}`}
      >
        <Animated.View style={[styles.core, { borderColor: core, shadowColor: core }, selected && styles.coreSelected, bob]}>
          <Text style={[styles.q, { color: core }]}>?</Text>
        </Animated.View>
      </Pressable>
      {drop.multiplier > 1 ? (
        <View style={[styles.mult, { backgroundColor: VX.magenta }]}>
          <Text style={styles.multText}>{drop.multiplier}X</Text>
        </View>
      ) : null}
    </Animated.View>
  );
});

function RadarRing({ pulse, offset, color }: { pulse: SharedValue<number>; offset: number; color: string }) {
  const style = useAnimatedStyle(() => {
    const t = (pulse.value + offset) % 1;
    return { opacity: interpolate(t, [0, 0.1, 1], [0, 0.9, 0]), transform: [{ scale: interpolate(t, [0, 1], [0.25, 1]) }] };
  });
  return <Animated.View pointerEvents="none" style={[styles.radar, { borderColor: color, shadowColor: color }, style]} />;
}

const styles = StyleSheet.create({
  box: { position: 'absolute', left: 0, top: 0, width: BOX, height: BOX, alignItems: 'center', justifyContent: 'center' },
  radar: {
    position: 'absolute',
    width: RADAR,
    height: RADAR,
    borderRadius: RADAR / 2,
    borderWidth: 1.5,
    shadowOpacity: 0.9,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  core: {
    width: CORE,
    height: CORE,
    borderRadius: 6,
    borderWidth: 2,
    backgroundColor: 'rgba(10, 8, 20, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  coreSelected: { backgroundColor: 'rgba(255, 46, 147, 0.25)' },
  q: { fontSize: 13, fontWeight: '900', fontFamily: FONT.display, transform: [{ rotate: '-45deg' }], includeFontPadding: false },
  mult: {
    position: 'absolute',
    top: BOX / 2 - CORE / 2 - 10,
    left: BOX / 2 + CORE / 2 - 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  multText: { color: VX.white, fontSize: 9, fontWeight: '900', fontFamily: FONT.display },
});
