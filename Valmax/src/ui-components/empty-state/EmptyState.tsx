import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  message?: string;
  /** A button or link below the message. */
  action?: ReactNode;
}

/** Friendly empty / error state: an icon, a title, a line of guidance, an action. */
export function EmptyState({ icon: Icon, title, message, action }: EmptyStateProps) {
  const colors = useColors();
  return (
    <View style={styles.container}>
      <View style={[styles.iconCircle, { backgroundColor: colors.accent.surface }]}>
        <Icon color={colors.accent.text} size={26} strokeWidth={1.8} />
      </View>
      <Text style={[Type.subheading, styles.center, { color: colors.text.primary }]}>{title}</Text>
      {message ? <Text style={[Type.body, styles.center, { color: colors.text.secondary }]}>{message}</Text> : null}
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.five,
    paddingHorizontal: Spacing.four,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    marginBottom: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    textAlign: 'center',
    maxWidth: 300,
  },
  action: {
    marginTop: Spacing.two,
  },
});
