import { CupSoda, Frame, type LucideIcon, Shirt, Ticket, UtensilsCrossed, Zap } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { Radius } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { ShopIconApi } from '@/services/api/api.types';

const ICONS: Record<ShopIconApi, LucideIcon> = {
  FOOD: UtensilsCrossed,
  DRINK: CupSoda,
  FAST_LANE: Zap,
  SHIRT: Shirt,
  QUEUE: Ticket,
  FRAME: Frame,
};

interface ShopItemTileProps {
  icon: ShopIconApi;
  height: number;
  /** Icon size; defaults to 40% of the height. */
  iconSize?: number;
}

/** The item's "product shot": a quiet solid tile with the item's icon in the accent colour. */
export function ShopItemTile({ icon, height, iconSize }: ShopItemTileProps) {
  const colors = useColors();
  const Icon = ICONS[icon];
  return (
    <View style={[styles.tile, { height, backgroundColor: colors.surface.underground }]}>
      <Icon color={colors.accent.text} size={iconSize ?? Math.round(height * 0.36)} strokeWidth={1.6} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignSelf: 'stretch',
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
