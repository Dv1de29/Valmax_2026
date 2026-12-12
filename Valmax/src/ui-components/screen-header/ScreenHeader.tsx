import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenPadding, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

import { IconButton } from '../icon-button';

export interface ScreenHeaderProps {
  title: string;
  /** Small uppercase line above the title, e.g. `NIBIRU 2026`. */
  eyebrow?: string;
  /** One line under the title. */
  subtitle?: string;
  /** Show a back button on the left (for screens pushed on the stack, not tabs). */
  showBack?: boolean;
  /** Actions on the right, usually one or two `IconButton`s. */
  right?: ReactNode;
  /** Skip the status-bar inset (when the screen is a modal that already starts below it). */
  noTopInset?: boolean;
}

/**
 * Top of a screen: optional back button and actions, then a large, confident title with an
 * optional eyebrow and subtitle. Handles the status bar / notch inset, so put it first.
 *
 * @example
 * <ScreenHeader title="Profile" right={<IconButton … />} />
 * <ScreenHeader title="Settings" showBack />
 */
export function ScreenHeader({ title, eyebrow, subtitle, showBack = false, right, noTopInset = false }: ScreenHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const colors = useColors();
  // Actions sit in the top row next to Back; without Back they share the title's row, never float alone.
  const actions = right ? <View style={styles.actions}>{right}</View> : null;

  return (
    <View style={[styles.container, { paddingTop: (noTopInset ? 0 : insets.top) + Spacing.two }]}>
      {showBack ? (
        <View style={styles.topRow}>
          <IconButton
            variant="filled"
            size={40}
            icon={(color) => <ChevronLeft color={color} size={22} />}
            accessibilityLabel="Back"
            onPress={() => router.back()}
          />
          {actions}
        </View>
      ) : null}
      <View style={styles.titleRow}>
        <View style={styles.titles}>
          {eyebrow ? <Text style={[Type.label, { color: colors.accent.text }]}>{eyebrow}</Text> : null}
          <Text style={[Type.title, { color: colors.text.primary }]} numberOfLines={2} accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? <Text style={[Type.body, { color: colors.text.secondary }]}>{subtitle}</Text> : null}
        </View>
        {showBack ? null : actions}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: ScreenPadding,
    paddingBottom: Spacing.three,
    gap: Spacing.three,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 40,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.three,
  },
  titles: {
    flex: 1,
    gap: Spacing.one,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
});
