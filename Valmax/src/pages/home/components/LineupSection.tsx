import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import type { LineupArtistApiResponse } from '@/services/api/api.types';

import { LineupCard } from './LineupCard';
import { SectionHeader, SectionPill } from './SectionHeader';

const CARD_GAP = Spacing.three;

interface LineupSectionProps {
  artists: LineupArtistApiResponse[];
  onToggleSave: (artist: LineupArtistApiResponse) => void;
}

/** "After dark · Festival lineup": the sets as cards you swipe through sideways. */
export function LineupSection({ artists, onToggleSave }: LineupSectionProps) {
  const { width } = useWindowDimensions();
  // Show most of one card and a peek of the next, so it reads as swipeable.
  const cardWidth = Math.min(width - Spacing.three * 2 - 40, 360);

  return (
    <View style={styles.section}>
      <SectionHeader
        kicker="AFTER DARK"
        title="Festival lineup"
        right={<SectionPill label={`${artists.length} ${artists.length === 1 ? 'artist' : 'artists'}`} />}
      />
      {artists.length === 0 ? (
        <ThemedText type="small" themeColor="tertiary">
          The line-up will be announced soon.
        </ThemedText>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToInterval={cardWidth + CARD_GAP}
          decelerationRate="fast"
          style={styles.scroller}
          contentContainerStyle={styles.row}>
          {artists.map((artist, index) => (
            <LineupCard
              key={artist.id}
              artist={artist}
              width={cardWidth}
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
    marginHorizontal: -Spacing.three,
  },
  row: {
    gap: CARD_GAP,
    paddingHorizontal: Spacing.three,
  },
});
