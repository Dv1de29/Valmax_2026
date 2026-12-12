import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { apiErrorMessage } from '@/services/api/api-error';
import type { ShopItemApiResponse } from '@/services/api/api.types';
import { ElevatedButton } from '@/ui-components';

interface BuySheetProps {
  /** The item to buy; `null` hides the sheet. */
  item: ShopItemApiResponse | null;
  coins: number;
  onCancel: () => void;
  /** Pays for the item; rejects with the API error (e.g. `insufficient_coins`), shown in the sheet. */
  onConfirm: (item: ShopItemApiResponse) => Promise<void>;
}

/** Bottom sheet to confirm a purchase: balance, price, what's left after paying. */
export function BuySheet({ item, coins, onCancel, onConfirm }: BuySheetProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [isBuying, setIsBuying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const close = () => {
    setError(null);
    onCancel();
  };

  const confirm = async () => {
    if (!item) return;
    setIsBuying(true);
    setError(null);
    try {
      await onConfirm(item);
    } catch (e) {
      setError(apiErrorMessage(e, "Couldn't complete the purchase. Try again."));
    } finally {
      setIsBuying(false);
    }
  };

  const price = item?.price ?? 0;
  const left = coins - price;
  const canAfford = left >= 0;

  return (
    <Modal visible={item !== null} transparent animationType="slide" onRequestClose={close}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.shadow.dark }]} onPress={close} accessibilityLabel="Close" />
      <View
        accessibilityViewIsModal
        style={[
          styles.sheet,
          { backgroundColor: colors.surface.top, borderColor: colors.border.default, paddingBottom: insets.bottom + Spacing.four },
        ]}>
        <View style={[styles.handle, { backgroundColor: colors.border.strong }]} />
        <View style={styles.heading}>
          <Text style={[styles.name, { color: colors.text.primary }]}>{item?.name}</Text>
          <Text style={[styles.location, { color: colors.text.tertiary }]}>{item?.location}</Text>
        </View>

        <View style={[styles.summary, { backgroundColor: colors.surface.background, borderColor: colors.border.default }]}>
          <SummaryRow label="Your balance" value={`${coins.toLocaleString()} coins`} />
          <SummaryRow label="Price" value={`−${price.toLocaleString()} coins`} valueColor={colors.caution.solid} />
          <View style={[styles.divider, { backgroundColor: colors.border.default }]} />
          <SummaryRow
            label="You'll have left"
            value={`${left.toLocaleString()} coins`}
            valueColor={canAfford ? undefined : colors.negative.text}
            bold
          />
        </View>

        <Text style={[styles.note, { color: error || !canAfford ? colors.negative.text : colors.text.tertiary }]}>
          {error ??
            (canAfford
              ? 'You get a voucher with a QR code to show at the stand. Each item can be bought once.'
              : `Not enough coins: you need ${(-left).toLocaleString()} more.`)}
        </Text>

        <View style={styles.actions}>
          <View style={styles.cancel}>
            <ElevatedButton variant="flat" isFullWidth onPress={close} disabled={isBuying}>
              Cancel
            </ElevatedButton>
          </View>
          <View style={styles.confirm}>
            <ElevatedButton variant="accent" isFullWidth isLoading={isBuying} disabled={!canAfford} onPress={confirm}>
              {`Confirm · ${price.toLocaleString()}`}
            </ElevatedButton>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function SummaryRow({ label, value, valueColor, bold }: { label: string; value: string; valueColor?: string; bold?: boolean }) {
  const colors = useColors();
  return (
    <View style={styles.summaryRow}>
      <Text style={[styles.summaryText, { color: bold ? colors.text.primary : colors.text.tertiary }, bold && styles.bold]}>
        {label}
      </Text>
      <Text style={[styles.summaryText, { color: valueColor ?? colors.text.primary }, bold && styles.bold]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    opacity: 0.7,
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderTopWidth: 1,
    paddingTop: Spacing.four,
    paddingHorizontal: 20,
    gap: Spacing.three,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
  },
  heading: {
    gap: Spacing.one,
  },
  name: {
    fontSize: 20,
    fontWeight: '800',
    lineHeight: 24,
  },
  location: {
    fontSize: 13,
    fontWeight: '600',
  },
  summary: {
    borderRadius: 18,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryText: {
    fontSize: 16,
    fontWeight: '600',
  },
  bold: {
    fontWeight: '800',
  },
  divider: {
    height: 1,
  },
  note: {
    fontSize: 13,
    fontWeight: '600',
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  cancel: {
    flex: 1,
  },
  confirm: {
    flex: 1.6,
  },
});
