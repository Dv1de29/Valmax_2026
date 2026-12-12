import React, { memo, useEffect } from 'react';
import { StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import Animated, { Easing, interpolate, runOnJS, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';
import { BANNER_DURATION_MS } from '../config';
import { FONT, VX, formatXp } from '../theme';
import type { BannerItem, BannerKind } from '../types';

export interface UnlockBannerProps {
  /** Mount with key={banner.id} so every banner plays its own in → hold → out animation. */
  banner: BannerItem;
  top: number;
  onDone: (id: string) => void;
}

const KIND_COLOR: Record<BannerKind, string> = {
  ZONE: VX.magenta,
  DROP: VX.amber,
  TASK: VX.cyan,
  SPAWN: VX.magenta,
  INFO: VX.violet,
  ERROR: VX.danger,
};

/** GTA-style toast, e.g. "ZONE UNLOCKED // PLANET PARK  +250 XP". */
export const UnlockBanner = memo(function UnlockBanner({ banner, top, onDone }: UnlockBannerProps) {
  const { width } = useWindowDimensions();
  const p = useSharedValue(0);
  const color = KIND_COLOR[banner.kind];

  useEffect(() => {
    const id = banner.id;
    p.value = withSequence(
      withTiming(1, { duration: 360, easing: Easing.out(Easing.back(1.4)) }),
      withDelay(
        BANNER_DURATION_MS,
        withTiming(2, { duration: 300, easing: Easing.in(Easing.cubic) }, (finished) => {
          if (finished) runOnJS(onDone)(id);
        }),
      ),
    );
  }, [banner.id, onDone, p]);

  const anim = useAnimatedStyle(() => ({
    opacity: interpolate(p.value, [0, 0.4, 1, 1.7, 2], [0, 1, 1, 0.6, 0]),
    transform: [
      { translateX: interpolate(p.value, [0, 1, 2], [-width, 0, width * 0.35]) },
      { skewX: '-10deg' },
    ],
  }));

  return (
    <Animated.View pointerEvents="none" style={[styles.wrap, { top }, anim]}>
      <View style={[styles.stripe, { backgroundColor: color, shadowColor: color }]} />
      <View style={styles.body}>
        <Text numberOfLines={1} style={[styles.title, { color }]}>
          {banner.title}
          <Text style={styles.sep}> // </Text>
          <Text style={styles.subtitle}>{banner.subtitle}</Text>
        </Text>
      </View>
      {banner.xp ? (
        <View style={styles.xp}>
          <Text style={styles.xpText}>+{formatXp(banner.xp)} XP</Text>
        </View>
      ) : null}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 14,
    right: 14,
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: VX.glassStrong,
    borderWidth: 1,
    borderColor: VX.lineStrong,
    borderRadius: 6,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.6,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 12,
  },
  stripe: { width: 6, alignSelf: 'stretch', shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  body: { flex: 1, paddingHorizontal: 12, paddingVertical: 10 },
  title: { fontSize: 14, fontWeight: '900', fontStyle: 'italic', letterSpacing: 1, fontFamily: FONT.display },
  sep: { color: VX.textMute },
  subtitle: { color: VX.text },
  xp: { paddingHorizontal: 12, alignSelf: 'stretch', justifyContent: 'center', backgroundColor: 'rgba(255, 158, 44, 0.16)' },
  xpText: { color: VX.amber, fontSize: 14, fontWeight: '900', fontStyle: 'italic', fontFamily: FONT.display },
});
