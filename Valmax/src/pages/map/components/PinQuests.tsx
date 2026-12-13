import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { isUndiscovered } from '@/pages/quests/quest-meta';
import { QuestCard } from '@/pages/quests/components/QuestCard';
import { SecretQuestCard } from '@/pages/quests/components/SecretQuestCard';
import type { QuestApiResponse } from '@/services/api/api.types';

interface PinQuestsProps {
  /** The quest board's quests at this pin; `null` while it loads. */
  quests: QuestApiResponse[] | null;
  /** The map's `leave`: closes its sheet, then navigates once it's gone. */
  onAction: (navigate: () => void) => void;
}

/** A map pin's quests in its sheet: the very same cards (and actions) as on the Quests tab. */
export function PinQuests({ quests, onAction }: PinQuestsProps) {
  const colors = useColors();

  if (quests === null) {
    return <ActivityIndicator color={colors.quest.pink} style={styles.loader} accessibilityLabel="Loading quests" />;
  }
  if (quests.length === 0) {
    return <Text style={[styles.empty, { color: colors.quest.textMuted }]}>No quests here yet. Check the hubs nearby.</Text>;
  }
  return (
    <View style={styles.list}>
      {quests.map((quest) =>
        isUndiscovered(quest) ? (
          <SecretQuestCard key={quest.taskId} quest={quest} onAction={onAction} />
        ) : (
          <QuestCard key={quest.taskId} quest={quest} onAction={onAction} showOnMap={false} />
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.two + 2,
  },
  empty: {
    fontSize: 14,
    lineHeight: 20,
    paddingVertical: Spacing.two,
  },
  loader: {
    alignSelf: 'center',
    paddingVertical: Spacing.three,
  },
});
