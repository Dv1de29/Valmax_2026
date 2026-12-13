import { useRouter } from 'expo-router';
import { Gift } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { WheelGlyph } from '@/components/WheelGlyph';
import { Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import { PressableScale, StatusBadge } from '@/ui-components';
import { formatTimeUntil } from '@/utils/time-until';

import { useHomeShadow } from './home-shadow';

interface RewardsRowProps {
  canSpin: boolean;
  nextSpinAt: string | null;
  activePrizes: number;
}

/** Two reward tiles side by side: today's wheel spin and the vouchers waiting to be used. */
export function RewardsRow({ canSpin, nextSpinAt, activePrizes }: RewardsRowProps) {
  const router = useRouter();
  const colors = useColors();
  const shadow = useHomeShadow('card');

  return (
    <View style={styles.row}>
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={canSpin ? 'Daily spin, ready' : 'Daily spin, used today'}
        onPress={() => router.push(ROUTES.spinWheel)}
        haptic
        outerStyle={[styles.outer, shadow, { backgroundColor: colors.surface.top }]}
        style={[styles.tile, { backgroundColor: colors.surface.top, borderColor: colors.border.default }]}>
        <View style={styles.tileTop}>
          <WheelGlyph size={44} />
          {canSpin ? <StatusBadge label="Ready" tone="accent" /> : null}
        </View>
        <Text style={[Type.subheading, { color: colors.text.primary }]}>Daily spin</Text>
        <Text style={[Type.caption, { color: colors.text.secondary }]}>
          {canSpin ? 'Win a voucher today' : nextSpinAt ? `Next in ${formatTimeUntil(nextSpinAt)}` : 'Come back tomorrow'}
        </Text>
      </PressableScale>

      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`My prizes, ${activePrizes} active`}
        onPress={() => router.push(ROUTES.prizes)}
        haptic
        outerStyle={[styles.outer, shadow, { backgroundColor: colors.surface.top }]}
        style={[styles.tile, { backgroundColor: colors.surface.top, borderColor: colors.border.default }]}>
        <View style={styles.tileTop}>
          <View style={[styles.iconCircle, { backgroundColor: colors.streak.surface }]}>
            <Gift color={colors.streak.text} size={22} />
          </View>
          {activePrizes > 0 ? <StatusBadge label={`${activePrizes} active`} tone="accent" /> : null}
        </View>
        <Text style={[Type.subheading, { color: colors.text.primary }]}>My prizes</Text>
        <Text style={[Type.caption, { color: colors.text.secondary }]}>
          {activePrizes > 0 ? 'Vouchers ready to redeem' : 'Wins and purchases land here'}
        </Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.three - 4,
  },
  outer: {
    flex: 1,
    borderRadius: Radius.lg,
  },
  tile: {
    minHeight: 152,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.three,
    gap: 4,
    overflow: 'hidden',
  },
  tileTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: Spacing.two + 4,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
