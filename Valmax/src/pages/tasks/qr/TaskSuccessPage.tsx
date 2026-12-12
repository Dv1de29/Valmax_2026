import { useRouter } from 'expo-router';
import { CircleAlert, CircleCheck, Info, type LucideIcon } from 'lucide-react-native';
import type { ReactNode } from 'react';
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
import { formatMultiplier } from '@/utils/squad-multiplier';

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
        <Outcome icon={Info} color={colors.accent.solid} title="Log in to complete this task">
          <ElevatedButton isFullWidth onPress={() => router.push(ROUTES.login)}>
            Log in
          </ElevatedButton>
        </Outcome>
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
      case 'success': {
        const { result } = state;
        return (
          <Outcome icon={CircleCheck} color={colors.positive.solid} title="Task completed!" subtitle={result.title}>
            <ThemedText style={[styles.xp, { color: colors.accent.solid }]}>+{result.xpEarned} XP</ThemedText>
            {result.multiplier > 1 && (
              <ThemedText type="smallBold" themeColor="secondary">
                Includes your {formatMultiplier(result.multiplier)} squad bonus
              </ThemedText>
            )}
            <ThemedText type="small" themeColor="tertiary">
              Level {result.level} · {result.totalXp} XP in total
            </ThemedText>
            <ElevatedButton isFullWidth onPress={close} containerStyle={styles.button}>
              Done
            </ElevatedButton>
          </Outcome>
        );
      }
      case 'error':
        if (state.code === 'already_completed') {
          return (
            <Outcome icon={Info} color={colors.accent.solid} title="Already completed" subtitle={state.message}>
              <ElevatedButton isFullWidth onPress={close}>
                Done
              </ElevatedButton>
            </Outcome>
          );
        }
        return (
          <Outcome icon={CircleAlert} color={colors.negative.solid} title="Couldn't complete the task" subtitle={state.message}>
            {/* No code: the request didn't reach the server (offline), so trying again can help. */}
            {!state.code && (
              <ElevatedButton isFullWidth onPress={() => void retry()}>
                Try again
              </ElevatedButton>
            )}
            <ElevatedButton variant="flat" isFullWidth onPress={close}>
              Close
            </ElevatedButton>
          </Outcome>
        );
    }
  };

  return (
    <ThemedView style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom + Spacing.four }]}>
      {renderBody()}
    </ThemedView>
  );
}

interface OutcomeProps {
  icon: LucideIcon;
  color: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
}

/** Big icon, title, optional subtitle, then the page's details and buttons. */
function Outcome({ icon: Icon, color, title, subtitle, children }: OutcomeProps) {
  return (
    <View style={styles.center}>
      <Icon color={color} size={88} strokeWidth={1.75} />
      <ThemedText type="subtitle" style={styles.centerText}>
        {title}
      </ThemedText>
      {subtitle ? (
        <ThemedText themeColor="secondary" style={styles.centerText}>
          {subtitle}
        </ThemedText>
      ) : null}
      {children}
    </View>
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
  centerText: {
    textAlign: 'center',
  },
  xp: {
    fontSize: 44,
    lineHeight: 52,
    fontWeight: 800,
  },
  button: {
    marginTop: Spacing.three,
  },
});
