import { useCallback, useState } from 'react';
import type { RestaurantSheetView } from '../components/RestaurantSheet';
import { RESTAURANT_FILTER, RESTAURANTS_UI } from '../config';
import { RESTAURANT_BY_ID } from '../data/restaurants';
import type { MapFilter } from '../types';
import { useRestaurantReviews, type RestaurantReviews } from './useRestaurantReviews';

export interface UseRestaurantModeOptions {
  filter: MapFilter;
  setFilter: (filter: MapFilter) => void;
  focusOn: (xPercent: number, yPercent: number, zoom: number) => void;
  onEnter: () => void;
}

export interface RestaurantMode {
  active: boolean;
  reviews: RestaurantReviews;
  view: RestaurantSheetView | null;
  highlightedId: string | null;
  selectFilter: (filter: MapFilter) => void;
  open: (restaurantId: string) => void;
  openList: () => void;
  openFromList: (restaurantId: string) => void;
  backToList: () => void;
  close: () => void;
  showOnMap: (restaurantId: string) => void;
}

export function useRestaurantMode({ filter, setFilter, focusOn, onEnter }: UseRestaurantModeOptions): RestaurantMode {
  const reviews = useRestaurantReviews();
  const active = filter === RESTAURANT_FILTER;
  const [view, setView] = useState<RestaurantSheetView | null>(null);
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const selectFilter = useCallback(
    (next: MapFilter) => {
      setFilter(next);
      setView(null);
      setHighlightedId(null);
      if (next === RESTAURANT_FILTER) onEnter();
    },
    [setFilter, onEnter],
  );

  const open = useCallback((restaurantId: string) => {
    setHighlightedId(restaurantId);
    setView({ kind: 'detail', id: restaurantId, fromList: false });
  }, []);
  const openList = useCallback(() => setView({ kind: 'list' }), []);
  const openFromList = useCallback((restaurantId: string) => {
    setHighlightedId(restaurantId);
    setView({ kind: 'detail', id: restaurantId, fromList: true });
  }, []);
  const backToList = useCallback(() => setView({ kind: 'list' }), []);
  const close = useCallback(() => setView(null), []);

  const showOnMap = useCallback(
    (restaurantId: string) => {
      const restaurant = RESTAURANT_BY_ID[restaurantId];
      if (!restaurant) return;
      setView(null);
      setHighlightedId(restaurantId);
      focusOn(restaurant.xPercent, restaurant.yPercent, RESTAURANTS_UI.focusZoom);
    },
    [focusOn],
  );

  return {
    active,
    reviews,
    view: active ? view : null,
    highlightedId: active ? highlightedId : null,
    selectFilter,
    open,
    openList,
    openFromList,
    backToList,
    close,
    showOnMap,
  };
}
