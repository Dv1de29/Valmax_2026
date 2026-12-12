import { ChevronRight, MapPin } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { WheelPrizeIcon } from '@/components/WheelPrizeIcon';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { WonPrizeApiResponse } from '@/services/api/api.types';
import { formatDateTime } from '@/utils/format-date-time';

import { VoucherStatusBadge } from './VoucherStatusBadge';

const TILE_SIZE = 48;

interface PrizeRowProps {
  prize: WonPrizeApiResponse;
  /** Opens the voucher with its QR code. */
  onPress: () => void;
}

/** One won prize: icon, name, where to redeem it, its status and until when. Used/expired ones are dimmed. */
export function PrizeRow({ prize, onPress }: PrizeRowProps) {
  const colors = useColors();
  const isActive = prize.status === 'ACTIVE';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${prize.label}, ${prize.status.toLowerCase()}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.surface.top, borderColor: colors.border.default },
        !isActive && styles.inactive,
        pressed && styles.pressed,
      ]}>
      <View style={[styles.tile, { backgroundColor: colors.wheel.sliceA, borderColor: colors.wheel.rim }]}>
        <WheelPrizeIcon icon={prize.icon} size={TILE_SIZE * 0.5} />
      </View>
      <View style={styles.text}>
        <ThemedText type="smallBold" numberOfLines={2}>
          {prize.label}
        </ThemedText>
        <ThemedText type="small" themeColor="tertiary">
          {prize.source === 'SHOP' ? 'Bought in the shop' : 'Won on the wheel'}
        </ThemedText>
        {prize.location && (
          <View style={styles.location}>
            <MapPin color={colors.text.tertiary} size={14} />
            <ThemedText type="small" themeColor="tertiary" numberOfLines={1} style={styles.locationText}>
              {prize.location}
            </ThemedText>
          </View>
        )}
        <View style={styles.statusRow}>
          <VoucherStatusBadge status={prize.status} />
          <ThemedText type="small" themeColor="tertiary">
            {statusNote(prize)}
          </ThemedText>
        </View>
      </View>
      <ChevronRight color={colors.text.tertiary} size={20} />
    </Pressable>
  );
}

function statusNote(prize: WonPrizeApiResponse): string {
  if (prize.status === 'USED' && prize.usedAt) return `on ${formatDateTime(prize.usedAt)}`;
  if (prize.expiresAt) return `${prize.status === 'EXPIRED' ? 'on' : 'until'} ${formatDateTime(prize.expiresAt)}`;
  return '';
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
  inactive: {
    opacity: 0.55,
  },
  pressed: {
    opacity: 0.7,
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: TILE_SIZE / 2,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: Spacing.one,
  },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  locationText: {
    flexShrink: 1,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
});
