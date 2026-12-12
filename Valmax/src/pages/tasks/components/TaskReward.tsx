import { CircleCheck } from 'lucide-react-native';
import { StyleSheet } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { TaskCompletionApiResponse } from '@/services/api/api.types';
import { ElevatedButton } from '@/ui-components';
import { formatMultiplier } from '@/utils/squad-multiplier';

import { TaskOutcome } from './TaskOutcome';

export interface TaskRewardProps {
  result: TaskCompletionApiResponse;
  onDone: () => void;
}

/** "Task completed!": the XP earned (with the squad bonus, if any), the new level and a Done button. */
export function TaskReward({ result, onDone }: TaskRewardProps) {
  const colors = useColors();

  return (
    <TaskOutcome icon={CircleCheck} color={colors.positive.solid} title="Task completed!" subtitle={result.title}>
      <ThemedText style={[styles.xp, { color: colors.accent.solid }]}>+{result.xpEarned} XP</ThemedText>
      {result.multiplier > 1 && (
        <ThemedText type="smallBold" themeColor="secondary">
          Includes your {formatMultiplier(result.multiplier)} squad bonus
        </ThemedText>
      )}
      <ThemedText type="small" themeColor="tertiary">
        Level {result.level} · {result.totalXp} XP in total
      </ThemedText>
      <ElevatedButton isFullWidth onPress={onDone} containerStyle={styles.button}>
        Done
      </ElevatedButton>
    </TaskOutcome>
  );
}

const styles = StyleSheet.create({
  xp: {
    fontSize: 44,
    lineHeight: 52,
    fontWeight: 800,
  },
  button: {
    marginTop: Spacing.three,
  },
});
