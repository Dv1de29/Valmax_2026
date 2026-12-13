import { useRouter } from 'expo-router';
import { MapPin } from 'lucide-react-native';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import type { QuestApiResponse } from '@/services/api/api.types';

import { DIFFICULTY } from '../quest-meta';
import { DifficultyPips } from './DifficultyPips';
import { QuestButton } from './QuestButton';
import { XpReward } from './XpReward';

const SEAL = 64;

/**
 * A secret quest not found yet: the server sends no title, only a hint. A sealed "?" tile that invites
 * exploring; scanning its hidden code completes and reveals it.
 */
interface SecretQuestCardProps {
  quest: QuestApiResponse;
  /** Wraps opening the scanner, e.g. to close the map's sheet first and navigate once it's gone. */
  onAction?: (navigate: () => void) => void;
}

export function SecretQuestCard({ quest, onAction }: SecretQuestCardProps) {
  const router = useRouter();
  const colors = useColors();
  const q = colors.quest;
  const difficulty = quest.difficulty ? DIFFICULTY[quest.difficulty] : null;

  return (
    <View style={[styles.card, { backgroundColor: q.panel, borderColor: q.lineStrong }]}>
      <View style={styles.seal}>
        <Svg width={SEAL} height={SEAL} style={StyleSheet.absoluteFill}>
          <Circle cx={SEAL / 2} cy={SEAL / 2} r={SEAL / 2 - 1} stroke={q.sky} strokeOpacity={0.5} strokeDasharray="3 5" fill="none" />
        </Svg>
        <Text style={[styles.mark, { color: q.sky }]}>?</Text>
      </View>
      <Text style={[styles.label, { color: q.sky }]}>Secret quest</Text>
      <View style={styles.hint}>
        <MapPin color={q.textMuted} size={12} />
        <Text style={[styles.hintText, { color: q.textMuted }]} numberOfLines={2}>
          {quest.hint ?? 'Somewhere off the main paths'}
        </Text>
      </View>
      <View style={styles.reward}>
        <XpReward points={quest.points} size="sm" />
        {difficulty ? <DifficultyPips level={difficulty.level} /> : null}
      </View>
      <QuestButton
        label="Found it"
        variant="outline"
        isFullWidth
        onPress={() => {
          const navigate = () => router.push(ROUTES.taskScan);
          if (onAction) onAction(navigate);
          else navigate();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderStyle: 'dashed',
    padding: Spacing.three,
    gap: Spacing.two,
    alignItems: 'flex-start',
  },
  seal: {
    width: SEAL,
    height: SEAL,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  mark: {
    fontSize: 30,
    fontWeight: '900',
  },
  label: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  hint: {
    flexDirection: 'row',
    gap: 5,
    alignItems: 'flex-start',
  },
  hintText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 17,
    fontStyle: 'italic',
  },
  reward: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    alignSelf: 'stretch',
    marginTop: 'auto',
  },
});
