import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import {
  cancelBeNibiruNotification,
  configureBeNibiruNotifications,
  prepareBeNibiruNotifications,
  scheduleBeNibiruNotification,
} from '@/services/notifications/benibiru-notifications';
import { useAppDispatch, useAppSelector } from '@/store';
import {
  cycleDismissed,
  cycleStarted,
  demoReset,
  friendsSeeded,
  instantPublished,
  selectBeNibiruCycle,
  selectFriendInstants,
} from '@/store/benibiru/benibiru.slice';
import type { DualPhoto, MyInstant } from '@/store/benibiru/benibiru.types';
import { demoFriendInstants } from '@/store/benibiru/demo-instants';
import { createCycle, createId, cycleDeadline, cyclePhase, nextBoundary, nextCycleAt } from '@/utils/benibiru-cycle';

const MAX_TIMER_MS = 60_000;
const BOUNDARY_SLACK_MS = 50;

export function useBeNibiruCycle(enabled: boolean) {
  const dispatch = useAppDispatch();
  const cycle = useAppSelector(selectBeNibiruCycle);
  const friendCount = useAppSelector(selectFriendInstants).length;
  const [now, setNow] = useState(() => Date.now());
  const refresh = useCallback(() => setNow(Date.now()), []);
  const cycleRef = useRef(cycle);
  useEffect(() => {
    cycleRef.current = cycle;
  });

  useEffect(() => {
    if (!enabled) return;
    configureBeNibiruNotifications();
    void prepareBeNibiruNotifications().then(() => {
      const current = cycleRef.current;
      if (current && cyclePhase(current, Date.now()) === 'waiting') void scheduleBeNibiruNotification(current.triggerAt);
    });
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') refresh();
    });
    return () => {
      subscription.remove();
      void cancelBeNibiruNotification();
    };
  }, [enabled, refresh]);

  useEffect(() => {
    if (enabled && friendCount === 0) dispatch(friendsSeeded(demoFriendInstants(Date.now())));
  }, [enabled, friendCount, dispatch]);

  useEffect(() => {
    if (!enabled) return;
    const at = Date.now();
    if (cycle && at < nextCycleAt(cycle)) return;
    const next = createCycle(at);
    dispatch(cycleStarted(next));
    void scheduleBeNibiruNotification(next.triggerAt);
  }, [enabled, cycle, now, dispatch]);

  useEffect(() => {
    if (!enabled || !cycle) return;
    const at = Date.now();
    const wait = Math.min(Math.max(nextBoundary(cycle, at) - at, 0) + BOUNDARY_SLACK_MS, MAX_TIMER_MS);
    const timer = setTimeout(refresh, wait);
    return () => clearTimeout(timer);
  }, [enabled, cycle, now, refresh]);

  const startCycle = useCallback(
    (delayMs: number, notify: boolean) => {
      const next = createCycle(Date.now(), delayMs);
      dispatch(cycleStarted(next));
      void (notify ? scheduleBeNibiruNotification(next.triggerAt) : cancelBeNibiruNotification());
      refresh();
    },
    [dispatch, refresh],
  );

  const triggerNow = useCallback(() => startCycle(0, false), [startCycle]);
  const notifyIn = useCallback((ms: number) => startCycle(ms, true), [startCycle]);

  const resetDemo = useCallback(() => {
    const at = Date.now();
    const next = createCycle(at);
    dispatch(demoReset({ cycle: next, friends: demoFriendInstants(at) }));
    void scheduleBeNibiruNotification(next.triggerAt);
    refresh();
  }, [dispatch, refresh]);

  const dismissLive = useCallback(() => {
    const current = cycleRef.current;
    if (current && cyclePhase(current, Date.now()) === 'live') dispatch(cycleDismissed());
  }, [dispatch]);

  const publish = useCallback(
    (photo: DualPhoto): MyInstant => {
      const instant: MyInstant = { ...photo, id: createId('benibiru'), cycleId: cycleRef.current?.id ?? null, audience: 'friends' };
      dispatch(instantPublished(instant));
      void cancelBeNibiruNotification();
      return instant;
    },
    [dispatch],
  );

  const liveDeadline = enabled && cycle && cyclePhase(cycle, now) === 'live' ? cycleDeadline(cycle) : null;
  const bannerVisible = liveDeadline !== null && cycle?.dismissed === false;

  return { liveDeadline, bannerVisible, refresh, triggerNow, notifyIn, resetDemo, dismissLive, publish };
}
