import { Clock, MapPin } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { WonPrizeApiResponse } from '@/services/api/api.types';
import { ElevatedButton, GradientFill, ScreenHeader } from '@/ui-components';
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
        {/* A ticket: gradient frame around a white card, so the QR stays dark-on-white and scannable. */}
        <View style={styles.ticket}>
          <GradientFill from={colors.brand.gradientStart} to={colors.brand.gradientEnd} />
          <View style={[styles.qrCard, { backgroundColor: colors.qr.background }]}>
            <View style={!isActive && styles.qrFaded}>
              <QRCode
                value={prize.voucherCode}
                size={QR_SIZE}
                color={colors.qr.foreground}
                backgroundColor={colors.qr.background}
              />
            </View>
            {!isActive && (
              <View style={styles.stamp}>
                <ThemedText type="subtitle" style={[styles.stampText, { color: colors.negative.solid }]}>
                  {prize.status === 'USED' ? 'USED' : 'EXPIRED'}
                </ThemedText>
              </View>
            )}
            <ThemedText type="smallBold" style={[styles.code, { color: colors.qr.foreground }]} selectable>
              {prize.voucherCode}
            </ThemedText>
          </View>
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
      <ScreenHeader eyebrow="Show at the stand" title="Voucher" showBack />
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
  ticket: {
    alignSelf: 'center',
    padding: 3,
    borderRadius: Radius.xl,
    overflow: 'hidden',
  },
  qrCard: {
    alignItems: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
    borderRadius: Radius.xl - 3,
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
