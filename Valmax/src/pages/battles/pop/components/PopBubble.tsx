import * as Haptics from 'expo-haptics';
import { Pressable, StyleSheet, Text } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withSpring, withTiming } from 'react-native-reanimated';

import { useColors } from '@/hooks/use-colors';

const SIZE = 220;

export interface PopBubbleProps {
  /** Called on every touch-down; return whether the pop counted (it plays the pop only then). */
  onPop: () => boolean;
  disabled: boolean;
  label: string;
}

/**
 * The big bubble players tap. Counts on touch-down (`onPressIn`), not release, so fast tapping feels
 * instant; each counted pop squashes it and gives a light haptic.
 */
export function PopBubble({ onPop, disabled, label }: PopBubbleProps) {
  const colors = useColors();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  const pop = () => {
    if (!onPop()) return;
    scale.value = withSequence(withTiming(0.86, { duration: 45 }), withSpring(1, { damping: 8, stiffness: 400 }));
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Pop" disabled={disabled} onPressIn={pop}>
      <Animated.View
        style={[
          styles.bubble,
          { backgroundColor: disabled ? colors.surface.selected : colors.accent.solid },
          animatedStyle,
        ]}>
        <Text style={[styles.label, { color: disabled ? colors.text.tertiary : colors.accent.onSolid }]}>{label}</Text>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bubble: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontSize: 40,
    fontWeight: '900',
  },
});
