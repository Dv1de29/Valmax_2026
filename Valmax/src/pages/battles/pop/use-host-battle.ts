import { router } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { ROUTES } from '@/navigation/routes';
import { ApiError, apiErrorMessage } from '@/services/api/api-error';
import type { PopBattleHostApiResponse } from '@/services/api/api.types';
import { cancelPopBattle, getPopBattle, hostPopBattle } from '@/services/api/battles.api';
import { onSocketEvent, onSocketReady } from '@/services/realtime/task-socket';

export type HostBattleState =
  | { status: 'loading' }
  | { status: 'ready'; hosted: PopBattleHostApiResponse }
  | { status: 'error'; code: string | undefined; message: string };

/**
 * Hosts a battle of `taskId` (once) and waits for an opponent to scan its QR. When they do,
 * `BATTLE_STARTING` arrives on the socket and this opens the battle; as a fallback (missed event) it
 * re-checks when the socket reconnects or the app returns. `rehost()` gets a fresh code after it expires;
 * `cancel()` stops waiting. Leaving without cancelling is fine: the code simply expires.
 */
export function useHostBattle(taskId: string) {
  const [state, setState] = useState<HostBattleState>({ status: 'loading' });
  const hostedFor = useRef<string | null>(null);
  const battleId = state.status === 'ready' ? state.hosted.battleId : null;

  const rehost = useCallback(async () => {
    setState({ status: 'loading' });
    try {
      setState({ status: 'ready', hosted: await hostPopBattle(taskId) });
    } catch (cause) {
      setState({
        status: 'error',
        code: cause instanceof ApiError ? cause.code : undefined,
        message: apiErrorMessage(cause, "Couldn't host the battle. Please try again."),
      });
    }
  }, [taskId]);

  useEffect(() => {
    if (hostedFor.current === taskId) return;
    hostedFor.current = taskId;
    void rehost();
  }, [taskId, rehost]);

  useEffect(() => {
    if (!battleId) return;
    const openBattle = () => router.replace(ROUTES.popBattle(battleId));
    const checkStarted = async () => {
      try {
        const battle = await getPopBattle(battleId);
        if (battle.status === 'RUNNING' || battle.status === 'FINISHED') openBattle();
      } catch {
        // Offline: the next reconnect checks again.
      }
    };
    const offEvent = onSocketEvent((event) => {
      if (event.type === 'BATTLE_STARTING' && event.battle.battleId === battleId) openBattle();
    });
    const offReady = onSocketReady(() => void checkStarted());
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') void checkStarted();
    });
    return () => {
      offEvent();
      offReady();
      appState.remove();
    };
  }, [battleId]);

  const cancel = useCallback(async () => {
    if (battleId) await cancelPopBattle(battleId).catch(() => undefined);
    router.back();
  }, [battleId]);

  return { state, rehost, cancel };
}
