import { useRouter } from 'expo-router';
import { CircleAlert } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { ThemedView } from '@/components/ThemedView';
import { useColors } from '@/hooks/use-colors';
import { apiErrorMessage } from '@/services/api/api-error';
import type { HearingPhaseApi } from '@/services/api/api.types';
import { ElevatedButton, Outcome, ScreenHeader } from '@/ui-components';

import { HearingOverview } from './components/HearingOverview';
import { HearingSaved, type SaveState } from './components/HearingSaved';
import { HearingSetup } from './components/HearingSetup';
import { HearingTest } from './components/HearingTest';
import { HEARING } from './hearing-strings';
import { useDigitsInNoise } from './use-digits-in-noise';
import { useHearingCheck } from './use-hearing-check';

type HearingTaskPageProps = {
  taskId: string;
  /** `false` from the Developer menu: no daily windows or cooldown (dev endpoints). */
  timeLimits?: boolean;
};

type PageView =
  | { name: 'overview' }
  | { name: 'setup'; phase: HearingPhaseApi }
  | { name: 'test'; phase: HearingPhaseApi }
  | { name: 'saved'; phase: HearingPhaseApi; score: number; save: SaveState };

/**
 * A hearing check: the digits-in-noise test, taken in the afternoon ("before") and the next morning
 * ("after"). Overview → setup (headphones or speaker, a sample) → 20 rounds, each answered in a drawer →
 * the score is saved to the backend with the cycle's day, and the "after" test shows the comparison.
 */
export function HearingTaskPage({ taskId, timeLimits = true }: HearingTaskPageProps) {
  const router = useRouter();
  const colors = useColors();
  const { state, reload, submit, reset } = useHearingCheck(taskId, timeLimits);
  const [view, setView] = useState<PageView>({ name: 'overview' });
  const [headphones, setHeadphones] = useState(true);

  const save = useCallback(
    async (phase: HearingPhaseApi, score: number) => {
      setView({ name: 'saved', phase, score, save: { status: 'saving' } });
      try {
        const check = await submit(phase, { score, headphones });
        setView({ name: 'saved', phase, score, save: { status: 'saved', check } });
      } catch (error) {
        setView({ name: 'saved', phase, score, save: { status: 'error', message: apiErrorMessage(error, HEARING.saveFailed) } });
      }
    },
    [submit, headphones],
  );

  const onFinish = useCallback(
    (score: number) => {
      if (view.name === 'test') void save(view.phase, score);
    },
    [view, save],
  );
  const test = useDigitsInNoise(onFinish);

  const renderBody = () => {
    if (state.status === 'loading') {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent.solid} size="large" />
        </View>
      );
    }
    if (state.status === 'error') {
      return (
        <Outcome icon={CircleAlert} color={colors.negative.solid} title={HEARING.loadFailed} subtitle={state.message}>
          <ElevatedButton isFullWidth onPress={() => void reload()}>
            {HEARING.retry}
          </ElevatedButton>
        </Outcome>
      );
    }

    const { check } = state;
    switch (view.name) {
      case 'overview':
        return (
          <HearingOverview
            check={check}
            onStart={() => {
              if (!check.available) return;
              if (check.before) setHeadphones(check.before.headphones);
              setView({ name: 'setup', phase: check.available });
            }}
            onReset={timeLimits ? undefined : () => void reset()}
          />
        );
      case 'setup':
        return (
          <HearingSetup
            headphones={headphones}
            onHeadphonesChange={setHeadphones}
            beforeHeadphones={view.phase === 'AFTER' ? (check.before?.headphones ?? null) : null}
            isSamplePlaying={test.isSamplePlaying}
            onPlaySample={() => void test.playSample()}
            onStart={() => {
              setView({ name: 'test', phase: view.phase });
              test.start();
            }}
          />
        );
      case 'test':
        return (
          <HearingTest
            status={test.status}
            round={test.round}
            onAnswer={test.submit}
            onStop={() => {
              test.stop();
              setView({ name: 'overview' });
            }}
          />
        );
      case 'saved':
        return (
          <HearingSaved
            phase={view.phase}
            score={view.score}
            save={view.save}
            onRetry={() => void save(view.phase, view.score)}
            onDone={() => (timeLimits ? router.back() : setView({ name: 'overview' }))}
          />
        );
    }
  };

  // The back button would drop a test half-way, so it's hidden while one runs ("Stop the test" instead).
  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title={HEARING.title} showBack={view.name !== 'test'} />
      {renderBody()}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
