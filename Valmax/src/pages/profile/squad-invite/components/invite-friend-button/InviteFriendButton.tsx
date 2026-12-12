import { useState } from 'react';

import { ApiError } from '@/services/api/api-error';
import type { InvitableFriendApiResponse } from '@/services/api/api.types';
import { inviteToSquad } from '@/services/api/squads.api';
import { RowButton } from '@/ui-components';

type State = 'idle' | 'sending' | 'invited';

export interface InviteFriendButtonProps {
  /** Only rows with `canInvite` (or already invited) get a button. */
  friend: InvitableFriendApiResponse;
  /** No room left in the squad: invites can't be sent. */
  isSquadFull: boolean;
  /** The server said the squad is full (e.g. it filled up meanwhile). */
  onSquadFull: () => void;
  /** They turned out to be in a squad already (the list was stale). */
  onUnavailable: () => void;
}

/** "Invite" for one friend → "Invited" once sent (they join by accepting it). */
export function InviteFriendButton({ friend, isSquadFull, onSquadFull, onUnavailable }: InviteFriendButtonProps) {
  const [state, setState] = useState<State>(friend.reason === 'ALREADY_INVITED' ? 'invited' : 'idle');

  const send = async () => {
    setState('sending');
    try {
      await inviteToSquad(friend.user.id);
      setState('invited');
    } catch (error) {
      const code = error instanceof ApiError ? error.code : undefined;
      if (code === 'already_invited') return setState('invited');
      if (code === 'squad_full') onSquadFull();
      if (code === 'user_in_squad') onUnavailable();
      setState('idle');
    }
  };

  if (state === 'invited') {
    return (
      <RowButton variant="flat" disabled>
        Invited
      </RowButton>
    );
  }
  return (
    <RowButton
      isLoading={state === 'sending'}
      disabled={isSquadFull}
      onPress={send}
      accessibilityLabel={`Invite ${friend.user.displayName} to your squad`}>
      Invite
    </RowButton>
  );
}
