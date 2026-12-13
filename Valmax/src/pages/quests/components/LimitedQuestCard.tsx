import { useRouter } from 'expo-router';
import { ArrowRight, Timer } from 'lucide-react-native';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { useCountdown } from '@/hooks/use-countdown';
import type { QuestApiResponse } from '@/services/api/api.types';

import { formatDuration, primaryAction } from '../quest-meta';
import { useHover } from '../use-hover';
import { QuestMetaRow } from './QuestMetaRow';
import { XpReward } from './XpReward';

export const LIMITED_CARD_WIDTH = 252;
/** Under this many seconds left the countdown turns urgent. */
const URGENT_SECONDS = 60 * 60;

/** A limited-time quest: a live countdown on top, the reward and a quick go button at the bottom. */
export function LimitedQuestCard({ quest }: { quest: QuestApiResponse }) {
  const router = useRouter();
  const colors = useColors();
  const q = colors.quest;
  const left = useCountdown(quest.endsAt) ?? 0;
  const action = primaryAction(quest);
  const isUrgent = left < URGENT_SECONDS;
  const { isHovered, hoverProps } = useHover();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${quest.title}, ${quest.points} XP, ends in ${formatDuration(left)}`}
      disabled={!action}
      onPress={() => action && router.push(action.href)}
      {...hoverProps}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: q.panel, borderColor: isHovered ? q.lineStrong : q.line },
        pressed && styles.pressed,
      ]}>
      <View style={[styles.timer, { backgroundColor: isUrgent ? q.pink : q.pinkSoft }]}>
        <Timer color={isUrgent ? q.onPink : q.pink} size={13} strokeWidth={2.4} />
        <Text style={[styles.timerText, { color: isUrgent ? q.onPink : q.pink }]}>
          {left > 0 ? `${isUrgent ? 'Ending' : 'Ends in'} ${formatDuration(left)}` : 'Ended'}
        </Text>
      </View>

      <Text style={[styles.title, { color: q.text }]} numberOfLines={2}>
        {quest.title}
      </Text>
      <QuestMetaRow quest={quest} />

      <View style={styles.footer}>
        <XpReward points={quest.points} />
        {action ? (
          <View style={[styles.go, { backgroundColor: q.pink }]}>
            <ArrowRight color={q.onPink} size={18} strokeWidth={2.6} />
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: LIMITED_CARD_WIDTH,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.three,
    gap: Spacing.two + 2,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  timer: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    height: 28,
    paddingHorizontal: 10,
    borderRadius: 14,
  },
  timerText: {
    fontSize: 12,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  title: {
    fontSize: 18,
    lineHeight: 23,
    fontWeight: '800',
    letterSpacing: -0.3,
    minHeight: 46,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.one,
  },
  go: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
