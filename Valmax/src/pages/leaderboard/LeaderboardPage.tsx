import { CircleAlert, Trophy } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { ScreenPadding, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { useOpenUserProfile } from '@/hooks/use-open-user-profile';
import type { LeaderboardApiResponse, LeaderboardPeriodApi } from '@/services/api/api.types';
import { Card, ElevatedButton, EmptyState, ScreenHeader, SegmentedControl } from '@/ui-components';

import { LeaderboardRow } from './components/LeaderboardRow';
import { useLeaderboard } from './use-leaderboard';

const PERIODS = [
  { value: 'DAILY', label: 'Daily' },
  { value: 'FESTIVAL', label: 'Festival' },
] as const satisfies readonly { value: LeaderboardPeriodApi; label: string }[];

/** "#4 · 1,250 XP today", or a nudge while I have no XP on this board. */
function myStanding(board: LeaderboardApiResponse): string {
  const xp = `${board.me.xp.toLocaleString()} XP${board.period === 'DAILY' ? ' today' : ''}`;
  if (board.me.rank !== null) return `#${board.me.rank} · ${xp}`;
  return board.period === 'DAILY' ? 'No XP today yet: complete a task to get on the board' : 'Complete tasks to get on the board';
}

/**
 * Leaderboard (Profile → Leaderboard): Daily (XP earned today) or Festival (all XP) at the top, my place,
 * then the top 50. Fetched each time it's shown or a tab is picked.
 */
export function LeaderboardPage() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const openProfile = useOpenUserProfile();
  const [period, setPeriod] = useState<LeaderboardPeriodApi>('DAILY');
  const { state, reload } = useLeaderboard(period);

  const renderBody = () => {
    if (state.status === 'loading') {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent.solid} />
        </View>
      );
    }
    if (state.status === 'error') {
      return (
        <EmptyState
          icon={CircleAlert}
          title="Couldn't load the leaderboard"
          message={state.message}
          action={
            <ElevatedButton variant="secondary" onPress={() => void reload()}>
              Try again
            </ElevatedButton>
          }
        />
      );
    }
    const { board } = state;
    return (
      <FlatList
        data={board.entries}
        keyExtractor={(entry) => entry.user.id}
        renderItem={({ item }) => <LeaderboardRow entry={item} onPress={() => openProfile(item.user)} />}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + Spacing.five }]}
        ListHeaderComponent={
          <Card style={styles.me}>
            <ThemedText type="small" themeColor="tertiary">
              Your place
            </ThemedText>
            <ThemedText type="subtitle">{myStanding(board)}</ThemedText>
          </Card>
        }
        ListEmptyComponent={
          <EmptyState
            icon={Trophy}
            title={board.period === 'DAILY' ? 'No one has XP today yet' : 'No one has XP yet'}
            message="Complete tasks and win battles to be first on the board."
          />
        }
      />
    );
  };

  return (
    <ThemedView style={styles.container}>
      <ScreenHeader eyebrow="Valmax" title="Leaderboard" showBack />
      <View style={styles.tabs}>
        <SegmentedControl options={PERIODS} value={period} onChange={setPeriod} />
      </View>
      {renderBody()}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabs: {
    paddingHorizontal: ScreenPadding,
    paddingBottom: Spacing.three,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    paddingHorizontal: ScreenPadding - Spacing.three,
    gap: Spacing.one,
  },
  me: {
    gap: Spacing.one,
    marginHorizontal: Spacing.three,
    marginBottom: Spacing.three,
  },
});
