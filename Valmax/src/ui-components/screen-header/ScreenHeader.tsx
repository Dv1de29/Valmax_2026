import { useRouter } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';

import { IconButton } from '../icon-button';

export interface ScreenHeaderProps {
  title: string;
  /** Show a back chevron on the left (for screens pushed on the stack, not tabs). */
  showBack?: boolean;
  /** Actions on the right, usually one or two `IconButton`s. */
  right?: ReactNode;
}

/**
 * Top bar of a screen: optional back button, title, right-side actions.
 * Handles the status bar / notch inset, so put it first inside the page.
 *
 * @example
 * <ScreenHeader title="Profile" right={<IconButton ... />} />
 * <ScreenHeader title="Settings" showBack />
 */
export function ScreenHeader({ title, showBack = false, right }: ScreenHeaderProps) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View style={[styles.container, { paddingTop: insets.top + Spacing.two }]}>
      <View style={styles.titleRow}>
        {showBack && (
          <IconButton
            icon={(color) => <ChevronLeft color={color} size={28} />}
            accessibilityLabel="Back"
            onPress={() => router.back()}
          />
        )}
        <ThemedText type="subtitle" numberOfLines={1} style={styles.title}>
          {title}
        </ThemedText>
      </View>
      {right && <View style={styles.actions}>{right}</View>}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
  },
  titleRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  title: {
    flexShrink: 1,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
});
