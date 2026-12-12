import { StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { ShopItemApiResponse } from '@/services/api/api.types';
import { ElevatedButton } from '@/ui-components';

import { CoinAmount } from './CoinAmount';
import { PurchasedBadge } from './PurchasedBadge';

interface FeaturedOfferCardProps {
  item: ShopItemApiResponse;
  onBuy: () => void;
  onShowVoucher: () => void;
}

/** The sponsor's offer of the day, in a highlighted card above the grid. */
export function FeaturedOfferCard({ item, onBuy, onShowVoucher }: FeaturedOfferCardProps) {
  const colors = useColors();

  return (
    <View style={[styles.card, { backgroundColor: colors.accent.surface, borderColor: colors.accent.solid }]}>
      <Text style={[styles.kicker, { color: colors.accent.text }]}>SPONSOR OFFER · TODAY</Text>
      <Text style={[styles.title, { color: colors.text.primary }]}>{item.name}</Text>
      <Text style={[styles.location, { color: colors.text.secondary }]}>{item.location}</Text>
      <View style={styles.footer}>
        {item.purchased ? <PurchasedBadge /> : <CoinAmount amount={item.price} size={20} withUnit />}
        {item.purchased ? (
          <ElevatedButton variant="secondary" onPress={onShowVoucher}>
            Show voucher
          </ElevatedButton>
        ) : (
          <ElevatedButton variant="accent" onPress={onBuy}>
            Buy
          </ElevatedButton>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Spacing.four,
    borderWidth: 1,
    padding: 18,
    gap: Spacing.two,
  },
  kicker: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 23,
  },
  location: {
    fontSize: 13,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.one,
  },
});
