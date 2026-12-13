import { Sparkles, X } from 'lucide-react-native';
import React, { memo, useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, cancelAnimation, interpolate, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import Svg, { Polyline } from 'react-native-svg';
import type { CanvasSize } from '../components/MapViewport';
import { screenX, screenY, type MapCamera } from '../components/mapCamera';
import type { ConciergeStop } from '../services/aiTypes';
import { FONT, VX } from '../theme';
import type { SellyPlan } from './useSellyPlan';

const BEACON = 34;
const BOX = 120;

export const SellyRouteLine = memo(function SellyRouteLine({ plan, size, imageWidth, imageHeight }: { plan: SellyPlan; size: CanvasSize; imageWidth: number; imageHeight: number }) {
  const points = [plan.origin, ...plan.stops.map((stop) => ({ xPercent: stop.x, yPercent: stop.y }))]
    .map((p) => `${((p.xPercent / 100) * imageWidth).toFixed(1)},${((p.yPercent / 100) * imageHeight).toFixed(1)}`)
    .join(' ');
  return (
    <Svg
      width={size.width}
      height={size.height}
      viewBox={`0 0 ${imageWidth} ${imageHeight}`}
      preserveAspectRatio="none"
      style={StyleSheet.absoluteFill}
      pointerEvents="none">
      <Polyline points={points} fill="none" stroke={VX.cyan} strokeOpacity={0.22} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" />
      <Polyline points={points} fill="none" stroke={VX.cyan} strokeWidth={8} strokeDasharray="30 22" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
});

export const SellyRouteBeacons = memo(function SellyRouteBeacons({ stops, camera }: { stops: ConciergeStop[]; camera: MapCamera }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {stops.map((stop, index) => (
        <Beacon key={stop.id} stop={stop} index={index} camera={camera} />
      ))}
    </View>
  );
});

function Beacon({ stop, index, camera }: { stop: ConciergeStop; index: number; camera: MapCamera }) {
  const { tx, ty, scale, frame } = camera;
  const { x, y } = stop;
  const pulse = useSharedValue(0);

  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }), -1, false);
    return () => cancelAnimation(pulse);
  }, [pulse]);

  const place = useAnimatedStyle(() => ({
    transform: [
      { translateX: screenX(frame.value, tx.value, scale.value, x) - BOX / 2 },
      { translateY: screenY(frame.value, ty.value, scale.value, y) - BEACON / 2 },
    ],
  }));
  const ring = useAnimatedStyle(() => ({
    opacity: interpolate(pulse.value, [0, 0.2, 1], [0, 0.85, 0]),
    transform: [{ scale: interpolate(pulse.value, [0, 1], [1, 2.1]) }],
  }));

  return (
    <Animated.View style={[styles.beaconBox, place]}>
      <View style={styles.beaconWrap}>
        <Animated.View style={[styles.ring, ring]} />
        <View style={styles.beacon}>
          <Text style={styles.beaconText}>{index + 1}</Text>
        </View>
      </View>
      <View style={styles.label}>
        <Text style={styles.labelText} numberOfLines={1}>
          {stop.name}
        </Text>
      </View>
    </Animated.View>
  );
}

export function SellyPlanPill({ count, top, onPress, onClear }: { count: number; top: number; onPress: () => void; onClear: () => void }) {
  return (
    <View pointerEvents="box-none" style={[styles.pillWrap, { top }]}>
      <View style={styles.pill}>
        <Pressable onPress={onPress} style={styles.pillMain} accessibilityRole="button" accessibilityLabel="Arată din nou planul lui Selly">
          <Sparkles size={14} color={VX.cyan} strokeWidth={2.4} />
          <Text style={styles.pillText}>
            Planul lui Selly · {count === 1 ? '1 oprire' : `${count} opriri`}
          </Text>
        </Pressable>
        <Pressable onPress={onClear} hitSlop={8} style={styles.pillClose} accessibilityRole="button" accessibilityLabel="Șterge planul lui Selly">
          <X size={14} color={VX.white} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  beaconBox: { position: 'absolute', left: 0, top: 0, width: BOX, alignItems: 'center' },
  beaconWrap: { width: BEACON, height: BEACON, alignItems: 'center', justifyContent: 'center' },
  ring: { position: 'absolute', width: BEACON, height: BEACON, borderRadius: BEACON / 2, borderWidth: 2, borderColor: VX.cyan },
  beacon: {
    width: BEACON,
    height: BEACON,
    borderRadius: BEACON / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: VX.cyan,
    borderWidth: 2.5,
    borderColor: VX.white,
    shadowColor: VX.cyan,
    shadowOpacity: 0.9,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  beaconText: { color: VX.obsidian, fontSize: 15, fontWeight: '900', fontFamily: FONT.display },
  label: { marginTop: 4, maxWidth: BOX, height: 20, paddingHorizontal: 8, borderRadius: 10, justifyContent: 'center', backgroundColor: VX.glassStrong },
  labelText: { color: VX.white, fontSize: 10.5, fontWeight: '800', fontFamily: FONT.body },
  pillWrap: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  pill: {
    height: 34,
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 17,
    borderWidth: 1,
    borderColor: VX.cyan,
    backgroundColor: VX.glassStrong,
    paddingLeft: 12,
    paddingRight: 4,
    gap: 8,
  },
  pillMain: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 34 },
  pillText: { color: VX.white, fontSize: 12.5, fontWeight: '800', fontFamily: FONT.body },
  pillClose: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255, 255, 255, 0.12)' },
});
