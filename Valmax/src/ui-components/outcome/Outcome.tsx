import type { LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';

export interface OutcomeProps {
  icon: LucideIcon;
  color: string;
  title: string;
  subtitle?: string;
  /** Details and buttons under the title. */
  children?: ReactNode;
}

/**
 * A screen's centred result: big icon, title, optional subtitle, then details and buttons. Used by task
 * and battle results, "already completed", errors, …
 *
 * @example
 * <Outcome icon={CircleCheck} color={colors.positive.solid} title="Task completed!" subtitle={title}>
 *   <ElevatedButton onPress={done}>Done</ElevatedButton>
 * </Outcome>
 */
export function Outcome({ icon: Icon, color, title, subtitle, children }: OutcomeProps) {
  return (
    <View style={styles.center}>
      <Icon color={color} size={88} strokeWidth={1.75} />
      <ThemedText type="subtitle" style={styles.centerText}>
        {title}
      </ThemedText>
      {subtitle ? (
        <ThemedText themeColor="secondary" style={styles.centerText}>
          {subtitle}
        </ThemedText>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  centerText: {
    textAlign: 'center',
  },
});
