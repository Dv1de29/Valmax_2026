import { useRouter } from 'expo-router';
import { MapPin, Star } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { QuestApiResponse } from '@/services/api/api.types';

import { primaryAction } from '../quest-meta';
import { Orbits } from './Orbits';
import { QuestButton } from './QuestButton';
import { QuestMetaRow } from './QuestMetaRow';
import { StatusPill } from './StatusPill';
import { XpReward } from './XpReward';

const ORBIT_SIZE = 210;

/** The quest the organizers put up front: the biggest card on the board, with one clear call to action. */
export function FeaturedQuest({ quest }: { quest: QuestApiResponse }) {
  const router = useRouter();
  const colors = useColors();
  const q = colors.quest;
  const action = primaryAction(quest);
  const isDone = quest.status === 'COMPLETED';

  return (
    <View style={[styles.card, { backgroundColor: q.panelRaised, borderColor: q.lineStrong }]}>
      <View style={styles.orbits}>
        <Orbits size={ORBIT_SIZE} />
      </View>

      <View style={styles.top}>
        <View style={[styles.badge, { backgroundColor: q.pinkSoft }]}>
          <Star color={q.pink} fill={q.pink} size={12} />
          <Text style={[styles.badgeText, { color: q.pink }]}>Featured quest</Text>
        </View>
        {quest.status !== 'AVAILABLE' ? <StatusPill status={quest.status} /> : null}
      </View>

      <View style={styles.body}>
        <XpReward points={isDone ? (quest.xpEarned ?? quest.points) : quest.points} size="lg" color={isDone ? q.success : undefined} />
        <Text style={[styles.title, { color: q.text }]}>{quest.title}</Text>
        {quest.description ? (
          <Text style={[styles.description, { color: q.textMuted }]} numberOfLines={3}>
            {quest.description}
          </Text>
        ) : null}
        <QuestMetaRow quest={quest} />
        {quest.locationName ? (
          <View style={styles.where}>
            <MapPin color={q.textFaint} size={13} />
            <Text style={[styles.whereText, { color: q.textFaint }]}>{quest.locationName}</Text>
          </View>
        ) : null}
      </View>

      {action ? (
        <QuestButton
          label={action.label}
          size="lg"
          isFullWidth
          variant={quest.status === 'IN_PROGRESS' ? 'outline' : 'solid'}
          onPress={() => router.push(action.href)}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.four - 4,
    gap: Spacing.four - 4,
    overflow: 'hidden',
  },
  orbits: {
    position: 'absolute',
    top: -ORBIT_SIZE * 0.28,
    right: -ORBIT_SIZE * 0.3,
    width: ORBIT_SIZE,
    height: ORBIT_SIZE,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    height: 26,
    paddingHorizontal: 10,
    borderRadius: 13,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  body: {
    gap: Spacing.two,
  },
  title: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '900',
    letterSpacing: -0.8,
    maxWidth: '88%',
  },
  description: {
    fontSize: 15,
    lineHeight: 21,
  },
  where: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  whereText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
