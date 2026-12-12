import { Check, Plus, QrCode } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { ShopItemApiResponse } from '@/services/api/api.types';
import { CoinBalance, PressableScale, StatusBadge } from '@/ui-components';

import { ShopItemTile } from './ShopItemTile';

const BUY_SIZE = 36;

interface ShopItemCardProps {
  item: ShopItemApiResponse;
  /** Not purchased yet: opens the buy sheet. Purchased: opens its voucher. */
  onPress: () => void;
}

/** One reward: lit product tile, name and stand, then the price with a + (or Purchased → voucher). */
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
      <ShopItemTile icon={item.icon} height={92} />
      <View style={styles.text}>
        <Text style={[Type.subheading, styles.name, { color: colors.text.primary }]} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={[Type.caption, { color: colors.text.tertiary }]} numberOfLines={1}>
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
            <View style={[styles.buy, { backgroundColor: colors.accent.solid }]}>
              <Plus color={colors.accent.onSolid} size={18} strokeWidth={2.6} />
            </View>
          </>
        )}
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  outer: {
    flex: 1,
  },
  card: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.two + 2,
    gap: Spacing.two + 2,
  },
  text: {
    gap: 2,
    paddingHorizontal: 2,
  },
  name: {
    fontSize: 15,
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: BUY_SIZE,
    marginTop: 'auto',
    paddingHorizontal: 2,
  },
  buy: {
    width: BUY_SIZE,
    height: BUY_SIZE,
    borderRadius: BUY_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
