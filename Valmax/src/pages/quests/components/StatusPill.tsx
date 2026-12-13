import { Check, Lock } from 'lucide-react-native';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';

import { useColors } from '@/hooks/use-colors';
import type { QuestStatusApi } from '@/services/api/api.types';

interface StatusPillProps {
  status: QuestStatusApi;
  /** Overrides the default text, e.g. `Opens in 2h 10m` for a locked quest. */
  label?: string;
}

/** Available (blue dot), in progress (pulsing pink dot), completed (green check) or locked (padlock), in one chip. */
export function StatusPill({ status, label }: StatusPillProps) {
  const colors = useColors();
  const q = colors.quest;
  const tone =
    status === 'COMPLETED'
      ? { bg: q.successSoft, fg: q.success, text: 'Completed' }
      : status === 'IN_PROGRESS'
        ? { bg: q.pinkSoft, fg: q.pink, text: 'In progress' }
        : status === 'LOCKED'
          ? { bg: q.line, fg: q.textMuted, text: 'Locked' }
          : { bg: q.skySoft, fg: q.sky, text: 'Available' };

  return (
    <View style={[styles.pill, { backgroundColor: tone.bg }]}>
      {status === 'COMPLETED' ? <Check color={tone.fg} size={12} strokeWidth={3} /> : null}
      {status === 'LOCKED' ? <Lock color={tone.fg} size={11} strokeWidth={2.6} /> : null}
      {status === 'IN_PROGRESS' ? <PulseDot color={tone.fg} /> : null}
      {status === 'AVAILABLE' ? <View style={[styles.dot, { backgroundColor: tone.fg }]} /> : null}
      <Text style={[styles.text, { color: tone.fg }]}>{label ?? tone.text}</Text>
    </View>
  );
}

function PulseDot({ color }: { color: string }) {
  const reduceMotion = useReducedMotion();
  const opacity = useSharedValue(1);
  useEffect(() => {
    if (!reduceMotion) opacity.set(withRepeat(withTiming(0.25, { duration: 700 }), -1, true));
  }, [opacity, reduceMotion]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.get() }));
  return <Animated.View style={[styles.dot, { backgroundColor: color }, style]} />;
}

const styles = StyleSheet.create({
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    height: 24,
    paddingHorizontal: 9,
    borderRadius: 12,
  },
  text: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
});
