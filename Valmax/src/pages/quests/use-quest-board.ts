import { useCallback, useEffect, useRef, useState } from 'react';

import { useLoadOnFocus } from '@/hooks/use-load-on-focus';
import { apiErrorMessage } from '@/services/api/api-error';
import type { QuestApiResponse, QuestBoardApiResponse, WheelApiResponse } from '@/services/api/api.types';
import { getQuestBoard } from '@/services/api/quests.api';
import { getWheel } from '@/services/api/wheel.api';
import { onSocketEvent } from '@/services/realtime/task-socket';

/** A quest that turned completed since the board was last loaded (for the celebration). */
export interface CompletedQuest {
  title: string;
  xp: number;
}

export interface QuestBoardState {
  board: QuestBoardApiResponse | null;
  /** Today's wheel (`canSpin`, `nextSpinAt`), for the daily strip; `null` if it couldn't load. */
  wheel: WheelApiResponse | null;
  isLoading: boolean;
  error: string | null;
  /** Set right after a reload finds a newly completed quest; clear it with `dismissCelebration`. */
  celebration: CompletedQuest | null;
  dismissCelebration: () => void;
  reload: () => Promise<void>;
}

/**
 * The quest board: loads on focus and again whenever the server says a task finished (staff confirmed an
 * activity, a battle ended), and notices quests that just turned completed so the screen can celebrate.
 */
export function useQuestBoard(): QuestBoardState {
  const [board, setBoard] = useState<QuestBoardApiResponse | null>(null);
  const [wheel, setWheel] = useState<WheelApiResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<CompletedQuest | null>(null);
  // Completed quest ids from the previous load; `null` before the first one (nothing to compare yet).
  const doneBefore = useRef<Set<string> | null>(null);

  const reload = useCallback(async () => {
    setError(null);
    try {
      const [next, nextWheel] = await Promise.all([getQuestBoard(), getWheel().catch(() => null)]);
      const fresh = newlyCompleted(doneBefore.current, next.quests);
      if (fresh) setCelebration(fresh);
      doneBefore.current = new Set(next.quests.filter((q) => q.status === 'COMPLETED').map((q) => q.taskId));
      setBoard(next);
      setWheel(nextWheel);
    } catch (cause) {
      setError(apiErrorMessage(cause, "Couldn't load your quests."));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useLoadOnFocus(reload);

  useEffect(
    () =>
      onSocketEvent((event) => {
        if (event.type === 'TASK_COMPLETED' || event.type === 'BATTLE_FINISHED') void reload();
      }),
    [reload],
  );

  const dismissCelebration = useCallback(() => setCelebration(null), []);

  return { board, wheel, isLoading, error, celebration, dismissCelebration, reload };
}

function newlyCompleted(before: Set<string> | null, quests: QuestApiResponse[]): CompletedQuest | null {
  if (!before) return null;
  const quest = quests.find((q) => q.status === 'COMPLETED' && !before.has(q.taskId));
  return quest ? { title: quest.title ?? 'Secret quest', xp: quest.xpEarned ?? quest.points } : null;
}
