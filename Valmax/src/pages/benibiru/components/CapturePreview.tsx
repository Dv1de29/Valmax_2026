import { Share2 } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { MyInstant } from '@/store/benibiru/benibiru.types';
import { GradientFill, PressableScale } from '@/ui-components';

import { shareDualPhoto } from '../share-dual-photo';
import { formatReward, useBeNibiruRewards } from '../use-benibiru-rewards';
import { CaptureRewardRow } from './CaptureRewardRow';
import { DualPhotoCard, type DualPhotoCardElement } from './DualPhotoCard';

type CapturePreviewProps = {
  instant: MyInstant;
  fresh: boolean;
  onDone: () => void;
};

export function CapturePreview({ instant, fresh, onDone }: CapturePreviewProps) {
  const colors = useColors();
  const rewards = useBeNibiruRewards(instant);
  const card = useRef<DualPhotoCardElement>(null);
  const [sharing, setSharing] = useState(false);
  const autoClaimed = useRef(false);
  const { claimCapture, claimShare } = rewards;
  const captureClaimed = rewards.capture === 'claimed';

  useEffect(() => {
    if (autoClaimed.current) return;
    autoClaimed.current = true;
    if (fresh || !captureClaimed) void claimCapture();
  }, [fresh, captureClaimed, claimCapture]);

  const busy = sharing || rewards.share === 'pending';
  const shareBonus = `Bonus ${formatReward('SHARE')}`;

  const onShare = async () => {
    if (busy) return;
    setSharing(true);
    const shared = await shareDualPhoto(card);
    setSharing(false);
    if (shared && rewards.share !== 'claimed') await claimShare();
  };

  return (
    <View style={styles.container}>
      <DualPhotoCard ref={card} photo={instant} style={styles.card} />
      <CaptureRewardRow status={rewards.capture} onRetry={() => void claimCapture()} />
      <PressableScale
        haptic
        onPress={onShare}
        disabled={busy}
        style={[styles.cta, { shadowColor: colors.festival.neon }]}
        accessibilityRole="button"
        accessibilityLabel={`Distribuie pe Social Media (${shareBonus})`}>
        <GradientFill from={colors.brand.gradientStart} to={colors.brand.gradientEnd} direction="horizontal" style={StyleSheet.absoluteFill} />
        {busy ? (
          <ActivityIndicator color={colors.festival.onArt} />
        ) : (
          <>
            <View style={styles.ctaLabel}>
              <Share2 color={colors.festival.onArt} size={18} strokeWidth={2.4} />
              <Text style={[Type.button, { color: colors.festival.onArt }]}>Distribuie pe Social Media</Text>
            </View>
            <View style={[styles.bonus, { backgroundColor: colors.festival.glass }]}>
              <Text style={[styles.bonusText, { color: colors.festival.onArt }]}>{rewards.share === 'claimed' ? 'Bonus primit ✓' : shareBonus}</Text>
            </View>
          </>
        )}
      </PressableScale>
      <PressableScale onPress={onDone} style={styles.done} accessibilityRole="button">
        <Text style={[Type.button, { color: colors.festival.onArtMuted }]}>Gata</Text>
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    gap: Spacing.three - 4,
  },
  card: {
    flex: 1,
  },
  cta: {
    height: 70,
    borderRadius: Radius.pill,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    shadowOpacity: 0.6,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
    elevation: 10,
  },
  ctaLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  bonus: {
    paddingHorizontal: 10,
    height: 22,
    borderRadius: Radius.pill,
    justifyContent: 'center',
  },
  bonusText: {
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  done: {
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
