import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarScroll } from '@/components/tab-bar/TabBarCollapse';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { useAppSelector } from '@/store';
import { selectCurrentUser } from '@/store/auth/auth.slice';
import { ElevatedButton } from '@/ui-components';

import { HomeTopBar } from './components/HomeTopBar';
import { LineupSection } from './components/LineupSection';
import { MapTeaserCard } from './components/MapTeaserCard';
import { ProgressHero } from './components/ProgressHero';
import { SectionHeader } from './components/SectionHeader';
import { SquadTodayCard } from './components/SquadTodayCard';
import { useHome } from './use-home';
import { useMapDiscovery } from './use-map-discovery';

/**
 * Home, top to bottom: top bar (profile, search, wheel, prizes), progress hero, the line-up,
 * the map teaser, and a compact squad summary (tap it to manage the squad on Profile).
 */
export function HomePage() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { scrollProps, bottomSpace } = useTabBarScroll();
  const user = useAppSelector(selectCurrentUser);
  const home = useHome();
  const discovery = useMapDiscovery();

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        {...scrollProps}
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + Spacing.two, paddingBottom: Spacing.five + bottomSpace },
        ]}>
        <HomeTopBar name={user?.displayName ?? ''} avatarUrl={user?.avatarUrl ?? null} canSpin={home.canSpin} />

        {home.isLoading && !home.progress ? (
          <ActivityIndicator color={colors.accent.solid} style={styles.loader} />
        ) : home.error && !home.progress ? (
          <View style={styles.errorBox}>
            <ThemedText themeColor="secondary" style={styles.center}>
              {home.error}
            </ThemedText>
            <ElevatedButton variant="secondary" onPress={home.reload}>
              Try again
            </ElevatedButton>
          </View>
        ) : (
          <>
            {home.progress && <ProgressHero progress={home.progress} />}
            <LineupSection artists={home.lineup} onToggleSave={home.toggleSave} />
            <MapTeaserCard discovery={discovery} />
            {user && (
              <View style={styles.section}>
                <SectionHeader title="Your squad today" />
                <SquadTodayCard squad={home.squad} myUserId={user.id} />
              </View>
            )}
          </>
        )}
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.three,
    gap: Spacing.four,
  },
  loader: {
    marginVertical: Spacing.six,
  },
  errorBox: {
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.five,
  },
  center: {
    textAlign: 'center',
  },
  section: {
    gap: Spacing.three,
  },
});
