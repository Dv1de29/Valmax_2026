import { Clock, MapPin } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Fonts, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { WonPrizeApiResponse } from '@/services/api/api.types';
import { ElevatedButton, ScreenHeader } from '@/ui-components';
import { formatDateTime } from '@/utils/format-date-time';

import { VoucherStatusBadge } from '../components/VoucherStatusBadge';
import { useVoucher } from './use-voucher';

const QR_SIZE = 220;

/** A prize's voucher: a QR of its code to scan at the stand, where and until when. Flips to "Used" once scanned. */
export function VoucherPage({ prizeId }: { prizeId: string }) {
  const colors = useColors();
  const { prize, error, reload } = useVoucher(prizeId);

  const renderBody = () => {
    if (!prize && error) {
      return (
        <View style={styles.center}>
          <ThemedText themeColor="secondary" style={styles.centerText}>
            {error}
          </ThemedText>
          <ElevatedButton variant="secondary" onPress={reload}>
            Try again
          </ElevatedButton>
        </View>
      );
    }
    if (!prize) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent.solid} />
        </View>
      );
    }

    const isActive = prize.status === 'ACTIVE';
    return (
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.qrCard, { backgroundColor: colors.wheel.sliceB, borderColor: colors.wheel.rim }]}>
          <View style={!isActive && styles.qrFaded}>
            <QRCode
              value={prize.voucherCode}
              size={QR_SIZE}
              color={colors.wheel.icon}
              backgroundColor={colors.wheel.sliceB}
            />
          </View>
          {!isActive && (
            <View style={styles.stamp}>
              <ThemedText type="subtitle" style={[styles.stampText, { color: colors.wheel.rim }]}>
                {prize.status === 'USED' ? 'USED' : 'EXPIRED'}
              </ThemedText>
            </View>
          )}
          <ThemedText type="smallBold" style={[styles.code, { color: colors.wheel.icon }]} selectable>
            {prize.voucherCode}
          </ThemedText>
        </View>

        <View style={styles.details}>
          <ThemedText type="subtitle" style={styles.title}>
            {prize.label}
          </ThemedText>
          <VoucherStatusBadge status={prize.status} />
          <ThemedText type="small" themeColor="tertiary">
            {prize.source === 'SHOP' ? 'Bought in the shop' : 'Won on the wheel'} · {formatDateTime(prize.wonAt)}
          </ThemedText>
          {prize.location && (
            <DetailRow icon={<MapPin color={colors.text.tertiary} size={18} />} text={prize.location} />
          )}
          <DetailRow icon={<Clock color={colors.text.tertiary} size={18} />} text={timeLine(prize)} />
          <ThemedText type="small" themeColor="tertiary" style={styles.hint}>
            {isActive
              ? `Show this QR at ${prize.location ?? 'the stand'}. Staff scan it and the voucher is marked as used.`
              : prize.status === 'USED'
                ? 'This voucher was redeemed. Enjoy!'
                : 'This voucher expired before it was used.'}
          </ThemedText>
        </View>
      </ScrollView>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title="Voucher" showBack />
      {renderBody()}
    </ThemedView>
  );
}

function timeLine(prize: WonPrizeApiResponse): string {
  if (prize.status === 'USED' && prize.usedAt) return `Used on ${formatDateTime(prize.usedAt)}`;
  if (!prize.expiresAt) return 'Never expires';
  return `${prize.status === 'EXPIRED' ? 'Expired on' : 'Valid until'} ${formatDateTime(prize.expiresAt)}`;
}

function DetailRow({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <View style={styles.detailRow}>
      {icon}
      <ThemedText type="default" themeColor="secondary" style={styles.detailText}>
        {text}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.four,
    padding: Spacing.four,
  },
  centerText: {
    textAlign: 'center',
  },
  content: {
    padding: Spacing.four,
    gap: Spacing.four,
    alignItems: 'center',
  },
  qrCard: {
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
    borderRadius: Spacing.four,
    borderWidth: 3,
  },
  qrFaded: {
    opacity: 0.15,
  },
  stamp: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: QR_SIZE + Spacing.four * 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stampText: {
    fontWeight: 800,
    letterSpacing: 4,
    transform: [{ rotate: '-12deg' }],
  },
  code: {
    fontFamily: Fonts.mono,
    fontSize: 18,
    letterSpacing: 2,
  },
  details: {
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
  title: {
    fontSize: 26,
    lineHeight: 32,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  detailText: {
    flexShrink: 1,
  },
  hint: {
    marginTop: Spacing.two,
  },
});
