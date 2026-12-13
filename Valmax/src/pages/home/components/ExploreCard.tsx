import { useRouter } from 'expo-router';
import { ArrowRight, Compass, MapPin } from 'lucide-react-native';
import { Image, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { MAP_IMAGES } from '@/modules/valmax-map';
import { ROUTES } from '@/navigation/routes';
import { GradientFill, PressableScale } from '@/ui-components';

import type { MapDiscovery } from '../use-map-discovery';
import { useHomeShadow } from './home-shadow';

/**
 * The main action of Home: a large card over the real Nibiru night map, with how much of it is
 * discovered and a clear way in. The whole card opens the Map tab.
 */
export function ExploreCard({ discovery }: { discovery: MapDiscovery | null }) {
  const router = useRouter();
  const colors = useColors();
  const shadow = useHomeShadow('hero');
  const percent = discovery ? Math.round(discovery.percent) : null;
  const latest = discovery?.places[0];

  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={`Explore Nibiru${percent !== null ? `, ${percent}% discovered` : ''}`}
      onPress={() => router.push(ROUTES.map)}
      haptic
      outerStyle={[styles.shadowWrap, shadow, { backgroundColor: colors.festival.night }]}
      style={[styles.card, { backgroundColor: colors.festival.night, borderColor: colors.border.strong }]}>
      <Image source={MAP_IMAGES.night} style={styles.map} resizeMode="cover" accessibilityIgnoresInvertColors />
      <GradientFill from={colors.festival.night} to={colors.festival.night} direction="vertical" fromOpacity={0} toOpacity={0.95} style={styles.fade} />

      <View style={styles.top}>
        <View style={[styles.pill, { backgroundColor: colors.festival.glass, borderColor: colors.border.strong }]}>
          <Compass color={colors.festival.cyan} size={14} />
          <Text style={[Type.label, { color: colors.festival.onArt }]}>Nibiru map</Text>
        </View>
        {latest ? (
          <View style={[styles.pill, { backgroundColor: colors.festival.glass, borderColor: colors.border.strong }]}>
            <MapPin color={colors.festival.neon} size={14} />
            <Text style={[Type.caption, styles.latest, { color: colors.festival.onArt }]} numberOfLines={1}>
              {latest}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.bottom}>
        {percent !== null ? (
          <Text style={[Type.label, { color: colors.festival.onArt }]}>{percent}% discovered</Text>
        ) : (
          <Text style={[Type.label, { color: colors.festival.onArt }]}>Fog of war is waiting</Text>
        )}
        <Text style={[styles.title, { color: colors.festival.onArt }]}>Explore Nibiru</Text>
        <View style={styles.row}>
          <View style={[styles.track, { backgroundColor: colors.festival.veil }]}>
            <View style={[styles.fill, { width: `${percent ?? 0}%`, backgroundColor: colors.festival.cyan }]} />
          </View>
          <View style={[styles.go, { backgroundColor: colors.festival.onArt }]}>
            <ArrowRight color={colors.festival.night} size={20} strokeWidth={2.5} />
          </View>
        </View>
      </View>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  shadowWrap: {
    borderRadius: Radius.xl,
  },
  card: {
    height: 260,
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    justifyContent: 'space-between',
    padding: Spacing.four - 4,
  },
  // Zoomed onto the festival grounds (the image's centre-right), not the car parks at its edges.
  map: {
    position: 'absolute',
    width: '190%',
    height: '190%',
    left: '-62%',
    top: '-48%',
  },
  fade: {
    top: '30%',
  },
  top: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 30,
    paddingHorizontal: 12,
    borderRadius: Radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    maxWidth: '60%',
  },
  latest: {
    fontWeight: '600',
    flexShrink: 1,
  },
  bottom: {
    gap: Spacing.one,
  },
  title: {
    fontSize: 34,
    lineHeight: 38,
    fontWeight: '800',
    letterSpacing: -1,
    textTransform: 'uppercase',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    marginTop: Spacing.two,
  },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 3,
  },
  go: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
