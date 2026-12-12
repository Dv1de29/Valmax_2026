import { CupSoda, Frame, type LucideIcon, Shirt, Ticket, UtensilsCrossed, Zap } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { useColors } from '@/hooks/use-colors';
import type { ShopCategoryApi, ShopIconApi } from '@/services/api/api.types';
import type { SemanticColors } from '@/theme/colors';

const ICONS: Record<ShopIconApi, LucideIcon> = {
  FOOD: UtensilsCrossed,
  DRINK: CupSoda,
  FAST_LANE: Zap,
  SHIRT: Shirt,
  QUEUE: Ticket,
  FRAME: Frame,
};

function tileColor(colors: SemanticColors, category: ShopCategoryApi): string {
  switch (category) {
    case 'FOOD':
      return colors.avatar.sun;
    case 'DRINKS':
      return colors.avatar.rose;
    case 'MERCH':
      return colors.avatar.sky;
    case 'PERKS':
      return colors.avatar.mint;
  }
}

interface ShopItemTileProps {
  icon: ShopIconApi;
  category: ShopCategoryApi;
  height: number;
}

/** Pastel tile with the item's icon; the color follows the category. */
export function ShopItemTile({ icon, category, height }: ShopItemTileProps) {
  const colors = useColors();
  const Icon = ICONS[icon];
  return (
    <View style={[styles.tile, { height, backgroundColor: tileColor(colors, category) }]}>
      <Icon color={colors.avatar.onColor} size={Math.round(height * 0.45)} strokeWidth={1.8} />
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    alignSelf: 'stretch',
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
