import { useIsFocused } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useTabBarScroll } from '@/components/tab-bar/TabBarCollapse';
import { MaxContentWidth, ScreenPadding, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { QuestApiResponse, QuestBoardApiResponse } from '@/services/api/api.types';

import { BattleQuestCard } from './components/BattleQuestCard';
import { CompletedQuests } from './components/CompletedQuests';
import { DailyStrip } from './components/DailyStrip';
import { FeaturedQuest } from './components/FeaturedQuest';
import { LimitedQuestCard } from './components/LimitedQuestCard';
import { QuestButton } from './components/QuestButton';
import { QuestCard } from './components/QuestCard';
import { QuestCelebration } from './components/QuestCelebration';
import { QuestFilterBar } from './components/QuestFilterBar';
import { QuestHud } from './components/QuestHud';
import { QuestSectionTitle } from './components/QuestSectionTitle';
import { SecretQuestCard } from './components/SecretQuestCard';
import {
  isLimited,
  isUndiscovered,
  matchesQuestFilter,
  type QuestFilter,
  type QuestSort,
  sortQuests,
} from './quest-meta';
import { useQuestBoard } from './use-quest-board';

// Entering animations stall half-way on web; stagger the sections on native only.
const enter = (index: number) => (Platform.OS === 'web' ? undefined : FadeInDown.duration(420).delay(70 * index));

/** The board split into its sections; each quest appears in exactly one (completed ones on the shelf). */
function sections(board: QuestBoardApiResponse) {
  const isBattle = (quest: QuestApiResponse) => quest.type === 'Pop Battle';
  const featured = board.quests.find((quest) => quest.featured && !isBattle(quest) && !isUndiscovered(quest)) ?? null;
  const rest = board.quests.filter((quest) => quest !== featured);
  const limited = rest.filter((quest) => !isBattle(quest) && isLimited(quest) && quest.status !== 'LOCKED' && !isUndiscovered(quest));
  const secrets = rest.filter(isUndiscovered);
  const battles = rest.filter(isBattle);
  const completed = rest.filter((quest) => !isBattle(quest) && quest.status === 'COMPLETED');
  const placed = new Set([...limited, ...secrets, ...battles, ...completed]);
  const open = rest.filter((quest) => !placed.has(quest));
  return { featured, limited, secrets, battles, completed, open };
}

/**
 * Quests: an always-dark, game-like quest log. Top to bottom: my standing (HUD), the featured quest,
 * limited-time quests with live countdowns, what resets daily, the full list (filter + sort, expandable
 * cards), a discovery area (secret quests, 1v1 battles) and the completed shelf.
 */
export function QuestsPage() {
  const colors = useColors();
  const q = colors.quest;
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { scrollProps, bottomSpace } = useTabBarScroll();
  const { board, wheel, isLoading, error, celebration, dismissCelebration, reload } = useQuestBoard();
  const [filter, setFilter] = useState<QuestFilter>('all');
  const [sort, setSort] = useState<QuestSort>('recommended');

  const renderBoard = (current: QuestBoardApiResponse) => {
    const { featured, limited, secrets, battles, completed, open } = sections(current);
    const list = sortQuests(open.filter((quest) => matchesQuestFilter(quest, filter)), sort);
    const discover = [...secrets, ...battles];

    return (
      <>
        <QuestHud board={current} topInset={insets.top} />

        <View style={styles.body}>
          {featured ? (
            <Animated.View entering={enter(1)}>
              <FeaturedQuest quest={featured} />
            </Animated.View>
          ) : null}

          {limited.length > 0 ? (
            <Animated.View entering={enter(2)} style={styles.section}>
              <QuestSectionTitle eyebrow="Limited time" title="Before they're gone" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.bleed} contentContainerStyle={styles.rail}>
                {limited.map((quest) => (
                  <LimitedQuestCard key={quest.taskId} quest={quest} />
                ))}
              </ScrollView>
            </Animated.View>
          ) : null}

          <Animated.View entering={enter(3)} style={styles.section}>
            <QuestSectionTitle eyebrow="Daily" title="Resets at midnight" />
            <DailyStrip wheel={wheel} battles={current.battles} />
          </Animated.View>

          <Animated.View entering={enter(4)} style={styles.section}>
            <QuestSectionTitle
              eyebrow="Quest board"
              title="All quests"
              right={<Text style={[styles.count, { color: q.textFaint }]}>{list.length}</Text>}
            />
            <QuestFilterBar filter={filter} onFilter={setFilter} sort={sort} onSort={setSort} />
            {list.length > 0 ? (
              <View style={styles.list}>
                {list.map((quest) => (
                  <QuestCard key={quest.taskId} quest={quest} />
                ))}
              </View>
            ) : (
              <Text style={[styles.empty, { color: q.textMuted }]}>
                {open.length === 0
                  ? "You've done every open quest. New ones drop during the festival."
                  : 'No quests in this category right now.'}
              </Text>
            )}
          </Animated.View>

          {discover.length > 0 ? (
            <Animated.View entering={enter(5)} style={styles.section}>
              <QuestSectionTitle eyebrow="Discover" title="Secrets & challenges" />
              {pairs(discover).map(([left, right]) => (
                <View key={left.taskId} style={styles.gridRow}>
                  <DiscoverTile quest={left} />
                  {right ? <DiscoverTile quest={right} /> : <View style={styles.gridSpacer} />}
                </View>
              ))}
            </Animated.View>
          ) : null}

          {completed.length > 0 ? (
            <Animated.View entering={enter(6)} style={styles.section}>
              <QuestSectionTitle eyebrow="Trophy shelf" title="Completed" />
              <CompletedQuests quests={completed} />
            </Animated.View>
          ) : null}
        </View>
      </>
    );
  };

  const renderState = () => {
    if (board) return renderBoard(board);
    if (isLoading) {
      return (
        <View style={[styles.center, { paddingTop: insets.top + Spacing.six }]}>
          <ActivityIndicator color={q.pink} />
        </View>
      );
    }
    return (
      <View style={[styles.center, { paddingTop: insets.top + Spacing.six }]}>
        <Text style={[styles.empty, { color: q.textMuted }]}>{error}</Text>
        <QuestButton label="Try again" variant="outline" onPress={() => void reload()} />
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: q.night }]}>
      {isFocused ? <StatusBar style="light" /> : null}
      <ScrollView
        {...scrollProps}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: Spacing.five + bottomSpace }}>
        <View style={styles.column}>{renderState()}</View>
      </ScrollView>
      {celebration ? <QuestCelebration quest={celebration} topInset={insets.top} onDone={dismissCelebration} /> : null}
    </View>
  );
}

function DiscoverTile({ quest }: { quest: QuestApiResponse }) {
  return quest.type === 'Pop Battle' ? <BattleQuestCard quest={quest} /> : <SecretQuestCard quest={quest} />;
}

/** [a, b, c] → [[a, b], [c, undefined]], for a 2-column grid. */
function pairs<T>(list: T[]): [T, T | undefined][] {
  const rows: [T, T | undefined][] = [];
  for (let i = 0; i < list.length; i += 2) rows.push([list[i], list[i + 1]]);
  return rows;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  /** Keeps the board phone-shaped on wide screens (web, tablets). */
  column: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  body: {
    paddingHorizontal: ScreenPadding,
    paddingTop: Spacing.three,
    gap: Spacing.five,
  },
  section: {
    gap: Spacing.three,
  },
  bleed: {
    marginHorizontal: -ScreenPadding,
  },
  rail: {
    gap: Spacing.three,
    paddingHorizontal: ScreenPadding,
  },
  list: {
    gap: Spacing.two + 2,
  },
  count: {
    fontSize: 15,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  gridRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  gridSpacer: {
    flex: 1,
  },
  empty: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    paddingVertical: Spacing.three,
  },
  center: {
    alignItems: 'center',
    gap: Spacing.three,
    paddingHorizontal: ScreenPadding,
  },
});
