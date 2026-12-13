import { ChevronRight, MapPin, UtensilsCrossed } from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { RestaurantInsight } from '../hooks/useRestaurantReviews';
import { VX } from '../theme';
import { formatPriceLevel, formatRating, reviewCountLabel } from '../utils/restaurantFormat';
import { RestaurantSheetHeader } from './RestaurantSheetHeader';
import { sheetAccentTones, type SheetPalette } from './sheetPalette';

type SortKey = 'rating' | 'price' | 'reviews';

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'rating', label: 'Rating' },
  { key: 'price', label: 'Preț' },
  { key: 'reviews', label: 'Nr. recenzii' },
];

const COMPARE: Record<SortKey, (a: RestaurantInsight, b: RestaurantInsight) => number> = {
  rating: (a, b) => b.stats.average - a.stats.average || b.stats.count - a.stats.count,
  price: (a, b) => a.restaurant.priceLevel - b.restaurant.priceLevel || b.stats.average - a.stats.average,
  reviews: (a, b) => b.stats.count - a.stats.count || b.stats.average - a.stats.average,
};

type RestaurantListProps = {
  insights: RestaurantInsight[];
  palette: SheetPalette;
  onOpen: (restaurantId: string) => void;
  onShowOnMap: (restaurantId: string) => void;
  onClose: () => void;
};

export function RestaurantList({ insights, palette, onOpen, onShowOnMap, onClose }: RestaurantListProps) {
  const [sort, setSort] = useState<SortKey>('rating');
  const sorted = useMemo(() => [...insights].sort(COMPARE[sort]), [insights, sort]);
  const tone = sheetAccentTones(palette);

  return (
    <ScrollView style={styles.flex} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      <RestaurantSheetHeader
        palette={palette}
        eyebrow="MOD RESTAURANTE"
        title="Toate restaurantele"
        meta={`${insights.length} locuri de mâncare în festival`}
        onClose={onClose}
      />

      <View style={styles.sorts}>
        {SORTS.map(({ key, label }) => {
          const active = key === sort;
          return (
            <Pressable
              key={key}
              onPress={() => setSort(key)}
              style={[styles.sort, { borderColor: active ? VX.coral : palette.border, backgroundColor: active ? VX.coral : palette.surface }]}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}>
              <Text style={[styles.sortText, { color: active ? VX.obsidian : palette.textMuted }]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>

      {sorted.map(({ restaurant, stats }) => (
        <Pressable
          key={restaurant.id}
          onPress={() => onOpen(restaurant.id)}
          style={({ pressed }) => [styles.row, { backgroundColor: palette.surface, borderColor: palette.border }, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel={`${restaurant.name}, ${formatRating(stats.average)} stele, ${reviewCountLabel(stats.count)}`}>
          <View style={[styles.tile, { backgroundColor: VX.coralSoft }]}>
            <UtensilsCrossed size={18} color={tone.coral} strokeWidth={2.4} />
          </View>
          <View style={styles.info}>
            <Text style={[styles.name, { color: palette.text }]} numberOfLines={1}>
              {restaurant.name}
            </Text>
            <Text style={[styles.meta, { color: palette.textMuted }]} numberOfLines={1}>
              {restaurant.category} · {formatPriceLevel(restaurant.priceLevel)} · {restaurant.area}
            </Text>
            <Text style={[styles.rating, { color: palette.text }]}>
              <Text style={styles.star}>★ </Text>
              {formatRating(stats.average)}
              <Text style={[styles.count, { color: palette.textFaint }]}> ({reviewCountLabel(stats.count)})</Text>
            </Text>
          </View>
          <Pressable
            onPress={() => onShowOnMap(restaurant.id)}
            hitSlop={8}
            style={({ pressed }) => [styles.mapButton, { borderColor: palette.border }, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={`Arată ${restaurant.name} pe hartă`}>
            <MapPin size={16} color={tone.coral} />
          </Pressable>
          <ChevronRight size={18} color={palette.textFaint} />
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 6, paddingBottom: 40, gap: 12 },
  pressed: { opacity: 0.82 },
  sorts: { flexDirection: 'row', gap: 8, marginBottom: 4 },
  sort: { height: 34, paddingHorizontal: 14, borderRadius: 17, borderWidth: 1, justifyContent: 'center' },
  sortText: { fontSize: 13, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth },
  tile: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  info: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: '700' },
  meta: { fontSize: 12.5 },
  rating: { fontSize: 13, fontWeight: '800', marginTop: 2 },
  star: { color: VX.star },
  count: { fontWeight: '600' },
  mapButton: { width: 36, height: 36, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
});
