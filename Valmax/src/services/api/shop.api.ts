import type { PurchaseApiResponse, ShopApiResponse } from './api.types';
import { getRequest, postRequest } from './client';

/** `GET /api/shop` — my coins and every item, with what I already bought. */
export const getShop = (): Promise<ShopApiResponse> => getRequest<ShopApiResponse>('/shop');

/**
 * `POST /api/shop/items/{id}/purchase` — buys an item (once per user).
 * Rejects with 409 `insufficient_coins` or `already_purchased`.
 */
export const purchaseItem = (itemId: string): Promise<PurchaseApiResponse> =>
  postRequest<PurchaseApiResponse>(`/shop/items/${itemId}/purchase`);
