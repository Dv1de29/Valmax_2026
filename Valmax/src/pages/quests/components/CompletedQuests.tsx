import { Check, ChevronDown } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { QuestApiResponse } from '@/services/api/api.types';

import { KIND } from '../quest-meta';
import { XpReward } from './XpReward';

/** Shown before "Show all". */
const PREVIEW = 3;

/** The trophy shelf: quests I've finished, green checks and the XP each paid, newest first. */
export function CompletedQuests({ quests }: { quests: QuestApiResponse[] }) {
  const colors = useColors();
  const q = colors.quest;
  const [showAll, setShowAll] = useState(false);
  const newest = [...quests].sort((a, b) => Date.parse(b.completedAt ?? '') - Date.parse(a.completedAt ?? ''));
  const shown = showAll ? newest : newest.slice(0, PREVIEW);

  return (
    <View style={[styles.panel, { backgroundColor: q.panel, borderColor: q.line }]}>
      {shown.map((quest, i) => (
        <View key={quest.taskId} style={[styles.row, i > 0 && { borderTopColor: q.line, borderTopWidth: StyleSheet.hairlineWidth }]}>
          <View style={[styles.check, { backgroundColor: q.successSoft }]}>
            <Check color={q.success} size={16} strokeWidth={3} />
          </View>
          <View style={styles.text}>
            <Text style={[styles.title, { color: q.text }]} numberOfLines={1}>
              {quest.title}
            </Text>
            <Text style={[styles.meta, { color: q.textFaint }]}>
              {KIND[quest.type].label}
              {quest.completedAt ? ` · ${formatWhen(quest.completedAt)}` : ''}
            </Text>
          </View>
          <XpReward points={quest.xpEarned ?? quest.points} size="sm" color={q.success} />
        </View>
      ))}
      {newest.length > PREVIEW ? (
        <Pressable
          accessibilityRole="button"
          onPress={() => setShowAll((all) => !all)}
          style={[styles.more, { borderTopColor: q.line }]}>
          <Text style={[styles.moreText, { color: q.sky }]}>{showAll ? 'Show less' : `Show all ${newest.length}`}</Text>
          <ChevronDown color={q.sky} size={16} style={showAll && styles.flipped} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** `Today 14:20` / `12 Dec 14:20`, in the device's time zone. */
function formatWhen(iso: string): string {
  const date = new Date(iso);
  const time = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  const isToday = date.toDateString() === new Date().toDateString();
  return isToday ? `Today ${time}` : `${date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' })} ${time}`;
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
  },
  check: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  meta: {
    fontSize: 12,
    fontWeight: '600',
  },
  more: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 44,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  moreText: {
    fontSize: 13,
    fontWeight: '800',
  },
  flipped: {
    transform: [{ rotate: '180deg' }],
  },
});
