import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { VX } from '../theme';
import { formatRating, reviewCountLabel } from '../utils/restaurantFormat';
import type { RatingStats } from '../utils/reviewSummaryAi';
import { StarRow } from './RestaurantStars';
import type { SheetPalette } from './sheetPalette';

const LEVELS = [5, 4, 3, 2, 1];

export function RestaurantRatingOverview({ stats, palette }: { stats: RatingStats; palette: SheetPalette }) {
  const most = Math.max(1, ...stats.counts);
  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      <View style={styles.score}>
        <Text style={[styles.average, { color: palette.text }]}>{formatRating(stats.average)}</Text>
        <StarRow value={stats.average} emptyColor={palette.border} />
        <Text style={[styles.count, { color: palette.textMuted }]}>{reviewCountLabel(stats.count)}</Text>
      </View>
      <View style={styles.bars}>
        {LEVELS.map((level) => (
          <View key={level} style={styles.barRow}>
            <Text style={[styles.level, { color: palette.textMuted }]}>{level}</Text>
            <View style={[styles.track, { backgroundColor: palette.border }]}>
              <View style={[styles.fill, { width: `${(stats.counts[level - 1] / most) * 100}%` }]} />
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: 18, padding: 16, borderRadius: 18, borderWidth: StyleSheet.hairlineWidth },
  score: { alignItems: 'center', gap: 4, minWidth: 86 },
  average: { fontSize: 38, lineHeight: 42, fontWeight: '800', letterSpacing: -1 },
  count: { fontSize: 12, fontWeight: '600' },
  bars: { flex: 1, gap: 5 },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  level: { width: 10, fontSize: 12, fontWeight: '700', textAlign: 'right' },
  track: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4, backgroundColor: VX.star },
});
