import * as Haptics from 'expo-haptics';
import { Heart } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing, Type } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { LineupArtistApiResponse } from '@/services/api/api.types';

import { useHomeShadow } from './home-shadow';
import { SunsetArt } from './SunsetArt';

/** A set after midnight belongs to the evening before: shift by 6 h so it shows that evening's day. */
const NIGHT_SHIFT_MS = 6 * 60 * 60 * 1000;
const ART_HEIGHT = 168;

function dayLabel(startsAt: string): string {
  const evening = new Date(new Date(startsAt).getTime() - NIGHT_SHIFT_MS);
  return evening.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

function timeLabel(iso: string): string {
  return new Date(iso).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
}

interface LineupCardProps {
  artist: LineupArtistApiResponse;
  width: number;
  variant: number;
  onToggleSave: () => void;
}

/**
 * One performance: artwork with the day and a save (heart) button on top, then stage, artist and
 * time. Artist photos aren't available yet, so each card gets its own drawn sunset scene.
 */
export function LineupCard({ artist, width, variant, onToggleSave }: LineupCardProps) {
  const colors = useColors();
  const shadow = useHomeShadow('card');
  const art = colors.festival;

  return (
    <View style={[styles.shadowWrap, shadow, { width, backgroundColor: colors.surface.top }]}>
      <View style={[styles.card, { backgroundColor: colors.surface.top, borderColor: colors.border.default }]}>
      <View style={[styles.art, { backgroundColor: art.night }]}>
        <SunsetArt art={art} variant={variant} />
        <View style={[styles.day, { backgroundColor: colors.festival.glass }]}>
          <Text style={[Type.label, { color: art.onArt }]}>{dayLabel(artist.startsAt)}</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: artist.saved }}
          accessibilityLabel={artist.saved ? `Remove ${artist.name} from your saved sets` : `Save ${artist.name}'s set`}
          hitSlop={8}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            onToggleSave();
          }}
          style={({ pressed }) => [
            styles.save,
            { backgroundColor: artist.saved ? art.neon : colors.festival.glass },
            pressed && styles.pressed,
          ]}>
          <Heart
            color={art.onArt}
            fill={artist.saved ? art.onArt : 'transparent'}
            size={18}
            strokeWidth={2.2}
          />
        </Pressable>
      </View>

      <View style={styles.info}>
        <Text style={[Type.label, { color: colors.festival.neon }]} numberOfLines={1}>
          {artist.stage}
        </Text>
        <Text style={[styles.name, { color: colors.text.primary }]} numberOfLines={1}>
          {artist.name}
        </Text>
        <Text style={[Type.caption, { color: colors.text.secondary }]} numberOfLines={1}>
          {artist.genre} · {timeLabel(artist.startsAt)}
        </Text>
      </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  shadowWrap: {
    borderRadius: Radius.lg,
  },
  card: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  art: {
    height: ART_HEIGHT,
    overflow: 'hidden',
    padding: Spacing.two + 4,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  day: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.pill,
  },
  save: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.75,
  },
  info: {
    padding: Spacing.three,
    gap: 3,
  },
  name: {
    fontSize: 20,
    lineHeight: 24,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
});
