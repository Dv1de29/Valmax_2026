import { Check, MapPin, Plus, QrCode } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { ShopItemApiResponse } from '@/services/api/api.types';
import { CoinBalance, PressableScale, StatusBadge } from '@/ui-components';

import { ShopItemArt } from './ShopItemArt';

const BUY_SIZE = 34;
const PHOTO_HEIGHT = 80;

interface ShopItemCardProps {
  item: ShopItemApiResponse;
  /** Not purchased yet: opens the buy sheet. Purchased: opens its voucher. */
  onPress: () => void;
}

/** One product: full-bleed photo on top, then name, stand, and the price with a pink + (or Purchased → voucher). */
export function ShopItemCard({ item, onPress }: ShopItemCardProps) {
  const colors = useColors();

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={item.purchased ? `${item.name}, purchased, show voucher` : `Buy ${item.name}, ${item.price} coins`}
      onPress={onPress}
      haptic
      outerStyle={styles.outer}
      style={[styles.card, { backgroundColor: colors.surface.top, borderColor: colors.border.default }]}>
      <ShopItemArt id={item.id} icon={item.icon} category={item.category} iconSize={36} style={styles.art} />
      <View style={styles.body}>
        <Text style={[Type.subheading, styles.name, { color: colors.text.primary }]} numberOfLines={2}>
          {item.name}
        </Text>
        <View style={styles.location}>
          <MapPin color={colors.text.tertiary} size={12} />
          <Text style={[Type.caption, styles.locationText, { color: colors.text.tertiary }]} numberOfLines={1}>
            {item.location}
          </Text>
        </View>
        <View style={styles.footer}>
          {item.purchased ? (
            <>
              <StatusBadge label="Purchased" tone="success" icon={Check} />
              <QrCode color={colors.text.secondary} size={18} />
            </>
          ) : (
            <>
              <CoinBalance amount={item.price} />
              <View style={[styles.buy, { backgroundColor: colors.streak.solid }]}>
                <Plus color={colors.streak.onSolid} size={18} strokeWidth={2.6} />
              </View>
            </>
          )}
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
  },
  card: {
    borderRadius: Radius.sm + 2,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  art: {
    height: PHOTO_HEIGHT,
  },
  body: {
    flexGrow: 1,
    paddingHorizontal: Spacing.two + 2,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.two + 2,
    gap: 3,
  },
  name: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
  },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    flexShrink: 1,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: BUY_SIZE,
    marginTop: 'auto',
    paddingTop: Spacing.two,
  },
  buy: {
    width: BUY_SIZE,
    height: BUY_SIZE,
    borderRadius: BUY_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
