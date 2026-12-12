import { useRouter } from 'expo-router';
import { BadgeCheck, CircleAlert } from 'lucide-react-native';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import { apiErrorMessage } from '@/services/api/api-error';
import type { ActivityClaimPreviewApiResponse, ActivityConfirmationApiResponse } from '@/services/api/api.types';
import { confirmActivityClaim, getActivityClaim } from '@/services/api/tasks.api';
import { Avatar, ElevatedButton, ScreenHeader } from '@/ui-components';

import { TaskOutcome } from '../components/TaskOutcome';

type State =
  | { status: 'loading' }
  | { status: 'preview'; claim: ActivityClaimPreviewApiResponse; isConfirming: boolean; error: string | null }
  | { status: 'confirmed'; confirmation: ActivityConfirmationApiResponse }
  | { status: 'error'; message: string };

/**
 * Staff side of an activity: opened by scanning a player's activity QR. Shows who and which activity,
 * then Confirm completes it for them (their app is notified over its socket). The server refuses anyone
 * who isn't staff of the activity's organization, expired or used codes, and confirming your own.
 */
export function StaffClaimPage({ code }: { code: string }) {
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<State>({ status: 'loading' });

  const load = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      setState({ status: 'preview', claim: await getActivityClaim(code), isConfirming: false, error: null });
    } catch (cause) {
      setState({ status: 'error', message: apiErrorMessage(cause, "Couldn't read this QR code.") });
    }
  }, [code]);

  useEffect(() => {
    void load();
  }, [load]);

  const confirm = async (claim: ActivityClaimPreviewApiResponse) => {
    setState({ status: 'preview', claim, isConfirming: true, error: null });
    try {
      setState({ status: 'confirmed', confirmation: await confirmActivityClaim(code) });
    } catch (cause) {
      setState({ status: 'preview', claim, isConfirming: false, error: apiErrorMessage(cause, "Couldn't confirm it.") });
    }
  };

  const close = () => (router.canGoBack() ? router.back() : router.replace(ROUTES.home));
  const scanNext = () => router.replace(ROUTES.taskScan);

  const renderBody = () => {
    switch (state.status) {
      case 'loading':
        return (
          <View style={styles.center}>
            <ActivityIndicator color={colors.accent.solid} size="large" />
          </View>
        );
      case 'error':
        return (
          <TaskOutcome icon={CircleAlert} color={colors.negative.solid} title="Can't confirm this" subtitle={state.message}>
            <ElevatedButton isFullWidth onPress={scanNext}>
              Scan another
            </ElevatedButton>
            <ElevatedButton variant="flat" isFullWidth onPress={close}>
              Close
            </ElevatedButton>
          </TaskOutcome>
        );
      case 'confirmed': {
        const { player, result } = state.confirmation;
        return (
          <TaskOutcome
            icon={BadgeCheck}
            color={colors.positive.solid}
            title="Confirmed!"
            subtitle={`${player.displayName} got +${result.xpEarned} XP for ${result.title}.`}>
            <ElevatedButton isFullWidth onPress={scanNext}>
              Scan the next player
            </ElevatedButton>
            <ElevatedButton variant="flat" isFullWidth onPress={close}>
              Done
            </ElevatedButton>
          </TaskOutcome>
        );
      }
      case 'preview': {
        const { claim } = state;
        return (
          <View style={styles.center}>
            <View style={[styles.card, { backgroundColor: colors.surface.selected }]}>
              <Avatar name={claim.player.displayName} imageUrl={claim.player.avatarUrl} size={72} />
              <ThemedText type="subtitle" style={styles.centerText}>
                {claim.player.displayName}
              </ThemedText>
              <ThemedText type="small" themeColor="secondary">
                @{claim.player.username}
              </ThemedText>
              <View style={[styles.divider, { backgroundColor: colors.border.subtle }]} />
              <ThemedText type="smallBold" themeColor="secondary">
                Completed
              </ThemedText>
              <ThemedText style={[styles.task, styles.centerText]}>{claim.title}</ThemedText>
              <ThemedText type="smallBold" style={{ color: colors.accent.solid }}>
                {claim.points} points
              </ThemedText>
            </View>
            {state.error ? (
              <ThemedText type="small" style={[styles.centerText, { color: colors.negative.solid }]}>
                {state.error}
              </ThemedText>
            ) : null}
            <ElevatedButton variant="positive" isFullWidth isLoading={state.isConfirming} onPress={() => void confirm(claim)}>
              Confirm
            </ElevatedButton>
            <ElevatedButton variant="flat" isFullWidth disabled={state.isConfirming} onPress={close}>
              Cancel
            </ElevatedButton>
          </View>
        );
      }
    }
  };

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title="Confirm activity" showBack />
      <View style={[styles.body, { paddingBottom: insets.bottom + Spacing.four }]}>{renderBody()}</View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  body: {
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
  card: {
    alignSelf: 'stretch',
    alignItems: 'center',
    gap: Spacing.one,
    padding: Spacing.four,
    borderRadius: 24,
  },
  divider: {
    alignSelf: 'stretch',
    height: 1,
    marginVertical: Spacing.three,
  },
  task: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: 700,
  },
});
