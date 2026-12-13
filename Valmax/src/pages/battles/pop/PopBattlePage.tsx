import { useRouter } from 'expo-router';
import { CircleAlert, Handshake, Trophy, XCircle } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import { useAppSelector } from '@/store';
import { selectCurrentUser } from '@/store/auth/auth.slice';
import { ElevatedButton, Outcome } from '@/ui-components';

import { BattleProgress } from './components/BattleProgress';
import { PopBubble } from './components/PopBubble';
import { usePopBattle } from './use-pop-battle';

/**
 * The pop battle: 3-2-1, then tap the bubble until someone reaches the target or time runs out, then the
 * result (the server decides). Both players land here: the host from the waiting screen, the opponent
 * right after scanning.
 */
export function PopBattlePage({ battleId }: { battleId: string }) {
  const router = useRouter();
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const myUserId = useAppSelector(selectCurrentUser)?.id;
  const game = usePopBattle(battleId, myUserId);
  const { battle, phase } = game;

  const done = () => router.dismissTo(ROUTES.home);

  const renderBody = () => {
    if (game.error && !battle) {
      return (
        <Outcome icon={CircleAlert} color={colors.negative.solid} title="Couldn't load the battle" subtitle={game.error}>
          <ElevatedButton isFullWidth onPress={() => void game.reload()}>
            Try again
          </ElevatedButton>
        </Outcome>
      );
    }
    if (!battle || phase === 'loading') {
      return (
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent.solid} size="large" />
        </View>
      );
    }
    if (phase === 'cancelled') {
      return (
        <Outcome icon={XCircle} color={colors.text.tertiary} title="Battle cancelled">
          <ElevatedButton isFullWidth onPress={done}>
            Done
          </ElevatedButton>
        </Outcome>
      );
    }
    if (phase === 'finished') {
      const won = battle.winnerId === myUserId;
      const myXp = (game.amHost ? battle.hostXp : battle.opponentXp) ?? 0;
      const title = battle.draw ? "It's a draw!" : won ? 'You won!' : 'You lost';
      return (
        <Outcome
          icon={battle.draw ? Handshake : won ? Trophy : XCircle}
          color={won ? colors.positive.solid : battle.draw ? colors.accent.solid : colors.text.tertiary}
          title={title}
          subtitle={`${game.myCount} vs ${game.theirCount} pops · ${battle.title}`}>
          {myXp > 0 ? (
            <ThemedText style={[styles.xp, { color: colors.accent.solid }]}>+{myXp} XP</ThemedText>
          ) : (
            <ThemedText themeColor="secondary">Better luck next battle.</ThemedText>
          )}
          <ElevatedButton isFullWidth onPress={done} containerStyle={styles.doneButton}>
            Done
          </ElevatedButton>
        </Outcome>
      );
    }

    const playing = phase === 'playing';
    return (
      <View style={styles.game}>
        <View style={styles.header}>
          <ThemedText type="smallBold" themeColor="secondary">
            {battle.title}
          </ThemedText>
          <ThemedText style={styles.timer}>
            {phase === 'countdown' ? 'Get ready' : phase === 'deciding' ? "Time's up" : `${game.secondsLeft}s`}
          </ThemedText>
        </View>

        <View style={styles.bars}>
          <BattleProgress name="You" count={game.myCount} target={battle.targetTaps} isMe />
          <BattleProgress
            name={game.them?.displayName ?? 'Opponent'}
            count={game.theirCount}
            target={battle.targetTaps}
            isMe={false}
          />
        </View>

        <View style={styles.bubbleArea}>
          {phase === 'countdown' ? (
            <ThemedText style={[styles.countdown, { color: colors.accent.solid }]}>{game.secondsToStart}</ThemedText>
          ) : (
            <PopBubble
              onPop={game.tap}
              disabled={!playing || game.myCount >= battle.targetTaps}
              label={playing ? (game.myCount >= battle.targetTaps ? '🎉' : 'POP!') : '…'}
            />
          )}
        </View>

        <ThemedText type="small" themeColor="tertiary" style={styles.centerText}>
          {phase === 'deciding'
            ? 'Counting the pops…'
            : `First to ${battle.targetTaps} pops, or most pops in ${battle.durationSeconds}s, wins ${battle.points} XP.`}
        </ThemedText>
      </View>
    );
  };

  return (
    <ThemedView
      style={[styles.container, { paddingTop: insets.top + Spacing.three, paddingBottom: insets.bottom + Spacing.four }]}>
      {renderBody()}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: Spacing.four,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerText: {
    textAlign: 'center',
  },
  game: {
    flex: 1,
    gap: Spacing.four,
  },
  header: {
    alignItems: 'center',
    gap: Spacing.one,
  },
  timer: {
    fontSize: 36,
    lineHeight: 42,
    fontWeight: 800,
  },
  bars: {
    gap: Spacing.three,
  },
  bubbleArea: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countdown: {
    fontSize: 120,
    lineHeight: 132,
    fontWeight: 900,
  },
  xp: {
    fontSize: 44,
    lineHeight: 52,
    fontWeight: 800,
  },
  doneButton: {
    marginTop: Spacing.three,
  },
});
