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
  /**
   * - `plain`: just the icon (header actions) — default
   * - `filled`: icon in a round `surface.top` chip (e.g. decline ✕, scan)
   */
  variant?: 'plain' | 'filled';
  /** Diameter of the `filled` chip. Default 40. */
  size?: number;
}

/**
 * Tappable icon (header actions, toolbar buttons, row actions). Dims while pressed.
 *
 * @example
 * <IconButton icon={(color) => <Settings color={color} size={24} />} accessibilityLabel="Settings" onPress={open} />
 * <IconButton variant="filled" icon={(color) => <X color={color} size={18} />} accessibilityLabel="Decline" onPress={decline} />
 */
export function IconButton({ icon, variant = 'plain', size = 40, ...pressableProps }: IconButtonProps) {
  const colors = useColors();
  const isFilled = variant === 'filled';

  return (
    <Pressable
      accessibilityRole="button"
      hitSlop={Spacing.two}
      {...pressableProps}
      style={({ pressed }) => [
        styles.button,
        isFilled && [
          styles.filled,
          { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.surface.top, borderColor: colors.border.default },
        ],
        (pressed || pressableProps.disabled) && styles.pressed,
      ]}>
      {icon(colors.text.primary)}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    padding: Spacing.one,
  },
  filled: {
    padding: 0,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: StyleSheet.hairlineWidth,
  },
  pressed: {
    opacity: 0.6,
  },
});
