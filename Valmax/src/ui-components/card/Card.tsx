import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

export interface CardProps {
  children: ReactNode;
  /**
   * - `default`: elevated surface with a hairline edge (most cards)
   * - `sunken`: quieter, for content nested in a screen section
   */
  variant?: 'default' | 'sunken';
  /** Inner padding; default 16. */
  padding?: number;
  style?: StyleProp<ViewStyle>;
}

/** The base surface of Valmax: solid, generous radius, hairline edge. */
export function Card({ children, variant = 'default', padding = Spacing.three, style }: CardProps) {
  const colors = useColors();
  const background = variant === 'sunken' ? colors.surface.underground : colors.surface.top;
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: background, borderColor: variant === 'sunken' ? colors.border.subtle : colors.border.default, padding },
        style,
      ]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
});
