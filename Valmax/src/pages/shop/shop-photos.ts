import type { ImageSourcePropType } from 'react-native';

/**
 * Product photos by shop item id (`ShopService.CATALOG` in the backend). Items without one fall back
 * to the drawn `ShopItemArt`. Add a photo: drop it in `assets/images/shop/` and map its item id here.
 */
export const SHOP_PHOTOS: Partial<Record<string, ImageSourcePropType>> = {
  'official-tshirt': require('@/assets/images/shop/tshirt.png'),
  'merch-priority': require('@/assets/images/shop/tshirt.png'),
  'sponsor-2for1': require('@/assets/images/shop/bar-fast-lane.png'),
  'food-truck-20': require('@/assets/images/shop/food-truck.png'),
  'bar-fast-lane': require('@/assets/images/shop/bar-fast-lane.png'),
  'neon-frame': require('@/assets/images/shop/neon-frame.png'),
  'free-soft-drink': require('@/assets/images/shop/soft-drink.png'),
};
