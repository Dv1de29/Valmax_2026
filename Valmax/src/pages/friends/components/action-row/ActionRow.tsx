import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { USER_ROW_PADDING } from '@/ui-components';

export interface ActionRowProps {
  icon: LucideIcon;
  label: string;
  /** Second line, e.g. a hint. */
  subtitle?: string;
  onPress: () => void;
}

/** A tappable row with a round icon, laid out like a `UserRow` (e.g. "Add a friend"). */
export function ActionRow({ icon: Icon, label, subtitle, onPress }: ActionRowProps) {
  const colors = useColors();

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface.selected }]}>
      <View style={[styles.icon, { backgroundColor: colors.accent.surface }]}>
        <Icon color={colors.accent.text} size={22} />
      </View>
      <View style={styles.text}>
        <ThemedText type="smallBold" style={styles.label}>
          {label}
        </ThemedText>
        {subtitle ? (
          <ThemedText type="small" themeColor="secondary">
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
    </Pressable>
  );
}

const ICON_SIZE = 48;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: USER_ROW_PADDING,
    paddingVertical: Spacing.two + Spacing.one,
  },
  icon: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: ICON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: Spacing.half,
  },
  label: {
    fontSize: 16,
    lineHeight: 22,
  },
});
