import { BENIBIRU } from '@/constants/benibiru';
import type { BeNibiruCycle, BeNibiruRewardType, MyInstant } from '@/store/benibiru/benibiru.types';

export type CyclePhase = 'waiting' | 'live' | 'done' | 'missed';

export function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function randomTriggerDelay(): number {
  return BENIBIRU.triggerMinMs + Math.random() * (BENIBIRU.triggerMaxMs - BENIBIRU.triggerMinMs);
}

export function createCycle(now: number, delayMs: number = randomTriggerDelay()): BeNibiruCycle {
  return { id: createId('cycle'), triggerAt: Math.round(now + delayMs), completedAt: null, dismissed: false };
}

export function cycleDeadline(cycle: BeNibiruCycle): number {
  return cycle.triggerAt + BENIBIRU.windowMs;
}

export function cyclePhase(cycle: BeNibiruCycle, now: number): CyclePhase {
  if (cycle.completedAt !== null) return 'done';
  if (now < cycle.triggerAt) return 'waiting';
  return now < cycleDeadline(cycle) ? 'live' : 'missed';
}

export function nextCycleAt(cycle: BeNibiruCycle): number {
  return (cycle.completedAt ?? cycleDeadline(cycle)) + BENIBIRU.cooldownMs;
}

export function nextBoundary(cycle: BeNibiruCycle, now: number): number {
  const phase = cyclePhase(cycle, now);
  if (phase === 'waiting') return cycle.triggerAt;
  if (phase === 'live') return cycleDeadline(cycle);
  return nextCycleAt(cycle);
}

export function rewardCycleId(instant: MyInstant): string {
  return instant.cycleId ?? instant.id;
}

export function rewardKey(type: BeNibiruRewardType, instant: MyInstant): string {
  return `${type}:${rewardCycleId(instant)}`;
}
