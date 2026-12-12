import { useRouter } from 'expo-router';
import { ArrowRight, MapPin, Zap } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Polygon } from 'react-native-svg';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import type { SemanticColors } from '@/theme/colors';

import type { MapDiscovery } from '../use-map-discovery';

/** Hexagons of the mini map, in a 280×200 box. */
const HEXES = [
  [40, 40], [100, 40], [160, 40], [220, 40],
  [70, 92], [130, 92], [190, 92], [250, 92],
  [40, 144], [100, 144], [160, 144], [220, 144],
].map(([x, y]) => hexPoints(x, y, 30));

function hexPoints(cx: number, cy: number, r: number): string {
  return Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
  }).join(' ');
}

/** Teaser for the Map tab: a mini map, the latest unlocked places, how much is uncovered, and the way in. */
export function MapTeaserCard({ discovery }: { discovery: MapDiscovery | null }) {
  const router = useRouter();
  const colors = useColors();
  const art = colors.festival;
  const [latest, previous] = discovery?.places ?? [];
  const zone = latest ? `${latest} zone` : 'Festival map';

  return (
    <View style={[styles.card, { backgroundColor: art.night, borderColor: art.glow }]}>
      <View style={styles.mapArea}>
        <MiniMap art={art} />
        <View style={[styles.zonePill, { backgroundColor: art.night, borderColor: art.cyan }]}>
          <MapPin color={art.cyan} size={14} />
          <Text style={[styles.zoneText, { color: art.onArt }]} numberOfLines={1}>
            {zone.toUpperCase()}
          </Text>
        </View>
        {previous && <PinChip art={art} label={previous} icon="pin" style={styles.pinA} />}
        <PinChip art={art} label="You" icon="bolt" style={styles.pinB} />
      </View>

      <View style={styles.side}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Explore the map"
          onPress={() => router.push(ROUTES.map)}
          style={({ pressed }) => [styles.explore, { backgroundColor: art.neon }, pressed && styles.pressed]}>
          <Text style={[styles.exploreText, { color: art.night }]}>Explore Map</Text>
          <ArrowRight color={art.night} size={18} strokeWidth={2.5} />
        </Pressable>
        {discovery && (
          <Text style={[styles.unlocked, { color: art.onArtMuted }]}>
            {Math.round(discovery.percent)}% Map Unlocked
          </Text>
        )}
      </View>
    </View>
  );
}

function MiniMap({ art }: { art: SemanticColors['festival'] }) {
  return (
    <Svg style={StyleSheet.absoluteFill} viewBox="0 0 280 200" preserveAspectRatio="xMidYMid slice" aria-hidden>
      {HEXES.map((points) => (
        <Polygon key={points} points={points} fill={art.glow} fillOpacity={0.12} stroke={art.glow} strokeOpacity={0.35} strokeWidth={1} />
      ))}
      <Path d="M0 170 L70 120 L130 110 L170 70 L280 40" stroke={art.cyan} strokeWidth={3} fill="none" strokeLinejoin="round" />
      <Path d="M130 110 L160 200" stroke={art.cyan} strokeWidth={2} strokeOpacity={0.6} fill="none" />
      <Circle cx="130" cy="110" r="10" fill={art.cyan} fillOpacity={0.3} />
      <Circle cx="130" cy="110" r="5" fill={art.cyan} />
    </Svg>
  );
}

function PinChip({
  art,
  label,
  icon,
  style,
}: {
  art: SemanticColors['festival'];
  label: string;
  icon: 'pin' | 'bolt';
  style: object;
}) {
  const Icon = icon === 'pin' ? MapPin : Zap;
  const color = icon === 'pin' ? art.neon : art.cyan;
  return (
    <View style={[styles.pinChip, style]}>
      <View style={[styles.pinIcon, { backgroundColor: art.night, borderColor: color }]}>
        <Icon color={color} size={14} />
      </View>
      <Text style={[styles.pinLabel, { color, backgroundColor: art.night }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    minHeight: 190,
  },
  mapArea: {
    flex: 1.2,
    padding: Spacing.three,
  },
  zonePill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: 14,
    borderWidth: 1,
    maxWidth: '100%',
  },
  zoneText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    flexShrink: 1,
  },
  pinChip: {
    position: 'absolute',
    alignItems: 'center',
    gap: 2,
  },
  pinA: {
    top: 62,
    right: 12,
  },
  pinB: {
    bottom: 22,
    left: 26,
  },
  pinIcon: {
    width: 28,
    height: 28,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinLabel: {
    fontSize: 11,
    fontWeight: '800',
    paddingHorizontal: 4,
    borderRadius: 4,
    overflow: 'hidden',
    maxWidth: 90,
  },
  side: {
    flex: 1,
    justifyContent: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
  },
  explore: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    minHeight: 48,
    borderRadius: 14,
    paddingHorizontal: Spacing.three,
  },
  exploreText: {
    fontSize: 15,
    fontWeight: '800',
  },
  unlocked: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
});
