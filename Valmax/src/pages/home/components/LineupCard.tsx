import { Check } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { LineupArtistApiResponse } from '@/services/api/api.types';

import { SunsetArt } from './SunsetArt';

/** A set after midnight belongs to the evening before: shift by 6 h so it shows that evening's date. */
const NIGHT_SHIFT_MS = 6 * 60 * 60 * 1000;

function dayLabel(startsAt: string): string {
  const evening = new Date(new Date(startsAt).getTime() - NIGHT_SHIFT_MS);
  const weekday = evening.toLocaleDateString(undefined, { weekday: 'long' });
  const date = evening.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return `${weekday} · ${date}`.toUpperCase();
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

/** One set: drawn sunset, date pill, stage, artist name, genre and time, with a Save set toggle. */
export function LineupCard({ artist, width, variant, onToggleSave }: LineupCardProps) {
  const colors = useColors();
  const art = colors.festival;

  return (
    <View style={[styles.card, { width, backgroundColor: art.night, borderColor: art.glow }]}>
      <SunsetArt art={art} variant={variant} />
      <View style={[styles.datePill, { backgroundColor: art.night, borderColor: art.onArtMuted }]}>
        <Text style={[styles.dateText, { color: art.onArt }]}>{dayLabel(artist.startsAt)}</Text>
      </View>

      <View style={styles.footer}>
        <View style={styles.info}>
          <Text style={[styles.stage, { color: art.neon }]}>{artist.stage}</Text>
          <Text style={[styles.name, { color: art.onArt }]} numberOfLines={1} adjustsFontSizeToFit>
            {artist.name.toUpperCase()}
          </Text>
          <Text style={[styles.genre, { color: art.onArtMuted }]}>
            {artist.genre} · {timeLabel(artist.startsAt)}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: artist.saved }}
          accessibilityLabel={artist.saved ? `Remove ${artist.name} from saved sets` : `Save ${artist.name}'s set`}
          onPress={onToggleSave}
          style={({ pressed }) => [
            styles.save,
            artist.saved
              ? { backgroundColor: art.neon, borderColor: art.neon }
              : { backgroundColor: art.night, borderColor: art.onArtMuted },
            pressed && styles.pressed,
          ]}>
          {artist.saved && <Check color={art.night} size={16} strokeWidth={3} />}
          <Text style={[styles.saveText, { color: artist.saved ? art.night : art.onArt }]}>
            {artist.saved ? 'Saved' : 'Save set'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    height: 300,
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'space-between',
    padding: Spacing.three,
  },
  datePill: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 20,
    borderWidth: 1,
  },
  dateText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  stage: {
    fontSize: 14,
    fontWeight: '800',
  },
  name: {
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -0.5,
  },
  genre: {
    fontSize: 14,
    fontWeight: '600',
  },
  save: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    borderRadius: 14,
    borderWidth: 1,
  },
  saveText: {
    fontSize: 14,
    fontWeight: '800',
  },
  pressed: {
    opacity: 0.7,
  },
});
