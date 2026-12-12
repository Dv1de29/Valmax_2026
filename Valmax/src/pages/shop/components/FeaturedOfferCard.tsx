import { Check, MapPin } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { ShopItemApiResponse } from '@/services/api/api.types';
import { CoinBalance, ElevatedButton, StatusBadge } from '@/ui-components';

import { ShopItemTile } from './ShopItemTile';

interface FeaturedOfferCardProps {
  item: ShopItemApiResponse;
  onBuy: () => void;
  onShowVoucher: () => void;
}

/** The sponsor's offer of the day: the store's lead card, solid, with the price and one clear action. */
export function FeaturedOfferCard({ item, onBuy, onShowVoucher }: FeaturedOfferCardProps) {
  const colors = useColors();

  return (
    <View style={[styles.card, { backgroundColor: colors.surface.top, borderColor: colors.border.default }]}>
      <View style={styles.top}>
        <View style={styles.titles}>
          <Text style={[Type.label, { color: colors.streak.text }]}>Sponsor offer · Today</Text>
          <Text style={[styles.name, { color: colors.text.primary }]}>{item.name}</Text>
          <View style={styles.location}>
            <MapPin color={colors.text.tertiary} size={14} />
            <Text style={[Type.caption, { color: colors.text.secondary }]} numberOfLines={1}>
              {item.location}
            </Text>
          </View>
        </View>
        <View style={styles.art}>
          <ShopItemTile icon={item.icon} height={92} iconSize={44} />
        </View>
      </View>

      <View style={styles.footer}>
        {item.purchased ? (
          <StatusBadge label="Purchased" tone="success" icon={Check} />
        ) : (
          <CoinBalance amount={item.price} size="lg" withUnit />
        )}
        {item.purchased ? (
          <ElevatedButton variant="secondary" faceHeight={44} onPress={onShowVoucher}>
            Show voucher
          </ElevatedButton>
        ) : (
          <ElevatedButton variant="primary" faceHeight={44} onPress={onBuy}>
            Get it
          </ElevatedButton>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.three + 4,
    gap: Spacing.three + 4,
  },
  top: {
    flexDirection: 'row',
    gap: Spacing.three,
    alignItems: 'flex-start',
  },
  titles: {
    flex: 1,
    gap: Spacing.one + 2,
  },
  name: {
    fontSize: 22,
    lineHeight: 27,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  art: {
    width: 92,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});
