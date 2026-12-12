import { Coins, Star } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { PlayerProgressApiResponse, WristbandApi } from '@/services/api/api.types';

const WRISTBANDS: Record<WristbandApi, string> = {
  ROOKIE: 'Rookie',
  MAINSTAGE: 'Mainstage',
  LEGEND: 'Legend',
};

/** The player's status: festival day and wristband, XP, coins, progress to the next level, hype stars. */
export function ProgressHero({ progress }: { progress: PlayerProgressApiResponse }) {
  const colors = useColors();
  const art = colors.festival;
  const span = progress.nextLevelXp - progress.levelStartXp;
  const fraction = span > 0 ? (progress.xp - progress.levelStartXp) / span : 0;
  const toNext = progress.nextLevelXp - progress.xp;
  const wristband = `${WRISTBANDS[progress.wristband]} wristband`;

  return (
    <View style={[styles.card, { backgroundColor: art.night }]}>
      <PlanetGlow glow={art.glow} neon={art.neon} />

      <Text style={[styles.kicker, { color: art.onArtMuted }]}>
        {progress.festivalDay ? `Day ${progress.festivalDay} · ${wristband}` : wristband}
      </Text>
      <View style={styles.xpRow} accessibilityLabel={`${progress.xp} XP`}>
        <Text style={[styles.xp, { color: art.onArt }]}>{progress.xp.toLocaleString()}</Text>
        <Text style={[styles.xpUnit, { color: art.onArt }]}>XP</Text>
      </View>
      <View style={styles.coins}>
        <Coins color={colors.caution.solid} size={16} />
        <Text style={[styles.coinsText, { color: colors.caution.solid }]}>{progress.coins.toLocaleString()} coins</Text>
      </View>

      <View
        style={styles.track}
        accessibilityRole="progressbar"
        accessibilityValue={{ min: progress.levelStartXp, max: progress.nextLevelXp, now: progress.xp }}>
        <View style={[StyleSheet.absoluteFill, styles.trackBg, { backgroundColor: art.onArtMuted }]} />
        <View style={[styles.fill, { width: `${Math.round(fraction * 100)}%`, backgroundColor: art.onArt }]} />
      </View>
      <Text style={[styles.levelText, { color: art.onArtMuted }]}>
        Level {progress.level} · {toNext.toLocaleString()} XP to level {progress.level + 1}
      </Text>

      <View style={[styles.hype, { backgroundColor: art.night }]} accessibilityLabel={`Hype ${progress.hypeLevel} of ${progress.maxHype}`}>
        <Text style={[styles.hypeText, { color: art.onArt }]}>Hype</Text>
        {Array.from({ length: progress.maxHype }, (_, i) => {
          const on = i < progress.hypeLevel;
          return <Star key={i} size={16} color={on ? art.neon : art.onArtMuted} fill={on ? art.neon : 'transparent'} />;
        })}
      </View>
    </View>
  );
}

/** Purple planet glow with a thin ring, drawn behind the numbers. */
function PlanetGlow({ glow, neon }: { glow: string; neon: string }) {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden>
      <Defs>
        <RadialGradient id="planet" cx="50%" cy="45%" r="55%">
          <Stop offset="0" stopColor={glow} stopOpacity={0.85} />
          <Stop offset="0.55" stopColor={glow} stopOpacity={0.35} />
          <Stop offset="1" stopColor={glow} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="400" height="300" fill="url(#planet)" />
      <Ellipse cx="200" cy="150" rx="230" ry="46" stroke={neon} strokeOpacity={0.45} strokeWidth={1.5} fill="none" transform="rotate(-12 200 150)" />
      <Ellipse cx="200" cy="150" rx="260" ry="60" stroke={neon} strokeOpacity={0.2} strokeWidth={1} fill="none" transform="rotate(-12 200 150)" />
    </Svg>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 28,
    overflow: 'hidden',
    alignItems: 'center',
    paddingVertical: Spacing.five,
    paddingHorizontal: Spacing.four,
    gap: Spacing.two,
  },
  kicker: {
    fontSize: 14,
    fontWeight: '600',
  },
  xpRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: Spacing.one,
  },
  xp: {
    fontSize: 56,
    lineHeight: 60,
    fontWeight: '800',
    letterSpacing: -1.5,
  },
  xpUnit: {
    fontSize: 20,
    fontWeight: '800',
  },
  coins: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  coinsText: {
    fontSize: 15,
    fontWeight: '700',
  },
  track: {
    alignSelf: 'stretch',
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: Spacing.two,
  },
  trackBg: {
    opacity: 0.3,
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  levelText: {
    fontSize: 13,
    fontWeight: '600',
  },
  hype: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 22,
    marginTop: Spacing.two,
  },
  hypeText: {
    fontSize: 14,
    fontWeight: '800',
    marginRight: Spacing.one,
  },
});
