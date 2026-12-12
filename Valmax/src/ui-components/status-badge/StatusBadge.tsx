import type { LucideIcon } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { SemanticColors } from '@/theme/colors';

export type StatusTone = 'accent' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export interface StatusBadgeProps {
  label: string;
  tone?: StatusTone;
  icon?: LucideIcon;
}

function toneColors(colors: SemanticColors, tone: StatusTone) {
  switch (tone) {
    case 'success':
      return { bg: colors.positive.surface, fg: colors.positive.text };
    case 'warning':
      return { bg: colors.caution.surface, fg: colors.caution.text };
    case 'danger':
      return { bg: colors.negative.surface, fg: colors.negative.text };
    case 'info':
      return { bg: colors.pro.surface, fg: colors.pro.text };
    case 'neutral':
      return { bg: colors.surface.selected, fg: colors.text.secondary };
    case 'accent':
    default:
      return { bg: colors.accent.surface, fg: colors.accent.text };
  }
}

/** Small tinted pill for states: Active, Used, Expired, Purchased, Leader… */
export function StatusBadge({ label, tone = 'accent', icon: Icon }: StatusBadgeProps) {
  const colors = useColors();
  const { bg, fg } = toneColors(colors, tone);
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      {Icon ? <Icon color={fg} size={12} strokeWidth={2.6} /> : null}
      <Text style={[Type.label, styles.text, { color: fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
  text: {
    letterSpacing: 0.8,
  },
});
