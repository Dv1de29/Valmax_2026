import React, { memo, useRef } from 'react';
import type { RestaurantReviews } from '../hooks/useRestaurantReviews';
import type { ValmaxMapAi } from '../services/aiTypes';
import { ModalSheet } from './ModalSheet';
import { RestaurantDetail } from './RestaurantDetail';
import { RestaurantList } from './RestaurantList';
import { DEFAULT_SHEET_PALETTE, type SheetPalette } from './sheetPalette';

export type RestaurantSheetView = { kind: 'list' } | { kind: 'detail'; id: string; fromList: boolean };

export interface RestaurantSheetProps {
  view: RestaurantSheetView | null;
  reviews: RestaurantReviews;
  ai?: ValmaxMapAi;
  bottomInset: number;
  palette?: SheetPalette;
  onClose: () => void;
  onOpen: (restaurantId: string) => void;
  onBackToList: () => void;
  onShowOnMap: (restaurantId: string) => void;
}

export const RestaurantSheet = memo(function RestaurantSheet({ view, reviews, ai, bottomInset, palette = DEFAULT_SHEET_PALETTE, onClose, onOpen, onBackToList, onShowOnMap }: RestaurantSheetProps) {
  const last = useRef<RestaurantSheetView | null>(null);
  if (view) last.current = view;
  const shown = view ?? last.current;
  const insight = shown?.kind === 'detail' ? reviews.byId[shown.id] : undefined;
  const goBack = shown?.kind === 'detail' && shown.fromList ? onBackToList : undefined;

  return (
    <ModalSheet
      open={view !== null}
      onClose={onClose}
      onRequestClose={goBack ?? onClose}
      bottomInset={bottomInset}
      background={palette.background}
      border={palette.border}
      scrim={palette.scrim}>
      {shown?.kind === 'list' ? (
        <RestaurantList insights={reviews.insights} palette={palette} onOpen={onOpen} onShowOnMap={onShowOnMap} onClose={onClose} />
      ) : insight ? (
        <RestaurantDetail
          key={insight.restaurant.id}
          insight={insight}
          ai={ai}
          updating={reviews.updatingId === insight.restaurant.id}
          palette={palette}
          onBack={goBack}
          onClose={onClose}
          onShowOnMap={onShowOnMap}
          onSubmitReview={reviews.addReview}
        />
      ) : null}
    </ModalSheet>
  );
});
