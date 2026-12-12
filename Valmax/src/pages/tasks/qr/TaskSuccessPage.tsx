import { useRouter } from 'expo-router';
import { CircleAlert, Info } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import { useAppSelector } from '@/store';
import { selectIsSignedIn } from '@/store/auth/auth.slice';
import { ElevatedButton } from '@/ui-components';

import { TaskOutcome } from '../components/TaskOutcome';
import { TaskReward } from '../components/TaskReward';
import { useCompleteQrTask } from './use-complete-qr-task';

/**
 * Opened by a task's QR code (`valmax://tasks/qr/<token>`, from the phone camera or the in-app
 * scanner). The server checks the token and awards the XP; this screen only shows the outcome.
 * Reachable signed out too, so a scanned link isn't lost: it asks to log in first.
 */
export function TaskSuccessPage({ token }: { token: string }) {
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isSignedIn = useAppSelector(selectIsSignedIn);
  const { state, retry } = useCompleteQrTask(token, isSignedIn);

  const close = () => (router.canGoBack() ? router.back() : router.replace(ROUTES.home));

  const renderBody = () => {
    if (!isSignedIn) {
      return (
        <TaskOutcome icon={Info} color={colors.accent.solid} title="Log in to complete this task">
          <ElevatedButton isFullWidth onPress={() => router.push(ROUTES.login)}>
            Log in
          </ElevatedButton>
        </TaskOutcome>
      );
    }
    switch (state.status) {
      case 'idle':
      case 'loading':
        return (
          <View style={styles.center}>
            <ActivityIndicator color={colors.accent.solid} size="large" />
            <ThemedText themeColor="secondary">Completing task…</ThemedText>
          </View>
        );
      case 'success':
        return <TaskReward result={state.result} onDone={close} />;
      case 'error':
        if (state.code === 'already_completed') {
          return (
            <TaskOutcome icon={Info} color={colors.accent.solid} title="Already completed" subtitle={state.message}>
              <ElevatedButton isFullWidth onPress={close}>
                Done
              </ElevatedButton>
            </TaskOutcome>
          );
        }
        return (
          <TaskOutcome icon={CircleAlert} color={colors.negative.solid} title="Couldn't complete the task" subtitle={state.message}>
            {/* No code: the request didn't reach the server (offline), so trying again can help. */}
            {!state.code && (
              <ElevatedButton isFullWidth onPress={() => void retry()}>
                Try again
              </ElevatedButton>
            )}
            <ElevatedButton variant="flat" isFullWidth onPress={close}>
              Close
            </ElevatedButton>
          </TaskOutcome>
        );
    }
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
    gap: Spacing.three,
  },
});
