import * as Haptics from 'expo-haptics';
import type { ReactNode } from 'react';
import { Pressable, type PressableProps, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSpring } from 'react-native-reanimated';

export interface PressableScaleProps extends Omit<PressableProps, 'style' | 'children'> {
  children: ReactNode;
  /** Style of the visible (scaling) surface. */
  style?: StyleProp<ViewStyle>;
  /** Layout of the touch area itself, e.g. `{ flex: 1 }` inside a row. */
  outerStyle?: StyleProp<ViewStyle>;
  /** How far it shrinks while pressed. */
  pressedScale?: number;
  /** A light tap of haptic feedback on press. */
  haptic?: boolean;
}

const SPRING = { damping: 18, stiffness: 320, mass: 0.6 };

/** A pressable that gently shrinks under the finger: the tactile feel of cards and tiles. */
export function PressableScale({ children, style, outerStyle, pressedScale = 0.97, haptic = false, onPressIn, onPressOut, onPress, ...props }: PressableScaleProps) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const animatedStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.get() }] }));

  return (
    <Pressable
      {...props}
      style={outerStyle}
      onPress={onPress}
      onPressIn={(e) => {
        if (!reduceMotion) scale.set(withSpring(pressedScale, SPRING));
        if (haptic && onPress) Haptics.selectionAsync();
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        scale.set(withSpring(1, SPRING));
        onPressOut?.(e);
      }}>
      <Animated.View style={[styles.fill, style, animatedStyle]}>{children}</Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Fills the touch area, so `outerStyle={{ flex: 1 }}` stretches the visible card too.
  fill: {
    flexGrow: 1,
  },
});
