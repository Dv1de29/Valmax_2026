import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, useAnimatedProps, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useColors } from '@/hooks/use-colors';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

interface ProgressRingProps {
  done: number;
  total: number;
  size?: number;
}

/** Quests completed as a pink ring that fills up when the board loads, with `3/9` in the middle. */
export function ProgressRing({ done, total, size = 84 }: ProgressRingProps) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const stroke = 7;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const fraction = total > 0 ? done / total : 0;
  const shown = useSharedValue(reduceMotion ? fraction : 0);

  useEffect(() => {
    shown.set(reduceMotion ? fraction : withTiming(fraction, { duration: 1000, easing: Easing.out(Easing.cubic) }));
  }, [fraction, reduceMotion, shown]);

  const animatedProps = useAnimatedProps(() => ({ strokeDashoffset: circumference * (1 - shown.get()) }));

  return (
    <View style={{ width: size, height: size }} accessibilityLabel={`${done} of ${total} quests completed`}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={colors.quest.lineStrong} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={colors.quest.pink}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          animatedProps={animatedProps}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.center}>
        <Text style={[styles.done, { color: colors.quest.text }]}>{done}</Text>
        <Text style={[styles.total, { color: colors.quest.textMuted }]}>of {total}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  done: {
    fontSize: 24,
    lineHeight: 26,
    fontWeight: '900',
    fontVariant: ['tabular-nums'],
  },
  total: {
    fontSize: 11,
    fontWeight: '700',
  },
});
