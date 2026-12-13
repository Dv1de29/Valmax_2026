import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import { apiErrorMessage } from '@/services/api/api-error';
import type { PopBattleApiResponse } from '@/services/api/api.types';
import { getPopBattle, reportPopBattleTaps } from '@/services/api/battles.api';
import { onSocketEvent, onSocketReady } from '@/services/realtime/task-socket';

/** Send my running total this often while tapping (plus at once on reaching the target). */
const REPORT_EVERY_MS = 1000;
/** Redraw the countdown and timer this often. */
const TICK_MS = 100;
/** After the end, ask for the result once the server's grace for late reports (1.5 s) has passed. */
const RESULT_CHECK_AFTER_END_MS = 2000;

export type BattlePhase = 'loading' | 'countdown' | 'playing' | 'deciding' | 'finished' | 'cancelled';

/**
 * One pop battle from my side. Taps are counted here (no request per tap) and my running total goes to the
 * server every second, right away on reaching the target, and once more when time is up. Times come from
 * the server's clock (`serverNow` gives the offset), so both phones count down together. The opponent's
 * count and the result arrive over the socket (`BATTLE_PROGRESS` / `BATTLE_FINISHED`), with each report's
 * response and a re-check on reconnect as fallbacks.
 */
export function usePopBattle(battleId: string, myUserId: string | undefined) {
  const [battle, setBattle] = useState<PopBattleApiResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Server time minus phone time, in ms. */
  const [offsetMs, setOffsetMs] = useState(0);
  const [phoneNow, setPhoneNow] = useState(() => Date.now());
  const [myTaps, setMyTaps] = useState(0);
  const tapsRef = useRef(0);
  const sentRef = useRef(0);
  const sending = useRef(false);
  const sendAgain = useRef(false);

  const accept = useCallback(
    (next: PopBattleApiResponse) => {
      if (next.battleId !== battleId) return;
      setOffsetMs(Date.parse(next.serverNow) - Date.now());
      // Events can arrive out of order: never go back from a result.
      setBattle((current) => (current?.status === 'FINISHED' && next.status !== 'FINISHED' ? current : next));
    },
    [battleId],
  );

  const load = useCallback(async () => {
    try {
      accept(await getPopBattle(battleId));
      setError(null);
    } catch (cause) {
      setError(apiErrorMessage(cause, "Couldn't load the battle."));
    }
  }, [battleId, accept]);

  /** Sends my running total if it grew; one request at a time (a newer total follows right after). */
  const report = useCallback(async () => {
    if (sending.current) {
      sendAgain.current = true;
      return;
    }
    const count = tapsRef.current;
    if (count <= sentRef.current) return;
    sending.current = true;
    try {
      accept(await reportPopBattleTaps(battleId, count));
      sentRef.current = count;
    } catch {
      // Offline for a moment: the next report sends the total again.
    } finally {
      sending.current = false;
      if (sendAgain.current) {
        sendAgain.current = false;
        void report();
      }
    }
  }, [battleId, accept]);

  // Load, then follow the socket (with a re-check whenever it reconnects or the app comes back).
  useEffect(() => {
    void load();
    const offEvent = onSocketEvent((event) => {
      if (event.type === 'BATTLE_STARTING' || event.type === 'BATTLE_PROGRESS' || event.type === 'BATTLE_FINISHED') {
        accept(event.battle);
      }
    });
    const offReady = onSocketReady(() => void load());
    const appState = AppState.addEventListener('change', (state) => {
      if (state === 'active') void load();
    });
    return () => {
      offEvent();
      offReady();
      appState.remove();
    };
  }, [load, accept]);

  const isFinished = battle?.status === 'FINISHED' || battle?.status === 'CANCELLED';
  useEffect(() => {
    if (isFinished) return;
    const timer = setInterval(() => setPhoneNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, [isFinished]);

  const serverNow = phoneNow + offsetMs;
  const startsAt = battle?.startsAt ? Date.parse(battle.startsAt) : null;
  const endsAt = battle?.endsAt ? Date.parse(battle.endsAt) : null;
  const phase: BattlePhase = !battle
    ? 'loading'
    : battle.status === 'FINISHED'
      ? 'finished'
      : battle.status === 'CANCELLED'
        ? 'cancelled'
        : startsAt === null || endsAt === null
          ? 'loading'
          : serverNow < startsAt
            ? 'countdown'
            : serverNow < endsAt
              ? 'playing'
              : 'deciding';

  // While tapping: report every second.
  useEffect(() => {
    if (phase !== 'playing') return;
    const timer = setInterval(() => void report(), REPORT_EVERY_MS);
    return () => clearInterval(timer);
  }, [phase, report]);

  // Time's up: send the last total, then ask for the result once the server has decided.
  useEffect(() => {
    if (phase !== 'deciding' || endsAt === null) return;
    void report();
    const wait = Math.max(0, endsAt + RESULT_CHECK_AFTER_END_MS - (Date.now() + offsetMs));
    const timer = setTimeout(() => void load(), wait);
    return () => clearTimeout(timer);
  }, [phase, endsAt, offsetMs, report, load]);

  const target = battle?.targetTaps ?? 0;
  /** One pop. Ignored outside the tapping window and past the target. */
  const tap = useCallback((): boolean => {
    if (phase !== 'playing' || tapsRef.current >= target) return false;
    tapsRef.current += 1;
    setMyTaps(tapsRef.current);
    if (tapsRef.current >= target) void report();
    return true;
  }, [phase, target, report]);

  const amHost = battle !== null && battle.host.id === myUserId;
  const serverMine = battle ? (amHost ? battle.hostTaps : battle.opponentTaps) : 0;
  return {
    battle,
    error,
    phase,
    tap,
    reload: load,
    amHost,
    /** My count: what I tapped here while playing, the server's official total once finished. */
    myCount: phase === 'finished' ? serverMine : myTaps,
    theirCount: battle ? (amHost ? battle.opponentTaps : battle.hostTaps) : 0,
    me: battle ? (amHost ? battle.host : battle.opponent) : null,
    them: battle ? (amHost ? battle.opponent : battle.host) : null,
    /** Whole seconds until tapping starts / ends. */
    secondsToStart: startsAt === null ? 0 : Math.max(0, Math.ceil((startsAt - serverNow) / 1000)),
    secondsLeft: endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - serverNow) / 1000)),
  };
}
