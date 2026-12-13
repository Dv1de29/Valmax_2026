import { StyleSheet, Text, View } from 'react-native';

import { useColors } from '@/hooks/use-colors';

interface XpRewardProps {
  points: number;
  size?: 'sm' | 'md' | 'lg';
  /** Defaults to the quest pink; completed quests pass the success green. */
  color?: string;
}

const SIZES = { sm: 17, md: 22, lg: 40 } as const;

/** `+200 XP`: the number big, the unit small. */
export function XpReward({ points, size = 'md', color }: XpRewardProps) {
  const colors = useColors();
  const tint = color ?? colors.quest.pink;
  const fontSize = SIZES[size];
  return (
    <View style={styles.row} accessibilityLabel={`${points} XP`}>
      <Text style={[styles.number, { color: tint, fontSize, lineHeight: fontSize * 1.1 }]}>+{points}</Text>
      <Text style={[styles.unit, { color: tint, fontSize: Math.max(10, fontSize * 0.42) }]}>XP</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
  },
  number: {
    fontWeight: '900',
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'],
  },
  unit: {
    fontWeight: '800',
    letterSpacing: 1,
  },
});
