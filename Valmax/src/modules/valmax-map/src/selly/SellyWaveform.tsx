import React, { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import { VX } from '../theme';

export interface SellyWaveformProps {
  active: boolean;
}

const REST = 0.22;
const BARS = [
  { peak: 0.6, ms: 380 },
  { peak: 1, ms: 300 },
  { peak: 0.75, ms: 440 },
  { peak: 0.95, ms: 340 },
  { peak: 0.55, ms: 410 },
];

export const SellyWaveform = memo(function SellyWaveform({ active }: SellyWaveformProps) {
  return (
    <View style={styles.row} pointerEvents="none">
      {BARS.map((bar, i) => (
        <Bar key={i} peak={bar.peak} ms={bar.ms} active={active} color={i % 2 ? VX.magenta : VX.cyan} />
      ))}
    </View>
  );
});

function Bar({ peak, ms, active, color }: { peak: number; ms: number; active: boolean; color: string }) {
  const level = useSharedValue(REST);

  useEffect(() => {
    const ease = Easing.inOut(Easing.quad);
    level.value = active
      ? withRepeat(withSequence(withTiming(peak, { duration: ms, easing: ease }), withTiming(REST + 0.12, { duration: ms * 0.8, easing: ease })), -1, true)
      : withTiming(REST, { duration: 180 });
  }, [active, level, ms, peak]);
  useEffect(() => () => cancelAnimation(level), [level]);

  const style = useAnimatedStyle(() => ({ transform: [{ scaleY: level.value }] }));
  return <Animated.View style={[styles.bar, { backgroundColor: color, shadowColor: color }, style]} />;
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 2.5, height: 16 },
  bar: { width: 3, height: 16, borderRadius: 1.5, shadowOpacity: 0.9, shadowRadius: 4, shadowOffset: { width: 0, height: 0 } },
});
