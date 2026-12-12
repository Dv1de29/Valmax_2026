import { StyleSheet, Text, View } from 'react-native';

import { Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { CoinBalance } from '@/ui-components';

/** Store header: eyebrow and title on the left, my coin balance on the right. */
export function ShopHeader({ coins }: { coins: number | null }) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      <View style={styles.titles}>
        <Text style={[Type.label, { color: colors.accent.text }]}>Rewards store</Text>
        <Text style={[Type.title, { color: colors.text.primary }]} accessibilityRole="header">
          Shop
        </Text>
        <Text style={[Type.body, { color: colors.text.secondary }]}>Turn your coins into real festival perks.</Text>
      </View>
      {coins !== null ? <CoinBalance amount={coins} variant="pill" /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  titles: {
    flex: 1,
    gap: Spacing.one,
  },
});
