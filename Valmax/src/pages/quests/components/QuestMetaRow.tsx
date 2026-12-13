import { Clock } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { useColors } from '@/hooks/use-colors';
import type { QuestApiResponse } from '@/services/api/api.types';

import { DIFFICULTY, formatMinutes, KIND } from '../quest-meta';
import { DifficultyPips } from './DifficultyPips';

/** `Scan · ▂▄▆ Medium · ~15 min`: kind, difficulty and time, quiet and on one line. */
export function QuestMetaRow({ quest }: { quest: QuestApiResponse }) {
  const colors = useColors();
  const difficulty = quest.difficulty ? DIFFICULTY[quest.difficulty] : null;
  const minutes = formatMinutes(quest.estimatedMinutes);
  const muted = { color: colors.quest.textMuted };

  return (
    <View style={styles.row}>
      <Text style={[styles.kind, { color: colors.quest.sky }]}>{KIND[quest.type].label}</Text>
      {difficulty ? (
        <View style={styles.item}>
          <DifficultyPips level={difficulty.level} />
          <Text style={[styles.text, muted]}>{difficulty.label}</Text>
        </View>
      ) : null}
      {minutes ? (
        <View style={styles.item}>
          <Clock color={colors.quest.textMuted} size={12} strokeWidth={2.2} />
          <Text style={[styles.text, muted]}>{minutes}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: 12,
    rowGap: 4,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  kind: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  text: {
    fontSize: 12,
    fontWeight: '600',
  },
});
