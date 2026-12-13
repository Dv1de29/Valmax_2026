import { CircleAlert } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { ThemedView } from '@/components/ThemedView';
import { useColors } from '@/hooks/use-colors';
import { HearingTaskPage } from '@/pages/tasks/hearing/HearingTaskPage';
import { apiErrorMessage } from '@/services/api/api-error';
import { getQuestBoard } from '@/services/api/quests.api';
import { ElevatedButton, Outcome, ScreenHeader } from '@/ui-components';

type LookupState = { status: 'loading' } | { status: 'error'; message: string } | { status: 'ready'; taskId: string };

const NO_CHECK = 'No hearing check found. Start the backend with the dev seed, which creates one.';

/**
 * Developer menu → Hearing check: the first hearing check on my quest board, opened without its time limits
 * (no 12:00–18:00 / 06:00–12:00 windows, no cooldown), with "Start over" to play it again.
 */
export function DevHearingPage() {
  const colors = useColors();
  const [state, setState] = useState<LookupState>({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      const board = await getQuestBoard();
      const check = board.quests.find((quest) => quest.type === 'Hearing Check');
      setState(check ? { status: 'ready', taskId: check.taskId } : { status: 'error', message: NO_CHECK });
    } catch (error) {
      setState({ status: 'error', message: apiErrorMessage(error, "Couldn't load the quests.") });
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (state.status === 'ready') return <HearingTaskPage taskId={state.taskId} timeLimits={false} />;

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title="Hearing check" showBack />
      {state.status === 'loading' ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent.solid} size="large" />
        </View>
      ) : (
        <Outcome icon={CircleAlert} color={colors.negative.solid} title="Not available" subtitle={state.message}>
          <ElevatedButton isFullWidth onPress={() => void load()}>
            Try again
          </ElevatedButton>
        </Outcome>
      )}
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
