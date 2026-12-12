import { Coins } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

interface CoinAmountProps {
  amount: number;
  size?: number;
  /** Adds " coins" after the number. */
  withUnit?: boolean;
}

/** A coin amount in gold, e.g. `1,240` with a coin icon in front. */
export function CoinAmount({ amount, size = 16, withUnit = false }: CoinAmountProps) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      <Coins color={colors.caution.solid} size={size + 2} strokeWidth={2.2} />
      <Text style={[styles.text, { color: colors.caution.solid, fontSize: size }]}>
        {amount.toLocaleString()}
        {withUnit ? ' coins' : ''}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  text: {
    fontWeight: '800',
  },
});
