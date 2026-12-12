import { useRouter } from 'expo-router';
import { CircleAlert, Info } from 'lucide-react-native';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { formatMinutesSeconds, useCountdown } from '@/hooks/use-countdown';
import { ElevatedButton, ScreenHeader } from '@/ui-components';
import { activityClaimLink } from '@/utils/task-links';

import { TaskOutcome } from '../components/TaskOutcome';
import { useActivityClaim } from './use-activity-claim';

const QR_SIZE = 230;

/**
 * The player's side of an activity: their one-time QR for a staff member to scan, with a countdown
 * (codes last 15 minutes; "Get a new code" after). When staff confirm it, the socket event opens the
 * result screen (see `useTaskSocket`); this screen also re-checks after reconnects.
 */
export function ActivityQrPage({ taskId }: { taskId: string }) {
  const router = useRouter();
  const colors = useColors();
  const { state, restart } = useActivityClaim(taskId);
  const secondsLeft = useCountdown(state.status === 'ready' ? state.claim.expiresAt : null);
  const isExpired = secondsLeft === 0;

  const renderBody = () => {
    if (state.status === 'loading') {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent.solid} size="large" />
        </View>
      );
    }
    if (state.status === 'error') {
      return state.code === 'already_completed' ? (
        <TaskOutcome icon={Info} color={colors.accent.solid} title="Already completed" subtitle={state.message}>
          <ElevatedButton isFullWidth onPress={() => router.back()}>
            Done
          </ElevatedButton>
        </TaskOutcome>
      ) : (
        <TaskOutcome icon={CircleAlert} color={colors.negative.solid} title="Couldn't start it" subtitle={state.message}>
          <ElevatedButton isFullWidth onPress={() => void restart()}>
            Try again
          </ElevatedButton>
        </TaskOutcome>
      );
    }

    const { claim } = state;
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText type="subtitle" style={styles.centerText}>
          {claim.title}
        </ThemedText>
        <ThemedText type="smallBold" themeColor="secondary">
          {claim.points} points
        </ThemedText>

        <View style={[styles.qr, { backgroundColor: colors.qr.background }, isExpired && styles.faded]}>
          <QRCode
            value={activityClaimLink(claim.claimCode)}
            size={QR_SIZE}
            color={colors.qr.foreground}
            backgroundColor={colors.qr.background}
          />
        </View>

        {isExpired ? (
          <>
            <ThemedText themeColor="secondary" style={styles.centerText}>
              This code expired. Get a new one to show the staff.
            </ThemedText>
            <ElevatedButton onPress={() => void restart()}>Get a new code</ElevatedButton>
          </>
        ) : (
          <>
            <ThemedText style={styles.centerText}>Show this QR to a staff member when you finish.</ThemedText>
            <View style={styles.waiting}>
              <ActivityIndicator color={colors.text.tertiary} size="small" />
              <ThemedText type="small" themeColor="tertiary">
                Waiting for staff · expires in {formatMinutesSeconds(secondsLeft ?? 0)}
              </ThemedText>
            </View>
          </>
        )}
      </ScrollView>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title="Activity" showBack />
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
  content: {
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.four,
  },
  centerText: {
    textAlign: 'center',
  },
  qr: {
    padding: Spacing.three,
    borderRadius: 20,
    marginVertical: Spacing.two,
  },
  faded: {
    opacity: 0.25,
  },
  waiting: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
});
