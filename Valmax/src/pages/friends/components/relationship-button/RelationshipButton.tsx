import { useState } from 'react';

import { ApiError } from '@/services/api/api-error';
import type { FriendRelationshipApi, UserSummaryApiResponse } from '@/services/api/api.types';
import { sendFriendRequest } from '@/services/api/friends.api';
import { RowButton } from '@/ui-components';

export interface RelationshipButtonProps {
  user: UserSummaryApiResponse;
  /** Where things stand when the row appears (from search/suggestions). */
  initial: FriendRelationshipApi;
}

const LABELS: Record<FriendRelationshipApi, string> = {
  NONE: 'Add',
  REQUEST_SENT: 'Requested',
  REQUEST_RECEIVED: 'Accept',
  FRIENDS: 'Friends',
};

/**
 * The right button for a person in search results / suggestions:
 * Add → Requested, Accept → Friends. "Accept" also just sends a request:
 * the backend turns a request back to someone who asked you into a friendship.
 */
export function RelationshipButton({ user, initial }: RelationshipButtonProps) {
  const [relationship, setRelationship] = useState(initial);
  const [isSending, setIsSending] = useState(false);
  const canAct = relationship === 'NONE' || relationship === 'REQUEST_RECEIVED';

  const send = async () => {
    setIsSending(true);
    try {
      setRelationship((await sendFriendRequest(user.id)).relationship);
    } catch (error) {
      // Already done elsewhere (another device, or the list was stale): show the real state.
      if (error instanceof ApiError && error.code === 'already_friends') setRelationship('FRIENDS');
      if (error instanceof ApiError && error.code === 'request_already_sent') setRelationship('REQUEST_SENT');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <RowButton
      variant={canAct ? 'accent' : 'flat'}
      disabled={!canAct}
      isLoading={isSending}
      onPress={send}
      accessibilityLabel={`${LABELS[relationship]} ${user.displayName}`}>
      {LABELS[relationship]}
    </RowButton>
  );
}
