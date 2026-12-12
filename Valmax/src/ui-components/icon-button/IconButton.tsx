import type { ReactNode } from 'react';
import { Pressable, type PressableProps, StyleSheet } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

export interface IconButtonProps extends Omit<PressableProps, 'children' | 'style'> {
  /**
   * The icon, given the theme's text color: `(color) => <Settings color={color} />`.
   */
  icon: (color: string) => ReactNode;
  /** Read by screen readers; required because the button has no visible text. */
  accessibilityLabel: string;
}

/**
 * Borderless tappable icon (header actions, toolbar buttons). Dims while pressed.
 *
 * @example
 * <IconButton icon={(color) => <Settings color={color} size={24} />} accessibilityLabel="Settings" onPress={open} />
 */
export function IconButton({ icon, ...pressableProps }: IconButtonProps) {
  const colors = useColors();

  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={Spacing.two}
      {...pressableProps}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      {icon(colors.text.primary)}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    padding: Spacing.one,
  },
  pressed: {
    opacity: 0.5,
  },
});
