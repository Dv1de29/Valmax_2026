import { Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { ShopItemApiResponse } from '@/services/api/api.types';

import { CoinAmount } from './CoinAmount';
import { PurchasedBadge } from './PurchasedBadge';
import { ShopItemTile } from './ShopItemTile';

const BUY_BUTTON_SIZE = 44;

interface ShopItemCardProps {
  item: ShopItemApiResponse;
  /** Not purchased yet: opens the buy sheet. Purchased: opens its voucher. */
  onPress: () => void;
}

/** One grid cell: icon tile, name, where to pick it up, then the price and + button, or "Purchased". */
export function ShopItemCard({ item, onPress }: ShopItemCardProps) {
  const colors = useColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={item.purchased ? `${item.name}, purchased, show voucher` : `Buy ${item.name}, ${item.price} coins`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.surface.top, borderColor: colors.border.default },
        pressed && styles.pressed,
      ]}>
      <ShopItemTile icon={item.icon} category={item.category} height={76} />
      <View style={styles.text}>
        <Text style={[styles.name, { color: colors.text.primary }]} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={[styles.location, { color: colors.text.tertiary }]} numberOfLines={1}>
          {item.location}
        </Text>
      </View>
      <View style={styles.footer}>
        {item.purchased ? (
          <PurchasedBadge />
        ) : (
          <>
            <CoinAmount amount={item.price} />
            <View style={[styles.buy, { backgroundColor: colors.accent.solid }]}>
              <Plus color={colors.accent.onSolid} size={18} strokeWidth={2.6} />
            </View>
          </>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: 22,
    borderWidth: 1,
    padding: Spacing.two + Spacing.one,
    gap: 10,
  },
  pressed: {
    opacity: 0.7,
  },
  text: {
    gap: Spacing.half,
  },
  name: {
    fontSize: 16,
    fontWeight: '800',
    lineHeight: 19,
  },
  location: {
    fontSize: 13,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: BUY_BUTTON_SIZE,
    marginTop: 'auto',
  },
  buy: {
    width: BUY_BUTTON_SIZE,
    height: BUY_BUTTON_SIZE,
    borderRadius: BUY_BUTTON_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
