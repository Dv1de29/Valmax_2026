import { CircleCheck, Coins, RotateCcw } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { PressableScale } from '@/ui-components';

import { formatReward, type RewardStatus } from '../use-benibiru-rewards';

type CaptureRewardRowProps = {
  status: RewardStatus;
  onRetry: () => void;
};

export function CaptureRewardRow({ status, onRetry }: CaptureRewardRowProps) {
  const colors = useColors();
  return (
    <View style={[styles.card, { backgroundColor: colors.festival.glass, borderColor: colors.festival.veil }]}>
      <View style={styles.row}>
        <CircleCheck color={colors.festival.cyan} size={18} />
        <Text style={[Type.caption, styles.flex, { color: colors.festival.onArt }]}>Publicat automat pentru prieteni · Instant view-once</Text>
      </View>
      <View style={styles.row}>
        <Coins color={colors.streak.solid} size={18} strokeWidth={2.4} />
        <Text style={[Type.caption, styles.flex, { color: colors.festival.onArtMuted }]}>
          Recompensă BeNibiru <Text style={[styles.amount, { color: colors.festival.onArt }]}>{formatReward('CAPTURE')}</Text>
        </Text>
        {status === 'pending' ? <ActivityIndicator size="small" color={colors.festival.cyan} /> : null}
        {status === 'claimed' ? <Text style={[styles.state, { color: colors.festival.cyan }]}>Primită ✓</Text> : null}
        {status === 'failed' ? (
          <PressableScale onPress={onRetry} style={[styles.retry, { borderColor: colors.festival.neon }]} accessibilityRole="button" accessibilityLabel="Reîncearcă recompensa">
            <RotateCcw color={colors.festival.neon} size={14} />
            <Text style={[styles.state, { color: colors.festival.onArt }]}>Reîncearcă</Text>
          </PressableScale>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.two,
    paddingHorizontal: Spacing.three - 4,
    paddingVertical: Spacing.two + 2,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  flex: {
    flex: 1,
  },
  amount: {
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  state: {
    fontSize: 12,
    fontWeight: '800',
  },
  retry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
});
