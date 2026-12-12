import { StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

import { CoinAmount } from './CoinAmount';

/** "Shop" title with a subtitle on the left, my coin balance on the right. */
export function ShopHeader({ coins }: { coins: number | null }) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      <View style={styles.titles}>
        <Text style={[styles.title, { color: colors.accent.text }]} accessibilityRole="header">
          Shop
        </Text>
        <Text style={[styles.subtitle, { color: colors.text.tertiary }]}>Spend the coins from your missions</Text>
      </View>
      {coins !== null && (
        <View style={styles.balance} accessibilityLabel={`${coins} coins`}>
          <CoinAmount amount={coins} size={20} />
          <Text style={[styles.unit, { color: colors.text.tertiary }]}>COINS</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  titles: {
    flex: 1,
    gap: 6,
  },
  title: {
    fontSize: 32,
    lineHeight: 34,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 16,
  },
  balance: {
    alignItems: 'flex-end',
    gap: 2,
  },
  unit: {
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 1,
  },
});
