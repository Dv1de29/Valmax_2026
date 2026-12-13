import { ChevronLeft, UtensilsCrossed, X } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { VX } from '../theme';
import { sheetAccentTones, type SheetPalette } from './sheetPalette';

type RestaurantSheetHeaderProps = {
  palette: SheetPalette;
  eyebrow: string;
  title: string;
  meta?: string;
  onBack?: () => void;
  onClose: () => void;
};

export function RestaurantSheetHeader({ palette, eyebrow, title, meta, onBack, onClose }: RestaurantSheetHeaderProps) {
  const tone = sheetAccentTones(palette);
  return (
    <View style={styles.header}>
      {onBack ? (
        <Pressable onPress={onBack} hitSlop={10} style={[styles.round, { backgroundColor: palette.surface, borderColor: palette.border }]} accessibilityRole="button" accessibilityLabel="Înapoi la listă">
          <ChevronLeft size={18} color={palette.text} />
        </Pressable>
      ) : (
        <View style={[styles.tile, { backgroundColor: VX.coralSoft }]}>
          <UtensilsCrossed size={22} color={tone.coral} strokeWidth={2.4} />
        </View>
      )}
      <View style={styles.text}>
        <Text style={[styles.eyebrow, { color: tone.coral }]} numberOfLines={1}>
          {eyebrow}
        </Text>
        <Text style={[styles.title, { color: palette.text }]} numberOfLines={2}>
          {title}
        </Text>
        {meta ? (
          <Text style={[styles.meta, { color: palette.textFaint }]} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
      <Pressable onPress={onClose} hitSlop={10} style={[styles.round, { backgroundColor: palette.surface, borderColor: palette.border }]} accessibilityRole="button" accessibilityLabel="Închide">
        <X size={16} color={palette.textMuted} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: 14 },
  tile: { width: 48, height: 48, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  round: { width: 34, height: 34, borderRadius: 17, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, gap: 2 },
  eyebrow: { fontSize: 12, fontWeight: '700', letterSpacing: 0.4 },
  title: { fontSize: 22, lineHeight: 27, fontWeight: '700', letterSpacing: -0.4 },
  meta: { fontSize: 13, marginTop: 2 },
});
