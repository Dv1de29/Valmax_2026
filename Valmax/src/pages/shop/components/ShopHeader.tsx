import { StyleSheet, Text, View } from 'react-native';

import { Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { CoinBalance } from '@/ui-components';

/** Store header: festival label, title and one line of intro on the left, my coin balance on the right. */
export function ShopHeader({ coins }: { coins: number | null }) {
  const colors = useColors();
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={styles.titles}>
          <Text style={[Type.label, { color: colors.text.primary }]}>Nibiru Festival</Text>
          <Text style={[Type.title, { color: colors.text.primary }]} accessibilityRole="header">
            Shop
          </Text>
        </View>
        {coins !== null ? <CoinBalance amount={coins} variant="pill" /> : null}
      </View>
      <Text style={[Type.caption, { color: colors.text.secondary }]}>
        Claim rewards, benefits and unique festival experiences with your coins.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.one,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  titles: {
    flex: 1,
    gap: 2,
  },
});
