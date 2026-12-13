import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BOTTLENECK_SOURCE_PIN_ID, DROP_REWARDS, EXPLORE } from '../config';
import { DEFAULT_MAP_MODEL, dropRevealRadiusPx, type MapModel } from '../data/pins';
import { closestPointOnSegment, type Point } from '../logic/geometry';
import type { ValmaxMapApi } from '../services/apiTypes';
import { valmaxMapApi } from '../services/valmaxMapApi';
import { VX, shortName } from '../theme';
import { metersBetweenPx } from '../utils/gpsCalibration';
import type {
  BannerItem,
  FestivalTaskDto,
  MapAchievement,
  MapFilter,
  MapPin,
  MapStateDto,
  MapVariant,
  MapVariantMode,
  PlayerFix,
  RevealCircle,
  RippleItem,
  SecretDropDto,
  VerificationProofDto,
} from '../types';
import { useDayNightVariant } from './useDayNightVariant';
import { useExploration } from './useExploration';

export type FocusRequest =
  | { kind: 'focus'; xPercent: number; yPercent: number; zoom?: number; nonce: number }
  | { kind: 'recenter'; nonce: number };

export interface UseValmaxMapOptions {
  api?: ValmaxMapApi;
  model?: MapModel;
  initialVariant?: MapVariantMode;
}

export interface ValmaxMapController {
  model: MapModel;
  ready: boolean;
  loading: boolean;
  error: string | null;
  apiMode: 'mock' | 'http';
  totalXp: number;
  unlockedPinIds: Set<string>;
  discoveredPinIds: Set<string>;
  revealCircles: RevealCircle[];
  discoveredPercent: number;
  /** The whole festival is uncovered (walked, or Unlock 100 %): the fog fades out. */
  mapComplete: boolean;
  tasks: FestivalTaskDto[];
  tasksByPin: Record<string, FestivalTaskDto[]>;
  /** Pins that still have AVAILABLE or CLAIMED quests. */
  openTaskPinIds: Set<string>;
  drops: SecretDropDto[];
  activeDrops: SecretDropDto[];
  variant: MapVariant;
  variantMode: MapVariantMode;
  setVariant: (mode: MapVariantMode) => void;
  filter: MapFilter;
  setFilter: (f: MapFilter) => void;
  busyKey: string | null;
  banners: BannerItem[];
  dismissBanner: (id: string) => void;
  ripples: RippleItem[];
  removeRipple: (id: string) => void;
  focusRequest: FocusRequest | null;
  achievements: MapAchievement[];
  actions: {
    refresh: () => Promise<void>;
    /** Feed every player position here: clears fog along the path, unlocks zones and collects packages in reach. */
    explore: (fix: PlayerFix) => void;
    claimTask: (taskId: string) => Promise<void>;
    completeTask: (taskId: string) => Promise<void>;
    spawnBottleneckDrop: () => Promise<void>;
    /** Demo: uncover 100 % of the map at once. */
    revealAll: () => void;
    resetFog: () => Promise<void>;
    focusOn: (xPercent: number, yPercent: number, zoom?: number) => void;
  };
}

const ACHIEVEMENT_LOG_SIZE = 8;

function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  return typeof e === 'string' ? e : 'Something went wrong';
}

export function useValmaxMap(options: UseValmaxMapOptions = {}): ValmaxMapController {
  const model = options.model ?? DEFAULT_MAP_MODEL;
  const api = options.api ?? valmaxMapApi;

  const [state, setState] = useState<MapStateDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { variant, mode: variantMode, setMode: setVariant } = useDayNightVariant(options.initialVariant);
  const [filter, setFilter] = useState<MapFilter>('ALL');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [ripples, setRipples] = useState<RippleItem[]>([]);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const [achievements, setAchievements] = useState<MapAchievement[]>([]);
  const seq = useRef(0);
  const mounted = useRef(true);
  /** Pins / drops already reached by the player (unlock in flight or done), so each fires once. */
  const reached = useRef(new Set<string>());
  const lastPos = useRef<Point | null>(null);
  const wasComplete = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const nextId = useCallback((p: string) => `${p}-${++seq.current}`, []);
  const pushBanner = useCallback((b: Omit<BannerItem, 'id'>) => setBanners((q) => [...q, { ...b, id: nextId('banner') }]), [nextId]);
  const pushRipple = useCallback((r: Omit<RippleItem, 'id'>) => setRipples((q) => [...q, { ...r, id: nextId('ripple') }]), [nextId]);
  const dismissBanner = useCallback((id: string) => setBanners((q) => q.filter((b) => b.id !== id)), []);
  const removeRipple = useCallback((id: string) => setRipples((q) => q.filter((r) => r.id !== id)), []);
  const pushAchievement = useCallback((event: MapAchievement) => setAchievements((log) => [...log.slice(1 - ACHIEVEMENT_LOG_SIZE), event]), []);
  const focusOn = useCallback(
    (xPercent: number, yPercent: number, zoom?: number) => setFocusRequest({ kind: 'focus', xPercent, yPercent, zoom, nonce: ++seq.current }),
    [],
  );

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const s = await api.getMapState();
      if (!mounted.current) return;
      setState(s);
      setError(null);
    } catch (e) {
      if (mounted.current) setError(errorMessage(e));
    } finally {
      if (mounted.current) setLoading(false);
    }
  }, [api]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // ------------------------------------------------------------ derived state
  const unlockedPinIds = useMemo(() => new Set(state?.unlockedPinIds ?? []), [state?.unlockedPinIds]);
  const drops = useMemo(() => state?.drops ?? [], [state?.drops]);
  const tasks = useMemo(() => state?.tasks ?? [], [state?.tasks]);
  const exploration = useExploration(model, unlockedPinIds, drops);
  const activeDrops = useMemo(() => drops.filter((d) => d.status === 'ACTIVE'), [drops]);
  const tasksByPin = useMemo(() => {
    const m: Record<string, FestivalTaskDto[]> = {};
    for (const t of tasks) (m[t.pinId] ??= []).push(t);
    return m;
  }, [tasks]);
  const openTaskPinIds = useMemo(() => new Set(tasks.filter((t) => t.status !== 'COMPLETED').map((t) => t.pinId)), [tasks]);

  useEffect(() => {
    if (exploration.complete && !wasComplete.current) {
      pushBanner({ kind: 'INFO', title: 'MAP 100% DISCOVERED', subtitle: 'EVERY CORNER OF NIBIRU UNCOVERED' });
    }
    wasComplete.current = exploration.complete;
  }, [exploration.complete, pushBanner]);

  // ------------------------------------------------------------ automatic (location-based) unlocks
  /** A failed automatic action may fire again once the player is still there after EXPLORE.retryMs. */
  const fail = useCallback(
    (key: string, title: string, e: unknown) => {
      pushBanner({ kind: 'ERROR', title, subtitle: errorMessage(e).toUpperCase() });
      setTimeout(() => reached.current.delete(key), EXPLORE.retryMs);
    },
    [pushBanner],
  );

  const autoUnlock = useCallback(
    async (pin: MapPin, proof: VerificationProofDto) => {
      const key = `pin:${pin.id}`;
      reached.current.add(key);
      try {
        const res = await api.unlockPin(pin.id, proof);
        if (!mounted.current) return;
        setState((s) => (s ? { ...s, unlockedPinIds: res.unlockedPinIds, totalXp: res.totalXp } : s));
        pushRipple({
          xPercent: (100 * pin.groundX) / model.width,
          yPercent: (100 * pin.groundY) / model.height,
          radiusPx: pin.unlockRadiusPx,
          color: pin.radiusType === 'DISTRICT' ? VX.magenta : VX.cyan,
        });
        // landmarks get the full GTA toast; small spots just ripple (and add XP) so walking never floods the queue
        if (pin.tier === 'primary') {
          pushBanner({ kind: 'ZONE', title: 'ZONE UNLOCKED', subtitle: shortName(pin, 28).toUpperCase(), xp: res.xpAwarded });
        }
        if (pin.radiusType === 'DISTRICT') pushAchievement({ kind: 'zone', pinId: pin.id, nonce: ++seq.current });
      } catch (e) {
        fail(key, 'UNLOCK FAILED', e);
      }
    },
    [api, fail, model, pushAchievement, pushBanner, pushRipple],
  );

  const autoCollect = useCallback(
    async (drop: SecretDropDto, proof: VerificationProofDto) => {
      const key = `drop:${drop.id}`;
      reached.current.add(key);
      try {
        const res = await api.claimDrop(drop.id, proof);
        if (!mounted.current) return;
        setState((s) => (s ? { ...s, totalXp: res.totalXp, drops: s.drops.map((d) => (d.id === drop.id ? res.drop : d)) } : s));
        pushRipple({ xPercent: drop.xPercent, yPercent: drop.yPercent, radiusPx: dropRevealRadiusPx(model) * 1.6, color: VX.amber });
        pushBanner({
          kind: 'DROP',
          title: 'HIDDEN PACKAGE COLLECTED',
          subtitle: res.drop.perk ? `${res.drop.areaName} · ${res.drop.perk}` : res.drop.areaName,
          xp: res.xpAwarded,
        });
        pushAchievement({ kind: 'package', dropId: drop.id, nonce: ++seq.current });
      } catch (e) {
        fail(key, 'COLLECT FAILED', e);
      }
    },
    [api, fail, model, pushAchievement, pushBanner, pushRipple],
  );

  const { walk } = exploration;
  const ready = state !== null;
  const explore = useCallback(
    (fix: PlayerFix) => {
      const to = { x: fix.x, y: fix.y };
      const from = fix.jump || !lastPos.current ? to : lastPos.current;
      lastPos.current = to;
      walk(from, to);
      if (!ready) return;
      /** Real-world distance from the walked segment to (x, y), against `meters`. */
      const inReach = (x: number, y: number, meters: number) => {
        const q = closestPointOnSegment(x, y, from, to);
        // cheap pre-filter: the map is ~2.4–2.5 px per metre, so anything beyond 4 px/m is out of reach
        if (Math.hypot(q.x - x, q.y - y) > meters * 4) return false;
        return metersBetweenPx(q, { x, y }) <= meters;
      };
      for (const pin of model.pins) {
        if (unlockedPinIds.has(pin.id) || reached.current.has(`pin:${pin.id}`)) continue;
        if (inReach(pin.groundX, pin.groundY, pin.proximityM)) void autoUnlock(pin, fix.proof);
      }
      for (const d of activeDrops) {
        if (reached.current.has(`drop:${d.id}`)) continue;
        if (inReach((d.xPercent / 100) * model.width, (d.yPercent / 100) * model.height, EXPLORE.dropProximityM)) void autoCollect(d, fix.proof);
      }
    },
    [walk, ready, model, unlockedPinIds, activeDrops, autoUnlock, autoCollect],
  );

  // ------------------------------------------------------------ quests
  const runTaskAction = useCallback(
    async (taskId: string, kind: 'claim' | 'complete') => {
      setBusyKey(`task:${taskId}`);
      try {
        const res = kind === 'claim' ? await api.claimTask(taskId) : await api.completeTask(taskId);
        setState((s) => (s ? { ...s, totalXp: res.totalXp, tasks: s.tasks.map((t) => (t.id === res.task.id ? res.task : t)) } : s));
        if (kind === 'complete') {
          pushBanner({ kind: 'TASK', title: 'TASK COMPLETE', subtitle: res.task.title.toUpperCase(), xp: res.xpAwarded });
        }
      } catch (e) {
        pushBanner({ kind: 'ERROR', title: kind === 'claim' ? 'CLAIM FAILED' : 'COMPLETE FAILED', subtitle: errorMessage(e).toUpperCase() });
      } finally {
        if (mounted.current) setBusyKey(null);
      }
    },
    [api, pushBanner],
  );
  const claimTask = useCallback((taskId: string) => runTaskAction(taskId, 'claim'), [runTaskAction]);
  const completeTask = useCallback((taskId: string) => runTaskAction(taskId, 'complete'), [runTaskAction]);

  // ------------------------------------------------------------ organizer / demo
  const spawnBottleneckDrop = useCallback(async () => {
    setBusyKey('spawn');
    try {
      const source = model.pinById[BOTTLENECK_SOURCE_PIN_ID];
      const drop = await api.spawnDrop({
        reason: 'BOTTLENECK',
        sourcePinId: BOTTLENECK_SOURCE_PIN_ID,
        rewardXp: DROP_REWARDS.bottleneck.rewardXp,
        multiplier: DROP_REWARDS.bottleneck.multiplier,
        perk: DROP_REWARDS.bottleneck.perk,
      });
      setState((s) => (s ? { ...s, drops: [...s.drops.filter((d) => d.id !== drop.id), drop] } : s));
      pushBanner({
        kind: 'SPAWN',
        title: `CROWD ALERT // ${source ? shortName(source, 20).toUpperCase() : 'ARENA'}`,
        subtitle: `SECRET DROP @ ${drop.areaName} · ${drop.multiplier}X XP${drop.perk ? ` + ${drop.perk}` : ''}`,
      });
      focusOn(drop.xPercent, drop.yPercent, 2.2);
    } catch (e) {
      pushBanner({ kind: 'ERROR', title: 'SPAWN FAILED', subtitle: errorMessage(e).toUpperCase() });
    } finally {
      if (mounted.current) setBusyKey(null);
    }
  }, [api, model, pushBanner, focusOn]);

  const { revealAll, reset: resetExploration } = exploration;

  const resetFog = useCallback(async () => {
    setBusyKey('reset');
    try {
      const s = await api.resetMapState();
      if (!mounted.current) return;
      setState(s);
      resetExploration();
      setVariant('auto');
      reached.current.clear();
      lastPos.current = null;
      setFocusRequest({ kind: 'recenter', nonce: ++seq.current });
      pushBanner({ kind: 'INFO', title: 'FOG RESET', subtitle: 'FRESH SESSION · ENTRANCE ONLY' });
    } catch (e) {
      pushBanner({ kind: 'ERROR', title: 'RESET FAILED', subtitle: errorMessage(e).toUpperCase() });
    } finally {
      if (mounted.current) setBusyKey(null);
    }
  }, [api, pushBanner, resetExploration, setVariant]);

  return {
    model,
    ready,
    loading,
    error,
    apiMode: api.mode,
    totalXp: state?.totalXp ?? 0,
    unlockedPinIds,
    discoveredPinIds: exploration.discoveredPinIds,
    revealCircles: exploration.revealCircles,
    discoveredPercent: exploration.discoveredPercent,
    mapComplete: exploration.complete,
    tasks,
    tasksByPin,
    openTaskPinIds,
    drops,
    activeDrops,
    variant,
    variantMode,
    setVariant,
    filter,
    setFilter,
    busyKey,
    banners,
    dismissBanner,
    ripples,
    removeRipple,
    focusRequest,
    achievements,
    actions: { refresh, explore, claimTask, completeTask, spawnBottleneckDrop, revealAll, resetFog, focusOn },
  };
}
