import { Sparkles } from 'lucide-react-native';
import React, { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { DisplaySummary } from '../hooks/useRemoteReviewSummary';
import { VX } from '../theme';
import { reviewCountLabel } from '../utils/restaurantFormat';
import { sheetAccentTones, type SheetPalette } from './sheetPalette';

export type SummaryStatus = 'ready' | 'loading' | 'updating';

const REVEAL_MS = 320;
const STATUS_LABEL: Record<Exclude<SummaryStatus, 'ready'>, string> = {
  loading: 'Gemini AI analizează recenziile...',
  updating: 'AI actualizează rezumatul...',
};

type RestaurantAiSummaryCardProps = {
  summary: DisplaySummary;
  status: SummaryStatus;
  palette: SheetPalette;
};

export function RestaurantAiSummaryCard({ summary, status, palette }: RestaurantAiSummaryCardProps) {
  const shown = useSharedValue(1);
  const busy = status !== 'ready';

  useEffect(() => {
    shown.value = busy ? 0 : withTiming(1, { duration: REVEAL_MS });
  }, [shown, busy]);

  const fade = useAnimatedStyle(() => ({ opacity: shown.value }));
  const gemini = summary.source === 'gemini';
  const tone = sheetAccentTones(palette);

  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: VX.violet }]}>
      <View style={styles.head}>
        <View style={[styles.badge, { backgroundColor: VX.violetSoft }]}>
          <Sparkles size={14} color={tone.violet} strokeWidth={2.4} />
          <Text style={[styles.badgeText, { color: tone.violet }]}>Rezumat AI din recenzii</Text>
        </View>
        <Text style={[styles.basedOn, { color: palette.textMuted }]}>Bazat pe {reviewCountLabel(summary.basedOn)}</Text>
      </View>
      {busy ? (
        <View style={styles.updating}>
          <ActivityIndicator size="small" color={VX.violet} />
          <Text style={[styles.updatingText, { color: palette.textMuted }]}>{STATUS_LABEL[status]}</Text>
        </View>
      ) : (
        <Animated.View style={[styles.body, fade]}>
          <Text style={[styles.sentence, { color: palette.text }]}>{summary.sentence}</Text>
          {summary.chips.length > 0 ? (
            <View style={styles.chips}>
              {summary.chips.map((chip) => (
                <View
                  key={chip.key}
                  style={[
                    styles.chip,
                    { backgroundColor: chip.tone === 'positive' ? palette.successSoft : chip.tone === 'negative' ? VX.coralSoft : palette.infoSoft },
                  ]}>
                  <Text style={[styles.chipText, { color: chip.tone === 'positive' ? palette.success : chip.tone === 'negative' ? tone.coral : palette.info }]}>
                    {chip.icon} {chip.label}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}
          <View style={[styles.source, { backgroundColor: gemini ? VX.violetSoft : palette.background, borderColor: palette.border }]}>
            <Text style={[styles.sourceText, { color: gemini ? tone.violet : palette.textMuted }]}>{gemini ? '✨ Gemini AI' : '⚡ AI Offline'}</Text>
          </View>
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
  source: { alignSelf: 'flex-start', height: 22, paddingHorizontal: 8, borderRadius: 11, borderWidth: StyleSheet.hairlineWidth, justifyContent: 'center' },
  sourceText: { fontSize: 11, fontWeight: '800' },
});
