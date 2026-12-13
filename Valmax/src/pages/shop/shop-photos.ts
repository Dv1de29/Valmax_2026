import type { ImageSourcePropType } from 'react-native';

/**
 * Product photos by shop item id (`shop_items.code`, seeded by the backend's `CatalogSeeder`). Items without one
 * fall back to the drawn `ShopItemArt`. Add a photo: drop it in `assets/images/shop/` and map its item id here.
 */
export const SHOP_PHOTOS: Partial<Record<string, ImageSourcePropType>> = {
  'merch-20': require('@/assets/images/shop/tshirt.png'),
  'merch-10': require('@/assets/images/shop/tshirt.png'),
  'drinks-15': require('@/assets/images/shop/drinks.png'),
  'drinks-10': require('@/assets/images/shop/drinks.png'),
  'food-20': require('@/assets/images/shop/food-truck.png'),
  'food-10': require('@/assets/images/shop/food-truck.png'),
  'food-trucks-15': require('@/assets/images/shop/food-truck.png'),
  'free-soda': require('@/assets/images/shop/soft-drink.png'),
};
