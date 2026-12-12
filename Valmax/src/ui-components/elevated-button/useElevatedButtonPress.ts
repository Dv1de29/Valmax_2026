import { Easing, interpolate, type SharedValue, useAnimatedStyle, useReducedMotion } from 'react-native-reanimated';

/** Snappy press in, slightly slower release. */
export const PRESS_TIMING_IN = { duration: 80, easing: Easing.out(Easing.quad) } as const;
export const PRESS_TIMING_OUT = { duration: 160, easing: Easing.out(Easing.quad) } as const;

/** How far the pill shrinks under the finger. */
const PRESSED_SCALE = 0.965;

interface PressConfig {
  disabled: boolean;
  /** Resting box height. */
  restHeight: number;
  /** Icon-only buttons have a fixed height instead of a minimum one. */
  isFixedSize: boolean;
}

/**
 * The press feel of Valmax buttons: the pill gently shrinks and dims under the finger and springs
 * back on release. Respects the system's reduced-motion setting (no scale, dim only).
 *
 * @param isPressed - 0 at rest, 1 fully pressed.
 */
export function useElevatedButtonPress(isPressed: SharedValue<number>, { disabled, restHeight, isFixedSize }: PressConfig) {
  const reduceMotion = useReducedMotion();

  const containerPressStyle = useAnimatedStyle(() =>
    isFixedSize ? { height: restHeight, minHeight: restHeight } : { minHeight: restHeight },
  );

  const pressStyle = useAnimatedStyle(() => {
    if (disabled) return { transform: [{ scale: 1 }], opacity: 1 };
    const scale = reduceMotion ? 1 : interpolate(isPressed.value, [0, 1], [1, PRESSED_SCALE]);
    return { transform: [{ scale }], opacity: interpolate(isPressed.value, [0, 1], [1, 0.9]) };
  });

  return { containerPressStyle, pressStyle };
}
