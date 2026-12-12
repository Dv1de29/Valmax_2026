import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { WheelPrizeIcon } from '@/components/WheelPrizeIcon';
import { Fonts, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { WonPrizeApiResponse } from '@/services/api/api.types';

const TILE_SIZE = 48;

/** One won prize: its wheel icon, name, when it was won and the voucher code to show at the stand. */
export function PrizeRow({ prize }: { prize: WonPrizeApiResponse }) {
  const colors = useColors();
  const wonAt = new Date(prize.wonAt).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <View style={[styles.row, { backgroundColor: colors.surface.top, borderColor: colors.border.default }]}>
      <View style={[styles.tile, { backgroundColor: colors.wheel.sliceA, borderColor: colors.wheel.rim }]}>
        <WheelPrizeIcon icon={prize.icon} size={TILE_SIZE * 0.5} />
      </View>
      <View style={styles.text}>
        <ThemedText type="smallBold" numberOfLines={2}>
          {prize.label}
        </ThemedText>
        <ThemedText type="small" themeColor="tertiary">
          Won {wonAt}
        </ThemedText>
        <View style={[styles.code, { backgroundColor: colors.surface.selected }]}>
          <ThemedText type="smallBold" style={styles.codeText} selectable>
            {prize.voucherCode}
          </ThemedText>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Spacing.four,
    borderWidth: 1,
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: TILE_SIZE / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: Spacing.half,
  },
  code: {
    alignSelf: 'flex-start',
    marginTop: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: Spacing.two,
  },
  codeText: {
    fontFamily: Fonts.mono,
    letterSpacing: 1,
  },
});
