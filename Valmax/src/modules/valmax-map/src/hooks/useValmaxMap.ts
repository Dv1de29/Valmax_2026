import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BOTTLENECK_SOURCE_PIN_ID, DROP_REWARDS, ENTRANCE_PIN_ID } from '../config';
import { DEFAULT_MAP_MODEL, dropRevealRadiusPx, type MapModel } from '../data/pins';
import { computeDiscoveredPercent } from '../logic/discovery';
import { discoveredPinIdsFor, revealCirclesFor } from '../logic/reveal';
import type { ValmaxMapApi } from '../services/apiTypes';
import { valmaxMapApi } from '../services/valmaxMapApi';
import { VX, shortName } from '../theme';
import type {
  BannerItem,
  FestivalTaskDto,
  MapFilter,
  MapPin,
  MapStateDto,
  MapVariant,
  RevealCircle,
  RippleItem,
  SecretDropDto,
  ValmaxVerificationHooks,
  VerificationProofDto,
  VerificationRequest,
} from '../types';

export type UnlockMethod = 'AUTO' | 'QR' | 'GEOFENCE' | 'DEMO';

export type FocusRequest =
  | { kind: 'focus'; xPercent: number; yPercent: number; zoom?: number; nonce: number }
  | { kind: 'recenter'; nonce: number };

export interface UseValmaxMapOptions {
  api?: ValmaxMapApi;
  model?: MapModel;
  verification?: ValmaxVerificationHooks;
  initialVariant?: MapVariant;
  /** Start with Demo "Instant Unlock" on (defaults to true when the API runs in mock mode). */
  instantUnlock?: boolean;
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
  tasks: FestivalTaskDto[];
  tasksByPin: Record<string, FestivalTaskDto[]>;
  /** Pins that still have AVAILABLE or CLAIMED quests. */
  openTaskPinIds: Set<string>;
  drops: SecretDropDto[];
  activeDrops: SecretDropDto[];
  variant: MapVariant;
  setVariant: (v: MapVariant) => void;
  filter: MapFilter;
  setFilter: (f: MapFilter) => void;
  instantUnlock: boolean;
  setInstantUnlock: (v: boolean) => void;
  hasQrHook: boolean;
  hasProximityHook: boolean;
  busyKey: string | null;
  banners: BannerItem[];
  dismissBanner: (id: string) => void;
  ripples: RippleItem[];
  removeRipple: (id: string) => void;
  focusRequest: FocusRequest | null;
  actions: {
    refresh: () => Promise<void>;
    unlockPin: (pinId: string, method?: UnlockMethod) => Promise<boolean>;
    claimTask: (taskId: string) => Promise<void>;
    completeTask: (taskId: string) => Promise<void>;
    collectDrop: (dropId: string, method?: UnlockMethod) => Promise<boolean>;
    spawnBottleneckDrop: () => Promise<void>;
    simulateWalk: () => Promise<void>;
    resetFog: () => Promise<void>;
    focusOn: (xPercent: number, yPercent: number, zoom?: number) => void;
  };
}

function errorMessage(e: unknown): string {
  if (e instanceof Error) return e.message;
  return typeof e === 'string' ? e : 'Something went wrong';
}

export function useValmaxMap(options: UseValmaxMapOptions = {}): ValmaxMapController {
  const model = options.model ?? DEFAULT_MAP_MODEL;
  const api = options.api ?? valmaxMapApi;
  const hooks = options.verification;

  const [state, setState] = useState<MapStateDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [variant, setVariant] = useState<MapVariant>(options.initialVariant ?? 'night');
  const [filter, setFilter] = useState<MapFilter>('ALL');
  const [instantUnlock, setInstantUnlock] = useState<boolean>(options.instantUnlock ?? api.mode === 'mock');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [ripples, setRipples] = useState<RippleItem[]>([]);
  const [focusRequest, setFocusRequest] = useState<FocusRequest | null>(null);
  const seq = useRef(0);
  const lastPos = useRef<{ x: number; y: number } | null>(null);
  const mounted = useRef(true);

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
  const revealCircles = useMemo(() => revealCirclesFor(model, unlockedPinIds, drops), [model, unlockedPinIds, drops]);
  const discoveredPercent = useMemo(() => computeDiscoveredPercent(model.domain, revealCircles), [model, revealCircles]);
  const discoveredPinIds = useMemo(() => discoveredPinIdsFor(model, unlockedPinIds, revealCircles), [model, unlockedPinIds, revealCircles]);
  const activeDrops = useMemo(() => drops.filter((d) => d.status === 'ACTIVE'), [drops]);
  const tasksByPin = useMemo(() => {
    const m: Record<string, FestivalTaskDto[]> = {};
    for (const t of tasks) (m[t.pinId] ??= []).push(t);
    return m;
  }, [tasks]);
  const openTaskPinIds = useMemo(() => new Set(tasks.filter((t) => t.status !== 'COMPLETED').map((t) => t.pinId)), [tasks]);

  // ------------------------------------------------------------ verification
  const verify = useCallback(
    async (req: VerificationRequest, method: UnlockMethod): Promise<VerificationProofDto | null> => {
      if (method === 'DEMO' || instantUnlock) return { method: 'DEMO' };
      const scanQr = hooks?.scanQr;
      const checkProximity = hooks?.checkProximity;
      if (!scanQr && !checkProximity) return { method: 'DEMO' };
      if ((method === 'QR' || method === 'AUTO') && scanQr) {
        const code = await scanQr(req);
        return code ? { method: 'QR', qrCode: code } : null;
      }
      if ((method === 'GEOFENCE' || method === 'AUTO') && checkProximity) {
        const loc = await checkProximity(req);
        if (!loc) throw new Error('Get closer to this spot to unlock it.');
        return { method: 'GEOFENCE', location: loc };
      }
      throw new Error(method === 'QR' ? 'QR scanning is not configured.' : 'Proximity check is not configured.');
    },
    [hooks, instantUnlock],
  );

  // ------------------------------------------------------------ actions
  const unlockPin = useCallback(
    async (pinId: string, method: UnlockMethod = 'AUTO'): Promise<boolean> => {
      const pin = model.pinById[pinId];
      if (!pin || !state) return false;
      const wasUnlocked = state.unlockedPinIds.includes(pinId);
      setBusyKey(`pin:${pinId}`);
      try {
        const proof = await verify({ kind: 'zone', id: pin.id, label: pin.officialName, xPercent: pin.xPercent, yPercent: pin.yPercent }, method);
        if (!proof) return false;
        const res = await api.unlockPin(pinId, proof);
        setState((s) => (s ? { ...s, unlockedPinIds: res.unlockedPinIds, totalXp: res.totalXp } : s));
        lastPos.current = { x: pin.xPercent, y: pin.yPercent };
        if (!wasUnlocked) {
          pushRipple({
            xPercent: pin.xPercent,
            yPercent: pin.yPercent,
            radiusPx: pin.unlockRadiusPx,
            color: pin.radiusType === 'DISTRICT' ? VX.magenta : VX.cyan,
          });
          pushBanner({ kind: 'ZONE', title: 'ZONE UNLOCKED', subtitle: shortName(pin, 28).toUpperCase(), xp: res.xpAwarded });
        }
        return true;
      } catch (e) {
        pushBanner({ kind: 'ERROR', title: 'UNLOCK FAILED', subtitle: errorMessage(e).toUpperCase() });
        return false;
      } finally {
        if (mounted.current) setBusyKey(null);
      }
    },
    [api, model, state, verify, pushBanner, pushRipple],
  );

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

  const collectDrop = useCallback(
    async (dropId: string, method: UnlockMethod = 'AUTO'): Promise<boolean> => {
      const drop = state?.drops.find((d) => d.id === dropId);
      if (!drop || drop.status !== 'ACTIVE') return false;
      setBusyKey(`drop:${dropId}`);
      try {
        const proof = await verify({ kind: 'drop', id: drop.id, label: drop.areaName, xPercent: drop.xPercent, yPercent: drop.yPercent }, method);
        if (!proof) return false;
        const res = await api.claimDrop(dropId, proof);
        setState((s) => (s ? { ...s, totalXp: res.totalXp, drops: s.drops.map((d) => (d.id === dropId ? res.drop : d)) } : s));
        lastPos.current = { x: drop.xPercent, y: drop.yPercent };
        pushRipple({ xPercent: drop.xPercent, yPercent: drop.yPercent, radiusPx: dropRevealRadiusPx(model) * 1.6, color: VX.amber });
        pushBanner({
          kind: 'DROP',
          title: 'HIDDEN PACKAGE COLLECTED',
          subtitle: res.drop.perk ? `${res.drop.areaName} · ${res.drop.perk}` : res.drop.areaName,
          xp: res.xpAwarded,
        });
        return true;
      } catch (e) {
        pushBanner({ kind: 'ERROR', title: 'COLLECT FAILED', subtitle: errorMessage(e).toUpperCase() });
        return false;
      } finally {
        if (mounted.current) setBusyKey(null);
      }
    },
    [api, model, state, verify, pushBanner, pushRipple],
  );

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

  /** Demo: "walk" to the nearest zone that is still fogged and unlock it. */
  const simulateWalk = useCallback(async () => {
    if (!state) return;
    const from = lastPos.current ?? (() => {
      const e = model.pinById[ENTRANCE_PIN_ID];
      return e ? { x: e.xPercent, y: e.yPercent } : { x: 50, y: 50 };
    })();
    const dist = (p: MapPin) => Math.hypot(p.xPercent - from.x, (p.yPercent - from.y) / model.aspectRatio);
    const pick = (cands: MapPin[]) => cands.sort((a, b) => dist(a) - dist(b))[0];
    const target =
      pick(model.pins.filter((p) => p.tier === 'primary' && !unlockedPinIds.has(p.id) && !discoveredPinIds.has(p.id))) ??
      pick(model.pins.filter((p) => p.tier === 'primary' && !unlockedPinIds.has(p.id))) ??
      pick(model.pins.filter((p) => !discoveredPinIds.has(p.id)));
    if (!target) {
      pushBanner({ kind: 'INFO', title: 'MAP COMPLETE', subtitle: 'EVERY ZONE IS DISCOVERED' });
      return;
    }
    focusOn(target.xPercent, target.yPercent, 1.8);
    await unlockPin(target.id, 'DEMO');
  }, [state, model, unlockedPinIds, discoveredPinIds, pushBanner, focusOn, unlockPin]);

  const resetFog = useCallback(async () => {
    setBusyKey('reset');
    try {
      const s = await api.resetMapState();
      setState(s);
      lastPos.current = null;
      setFocusRequest({ kind: 'recenter', nonce: ++seq.current });
      pushBanner({ kind: 'INFO', title: 'FOG RESET', subtitle: 'FRESH SESSION · ENTRANCE ONLY' });
    } catch (e) {
      pushBanner({ kind: 'ERROR', title: 'RESET FAILED', subtitle: errorMessage(e).toUpperCase() });
    } finally {
      if (mounted.current) setBusyKey(null);
    }
  }, [api, pushBanner]);

  return {
    model,
    ready: state !== null,
    loading,
    error,
    apiMode: api.mode,
    totalXp: state?.totalXp ?? 0,
    unlockedPinIds,
    discoveredPinIds,
    revealCircles,
    discoveredPercent,
    tasks,
    tasksByPin,
    openTaskPinIds,
    drops,
    activeDrops,
    variant,
    setVariant,
    filter,
    setFilter,
    instantUnlock,
    setInstantUnlock,
    hasQrHook: !!hooks?.scanQr,
    hasProximityHook: !!hooks?.checkProximity,
    busyKey,
    banners,
    dismissBanner,
    ripples,
    removeRipple,
    focusRequest,
    actions: { refresh, unlockPin, claimTask, completeTask, collectDrop, spawnBottleneckDrop, simulateWalk, resetFog, focusOn },
  };
}
