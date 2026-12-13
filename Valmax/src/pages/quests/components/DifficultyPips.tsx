import { StyleSheet, View } from 'react-native';

import { useColors } from '@/hooks/use-colors';

/** Three small bars, `level` of them lit: a quest's difficulty at a glance. */
export function DifficultyPips({ level, color }: { level: 1 | 2 | 3; color?: string }) {
  const colors = useColors();
  const lit = color ?? colors.quest.pink;
  return (
    <View style={styles.row} accessibilityLabel={`Difficulty ${level} of 3`}>
      {[1, 2, 3].map((step) => (
        <View
          key={step}
          style={[styles.pip, { height: 5 + step * 3, backgroundColor: step <= level ? lit : colors.quest.lineStrong }]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  pip: {
    width: 4,
    borderRadius: 1,
  },
});
