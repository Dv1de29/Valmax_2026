import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

interface QuestSectionTitleProps {
  eyebrow: string;
  title: string;
  /** Right side, e.g. a count or the sort pill. */
  right?: ReactNode;
}

/** A section heading on the dark quest board: small sky eyebrow, bold white title. */
export function QuestSectionTitle({ eyebrow, title, right }: QuestSectionTitleProps) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      <View style={styles.titles}>
        <Text style={[styles.eyebrow, { color: colors.quest.sky }]}>{eyebrow}</Text>
        <Text style={[styles.title, { color: colors.quest.text }]} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  titles: {
    flex: 1,
    gap: 2,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.6,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: 22,
    lineHeight: 27,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
});
