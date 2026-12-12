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

export interface SecretDropsLayerProps {
  /** ACTIVE drops only. They render above the fog so they pull people into still-fogged areas. */
  drops: SecretDropDto[];
  /** 1 / zoom, updated when a zoom settles. */
  counterScale: SharedValue<number>;
  canvasWidth: number;
  canvasHeight: number;
  selectedDropId: string | null;
  onPressDrop: (drop: SecretDropDto) => void;
}

/** Hidden Packages: pulsing Vice City radar pings with a "?" — the building underneath stays hidden. */
export const SecretDropsLayer = memo(function SecretDropsLayer({ drops, counterScale, canvasWidth, canvasHeight, selectedDropId, onPressDrop }: SecretDropsLayerProps) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
      {drops.map((d) => (
        <DropBeacon
          key={d.id}
          drop={d}
          counterScale={counterScale}
          x={(d.xPercent / 100) * canvasWidth}
          y={(d.yPercent / 100) * canvasHeight}
          selected={d.id === selectedDropId}
          onPress={onPressDrop}
        />
      ))}
    </View>
  );
});

const BOX = 120;
const RADAR = 92;

interface DropBeaconProps {
  drop: SecretDropDto;
  counterScale: SharedValue<number>;
  x: number;
  y: number;
  selected: boolean;
  onPress: (drop: SecretDropDto) => void;
}

const DropBeacon = memo(function DropBeacon({ drop, counterScale, x, y, selected, onPress }: DropBeaconProps) {
  const hot = drop.reason !== 'SEED';
  const ring = hot ? VX.magenta : VX.cyan;
  const core = hot ? VX.amber : VX.magenta;
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: hot ? 1400 : 2000, easing: Easing.linear }), -1, false);
    return () => cancelAnimation(pulse);
  }, [hot, pulse]);

  const sizeStyle = useAnimatedStyle(() => ({ transform: [{ scale: counterScale.value }] }));
  const bob = useAnimatedStyle(() => ({
    transform: [{ rotate: '45deg' }, { scale: interpolate(Math.sin(pulse.value * Math.PI * 2), [-1, 1], [0.94, 1.06]) }],
  }));

  return (
    <Animated.View pointerEvents="box-none" style={[styles.box, { left: x - BOX / 2, top: y - BOX / 2 }, sizeStyle]}>
      <RadarRing pulse={pulse} offset={0} color={ring} />
      <RadarRing pulse={pulse} offset={1 / 3} color={ring} />
      <RadarRing pulse={pulse} offset={2 / 3} color={ring} />
      <Pressable
        onPress={() => onPress(drop)}
        hitSlop={14}
        accessibilityRole="button"
        accessibilityLabel={`Hidden package in ${drop.areaName}`}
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
      <View style={[styles.tag, { borderColor: ring }]}>
        <Text style={styles.tagText}>{hot ? 'SECRET DROP' : 'HIDDEN PACKAGE'}</Text>
      </View>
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
  box: { position: 'absolute', width: BOX, height: BOX, alignItems: 'center', justifyContent: 'center' },
  radar: {
    position: 'absolute',
    width: RADAR,
    height: RADAR,
    borderRadius: RADAR / 2,
    borderWidth: 2,
    shadowOpacity: 0.9,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 0 },
  },
  core: {
    width: 30,
    height: 30,
    borderRadius: 7,
    borderWidth: 2.5,
    backgroundColor: 'rgba(10, 8, 20, 0.95)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 1,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  coreSelected: { backgroundColor: 'rgba(255, 46, 147, 0.25)' },
  q: { fontSize: 17, fontWeight: '900', fontFamily: FONT.display, transform: [{ rotate: '-45deg' }], includeFontPadding: false },
  mult: {
    position: 'absolute',
    top: BOX / 2 - 30,
    left: BOX / 2 + 10,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  multText: { color: VX.white, fontSize: 9, fontWeight: '900', fontFamily: FONT.display },
  tag: {
    position: 'absolute',
    top: BOX / 2 + 22,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    backgroundColor: 'rgba(10, 8, 20, 0.88)',
  },
  tagText: { color: VX.text, fontSize: 8, fontWeight: '900', letterSpacing: 1, fontFamily: FONT.body },
});
