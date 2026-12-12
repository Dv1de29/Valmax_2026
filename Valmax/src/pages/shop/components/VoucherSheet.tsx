import { Check } from 'lucide-react-native';
import { Modal, StyleSheet, Text, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Fonts, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { ShopItemApiResponse } from '@/services/api/api.types';
import { ElevatedButton } from '@/ui-components';

const QR_SIZE = 200;

interface VoucherSheetProps {
  /** A purchased item; `null` hides the sheet. */
  item: ShopItemApiResponse | null;
  /** Right after buying: shows "It's yours!". */
  isJustBought: boolean;
  onClose: () => void;
}

/** Full-screen voucher for a purchased item: QR of its code to show at the stand. */
export function VoucherSheet({ item, isJustBought, onClose }: VoucherSheetProps) {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={item !== null} animationType="slide" onRequestClose={onClose}>
      <View
        style={[
          styles.screen,
          { backgroundColor: colors.surface.background, paddingTop: insets.top + Spacing.five, paddingBottom: insets.bottom + Spacing.four },
        ]}>
        {isJustBought && (
          <>
            <View style={[styles.done, { backgroundColor: colors.positive.surface }]}>
              <Check color={colors.positive.text} size={28} strokeWidth={2.4} />
            </View>
            <Text style={[styles.title, { color: colors.text.primary }]}>It&apos;s yours!</Text>
          </>
        )}
        <View style={styles.what}>
          <Text style={[styles.name, { color: colors.text.primary }]}>{item?.name}</Text>
          <Text style={[styles.where, { color: colors.text.tertiary }]}>Show this code at {item?.location}.</Text>
        </View>
        {item?.voucherCode && (
          <>
            <View style={[styles.qr, { backgroundColor: colors.qr.background }]}>
              <QRCode value={item.voucherCode} size={QR_SIZE} color={colors.qr.foreground} backgroundColor={colors.qr.background} />
            </View>
            <Text style={[styles.code, { color: colors.text.primary }]} selectable>
              {item.voucherCode}
            </Text>
          </>
        )}
        <Text style={[styles.hint, { color: colors.text.tertiary }]}>Find it anytime in My prizes, or tap the item in the Shop.</Text>
        <View style={styles.spacer} />
        <ElevatedButton variant="accent" isFullWidth onPress={onClose}>
          Back to Shop
        </ElevatedButton>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  done: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '800',
  },
  what: {
    alignItems: 'center',
    gap: Spacing.one,
  },
  name: {
    fontSize: 16,
    fontWeight: '800',
    textAlign: 'center',
  },
  where: {
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
  qr: {
    borderRadius: Spacing.four,
    padding: 20,
  },
  code: {
    fontFamily: Fonts.mono,
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 2,
  },
  hint: {
    fontSize: 13,
    fontWeight: '600',
  },
  spacer: {
    flex: 1,
  },
});
