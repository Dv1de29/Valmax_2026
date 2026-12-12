import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/ThemedText';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { ROUTES } from '@/navigation/routes';
import type { UserSummaryApiResponse } from '@/services/api/api.types';
import { ConfirmDialog } from '@/ui-components';

import { useMySquad } from '../../use-my-squad';
import { MySquad } from '../my-squad';

/**
 * The squad card with everything it does: load it, kick (with a confirm dialog), invite, answer
 * invites. Shown on Profile and on Home, so both stay the same. Reloads when its screen regains focus,
 * since membership can change elsewhere (joined, kicked).
 */
export function SquadSection({ myUserId }: { myUserId: string }) {
  const router = useRouter();
  const colors = useColors();
  const mySquad = useMySquad();
  const { reload: reloadSquad } = mySquad;

  /** Who the leader is about to kick. Kept after closing so the text doesn't change while the dialog fades out. */
  const [kickTarget, setKickTarget] = useState<UserSummaryApiResponse | null>(null);
  const [isKickDialogOpen, setIsKickDialogOpen] = useState(false);
  const askToKick = (member: UserSummaryApiResponse) => {
    setKickTarget(member);
    setIsKickDialogOpen(true);
  };

  const hasFocusedBefore = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (hasFocusedBefore.current) void reloadSquad();
      hasFocusedBefore.current = true;
    }, [reloadSquad]),
  );

  // Close at once; the member vanishes optimistically and the squad is refetched when the
  // server confirms (see useMySquad.kick), so there is nothing to wait for here.
  const confirmKick = () => {
    if (!kickTarget) return;
    setIsKickDialogOpen(false);
    void mySquad.kick(kickTarget.id);
  };

  return (
    <View style={styles.container}>
      <MySquad
        squad={mySquad.squad}
        invites={mySquad.invites}
        status={mySquad.status}
        error={mySquad.error}
        myUserId={myUserId}
        onRetry={() => void reloadSquad()}
        onKick={askToKick}
        onInvite={() => router.push(ROUTES.squadInvite)}
        onAcceptInvite={mySquad.acceptInvite}
        onDeclineInvite={mySquad.declineInvite}
      />
      {mySquad.actionError ? (
        <ThemedText type="small" style={[styles.error, { color: colors.negative.solid }]}>
          {mySquad.actionError}
        </ThemedText>
      ) : null}

      <ConfirmDialog
        visible={isKickDialogOpen}
        title="Kick member"
        message={`Are you sure you want to kick @${kickTarget?.username ?? ''} from your squad?`}
        confirmLabel="Kick"
        destructive
        onConfirm={confirmKick}
        onCancel={() => setIsKickDialogOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.three,
  },
  error: {
    textAlign: 'center',
    paddingHorizontal: Spacing.four,
  },
});
