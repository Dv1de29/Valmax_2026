import { Music2 } from 'lucide-react-native';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ScreenPadding, Spacing } from '@/constants/theme';
import type { LineupArtistApiResponse } from '@/services/api/api.types';
import { EmptyState, SectionHeader } from '@/ui-components';

import { LineupCard } from './LineupCard';

const CARD_WIDTH = 232;
const CARD_GAP = Spacing.three - 4;

interface LineupSectionProps {
  artists: LineupArtistApiResponse[];
  onToggleSave: (artist: LineupArtistApiResponse) => void;
  /** "My saved" next to the title: opens my saved sets. */
  onOpenSaved: () => void;
}

/** "Festival lineup": performances as cards you swipe through sideways, edge to edge, and "My saved". */
export function LineupSection({ artists, onToggleSave, onOpenSaved }: LineupSectionProps) {
  const saved = artists.filter((artist) => artist.saved).length;

  return (
    <View style={styles.section}>
      <SectionHeader
        eyebrow={saved > 0 ? `After dark · ${saved} saved` : 'After dark'}
        title="Festival lineup"
        action={{ label: 'My saved', onPress: onOpenSaved }}
      />
      {artists.length === 0 ? (
        <EmptyState icon={Music2} title="Lineup coming soon" message="The artists will be announced here." />
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={CARD_WIDTH + CARD_GAP}
          decelerationRate="fast"
          style={styles.scroller}
          contentContainerStyle={styles.row}>
          {artists.map((artist, index) => (
            <LineupCard
              key={artist.id}
              artist={artist}
              width={CARD_WIDTH}
              variant={index}
              onToggleSave={() => onToggleSave(artist)}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: Spacing.three,
  },
  scroller: {
    marginHorizontal: -ScreenPadding,
    marginVertical: -Spacing.three,
  },
  row: {
    gap: CARD_GAP,
    paddingHorizontal: ScreenPadding,
    paddingVertical: Spacing.three,
  },
});
