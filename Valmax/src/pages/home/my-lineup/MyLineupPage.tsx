import { Heart } from 'lucide-react-native';
import { ActivityIndicator, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { MaxContentWidth, ScreenPadding, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ElevatedButton, EmptyState, ScreenHeader } from '@/ui-components';

import { LineupCard } from '../components/LineupCard';
import { useMyLineup } from './use-my-lineup';

/**
 * My saved sets (Home → Festival lineup → My saved), with the same cards as Home, one under another.
 * Tapping a card's heart removes it from the list.
 */
export function MyLineupPage() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cardWidth = Math.min(width, MaxContentWidth) - 2 * ScreenPadding;
  const { sets, error, reload, unsave } = useMyLineup();

  const renderBody = () => {
    if (error && !sets) {
      return (
        <View style={styles.center}>
          <ThemedText themeColor="secondary" style={styles.centerText}>
            {error}
          </ThemedText>
          <ElevatedButton variant="secondary" onPress={() => void reload()}>
            Try again
          </ElevatedButton>
        </View>
      );
    }
    if (!sets) {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent.solid} />
        </View>
      );
    }
    return (
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}>
        {sets.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="No saved sets yet"
            message="Tap the heart on a set in the festival lineup on Home to save it here."
          />
        ) : (
          sets.map((set) => (
            <LineupCard
              key={set.artist.id}
              artist={set.artist}
              width={cardWidth}
              variant={set.variant}
              onToggleSave={() => void unsave(set)}
            />
          ))
        )}
        <ThemedText themeColor="secondary" style={styles.centerText}>
          You can always add more of your favorite artists
        </ThemedText>
      </ScrollView>
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader title="My lineup" showBack />
      {renderBody()}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: ScreenPadding,
  },
  content: {
    alignItems: 'center',
    gap: Spacing.four,
    paddingHorizontal: ScreenPadding,
    paddingTop: Spacing.two,
  },
  centerText: {
    textAlign: 'center',
  },
});
