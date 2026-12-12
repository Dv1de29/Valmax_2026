import { useState } from 'react';

import type { SquadApiResponse } from '@/services/api/api.types';
import type { ConfirmDialogProps } from '@/ui-components';

type ExitAction = 'leave' | 'delete';

interface SquadExitActions {
  squad: SquadApiResponse | null;
  leave: () => Promise<void>;
  deleteSquad: () => Promise<void>;
}

const LABELS: Record<ExitAction, { title: string; confirmLabel: string }> = {
  leave: { title: 'Leave squad', confirmLabel: 'Leave' },
  delete: { title: 'Delete squad', confirmLabel: 'Delete' },
};

/**
 * The "are you sure?" dialog for leaving or deleting my squad. Spread `dialogProps` on a
 * `ConfirmDialog`. It waits for the server with a spinner (not optimistic: the whole card changes).
 */
export function useSquadExitDialog({ squad, leave, deleteSquad }: SquadExitActions, myUserId: string | undefined) {
  // Action and message are kept after closing, so the text doesn't change while the dialog fades out.
  const [action, setAction] = useState<ExitAction>('leave');
  const [message, setMessage] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const ask = (next: ExitAction) => {
    setAction(next);
    setMessage(exitMessage(next, squad, myUserId));
    setIsOpen(true);
  };

  const confirm = async () => {
    setIsBusy(true);
    await (action === 'leave' ? leave() : deleteSquad());
    setIsBusy(false);
    setIsOpen(false);
  };

  const dialogProps: ConfirmDialogProps = {
    ...LABELS[action],
    visible: isOpen,
    message,
    destructive: true,
    isConfirming: isBusy,
    onConfirm: () => void confirm(),
    onCancel: () => setIsOpen(false),
  };

  return { askToLeave: () => ask('leave'), askToDelete: () => ask('delete'), dialogProps };
}

/** What the action does, matching the backend. */
function exitMessage(action: ExitAction, squad: SquadApiResponse | null, myUserId: string | undefined): string {
  if (!squad) return '';
  const others = squad.members.length - 1;
  if (action === 'delete') {
    return others > 0
      ? `Are you sure you want to delete ${squad.name}? ${others} ${others === 1 ? 'member' : 'members'} will be removed from it. This can't be undone.`
      : `Are you sure you want to delete ${squad.name}? This can't be undone.`;
  }
  if (others === 0) return `You're the only member, so ${squad.name} will be deleted.`;
  if (squad.leader.id === myUserId) {
    return `Are you sure you want to leave ${squad.name}? The longest-standing member becomes the leader.`;
  }
  return `Are you sure you want to leave ${squad.name}?`;
}
