import * as Haptics from 'expo-haptics';
import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { useColors } from '@/hooks/use-colors';

import { BubbleArt } from './BubbleArt';

const SIZE = 220;
/** The burst: how far it grows and how long it takes. Short, so 10+ taps a second still read as pops. */
const BURST_SCALE = 1.45;
const BURST_MS = 220;
const DROPLETS = 10;

export interface PopBubbleProps {
  /** Called on every touch-down; return whether the pop counted (it plays the pop only then). */
  onPop: () => boolean;
  disabled: boolean;
  label: string;
}

/**
 * The big soap bubble players tap. Counts on touch-down (`onPressIn`), not release, so fast tapping feels
 * instant. Each counted pop bursts a copy of the bubble outwards (it zooms and fades, with a ring of
 * droplets) while the bubble itself squashes and springs back, plus a light haptic. A new tap restarts the
 * burst, so fast tapping never queues animations. Reduced motion: only the squash.
 */
export function PopBubble({ onPop, disabled, label }: PopBubbleProps) {
  const colors = useColors();
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  /** 1 just after a pop, easing to 0 (gone); starts at 0, so nothing shows before the first pop. */
  const burst = useSharedValue(0);
  const bubbleStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  const burstStyle = useAnimatedStyle(() => ({
    opacity: burst.value,
    transform: [{ scale: BURST_SCALE - (BURST_SCALE - 1) * burst.value }],
  }));

  const pop = () => {
    if (!onPop()) return;
    scale.value = withSequence(withTiming(0.86, { duration: 45 }), withSpring(1, { damping: 8, stiffness: 400 }));
    if (!reduceMotion) {
      burst.value = 1;
      burst.value = withTiming(0, { duration: BURST_MS, easing: Easing.out(Easing.quad) });
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Pop" disabled={disabled} onPressIn={pop}>
      <View style={styles.box}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.passThrough, burstStyle]}>
          <BubbleArt size={SIZE} muted={disabled} />
          <Droplets color={colors.festival.cyan} />
        </Animated.View>
        <Animated.View style={[styles.bubble, bubbleStyle]}>
          <BubbleArt size={SIZE} muted={disabled} />
          <Text style={[styles.label, { color: disabled ? colors.text.tertiary : colors.text.primary }]}>{label}</Text>
        </Animated.View>
      </View>
    </Pressable>
  );
}

/** Little drops thrown off the rim when the bubble bursts. */
const Droplets = memo(function Droplets({ color }: { color: string }) {
  const r = SIZE / 2;
  return (
    <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
      {Array.from({ length: DROPLETS }, (_, i) => {
        const angle = (i / DROPLETS) * Math.PI * 2;
        return (
          <Circle
            key={i}
            cx={r + Math.cos(angle) * (r - 2)}
            cy={r + Math.sin(angle) * (r - 2)}
            r={i % 2 === 0 ? 5 : 3}
            fill={color}
          />
        );
      })}
    </Svg>
  );
});

const styles = StyleSheet.create({
  box: {
    width: SIZE,
    height: SIZE,
  },
  passThrough: {
    pointerEvents: 'none',
  },
  bubble: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    position: 'absolute',
    fontSize: 40,
    fontWeight: '900',
  },
});
