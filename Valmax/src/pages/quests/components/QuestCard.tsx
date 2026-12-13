import { useRouter } from 'expo-router';
import { ChevronDown, MapPin, Users } from 'lucide-react-native';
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
import type { QuestApiResponse } from '@/services/api/api.types';

import { KIND, lockedLabel, primaryAction } from '../quest-meta';
import { useHover } from '../use-hover';
import { QuestButton } from './QuestButton';
import { QuestMetaRow } from './QuestMetaRow';
import { StatusPill } from './StatusPill';
import { XpReward } from './XpReward';

const ICON_TILE = 46;
// Layout and entering animations stall half-way on web; animate on native only.
const layoutAnimation = Platform.OS === 'web' ? undefined : LinearTransition.duration(220);
const detailsEntering = Platform.OS === 'web' ? undefined : FadeIn.duration(220);

/**
 * A quest in the main list. Collapsed: kind, title, difficulty/time and the reward. Tap to expand into the
 * description, where it is, who runs it and the action. In progress gets a pink edge; locked is dimmed.
 */
interface QuestCardProps {
  quest: QuestApiResponse;
  /** Wraps the action's navigation, e.g. to close the map's sheet first and navigate once it's gone. */
  onAction?: (navigate: () => void) => void;
}

export function QuestCard({ quest, onAction }: QuestCardProps) {
  const router = useRouter();
  const colors = useColors();
  const q = colors.quest;
  const reduceMotion = useReducedMotion();
  const [isOpen, setIsOpen] = useState(false);
  const { isHovered, hoverProps } = useHover();
  const turn = useSharedValue(0);
  const action = primaryAction(quest);
  const Icon = KIND[quest.type].icon;
  const isLocked = quest.status === 'LOCKED';
  const isActive = quest.status === 'IN_PROGRESS';

  useEffect(() => {
    turn.set(reduceMotion ? (isOpen ? 1 : 0) : withTiming(isOpen ? 1 : 0, { duration: 220 }));
  }, [isOpen, reduceMotion, turn]);
  const chevron = useAnimatedStyle(() => ({ transform: [{ rotate: `${turn.get() * 180}deg` }] }));

  return (
    <Animated.View
      layout={layoutAnimation}
      style={[
        styles.card,
        { backgroundColor: q.panel, borderColor: isHovered || isOpen ? q.lineStrong : q.line },
      ]}>
      {isActive ? <View style={[styles.edge, { backgroundColor: q.pink }]} /> : null}

      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        accessibilityLabel={`${quest.title}, ${quest.points} XP`}
        onPress={() => setIsOpen((open) => !open)}
        {...hoverProps}
        style={[styles.header, isLocked && styles.dimmed]}>
        <View style={[styles.iconTile, { backgroundColor: isActive ? q.pinkSoft : q.skySoft }]}>
          <Icon color={isActive ? q.pink : q.sky} size={22} strokeWidth={1.9} />
        </View>

        <View style={styles.main}>
          <Text style={[styles.title, { color: q.text }]} numberOfLines={isOpen ? undefined : 2}>
            {quest.title}
          </Text>
          <QuestMetaRow quest={quest} />
          {quest.sponsorName ? (
            <View style={styles.sponsor}>
              <View style={[styles.sponsorDot, { backgroundColor: q.sky }]} />
              <Text style={[styles.sponsorText, { color: q.textMuted }]}>Presented by {quest.sponsorName}</Text>
            </View>
          ) : null}
          {quest.status !== 'AVAILABLE' ? (
            <StatusPill status={quest.status} label={isLocked ? lockedLabel(quest, Date.now()) : undefined} />
          ) : null}
        </View>

        <View style={styles.side}>
          <XpReward points={quest.points} size="sm" color={isLocked ? q.textMuted : undefined} />
          <Animated.View style={chevron}>
            <ChevronDown color={q.textFaint} size={18} />
          </Animated.View>
        </View>
      </Pressable>

      {isOpen ? (
        <Animated.View entering={detailsEntering} style={[styles.details, { borderTopColor: q.line }]}>
          {quest.description ? <Text style={[styles.description, { color: q.textMuted }]}>{quest.description}</Text> : null}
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
        </Animated.View>
      ) : null}
    </Animated.View>
  );
}

function Fact({ icon: Icon, text }: { icon: typeof MapPin; text: string }) {
  const colors = useColors();
  return (
    <View style={[styles.fact, { backgroundColor: colors.quest.panelRaised }]}>
      <Icon color={colors.quest.textMuted} size={12} />
      <Text style={[styles.factText, { color: colors.quest.textMuted }]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  edge: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  dimmed: {
    opacity: 0.6,
  },
  iconTile: {
    width: ICON_TILE,
    height: ICON_TILE,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  main: {
    flex: 1,
    gap: 6,
  },
  title: {
    fontSize: 16,
    lineHeight: 21,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  sponsor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sponsorDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  sponsorText: {
    fontSize: 12,
    fontWeight: '600',
    fontStyle: 'italic',
  },
  side: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
  },
  details: {
    borderTopWidth: StyleSheet.hairlineWidth,
    padding: Spacing.three,
    paddingTop: Spacing.three,
    gap: Spacing.three,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
  },
  facts: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.two,
  },
  fact: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 26,
    paddingHorizontal: 10,
    borderRadius: 13,
  },
  factText: {
    fontSize: 12,
    fontWeight: '600',
  },
  runBy: {
    fontSize: 12,
    fontWeight: '600',
  },
});
