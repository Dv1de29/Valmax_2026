import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { useColors } from '@/hooks/use-colors';

/** Horizontal padding of a row; `SettingsSection` insets its dividers by the same amount. */
export const SETTING_ROW_PADDING = 20;

const ICON_SIZE = 20;

export interface SettingRowProps {
  /** Left icon, given the theme's text color: `(color) => <Bell color={color} size={size} />`. */
  icon: (color: string, size: number) => ReactNode;
  label: string;
  /** Current value shown before the chevron, e.g. "Free" or "Dark". */
  value?: string;
  /** Omit to render the row as not tappable yet (no press feedback). */
  onPress?: () => void;
}

/**
 * One tappable line in a settings card: icon, label, optional value, chevron.
 * Place inside a `SettingsSection`, which draws the card and the dividers between rows.
 *
 * @example
 * <SettingRow icon={(color, size) => <Bell color={color} size={size} />} label="Notifications" onPress={open} />
 */
export function SettingRow({ icon, label, value, onPress }: SettingRowProps) {
  const colors = useColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.surface.selected }]}>
      <View style={[styles.icon, { backgroundColor: colors.accent.surface }]}>{icon(colors.accent.text, ICON_SIZE)}</View>
      <ThemedText style={styles.label} numberOfLines={1}>
        {label}
      </ThemedText>
      {value && (
        <ThemedText themeColor="secondary" style={styles.value} numberOfLines={1}>
          {value}
        </ThemedText>
      )}
      {onPress ? <ChevronRight color={colors.text.tertiary} size={20} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 60,
    paddingHorizontal: SETTING_ROW_PADDING,
    paddingVertical: 10,
  },
  icon: {
    width: ICON_SIZE + 16,
    height: ICON_SIZE + 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: 600,
  },
  value: {
    fontSize: 16,
    lineHeight: 22,
    maxWidth: '40%',
  },
});
