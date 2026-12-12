import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { VoucherStatusApi } from '@/services/api/api.types';
import type { SemanticColors } from '@/theme/colors';

const LABELS: Record<VoucherStatusApi, string> = {
  ACTIVE: 'Active',
  USED: 'Used',
  EXPIRED: 'Expired',
};

function badgeColors(colors: SemanticColors, status: VoucherStatusApi) {
  switch (status) {
    case 'ACTIVE':
      return { background: colors.positive.surface, text: colors.positive.text };
    case 'EXPIRED':
      return { background: colors.negative.surface, text: colors.negative.text };
    case 'USED':
      return { background: colors.surface.selected, text: colors.text.tertiary };
  }
}

/** Small pill with a voucher's status: Active (green), Used (grey) or Expired (red). */
export function VoucherStatusBadge({ status }: { status: VoucherStatusApi }) {
  const colors = useColors();
  const { background, text } = badgeColors(colors, status);
  return (
    <View style={[styles.badge, { backgroundColor: background }]}>
      <ThemedText type="smallBold" style={[styles.label, { color: text }]}>
        {LABELS[status]}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: Spacing.three,
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
  },
});
