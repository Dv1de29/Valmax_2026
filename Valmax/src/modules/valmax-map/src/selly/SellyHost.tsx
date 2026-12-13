import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { CONTROLS_GUTTER } from '../components/MapViewport';
import { STORAGE_KEYS, loadJson, removeJson, saveJson } from '../services/progressStorage';
import type { MapAchievement } from '../types';
import { SellyBriefingCard } from './SellyBriefingCard';
import { SellyCoPilot, type SellyBubble } from './SellyCoPilot';
import type { SellyClip, SellyReaction } from './sellyAssets';
import { BRIEFING_TOUR, SELLY_COPY } from './sellyScript';
import type { SellyStage, SellyTask } from './useSellyStage';
import { useSellyVoice } from './useSellyVoice';

export interface SellyHostHandle {
  replayBriefing: () => void;
  testReaction: (kind: SellyReaction) => void;
  resetIntro: () => void;
  yieldCamera: () => void;
  silence: () => void;
}

export interface SellyHostProps {
  ready: boolean;
  active: boolean;
  stage: SellyStage;
  achievements: MapAchievement[];
  topClear: number;
  controlsBottom: number;
  onAsk?: () => void;
}

type Mode = 'hidden' | 'card' | 'mini';

const BUBBLE_MS = 3000;
const TASK_ZOOM = 1.6;
const BANNER_LANE = 54;

function isSeen(v: unknown): v is true {
  return v === true;
}

function reactionFor(event: MapAchievement): SellyReaction {
  return event.kind === 'zone' ? 'zoneUnlock' : 'packageFound';
}

export const SellyHost = forwardRef<SellyHostHandle, SellyHostProps>(function SellyHost(
  { ready, active, stage, achievements, topClear, controlsBottom, onAsk },
  ref,
) {
  const [mode, setMode] = useState<Mode>('hidden');
  const [bubble, setBubble] = useState<SellyBubble | null>(null);
  const tour = useRef({ next: 0, yielded: false, moved: false });
  const alive = useRef(true);
  const introChecked = useRef(false);
  const lastNonce = useRef(0);
  const { setSpotlight, glideTo, glideHome } = stage;

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const endTour = useCallback(
    (returnHome: boolean) => {
      const t = tour.current;
      t.next = BRIEFING_TOUR.length;
      setSpotlight(false);
      if (returnHome && t.moved && !t.yielded) glideHome();
      t.moved = false;
    },
    [glideHome, setSpotlight],
  );

  const onReaction = useCallback((kind: SellyReaction) => setBubble({ kind, id: Date.now() }), []);
  const onEnd = useCallback(
    (clip: SellyClip, finished: boolean) => {
      if (clip !== 'briefing') return;
      endTour(finished);
      setMode((m) => (m === 'card' ? 'mini' : m));
    },
    [endTour],
  );

  const voice = useSellyVoice({ onReaction, onEnd });
  const { activeClip, isPlaying, position, playBriefing, playReaction, stop } = voice;

  const startBriefing = useCallback(() => {
    tour.current = { next: 0, yielded: false, moved: false };
    setSpotlight(false);
    setMode('card');
    playBriefing();
  }, [playBriefing, setSpotlight]);

  const collapse = useCallback(
    (returnHome: boolean) => {
      stop();
      endTour(returnHome);
      setMode('mini');
    },
    [endTour, stop],
  );

  const announce = useCallback(
    (kind: SellyReaction, forced: boolean) => {
      if (!forced && (!active || mode !== 'mini')) return;
      if (mode === 'card') collapse(true);
      else if (mode === 'hidden') setMode('mini');
      playReaction(kind);
    },
    [active, collapse, mode, playReaction],
  );

  useEffect(() => {
    if (activeClip !== 'briefing' || !isPlaying) return;
    const t = tour.current;
    while (t.next < BRIEFING_TOUR.length) {
      const cue = BRIEFING_TOUR[t.next];
      if (!cue || cue.at > position) break;
      t.next += 1;
      if (cue.spotlight) setSpotlight(true);
      if (!t.yielded && glideTo(cue.target)) t.moved = true;
    }
  }, [activeClip, glideTo, isPlaying, position, setSpotlight]);

  useEffect(() => {
    if (!ready || !active || introChecked.current) return;
    introChecked.current = true;
    void loadJson(STORAGE_KEYS.sellyIntro, isSeen).then((seen) => {
      if (!alive.current) return;
      if (seen) {
        setMode('mini');
        return;
      }
      void saveJson(STORAGE_KEYS.sellyIntro, true);
      startBriefing();
    });
  }, [active, ready, startBriefing]);

  useEffect(() => {
    if (active) return;
    stop();
    endTour(false);
    setBubble(null);
    setMode((m) => (m === 'card' ? 'mini' : m));
  }, [active, endTour, stop]);

  useEffect(() => {
    const fresh = achievements.filter((event) => event.nonce > lastNonce.current);
    if (fresh.length === 0) return;
    lastNonce.current = Math.max(...fresh.map((event) => event.nonce));
    fresh.forEach((event) => announce(reactionFor(event), false));
  }, [achievements, announce]);

  useEffect(() => {
    if (!bubble) return;
    const id = setTimeout(() => setBubble(null), BUBBLE_MS);
    return () => clearTimeout(id);
  }, [bubble]);

  useImperativeHandle(
    ref,
    () => ({
      replayBriefing: startBriefing,
      testReaction: (kind: SellyReaction) => announce(kind, true),
      resetIntro: () => void removeJson(STORAGE_KEYS.sellyIntro),
      yieldCamera: () => {
        tour.current.yielded = true;
      },
      silence: () => voice.stop(),
    }),
    [announce, startBriefing, voice],
  );

  const onClose = useCallback(() => collapse(true), [collapse]);
  const onTaskPress = useCallback(
    (task: SellyTask) => {
      collapse(false);
      glideTo(task.target, TASK_ZOOM);
    },
    [collapse, glideTo],
  );

  if (!ready) return null;
  return (
    <>
      {mode === 'card' ? (
        <SellyBriefingCard
          voice={voice}
          tasks={stage.tasks}
          bottom={controlsBottom}
          right={CONTROLS_GUTTER}
          onReplay={startBriefing}
          onClose={onClose}
          onTaskPress={onTaskPress}
        />
      ) : null}
      {mode === 'mini' ? <SellyCoPilot top={topClear + BANNER_LANE} speaking={voice.isAudible} bubble={bubble} label={onAsk ? SELLY_COPY.ask : SELLY_COPY.open} onPress={onAsk ?? startBriefing} /> : null}
    </>
  );
});
