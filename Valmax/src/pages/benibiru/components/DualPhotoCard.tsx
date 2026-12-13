import { Zap } from 'lucide-react-native';
import { type ComponentRef, type ReactNode, type Ref, useState } from 'react';
import { Pressable, type StyleProp, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { BENIBIRU_COPY } from '@/constants/benibiru';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { DualPhoto } from '@/store/benibiru/benibiru.types';

import { formatClock } from '../format-instant-time';
import { InstantPhotoView } from './InstantPhotoView';

export type DualPhotoCardElement = ComponentRef<typeof View>;

type DualPhotoCardProps = {
  photo: DualPhoto;
  ref?: Ref<DualPhotoCardElement>;
  style?: StyleProp<ViewStyle>;
  pipTop?: number;
  overlay?: ReactNode;
};

export function DualPhotoCard({ photo, ref, style, pipTop = Spacing.three - 4, overlay }: DualPhotoCardProps) {
  const colors = useColors();
  const [swapped, setSwapped] = useState(false);
  const main = swapped ? photo.front : photo.back;
  const pip = swapped ? photo.back : photo.front;

  return (
    <View ref={ref} collapsable={false} style={[styles.card, { backgroundColor: colors.festival.night }, style]}>
      <InstantPhotoView photo={main} />
      {overlay}
      <Pressable
        onPress={() => setSwapped((value) => !value)}
        style={[styles.pip, { top: pipTop, borderColor: colors.festival.night, backgroundColor: colors.festival.night }]}
        accessibilityRole="button"
        accessibilityLabel="Schimbă camera principală">
        <InstantPhotoView photo={pip} />
      </Pressable>
      <View style={styles.footer} pointerEvents="none">
        <View style={[styles.chip, { backgroundColor: colors.festival.glass }]}>
          <Zap color={colors.festival.cyan} fill={colors.festival.cyan} size={12} />
          <Text style={[styles.chipText, { color: colors.festival.onArt }]}>{BENIBIRU_COPY.badge}</Text>
        </View>
        <View style={[styles.chip, { backgroundColor: colors.festival.glass }]}>
          <Text style={[styles.chipText, { color: colors.festival.onArtMuted }]}>{formatClock(photo.takenAt)}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    overflow: 'hidden',
    borderRadius: Radius.lg,
  },
  pip: {
    position: 'absolute',
    left: Spacing.three - 4,
    width: '30%',
    aspectRatio: 3 / 4,
    borderRadius: Radius.sm + 2,
    borderWidth: 2.5,
    overflow: 'hidden',
    zIndex: 2,
  },
  footer: {
    position: 'absolute',
    zIndex: 2,
    left: Spacing.three - 4,
    right: Spacing.three - 4,
    bottom: Spacing.three - 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 26,
    borderRadius: Radius.pill,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
});
