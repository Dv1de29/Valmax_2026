import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { apiErrorMessage } from '@/services/api/api-error';
import type { ShopApiResponse, ShopItemApiResponse } from '@/services/api/api.types';
import { getShop, purchaseItem } from '@/services/api/shop.api';

/**
 * The shop: my coins and the items. Reloads when the tab comes back into focus (quietly once it
 * has data). `buy` pays for an item and returns it marked purchased, with its voucher.
 */
export function useShop() {
  const [shop, setShop] = useState<ShopApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const hasLoaded = useRef(false);

  const reload = useCallback(async () => {
    if (!hasLoaded.current) setIsLoading(true);
    setError(null);
    try {
      setShop(await getShop());
      hasLoaded.current = true;
    } catch (e) {
      setError(apiErrorMessage(e, "Couldn't load the shop."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  /** Rejects with the `ApiError` (e.g. `insufficient_coins`); the caller shows it. */
  const buy = useCallback(async (itemId: string): Promise<ShopItemApiResponse> => {
    const { coins, item } = await purchaseItem(itemId);
    setShop((current) =>
      current ? { coins, items: current.items.map((i) => (i.id === item.id ? item : i)) } : current,
    );
    return item;
  }, []);

  return { shop, isLoading, error, reload, buy };
}
