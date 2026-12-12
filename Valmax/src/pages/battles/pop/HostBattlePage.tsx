import { useRouter } from 'expo-router';
import { CircleAlert, Info } from 'lucide-react-native';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { formatMinutesSeconds, useCountdown } from '@/hooks/use-countdown';
import { ElevatedButton, Outcome, ScreenHeader } from '@/ui-components';
import { battleJoinLink } from '@/utils/task-links';

import { useHostBattle } from './use-host-battle';

const QR_SIZE = 230;

/**
 * Hosting a pop battle: my one-time join QR (2 minutes) for the player next to me to scan with Home's Scan
 * button. When they do, both phones go to the battle. Hosting doesn't use up a daily battle until then.
 */
export function HostBattlePage({ taskId }: { taskId: string }) {
  const router = useRouter();
  const colors = useColors();
  const { state, rehost, cancel } = useHostBattle(taskId);
  const secondsLeft = useCountdown(state.status === 'ready' ? state.hosted.expiresAt : null);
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
      const isLimit = state.code === 'daily_limit_reached';
      return (
        <Outcome
          icon={isLimit ? Info : CircleAlert}
          color={isLimit ? colors.accent.solid : colors.negative.solid}
          title={isLimit ? 'No battles left today' : "Couldn't host it"}
          subtitle={state.message}>
          {!isLimit && (
            <ElevatedButton isFullWidth onPress={() => void rehost()}>
              Try again
            </ElevatedButton>
          )}
          <ElevatedButton variant="flat" isFullWidth onPress={() => router.back()}>
            Close
          </ElevatedButton>
        </Outcome>
      );
    }

    const { hosted } = state;
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <ThemedText type="subtitle" style={styles.centerText}>
          {hosted.title}
        </ThemedText>
        <ThemedText type="smallBold" themeColor="secondary" style={styles.centerText}>
          First to {hosted.targetTaps} pops or most in {hosted.durationSeconds}s · {hosted.points} XP
        </ThemedText>

        <View style={[styles.qr, { backgroundColor: colors.qr.background }, isExpired && styles.faded]}>
          <QRCode
            value={battleJoinLink(hosted.joinCode)}
            size={QR_SIZE}
            color={colors.qr.foreground}
            backgroundColor={colors.qr.background}
          />
        </View>

        {isExpired ? (
          <>
            <ThemedText themeColor="secondary" style={styles.centerText}>
              This code expired. Get a new one for your opponent.
            </ThemedText>
            <ElevatedButton onPress={() => void rehost()}>Get a new code</ElevatedButton>
          </>
        ) : (
          <>
            <ThemedText style={styles.centerText}>Your opponent scans this with Scan on their Home screen.</ThemedText>
            <View style={styles.waiting}>
              <ActivityIndicator color={colors.text.tertiary} size="small" />
              <ThemedText type="small" themeColor="tertiary">
                Waiting for an opponent · {formatMinutesSeconds(secondsLeft ?? 0)}
              </ThemedText>
            </View>
          </>
        )}
        <ThemedText type="small" themeColor="tertiary">
          {hosted.battlesLeftToday} of 3 battles left today (used when the battle starts)
        </ThemedText>
        <ElevatedButton variant="flat" onPress={() => void cancel()}>
          Cancel
        </ElevatedButton>
      </ScrollView>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title="Pop battle" showBack />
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
