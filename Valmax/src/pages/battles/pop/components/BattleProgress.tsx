import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

export interface BattleProgressProps {
  name: string;
  count: number;
  target: number;
  /** My bar is the accent color; the opponent's is muted. */
  isMe: boolean;
}

/** One player's line: name, pops so far of the target, and a bar. */
export function BattleProgress({ name, count, target, isMe }: BattleProgressProps) {
  const colors = useColors();
  const fraction = target > 0 ? Math.min(1, count / target) : 0;

  return (
    <View style={styles.container}>
      <View style={styles.labels}>
        <ThemedText type="smallBold" numberOfLines={1} style={styles.name}>
          {name}
        </ThemedText>
        <ThemedText type="smallBold" themeColor="secondary">
          {count} / {target}
        </ThemedText>
      </View>
      <View style={[styles.track, { backgroundColor: colors.surface.selected }]}>
        <View
          style={[
            styles.fill,
            { width: `${fraction * 100}%`, backgroundColor: isMe ? colors.accent.solid : colors.text.tertiary },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.one,
  },
  labels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  name: {
    flex: 1,
  },
  track: {
    height: 14,
    borderRadius: 7,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 7,
  },
});
