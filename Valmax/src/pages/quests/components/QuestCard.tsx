import { useRouter } from 'expo-router';
import { ChevronDown, Clock, MapPin, Users } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  LinearTransition,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import type { QuestApiResponse } from '@/services/api/api.types';

import { DIFFICULTY, formatMinutes, KIND, lockedLabel, primaryAction } from '../quest-meta';
import { useHover } from '../use-hover';
import { DifficultyPips } from './DifficultyPips';
import { QuestButton } from './QuestButton';
import { StatusPill } from './StatusPill';
import { XpReward } from './XpReward';

const ICON_TILE = 38;
// Layout and entering animations stall half-way on web; animate on native only.
const layoutAnimation = Platform.OS === 'web' ? undefined : LinearTransition.duration(220);
const detailsEntering = Platform.OS === 'web' ? undefined : FadeIn.duration(220);

interface QuestCardProps {
  quest: QuestApiResponse;
  /** Wraps the action's navigation, e.g. to close the map's sheet first and navigate once it's gone. */
  onAction?: (navigate: () => void) => void;
  /** "Show on map" under the action, for quests with a place (default). Off on the map's own sheet. */
  showOnMap?: boolean;
}

/**
 * A quest as a compact white card: category and title next to a small icon, the reward on the right, a short
 * description, then its status, difficulty and time. An activity in progress shows its two steps (started →
 * confirmed by staff) as a thin bar. Tap to expand into where it is, who runs it, the action and, for a quest
 * with a place, "Show on map" (the Map tab, focused on its pin).
 */
export function QuestCard({ quest, onAction, showOnMap = true }: QuestCardProps) {
  const router = useRouter();
  const colors = useColors();
  const q = colors.quest;
  const reduceMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const { isHovered, hoverProps } = useHover();
  const turn = useSharedValue(0);
  const action = primaryAction(quest);
  const kind = KIND[quest.type];
  const Icon = kind.icon;
  const isLocked = quest.status === 'LOCKED';
  const isActive = quest.status === 'IN_PROGRESS';
  const isDone = quest.status === 'COMPLETED';
  const difficulty = quest.difficulty ? DIFFICULTY[quest.difficulty] : null;
  const minutes = formatMinutes(quest.estimatedMinutes);
  const pinId = showOnMap ? quest.pinId : null;

  useEffect(() => {
    turn.set(reduceMotion ? (isOpen ? 1 : 0) : withTiming(isOpen ? 1 : 0, { duration: 220 }));
  }, [isOpen, reduceMotion, turn]);
  const chevron = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get() * 180}deg` }] }));

  return (
    <Animated.View
      layout={layoutAnimation}
      style={[styles.card, { backgroundColor: q.panel, borderColor: isHovered || isOpen ? q.lineStrong : q.line }]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        accessibilityLabel={`${quest.title}, ${quest.points} XP`}
        onPress={() => setIsOpen((open) => !open)}
        {...hoverProps}
        style={[styles.body, isLocked && styles.dimmed]}>
        <View style={styles.top}>
          <View style={[styles.iconTile, { backgroundColor: q.skySoft }]}>
            <Icon color={q.sky} size={19} strokeWidth={2} />
          </View>
          <View style={styles.titles}>
            <Text style={[styles.category, { color: q.textMuted }]}>{kind.label}</Text>
            <Text style={[styles.title, { color: q.text }]} numberOfLines={isOpen ? undefined : 2}>
              {quest.title}
            </Text>
          </View>
          <XpReward
            points={isDone ? (quest.xpEarned ?? quest.points) : quest.points}
            size="sm"
            color={isDone ? q.success : isLocked ? q.textMuted : undefined}
          />
        </View>

        {quest.description ? (
          <Text style={[styles.description, { color: q.textMuted }]} numberOfLines={isOpen ? undefined : 2}>
            {quest.description}
          </Text>
        ) : null}

        {isActive && quest.type === 'Activity' ? (
          <View style={styles.progress}>
            <View style={styles.steps}>
              <View style={[styles.step, { backgroundColor: q.pink }]} />
              <View style={[styles.step, { backgroundColor: q.line }]} />
            </View>
            <Text style={[styles.progressText, { color: q.textMuted }]}>Started · waiting for staff to confirm</Text>
          </View>
        ) : null}

        <View style={styles.footer}>
          <StatusPill status={quest.status} label={isLocked ? lockedLabel(quest, Date.now()) : undefined} />
          {difficulty ? (
            <View style={styles.fact}>
              <DifficultyPips level={difficulty.level} color={q.textMuted} />
              <Text style={[styles.factText, { color: q.textMuted }]}>{difficulty.label}</Text>
            </View>
          ) : null}
          {minutes ? (
            <View style={styles.fact}>
              <Clock color={q.textMuted} size={12} strokeWidth={2.2} />
              <Text style={[styles.factText, { color: q.textMuted }]}>{minutes}</Text>
            </View>
          ) : null}
          <Animated.View style={[styles.chevron, chevron]}>
            <ChevronDown color={q.textFaint} size={18} />
          </Animated.View>
        </View>

        {quest.sponsorName ? (
          <Text style={[styles.sponsor, { color: q.textFaint }]}>Presented by {quest.sponsorName}</Text>
        ) : null}
      </Pressable>

      {isOpen ? (
        <Animated.View entering={detailsEntering} style={[styles.details, { borderTopColor: q.line }]}>
          <View style={styles.facts}>
            {quest.locationName ? <Fact icon={MapPin} text={quest.locationName} /> : null}
            {quest.social ? <Fact icon={Users} text="With friends" /> : null}
            <Text style={[styles.runBy, { color: q.textFaint }]}>Run by {quest.organizationName}</Text>
          </View>
          {action ? (
            <QuestButton
              label={action.label}
              isFullWidth
              variant={isActive ? 'outline' : 'solid'}
              onPress={() => {
                const navigate = () => router.push(action.href);
                if (onAction) onAction(navigate);
                else navigate();
              }}
            />
          ) : null}
          {pinId ? (
            <QuestButton
              label="Show on map"
              isFullWidth
              variant="outline"
              onPress={() => router.navigate(ROUTES.mapPin(pinId))}
            />
          ) : null}
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

function Fact({ icon: Icon, text }: { icon: typeof MapPin; text: string }) {
  const colors = useColors();
  return (
    <View style={[styles.factChip, { backgroundColor: colors.quest.night }]}>
      <Icon color={colors.quest.textMuted} size={12} />
      <Text style={[styles.factText, { color: colors.quest.textMuted }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  body: {
    padding: Spacing.three,
    gap: Spacing.two + 2,
  },
  dimmed: {
    opacity: 0.6,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two + 4,
  },
  iconTile: {
    width: ICON_TILE,
    height: ICON_TILE,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titles: {
    flex: 1,
    gap: 1,
  },
  category: {
    fontSize: 12,
    fontWeight: '600',
  },
  title: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  description: {
    fontSize: 13,
    lineHeight: 18,
  },
  progress: {
    gap: 6,
  },
  steps: {
    flexDirection: 'row',
    gap: 4,
  },
  step: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  progressText: {
    fontSize: 12,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    columnGap: 12,
    rowGap: 6,
  },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  factText: {
    fontSize: 12,
    fontWeight: '600',
  },
  chevron: {
    marginLeft: 'auto',
  },
  sponsor: {
    fontSize: 12,
    fontWeight: '600',
  },
  details: {
    borderTopWidth: StyleSheet.hairlineWidth,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.two,
  },
  factChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 26,
    paddingHorizontal: 10,
    borderRadius: 13,
  },
  runBy: {
    fontSize: 12,
    fontWeight: '600',
  },
});
