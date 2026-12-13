import { CircleAlert, CircleCheck } from 'lucide-react-native';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ScreenPadding, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { HearingCheckApiResponse, HearingPhaseApi } from '@/services/api/api.types';
import { ElevatedButton, Outcome } from '@/ui-components';

import { HEARING } from '../hearing-strings';
import { HearingComparison } from './HearingComparison';

export type SaveState =
  | { status: 'saving' }
  | { status: 'error'; message: string }
  | { status: 'saved'; check: HearingCheckApiResponse };

type HearingSavedProps = {
  phase: HearingPhaseApi;
  score: number;
  save: SaveState;
  onRetry: () => void;
  onDone: () => void;
};

/** After a test: saving it, then the score (and, after the "after" test, the comparison) with the XP earned. */
export function HearingSaved({ phase, score, save, onRetry, onDone }: HearingSavedProps) {
  const colors = useColors();

  if (save.status === 'saving') {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.accent.solid} size="large" />
        <ThemedText themeColor="secondary">{HEARING.saving}</ThemedText>
      </View>
    );
  }
  if (save.status === 'error') {
    return (
      <Outcome icon={CircleAlert} color={colors.negative.solid} title={HEARING.saveFailed} subtitle={save.message}>
        <ElevatedButton isFullWidth onPress={onRetry}>
          {HEARING.retry}
        </ElevatedButton>
      </Outcome>
    );
  }

  const { check } = save;
  const xp = phase === 'BEFORE' ? check.baselineXp : (check.completion?.xpEarned ?? check.points);
  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Outcome
        icon={CircleCheck}
        color={colors.positive.solid}
        title={phase === 'BEFORE' ? HEARING.savedBeforeTitle : HEARING.resultTitle}
        subtitle={HEARING.scoreExplained(score)}>
        <ThemedText style={[styles.xp, { color: colors.accent.solid }]}>{HEARING.xp(xp)}</ThemedText>
      </Outcome>
      {phase === 'AFTER' && check.before && check.after ? (
        <HearingComparison before={check.before} after={check.after} />
      ) : (
        <ThemedText themeColor="secondary" style={styles.centerText}>
          {HEARING.savedBeforeNext}
        </ThemedText>
      )}
      <ElevatedButton isFullWidth onPress={onDone}>
        {HEARING.done}
      </ElevatedButton>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  content: {
    gap: Spacing.four,
    paddingHorizontal: ScreenPadding,
    paddingBottom: Spacing.six,
  },
  centerText: {
    textAlign: 'center',
  },
  xp: {
    fontSize: 40,
    lineHeight: 48,
    fontWeight: 800,
  },
});
