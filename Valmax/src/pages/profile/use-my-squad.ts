import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

import { apiErrorMessage } from '@/services/api/api-error';
import type { SquadApiResponse, SquadInviteApiResponse } from '@/services/api/api.types';
import {
  acceptSquadInvite,
  createSquad,
  declineSquadInvite,
  deleteSquad as deleteMySquad,
  getMySquad,
  getMySquadInvites,
  joinSquad,
  leaveSquad,
  removeSquadMember,
} from '@/services/api/squads.api';

type Status = 'loading' | 'ready' | 'error';

/**
 * The signed-in user's squad for the Profile page. `squad` is `null` when they're not in one;
 * then `invites` holds the squad invites waiting for their answer.
 * `reload()` refetches (e.g. on screen focus); `kick` is the leader's remove action; `create` / `join` start or join one;
 * `acceptInvite` / `declineInvite` answer an invite.
 */
export function useMySquad() {
  const [squad, setSquad] = useState<SquadApiResponse | null>(null);
  const [invites, setInvites] = useState<SquadInviteApiResponse[]>([]);
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState<string | null>(null);
  /** A failed action (kick, accept, …) while the card itself is still shown. */
  const [actionError, setActionError] = useState<string | null>(null);

  // Latest state for the optimistic actions to restore on failure.
  const squadRef = useRef(squad);
  const invitesRef = useRef(invites);
  useLayoutEffect(() => {
    squadRef.current = squad;
    invitesRef.current = invites;
  });

  const reload = useCallback(async () => {
    setError(null);
    try {
      const mine = await getMySquad();
      setSquad(mine);
      // Invites only matter while not in a squad (joining one clears them on the server).
      setInvites(mine ? [] : await getMySquadInvites());
      setStatus('ready');
    } catch (cause) {
      setError(apiErrorMessage(cause, "Couldn't load your squad."));
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  /**
   * Optimistic kick: the member disappears at once, the server is asked, and on failure they
   * come back with an error message. Either way the squad is then refetched so the card matches
   * the server. No delay is needed: the backend commits before it responds.
   */
  const kick = useCallback(
    async (userId: string) => {
      const before = squadRef.current;
      setActionError(null);
      setSquad((current) =>
        current && { ...current, members: current.members.filter((member) => member.user.id !== userId) },
      );
      try {
        await removeSquadMember(userId);
      } catch (cause) {
        setSquad(before);
        setActionError(apiErrorMessage(cause, "Couldn't remove that member. Please try again."));
      } finally {
        void reload();
      }
    },
    [reload],
  );

  /** I'm in `joined` now: show it. The server dropped my invites when I joined. */
  const showJoined = useCallback((joined: SquadApiResponse) => {
    setActionError(null);
    setSquad(joined);
    setInvites([]);
  }, []);

  /** Creates a squad I lead. Rejects with the API error so the sheet can show it under the field. */
  const create = useCallback(async (name: string) => showJoined(await createSquad(name)), [showJoined]);

  /** Joins by code. Rejects with the API error (`squad_not_found`, `squad_full`, …) for the sheet. */
  const join = useCallback(async (code: string) => showJoined(await joinSquad(code)), [showJoined]);

  /** Runs a leave/delete request, then reloads into the empty state (with any invites). On failure the squad stays, with an error. */
  const exitSquad = useCallback(
    async (request: () => Promise<void>, failureMessage: string) => {
      setActionError(null);
      try {
        await request();
      } catch (cause) {
        setActionError(apiErrorMessage(cause, failureMessage));
        return;
      }
      await reload();
    },
    [reload],
  );

  /** Leaves my squad: a leader hands over, and the last member deletes it. */
  const leave = useCallback(
    () => exitSquad(leaveSquad, "Couldn't leave your squad. Please try again."),
    [exitSquad],
  );

  /** Leader only: deletes my squad for everyone, then reloads like `leave`. */
  const deleteSquad = useCallback(
    () => exitSquad(deleteMySquad, "Couldn't delete your squad. Please try again."),
    [exitSquad],
  );

  /** Joins the invite's squad; the card switches to it. */
  const acceptInvite = useCallback(
    async (inviteId: string) => {
      setActionError(null);
      try {
        showJoined(await acceptSquadInvite(inviteId));
      } catch (cause) {
        setActionError(apiErrorMessage(cause, "Couldn't join that squad. Please try again."));
        void reload();
      }
    },
    [reload, showJoined],
  );

  /** Optimistic decline: the invite disappears at once, and comes back if the server refuses. */
  const declineInvite = useCallback(async (inviteId: string) => {
    const before = invitesRef.current;
    setActionError(null);
    setInvites((current) => current.filter((invite) => invite.id !== inviteId));
    try {
      await declineSquadInvite(inviteId);
    } catch (cause) {
      setInvites(before);
      setActionError(apiErrorMessage(cause, "Couldn't decline that invite. Please try again."));
    }
  }, []);

  return { squad, invites, status, error, actionError, reload, kick, leave, deleteSquad, create, join, acceptInvite, declineInvite };
}
