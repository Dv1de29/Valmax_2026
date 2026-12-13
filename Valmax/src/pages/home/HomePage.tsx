import { RefreshCw } from "lucide-react-native";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTabBarScroll } from "@/components/tab-bar/TabBarCollapse";
import { ThemedView } from "@/components/ThemedView";
import { ScreenPadding, Spacing } from "@/constants/theme";
import { useColors } from "@/hooks/use-colors";
import { useRouter } from "expo-router";
import { ROUTES } from "@/navigation/routes";
import { useAppSelector } from "@/store";
import { selectCurrentUser } from "@/store/auth/auth.slice";
import { ElevatedButton, EmptyState, SectionHeader } from "@/ui-components";
import { activeTier } from "@/utils/squad-multiplier";

import { DynamicProfileCard } from "./components/DynamicProfileCard";
import { ExploreCard } from "./components/ExploreCard";
import { HomeBackdrop } from "./components/HomeBackdrop";
import { HomeHeader } from "./components/HomeHeader";
import { LineupSection } from "./components/LineupSection";
import { ProgressHero } from "./components/ProgressHero";
import { RewardsRow } from "./components/RewardsRow";
import { SquadTodayCard } from "./components/SquadTodayCard";
import { useHome } from "./use-home";
import { useMapDiscovery } from "./use-map-discovery";

/**
 * Sections fade up one after another on first load: a short, calm stagger. Native only: on web,
 * Reanimated's entering animations can stop half-way, leaving sections faded out.
 */
const enter = (index: number) =>
  Platform.OS === "web"
    ? undefined
    : FadeInDown.duration(420).delay(70 * index);

/**
 * Home, the entrance to the Nibiru universe. Top to bottom, by importance: who you are and how far
 * you've come (header + progress hero), the main action (explore the map), tonight's lineup, your
 * squad, and today's rewards.
 */
export function HomePage() {
  const colors = useColors();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { scrollProps, bottomSpace } = useTabBarScroll();
  const user = useAppSelector(selectCurrentUser);
  const home = useHome();
  const discovery = useMapDiscovery();

  const multiplier = home.squad
    ? (activeTier(home.squad.multiplierTiers, home.squad.members.length)
        ?.multiplier ?? null)
    : null;

  return (
    <ThemedView style={styles.container}>
      <ScrollView
        {...scrollProps}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: insets.top + Spacing.three,
            paddingBottom: Spacing.five + bottomSpace,
          },
        ]}
      >
        <HomeBackdrop />
        <HomeHeader
          name={user?.displayName ?? ""}
          avatarUrl={user?.avatarUrl ?? null}
          coins={home.progress?.coins ?? null}
        />

        {home.isLoading && !home.progress ? (
          <ActivityIndicator
            color={colors.accent.solid}
            style={styles.loader}
          />
        ) : home.error && !home.progress ? (
          <EmptyState
            icon={RefreshCw}
            title="Couldn't reach Nibiru"
            message={home.error}
            action={
              <ElevatedButton variant="secondary" onPress={home.reload}>
                Try again
              </ElevatedButton>
            }
          />
        ) : (
          <>
            {home.progress ? (
              <Animated.View entering={enter(0)}>
                <ProgressHero
                  progress={home.progress}
                  multiplier={multiplier}
                />
              </Animated.View>
            ) : null}

            {home.progress ? (
              <Animated.View entering={enter(1)}>
                <DynamicProfileCard
                  progress={home.progress}
                  displayName={user?.displayName ?? ""}
                  discoveryPercent={discovery ? discovery.percent : null}
                  squadSize={home.squad?.members.length ?? 0}
                  savedSets={home.lineup.filter((artist) => artist.saved).length}
                  activePrizes={home.activePrizes}
                />
              </Animated.View>
            ) : null}

            <Animated.View entering={enter(2)}>
              <ExploreCard discovery={discovery} />
            </Animated.View>

            <Animated.View entering={enter(3)}>
              <LineupSection
                artists={home.lineup}
                onToggleSave={home.toggleSave}
                onOpenSaved={() => router.push(ROUTES.myLineup)}
              />
            </Animated.View>

            {user ? (
              <Animated.View entering={enter(4)} style={styles.section}>
                <SectionHeader
                  eyebrow="Together"
                  title="Your squad"
                  action={{
                    label: home.squad ? "Manage" : "Set up",
                    onPress: () => router.push(ROUTES.profile),
                  }}
                />
                <SquadTodayCard squad={home.squad} myUserId={user.id} />
              </Animated.View>
            ) : null}

            <Animated.View entering={enter(5)} style={styles.section}>
              <SectionHeader eyebrow="Daily" title="Rewards" />
              <RewardsRow
                canSpin={home.canSpin}
                nextSpinAt={home.nextSpinAt}
                activePrizes={home.activePrizes}
              />
            </Animated.View>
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
    paddingHorizontal: ScreenPadding,
    gap: Spacing.five - 4,
  },
  loader: {
    marginVertical: Spacing.six,
  },
  section: {
    gap: Spacing.three,
  },
});
