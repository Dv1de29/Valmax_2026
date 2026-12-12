import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { WheelSpinApiResponse } from '@/services/api/api.types';
import { formatTimeUntil } from '@/utils/time-until';

import type { SpinWheelStatus } from '../use-spin-wheel';

interface SpinResultProps {
  status: SpinWheelStatus;
  result: WheelSpinApiResponse | null;
  error: string | null;
  canSpin: boolean;
  nextSpinAt: string | null;
}

/**
 * Text under the wheel: a hint, the prize once it stops, when the next spin unlocks, or why the
 * spin failed. Keeps its height so the wheel doesn't jump.
 */
export function SpinResult({ status, result, error, canSpin, nextSpinAt }: SpinResultProps) {
  const colors = useColors();

  if (status === 'won' && result) {
    return (
      <View style={styles.container}>
        <ThemedText type="smallBold" themeColor="tertiary">
          {result.wonPrize ? 'You won' : 'So close!'}
        </ThemedText>
        <ThemedText type="subtitle" style={styles.prize}>
          {result.prize.label}
        </ThemedText>
        <ThemedText type="small" themeColor="tertiary" style={styles.center}>
          {result.wonPrize
            ? `Saved to your prizes · ${result.wonPrize.voucherCode}`
            : `Try again in ${formatTimeUntil(result.nextSpinAt)}.`}
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {error ? (
        <ThemedText type="small" style={[styles.center, { color: colors.negative.text }]}>
          {error}
        </ThemedText>
      ) : (
        <ThemedText type="small" themeColor="tertiary" style={styles.center}>
          {hint(status, canSpin, nextSpinAt)}
        </ThemedText>
      )}
    </View>
  );
}

function hint(status: SpinWheelStatus, canSpin: boolean, nextSpinAt: string | null): string {
  if (status === 'spinning') return 'Good luck…';
  if (canSpin) return 'You get one spin a day. Tap Spin to try your luck.';
  return nextSpinAt
    ? `You've used today's spin. Next one in ${formatTimeUntil(nextSpinAt)}.`
    : "You've used today's spin. Come back tomorrow!";
}

const styles = StyleSheet.create({
  container: {
    minHeight: 88,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
  },
  prize: {
    textAlign: 'center',
    fontSize: 26,
    lineHeight: 32,
  },
  center: {
    textAlign: 'center',
  },
});
