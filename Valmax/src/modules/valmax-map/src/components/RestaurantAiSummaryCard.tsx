import { Sparkles } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { VX } from '../theme';
import { reviewCountLabel } from '../utils/restaurantFormat';
import type { ReviewSummary } from '../utils/reviewSummaryAi';
import type { SheetPalette } from './sheetPalette';

const REVEAL_MS = 320;

export function RestaurantAiSummaryCard({ summary, updating, palette }: { summary: ReviewSummary; updating: boolean; palette: SheetPalette }) {
  const shown = useSharedValue(1);

  useEffect(() => {
    shown.value = updating ? 0 : withTiming(1, { duration: REVEAL_MS });
  }, [shown, updating]);

  const fade = useAnimatedStyle(() => ({ opacity: shown.value }));

  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: VX.violet }]}>
      <View style={styles.head}>
        <View style={[styles.badge, { backgroundColor: VX.violetSoft }]}>
          <Sparkles size={14} color={VX.violet} strokeWidth={2.4} />
          <Text style={[styles.badgeText, { color: VX.violet }]}>Rezumat AI din recenzii</Text>
        </View>
        <Text style={[styles.basedOn, { color: palette.textMuted }]}>Bazat pe {reviewCountLabel(summary.basedOn)}</Text>
      </View>
      {updating ? (
        <View style={styles.updating}>
          <ActivityIndicator size="small" color={VX.violet} />
          <Text style={[styles.updatingText, { color: palette.textMuted }]}>AI actualizează rezumatul...</Text>
        </View>
      ) : (
        <Animated.View style={[styles.body, fade]}>
          <Text style={[styles.sentence, { color: palette.text }]}>{summary.sentence}</Text>
          {summary.chips.length > 0 ? (
            <View style={styles.chips}>
              {summary.chips.map((chip) => {
                const positive = chip.tone === 'positive';
                return (
                  <View key={chip.aspect} style={[styles.chip, { backgroundColor: positive ? palette.successSoft : VX.coralSoft }]}>
                    <Text style={[styles.chipText, { color: positive ? palette.success : VX.coral }]}>
                      {chip.icon} {chip.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : null}
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 18, borderWidth: 1, padding: 16, gap: 12 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 26, paddingHorizontal: 10, borderRadius: 13 },
  badgeText: { fontSize: 12, fontWeight: '800' },
  basedOn: { fontSize: 12, fontWeight: '600' },
  updating: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 64 },
  updatingText: { fontSize: 14, fontWeight: '600' },
  body: { gap: 12 },
  sentence: { fontSize: 15, lineHeight: 22, fontWeight: '500' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { height: 28, paddingHorizontal: 10, borderRadius: 14, justifyContent: 'center' },
  chipText: { fontSize: 12.5, fontWeight: '700' },
});
