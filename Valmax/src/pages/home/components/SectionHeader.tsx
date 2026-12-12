import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

interface SectionHeaderProps {
  title: string;
  /** Small line above the title, e.g. `AFTER DARK`. */
  kicker?: string;
  /** Pill or button on the right. */
  right?: ReactNode;
}

/** Home section title: optional kicker, a bold italic title, something on the right. */
export function SectionHeader({ title, kicker, right }: SectionHeaderProps) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      <View style={styles.titles}>
        {kicker && (
          <View style={styles.kickerRow}>
            <View style={[styles.kickerLine, { backgroundColor: colors.festival.neon }]} />
            <Text style={[styles.kicker, { color: colors.festival.neon }]}>{kicker}</Text>
          </View>
        )}
        <Text style={[styles.title, { color: colors.text.primary }]} accessibilityRole="header">
          {title.toUpperCase()}
        </Text>
      </View>
      {right}
    </View>
  );
}

/** Rounded outline pill for a section header's right side, e.g. `3 artists`. */
export function SectionPill({ label }: { label: string }) {
  const colors = useColors();
  return (
    <View style={[styles.pill, { borderColor: colors.border.strong }]}>
      <Text style={[styles.pillText, { color: colors.text.primary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  titles: {
    flex: 1,
    gap: Spacing.one,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  kickerLine: {
    width: 16,
    height: 2,
    borderRadius: 1,
  },
  kicker: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  title: {
    fontSize: 26,
    lineHeight: 30,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -0.5,
  },
  pill: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 20,
    borderWidth: 1,
  },
  pillText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
