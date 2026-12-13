import { ChevronRight } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

export interface SectionHeaderProps {
  title: string;
  /** Small uppercase line above the title, e.g. `TONIGHT`. */
  eyebrow?: string;
  /** Optional text link on the right ("See all"). */
  action?: { label: string; onPress: () => void };
}

/** Section title used across screens: optional eyebrow, a confident title, an optional link. */
export function SectionHeader({ title, eyebrow, action }: SectionHeaderProps) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      <View style={styles.titles}>
        {eyebrow ? <Text style={[Type.label, { color: colors.accent.text }]}>{eyebrow}</Text> : null}
        <Text style={[Type.heading, { color: colors.text.primary }]} accessibilityRole="header">
          {title}
        </Text>
      </View>
      {action ? (
        <Pressable accessibilityRole="button" onPress={action.onPress} hitSlop={8} style={styles.action}>
          <Text style={[Type.caption, styles.actionText, { color: colors.text.secondary }]}>{action.label}</Text>
          <ChevronRight color={colors.text.secondary} size={16} />
        </Pressable>
      ) : null}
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
    gap: Spacing.one,
  },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingBottom: 3,
  },
  actionText: {
    fontWeight: '600',
  },
});
