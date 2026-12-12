import { CupSoda, Frame, type LucideIcon, Shirt, Ticket, UtensilsCrossed, Zap } from 'lucide-react-native';
import { Image, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useColors } from '@/hooks/use-colors';
import type { ShopCategoryApi, ShopIconApi } from '@/services/api/api.types';
import type { SemanticColors } from '@/theme/colors';
import { GradientFill } from '@/ui-components';

import { SHOP_PHOTOS } from '../shop-photos';

const ICONS: Record<ShopIconApi, LucideIcon> = {
  FOOD: UtensilsCrossed,
  DRINK: CupSoda,
  FAST_LANE: Zap,
  SHIRT: Shirt,
  QUEUE: Ticket,
  FRAME: Frame,
};

/** Festival "bokeh": soft lights scattered over the sky, as fractions of the art box. */
const LIGHTS = [
  { cx: 0.14, cy: 0.22, r: 0.07, o: 0.28 },
  { cx: 0.86, cy: 0.18, r: 0.1, o: 0.2 },
  { cx: 0.78, cy: 0.82, r: 0.06, o: 0.24 },
  { cx: 0.24, cy: 0.8, r: 0.12, o: 0.14 },
  { cx: 0.5, cy: 0.1, r: 0.04, o: 0.3 },
] as const;

function sky(colors: SemanticColors, category: ShopCategoryApi): [string, string] {
  const art = colors.shopArt;
  switch (category) {
    case 'FOOD':
      return [art.foodStart, art.foodEnd];
    case 'DRINKS':
      return [art.drinksStart, art.drinksEnd];
    case 'MERCH':
      return [art.merchStart, art.merchEnd];
    case 'PERKS':
      return [art.perksStart, art.perksEnd];
  }
}

interface ShopItemArtProps {
  /** Shop item id: picks its photo from `SHOP_PHOTOS` when there is one. */
  id: string;
  icon: ShopIconApi;
  category: ShopCategoryApi;
  /** Size of the icon in the middle. */
  iconSize: number;
  /** Box size and corners; the art fills it. */
  style?: StyleProp<ViewStyle>;
}

/**
 * The product picture: its photo from `SHOP_PHOTOS`, or, for items without one, a drawn stand-in
 * (the category's evening sky, a few festival lights and the item's icon large in the middle).
 */
export function ShopItemArt({ id, icon, category, iconSize, style }: ShopItemArtProps) {
  const colors = useColors();
  const photo = SHOP_PHOTOS[id];
  const Icon = ICONS[icon];
  const [from, to] = sky(colors, category);

  if (photo) {
    // The box sizes the photo; a bare absolute Image takes the file's own size on web.
    return (
      <View style={[styles.art, style]}>
        <Image source={photo} resizeMode="cover" style={styles.photo} accessibilityIgnoresInvertColors />
      </View>
    );
  }

  return (
    <View style={[styles.art, style]}>
      <GradientFill from={from} to={to} />
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice">
        {LIGHTS.map((light, i) => (
          <Circle
            key={i}
            cx={light.cx * 100}
            cy={light.cy * 100}
            r={light.r * 100}
            fill={colors.festival.onArt}
            fillOpacity={light.o}
          />
        ))}
      </Svg>
      {/* Wrapped so it paints above the absolute SVG layers on web too. */}
      <View>
        <Icon color={colors.festival.onArt} size={iconSize} strokeWidth={1.6} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  photo: {
    width: '100%',
    height: '100%',
  },
  art: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
