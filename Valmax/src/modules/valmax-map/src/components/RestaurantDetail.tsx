import { MapPin } from 'lucide-react-native';
import React, { useRef, useState, type ComponentRef } from 'react';
import { Keyboard, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRemoteReviewSummary } from '../hooks/useRemoteReviewSummary';
import type { RestaurantInsight } from '../hooks/useRestaurantReviews';
import type { ValmaxMapAi } from '../services/aiTypes';
import { VX } from '../theme';
import { formatLei, formatPriceLevel, formatReviewAge } from '../utils/restaurantFormat';
import { RestaurantAiSummaryCard } from './RestaurantAiSummaryCard';
import { RestaurantRatingOverview } from './RestaurantRatingOverview';
import { RestaurantReviewForm } from './RestaurantReviewForm';
import { RestaurantSheetHeader } from './RestaurantSheetHeader';
import { StarRow } from './RestaurantStars';
import { sheetAccentTones, type SheetPalette } from './sheetPalette';

const FOCUS_SCROLL_DELAY_MS = 300;

type RestaurantDetailProps = {
  insight: RestaurantInsight;
  ai?: ValmaxMapAi;
  updating: boolean;
  palette: SheetPalette;
  onBack?: () => void;
  onClose: () => void;
  onShowOnMap: (restaurantId: string) => void;
  onSubmitReview: (restaurantId: string, rating: number, text: string) => void;
};

export function RestaurantDetail({ insight, ai, updating, palette, onBack, onClose, onShowOnMap, onSubmitReview }: RestaurantDetailProps) {
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const [openedAt] = useState(() => Date.now());
  const { restaurant, reviews, stats } = insight;
  const tone = sheetAccentTones(palette);
  const remote = useRemoteReviewSummary(insight, ai);
  const status = remote.loading ? 'loading' : updating && !ai ? 'updating' : 'ready';

  const submit = (rating: number, text: string) => {
    Keyboard.dismiss();
    onSubmitReview(restaurant.id, rating, text);
    scroll.current?.scrollTo({ y: 0, animated: true });
  };
  const revealForm = () => setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), FOCUS_SCROLL_DELAY_MS);

  return (
    <ScrollView
      ref={scroll}
      style={styles.flex}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      showsVerticalScrollIndicator={false}>
      <RestaurantSheetHeader
        palette={palette}
        eyebrow={`${restaurant.category} · ${restaurant.area}`.toUpperCase()}
        title={restaurant.name}
        meta={`${formatPriceLevel(restaurant.priceLevel)} · Program ${restaurant.hours}`}
        onBack={onBack}
        onClose={onClose}
      />

      <RestaurantAiSummaryCard summary={remote.summary} status={status} palette={palette} />
      <RestaurantRatingOverview stats={stats} palette={palette} />

      <Pressable
        onPress={() => onShowOnMap(restaurant.id)}
        style={({ pressed }) => [styles.mapButton, { backgroundColor: palette.surface, borderColor: palette.border }, pressed && styles.pressed]}
        accessibilityRole="button">
        <MapPin size={16} color={tone.coral} />
        <Text style={[styles.mapText, { color: palette.text }]}>Vezi pe hartă</Text>
      </Pressable>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Specialități</Text>
        <View style={[styles.menu, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          {restaurant.signature.map((dish, index) => (
            <View key={dish.name} style={[styles.dish, index > 0 && { borderTopColor: palette.border, borderTopWidth: StyleSheet.hairlineWidth }]}>
              <Text style={[styles.dishName, { color: palette.text }]}>{dish.name}</Text>
              <Text style={[styles.dishPrice, { color: palette.textMuted }]}>{formatLei(dish.priceLei)}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: palette.text }]}>Recenzii ({reviews.length})</Text>
        {reviews.map((review) => (
          <View key={review.id} style={[styles.review, { backgroundColor: palette.surface, borderColor: review.mine ? VX.coral : palette.border }]}>
            <View style={styles.reviewHead}>
              <Text style={[styles.author, { color: palette.text }]} numberOfLines={1}>
                {review.author}
              </Text>
              {review.mine ? (
                <View style={[styles.mineBadge, { backgroundColor: VX.coralSoft }]}>
                  <Text style={[styles.mineText, { color: tone.coral }]}>Recenzia ta</Text>
                </View>
              ) : null}
              <Text style={[styles.age, { color: palette.textFaint }]}>{formatReviewAge(review.createdAt, openedAt)}</Text>
            </View>
            <StarRow value={review.rating} size={13} emptyColor={palette.border} />
            <Text style={[styles.reviewText, { color: palette.textMuted }]}>{review.text}</Text>
          </View>
        ))}
      </View>

      <RestaurantReviewForm palette={palette} onSubmit={submit} onFocusInput={revealForm} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 40, gap: 16 },
  pressed: { opacity: 0.82 },
  mapButton: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 46, borderRadius: 23, borderWidth: StyleSheet.hairlineWidth },
  mapText: { fontSize: 15, fontWeight: '700' },
  section: { gap: 10 },
  sectionTitle: { fontSize: 17, fontWeight: '700' },
  menu: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 14 },
  dish: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, gap: 12 },
  dishName: { flex: 1, fontSize: 15, fontWeight: '600' },
  dishPrice: { fontSize: 14, fontWeight: '700', fontVariant: ['tabular-nums'] },
  review: { borderRadius: 16, borderWidth: StyleSheet.hairlineWidth, padding: 14, gap: 6 },
  reviewHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  author: { flexShrink: 1, fontSize: 14, fontWeight: '700' },
  mineBadge: { height: 20, paddingHorizontal: 8, borderRadius: 10, justifyContent: 'center' },
  mineText: { fontSize: 11, fontWeight: '800' },
  age: { marginLeft: 'auto', flexShrink: 0, fontSize: 12 },
  reviewText: { fontSize: 14, lineHeight: 20 },
});
