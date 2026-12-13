import { BOTTLENECK_SOURCE_PIN_ID, DROP_REWARDS, ENTRANCE_PIN_ID } from '../config';
import { SEED_DROP_KEYS } from '../data/dropSpots';
import { DEFAULT_MAP_MODEL, type MapModel, type ResolvedDropSpot } from '../data/pins';
import { seedTasks } from '../data/questSeeds';
import { revealCirclesFor, discoveredPinIdsFor, isPercentPointRevealed } from '../logic/reveal';
import type {
  ClaimDropResponseDto,
  FestivalTaskDto,
  MapStateDto,
  SecretDropDto,
  SpawnDropRequestDto,
  TaskActionResponseDto,
  UnlockResponseDto,
  VerificationProofDto,
} from '../types';
import { ValmaxApiError, type ValmaxMapApi } from './apiTypes';
import { STORAGE_KEYS, loadJson, saveJson } from './progressStorage';

function isMapState(v: unknown): v is MapStateDto {
  if (typeof v !== 'object' || v === null) return false;
  const o = v as Partial<Record<keyof MapStateDto, unknown>>;
  return typeof o.totalXp === 'number' && Array.isArray(o.unlockedPinIds) && Array.isArray(o.tasks) && Array.isArray(o.drops);
}

/**
 * Stand-in for the Spring Boot backend, seeded from nibiru_pins.json. It enforces the same rules the real API is
 * expected to enforce (see README → "Backend contract"), so the UI behaves identically once wired. Like a real
 * server it keeps its state between sessions: saved locally (AsyncStorage / localStorage) after every change.
 */
export class MockMapBackend implements ValmaxMapApi {
  readonly mode = 'mock' as const;
  private state: MapStateDto;
  private seq = 0;
  private restoring: Promise<void> | null = null;

  constructor(private readonly model: MapModel = DEFAULT_MAP_MODEL, private readonly latencyMs = 140) {
    this.state = this.seed();
  }

  async getMapState(): Promise<MapStateDto> {
    await this.restore();
    return this.respond(this.snapshot());
  }

  async unlockPin(pinId: string, _proof: VerificationProofDto): Promise<UnlockResponseDto> {
    await this.restore();
    const pin = this.model.pinById[pinId];
    if (!pin) throw new ValmaxApiError(`Unknown pin ${pinId}`, 404);
    let xpAwarded = 0;
    if (!this.state.unlockedPinIds.includes(pinId)) {
      this.state.unlockedPinIds = [...this.state.unlockedPinIds, pinId];
      xpAwarded = pin.unlockXp;
      this.state.totalXp += xpAwarded;
      this.persist();
    }
    return this.respond({ pinId, unlockedPinIds: [...this.state.unlockedPinIds], xpAwarded, totalXp: this.state.totalXp });
  }

  async claimTask(taskId: string): Promise<TaskActionResponseDto> {
    await this.restore();
    const task = this.findTask(taskId);
    if (!this.isPinDiscovered(task.pinId)) throw new ValmaxApiError('Unlock this zone before claiming its tasks', 409);
    if (task.status !== 'AVAILABLE') throw new ValmaxApiError(`Task is already ${task.status}`, 409);
    const next = this.replaceTask({ ...task, status: 'CLAIMED' });
    this.persist();
    return this.respond({ task: next, xpAwarded: 0, totalXp: this.state.totalXp });
  }

  async completeTask(taskId: string): Promise<TaskActionResponseDto> {
    await this.restore();
    const task = this.findTask(taskId);
    if (task.status !== 'CLAIMED') throw new ValmaxApiError('Claim the task before completing it', 409);
    const next = this.replaceTask({ ...task, status: 'COMPLETED' });
    this.state.totalXp += next.xp;
    this.persist();
    return this.respond({ task: next, xpAwarded: next.xp, totalXp: this.state.totalXp });
  }

  async spawnDrop(request: SpawnDropRequestDto): Promise<SecretDropDto> {
    await this.restore();
    const spot = this.pickSpawnSpot(request.sourcePinId ?? BOTTLENECK_SOURCE_PIN_ID);
    const reward = request.reason === 'SEED' ? DROP_REWARDS.seed : DROP_REWARDS.bottleneck;
    const drop = this.makeDrop(spot, {
      reason: request.reason,
      rewardXp: request.rewardXp ?? reward.rewardXp,
      multiplier: request.multiplier ?? reward.multiplier,
      perk: request.perk ?? reward.perk,
      ttlMinutes: 20,
    });
    this.state.drops = [...this.state.drops, drop];
    this.persist();
    return this.respond(drop);
  }

  async claimDrop(dropId: string, _proof: VerificationProofDto): Promise<ClaimDropResponseDto> {
    await this.restore();
    const drop = this.state.drops.find((d) => d.id === dropId);
    if (!drop) throw new ValmaxApiError(`Unknown drop ${dropId}`, 404);
    if (drop.status !== 'ACTIVE') throw new ValmaxApiError(`Drop is ${drop.status}`, 409);
    const next: SecretDropDto = { ...drop, status: 'COLLECTED' };
    this.state.drops = this.state.drops.map((d) => (d.id === dropId ? next : d));
    const xpAwarded = next.rewardXp * next.multiplier;
    this.state.totalXp += xpAwarded;
    this.persist();
    return this.respond({ drop: next, xpAwarded, totalXp: this.state.totalXp });
  }

  async resetMapState(): Promise<MapStateDto> {
    await this.restore();
    this.state = this.seed();
    this.persist();
    return this.respond(this.snapshot());
  }

  // ------------------------------------------------------------ internals
  /** Load the saved state once, lazily (first request), so nothing touches storage during a server render. */
  private restore(): Promise<void> {
    this.restoring ??= loadJson(STORAGE_KEYS.mockState, isMapState).then((saved) => {
      if (saved) this.state = saved;
    });
    return this.restoring;
  }

  private persist(): void {
    void saveJson(STORAGE_KEYS.mockState, this.state);
  }

  private seed(): MapStateDto {
    const entrance = this.model.pinById[ENTRANCE_PIN_ID] ? [ENTRANCE_PIN_ID] : this.model.pins.slice(0, 1).map((p) => p.id);
    const drops = this.model.dropSpots
      .filter((s) => SEED_DROP_KEYS.includes(s.key))
      .map((s) => this.makeDrop(s, { reason: 'SEED', ...DROP_REWARDS.seed, ttlMinutes: null }));
    return { userId: 'demo-user', totalXp: 0, unlockedPinIds: entrance, tasks: seedTasks(this.model.pins), drops };
  }

  private makeDrop(
    spot: ResolvedDropSpot,
    o: { reason: SecretDropDto['reason']; rewardXp: number; multiplier: number; perk: string | null; ttlMinutes: number | null },
  ): SecretDropDto {
    this.seq += 1;
    const now = Date.now();
    return {
      id: `drop-${spot.key}-${now.toString(36)}-${this.seq}`,
      label: 'HIDDEN PACKAGE',
      areaName: spot.areaName,
      xPercent: spot.xPercent,
      yPercent: spot.yPercent,
      rewardXp: o.rewardXp,
      multiplier: o.multiplier,
      perk: o.perk,
      status: 'ACTIVE',
      reason: o.reason,
      nearPinId: spot.anchorPinId,
      spawnedAt: new Date(now).toISOString(),
      expiresAt: o.ttlMinutes ? new Date(now + o.ttlMinutes * 60000).toISOString() : null,
    };
  }

  /** Under-visited = still fogged, no live package, as far as possible from the bottleneck. */
  private pickSpawnSpot(sourcePinId: string): ResolvedDropSpot {
    const src = this.model.pinById[sourcePinId];
    const revealed = revealCirclesFor(this.model, this.state.unlockedPinIds, this.state.drops);
    const busy = new Set(this.state.drops.filter((d) => d.status === 'ACTIVE').map((d) => `${d.xPercent}:${d.yPercent}`));
    const scored = this.model.dropSpots
      .map((s) => {
        const fogged = !isPercentPointRevealed(this.model, s.xPercent, s.yPercent, revealed);
        const free = !busy.has(`${s.xPercent}:${s.yPercent}`);
        const dist = src ? Math.hypot(s.xPercent - src.xPercent, (s.yPercent - src.yPercent) / this.model.aspectRatio) : 0;
        return { s, score: (free ? 1000 : 0) + (fogged ? 100 : 0) + dist };
      })
      .sort((a, b) => b.score - a.score);
    const best = scored[0].s;
    if (!busy.has(`${best.xPercent}:${best.yPercent}`)) return best;
    // every spot already has a live package: jitter around the best one
    return { ...best, xPercent: best.xPercent + (Math.random() * 4 - 2), yPercent: best.yPercent + (Math.random() * 4 - 2) };
  }

  private isPinDiscovered(pinId: string): boolean {
    const unlocked = new Set(this.state.unlockedPinIds);
    const revealed = revealCirclesFor(this.model, unlocked, this.state.drops);
    return discoveredPinIdsFor(this.model, unlocked, revealed).has(pinId);
  }

  private findTask(taskId: string): FestivalTaskDto {
    const task = this.state.tasks.find((t) => t.id === taskId);
    if (!task) throw new ValmaxApiError(`Unknown task ${taskId}`, 404);
    return task;
  }

  private replaceTask(task: FestivalTaskDto): FestivalTaskDto {
    this.state.tasks = this.state.tasks.map((t) => (t.id === task.id ? task : t));
    return task;
  }

  private snapshot(): MapStateDto {
    return {
      ...this.state,
      unlockedPinIds: [...this.state.unlockedPinIds],
      tasks: this.state.tasks.map((t) => ({ ...t })),
      drops: this.state.drops.map((d) => ({ ...d })),
      serverTime: new Date().toISOString(),
    };
  }

  private respond<T>(value: T): Promise<T> {
    return new Promise((resolve) => setTimeout(() => resolve(value), this.latencyMs));
  }
}
