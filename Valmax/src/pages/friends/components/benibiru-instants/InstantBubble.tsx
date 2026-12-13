import { useId } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

import { Radius, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { FriendInstant } from '@/store/benibiru/benibiru.types';
import { Avatar, PressableScale } from '@/ui-components';

type InstantBubbleProps = {
  instant: FriendInstant;
  viewed: boolean;
  onPress: () => void;
};

const RING = 74;
const AVATAR = 60;
const STROKE = 3;

export function InstantBubble({ instant, viewed, onPress }: InstantBubbleProps) {
  const colors = useColors();
  const gradientId = `instantRing${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const name = instant.author.displayName.split(' ')[0];

  return (
    <PressableScale
      haptic
      onPress={onPress}
      style={styles.bubble}
      accessibilityRole="button"
      accessibilityLabel={viewed ? `Instantul lui ${name}, deschis` : `Instant nou de la ${name}`}>
      <View style={[styles.ring, !viewed && { shadowColor: colors.festival.neon, ...styles.glow }]}>
        <Svg width={RING} height={RING} style={styles.ringSvg}>
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor={colors.festival.cyan} />
              <Stop offset="1" stopColor={colors.festival.neon} />
            </LinearGradient>
          </Defs>
          <Circle
            cx={RING / 2}
            cy={RING / 2}
            r={RING / 2 - STROKE}
            stroke={viewed ? colors.border.strong : `url(#${gradientId})`}
            strokeWidth={STROKE}
            fill="none"
          />
        </Svg>
        <View style={viewed && styles.muted}>
          <Avatar name={instant.author.displayName} imageUrl={instant.author.avatarUrl} size={AVATAR} />
        </View>
      </View>
      <Text style={[Type.caption, styles.name, { color: viewed ? colors.text.secondary : colors.text.primary }]} numberOfLines={1}>
        {name}
      </Text>
      <View style={[styles.badge, { backgroundColor: viewed ? colors.surface.selected : colors.festival.night }]}>
        <Text style={[styles.badgeText, { color: viewed ? colors.text.tertiary : colors.festival.cyan }]}>{viewed ? 'Deschis' : 'Instant nou · 1x'}</Text>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  bubble: {
    width: 92,
    alignItems: 'center',
    gap: 6,
  },
  ring: {
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    shadowOpacity: 0.55,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
  },
  ringSvg: {
    position: 'absolute',
    left: 0,
    top: 0,
  },
  muted: {
    opacity: 0.45,
  },
  name: {
    fontWeight: '700',
  },
  badge: {
    paddingHorizontal: 8,
    height: 20,
    borderRadius: Radius.pill,
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
