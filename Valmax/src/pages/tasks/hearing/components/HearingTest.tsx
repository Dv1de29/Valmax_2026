import { Ear } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { ScreenPadding, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ElevatedButton } from '@/ui-components';
import { DIN } from '@/utils/digits-in-noise';

import { HEARING } from '../hearing-strings';
import type { DinStatus } from '../use-digits-in-noise';
import { DigitsAnswerSheet } from './DigitsAnswerSheet';

type HearingTestProps = {
  status: DinStatus;
  round: number;
  onAnswer: (answer: string) => void;
  onStop: () => void;
};

/** The test itself: "Round n of 20", "Listen…" while the sound plays, then the answer drawer. */
export function HearingTest({ status, round, onAnswer, onStop }: HearingTestProps) {
  const colors = useColors();
  const isAnswering = status === 'answering';
  const progress = Math.min(1, Math.max(0, (round - 1) / DIN.rounds));

  return (
    <View style={styles.container}>
      <View style={styles.center}>
        <ThemedText themeColor="secondary" style={Type.label}>
          {HEARING.round(Math.max(round, 1))}
        </ThemedText>
        <View style={[styles.track, { backgroundColor: colors.surface.underground }]}>
          <View style={[styles.fill, { backgroundColor: colors.accent.solid, width: `${progress * 100}%` }]} />
        </View>
        <View style={[styles.ear, { backgroundColor: colors.accent.surface }]}>
          <Ear color={colors.accent.solid} size={56} />
        </View>
        <ThemedText type="subtitle">{isAnswering ? HEARING.answerTitle : HEARING.listen}</ThemedText>
        <ThemedText themeColor="secondary" style={styles.centerText}>
          {isAnswering ? HEARING.answerHint : HEARING.listenHint}
        </ThemedText>
        {!isAnswering && <ActivityIndicator color={colors.text.tertiary} />}
      </View>
      <View style={styles.footer}>
        <ElevatedButton variant="flat" isFullWidth onPress={onStop}>
          {HEARING.stopTest}
        </ElevatedButton>
        <ThemedText type="small" themeColor="tertiary" style={styles.centerText}>
          {HEARING.stopHint}
        </ThemedText>
      </View>
      <DigitsAnswerSheet visible={isAnswering} isLastRound={round >= DIN.rounds} onSubmit={onAnswer} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: ScreenPadding,
    paddingBottom: Spacing.five,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  track: {
    width: '70%',
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
  ear: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: Spacing.three,
  },
  centerText: {
    textAlign: 'center',
  },
  footer: {
    gap: Spacing.two,
  },
});
