import { Coins } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

export interface CoinBalanceProps {
  amount: number;
  /** `pill`: tinted capsule (headers); `plain`: just icon + number (prices). */
  variant?: 'pill' | 'plain';
  size?: 'sm' | 'md' | 'lg';
  /** Adds " coins" after the number. */
  withUnit?: boolean;
}

const SIZES = { sm: 13, md: 15, lg: 20 } as const;

/** A coin amount in the warm accent: balances, prices, rewards. */
export function CoinBalance({ amount, variant = 'plain', size = 'md', withUnit = false }: CoinBalanceProps) {
  const colors = useColors();
  const fontSize = SIZES[size];
  const content = (
    <>
      <Coins color={colors.caution.solid} size={fontSize + 3} strokeWidth={2.2} />
      <Text style={[styles.text, { color: variant === 'pill' ? colors.text.primary : colors.caution.text, fontSize }]}>
        {amount.toLocaleString()}
        {withUnit ? ' coins' : ''}
      </Text>
    </>
  );
  if (variant === 'plain') return <View style={styles.row}>{content}</View>;
  return (
    <View
      style={[styles.row, styles.pill, { backgroundColor: colors.surface.top, borderColor: colors.border.default }]}
      accessibilityLabel={`${amount} coins`}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pill: {
    height: 40,
    paddingHorizontal: Spacing.three - 2,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  text: {
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
});
