import { useRouter } from 'expo-router';
import { CircleAlert, Hourglass } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { ROUTES } from '@/navigation/routes';
import { apiErrorMessage } from '@/services/api/api-error';
import type { ActivitySessionApiResponse } from '@/services/api/api.types';
import { getActivitySession } from '@/services/api/tasks.api';
import { ElevatedButton } from '@/ui-components';

import { TaskOutcome } from '../components/TaskOutcome';
import { TaskReward } from '../components/TaskReward';

/**
 * "Task completed!" for an activity staff confirmed. Opened by the `TASK_COMPLETED` socket event (or the
 * waiting screen's re-check); loads the session from the server, so it shows the saved reward even if the
 * event was missed or the app restarted.
 */
export function ActivityResultPage({ sessionId }: { sessionId: string }) {
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [session, setSession] = useState<ActivitySessionApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setSession(await getActivitySession(sessionId));
    } catch (cause) {
      setError(apiErrorMessage(cause, "Couldn't load this activity."));
    }
  }, [sessionId]);
  useLoadOnFocus(load);

  // Back to Home, closing the activity's QR screen under this one too.
  const done = () => router.dismissTo(ROUTES.home);

  const renderBody = () => {
    if (error) {
      return (
        <TaskOutcome icon={CircleAlert} color={colors.negative.solid} title="Couldn't load it" subtitle={error}>
          <ElevatedButton isFullWidth onPress={() => void load()}>
            Try again
          </ElevatedButton>
        </TaskOutcome>
      );
    }
    if (!session) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent.solid} size="large" />
        </View>
      );
    }
    if (session.status === 'COMPLETED' && session.result) {
      return <TaskReward result={session.result} onDone={done} />;
    }
    return (
      <TaskOutcome icon={Hourglass} color={colors.accent.solid} title="Waiting for staff" subtitle={session.title}>
        <ElevatedButton variant="flat" isFullWidth onPress={done}>
          Close
        </ElevatedButton>
      </TaskOutcome>
    );
  };

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + Spacing.four }]}>
      {renderBody()}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.four,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
