import { useRouter } from 'expo-router';
import { Swords } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import type { QuestApiResponse } from '@/services/api/api.types';

import { lockedLabel } from '../quest-meta';
import { QuestButton } from './QuestButton';
import { StatusPill } from './StatusPill';
import { XpReward } from './XpReward';

/**
 * A social quest: a pop battle against a friend in person. Host shows my join QR; Join scans theirs.
 * Repeats a few times a day, so it locks only when today's battles are used up.
 */
export function BattleQuestCard({ quest }: { quest: QuestApiResponse }) {
  const router = useRouter();
  const colors = useColors();
  const q = colors.quest;
  const isLocked = quest.status === 'LOCKED';

  return (
    <View style={[styles.card, { backgroundColor: q.panel, borderColor: q.line }]}>
      <View style={styles.top}>
        <View style={[styles.icon, { backgroundColor: q.pinkSoft }]}>
          <Swords color={q.pink} size={20} />
        </View>
        <Text style={[styles.tag, { color: q.pink }]}>1 vs 1</Text>
      </View>
      <Text style={[styles.title, { color: q.text }]} numberOfLines={2}>
        {quest.title}
      </Text>
      {quest.targetTaps !== null && quest.durationSeconds !== null ? (
        <Text style={[styles.rules, { color: q.textMuted }]}>
          First to {quest.targetTaps} pops · {quest.durationSeconds} s
        </Text>
      ) : null}
      <View style={styles.reward}>
        <XpReward points={quest.points} size="sm" color={isLocked ? q.textMuted : undefined} />
        <Text style={[styles.toWinner, { color: q.textFaint }]}>to the winner</Text>
      </View>
      {isLocked ? (
        <StatusPill status="LOCKED" label={lockedLabel(quest, Date.now())} />
      ) : (
        <View style={styles.actions}>
          <QuestButton label="Host" isFullWidth onPress={() => router.push(ROUTES.popBattleHost(quest.taskId))} />
          <QuestButton label="Join" variant="outline" isFullWidth onPress={() => router.push(ROUTES.taskScan)} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.one,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: {
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1.2,
  },
  title: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800',
  },
  rules: {
    fontSize: 12,
    fontWeight: '600',
  },
  reward: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
    marginTop: 'auto',
  },
  toWinner: {
    fontSize: 11,
    fontWeight: '600',
  },
  actions: {
    gap: Spacing.two,
  },
});
