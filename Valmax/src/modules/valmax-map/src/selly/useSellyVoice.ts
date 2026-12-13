import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioSource } from 'expo-audio';
import { useCallback, useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import { Platform } from 'react-native';
import { SELLY_CLIPS, type SellyClip, type SellyReaction } from './sellyAssets';

const TICK_MS = 100;
const QUEUE_GAP_MS = 250;
const REPEAT_COOLDOWN_MS = 2500;

export interface SellyVoice {
  activeClip: SellyClip | null;
  isPlaying: boolean;
  isAudible: boolean;
  isBlocked: boolean;
  isMuted: boolean;
  position: number;
  progress: number;
  playBriefing: () => void;
  playReaction: (type: SellyReaction) => void;
  stop: () => void;
  toggleMute: () => void;
}

export interface SellyVoiceHandlers {
  onReaction?: (type: SellyReaction) => void;
  onEnd?: (clip: SellyClip, finished: boolean) => void;
}

interface Playback {
  clip: SellyClip;
  position: number;
  duration: number;
  withAudio: boolean;
}

interface Clock {
  clip: SellyClip;
  startedAt: number;
}

interface VoiceView {
  setPlayback: Dispatch<SetStateAction<Playback | null>>;
  setBlockedClip: Dispatch<SetStateAction<SellyClip | null>>;
  handlers: RefObject<SellyVoiceHandlers>;
}

type Subscription = ReturnType<AudioPlayer['addListener']>;

const channel: { token: number; player: AudioPlayer | null; interrupt: (() => void) | null } = { token: 0, player: null, interrupt: null };

function halt(player: AudioPlayer): void {
  try {
    player.pause();
  } catch {}
  try {
    player.remove();
  } catch {}
  try {
    player.release();
  } catch {}
}

function dropChannelPlayer(): void {
  const player = channel.player;
  channel.player = null;
  if (player) halt(player);
}

function vacateChannel(): void {
  channel.token += 1;
  channel.interrupt = null;
  dropChannelPlayer();
}

function claimChannel(interrupt: () => void): number {
  const previous = channel.interrupt;
  vacateChannel();
  channel.interrupt = interrupt;
  const token = channel.token;
  previous?.();
  return token;
}

function ownsChannel(token: number | null): boolean {
  return token !== null && token === channel.token;
}

let audioModeReady: Promise<void> | null = null;

function prepareAudioMode(): Promise<void> {
  audioModeReady ??= setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers', shouldPlayInBackground: false }).catch(() => {
    audioModeReady = null;
  });
  return audioModeReady;
}

function canStartAudio(): boolean {
  if (Platform.OS !== 'web' || typeof navigator === 'undefined') return true;
  const nav: { userActivation?: { hasBeenActive?: boolean } } = navigator;
  return nav.userActivation?.hasBeenActive ?? true;
}

class SellyVoiceEngine {
  muted = false;
  private token: number | null = null;
  private clock: Clock | null = null;
  private subscription: Subscription | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private pending: SellyReaction | null = null;
  private queueTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly heardAt: Record<SellyReaction, number> = { zoneUnlock: 0, packageFound: 0 };

  constructor(private readonly view: VoiceView) {}

  playBriefing(): void {
    this.clearQueue();
    if (canStartAudio()) {
      this.start('briefing', true);
      return;
    }
    this.release();
    this.view.setPlayback(null);
    this.view.setBlockedClip('briefing');
  }

  playReaction(type: SellyReaction): void {
    const current = this.currentClip();
    if (current === 'briefing' || current === type || this.pending === type) return;
    if (Date.now() - this.heardAt[type] < REPEAT_COOLDOWN_MS) return;
    if (current || this.pending || this.queueTimer) {
      if (!this.pending) this.pending = type;
      return;
    }
    this.begin(type);
  }

  stop(): void {
    this.clearQueue();
    this.release();
    this.view.setPlayback(null);
    this.view.setBlockedClip(null);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.clearQueue();
    const current = this.currentClip();
    if (current && current !== 'briefing') {
      this.heardAt[current] = Date.now();
      this.release();
      this.view.setPlayback(null);
      return;
    }
    if (ownsChannel(this.token) && channel.player) channel.player.muted = muted;
  }

  private currentClip(): SellyClip | null {
    return ownsChannel(this.token) ? (this.clock?.clip ?? null) : null;
  }

  private begin(type: SellyReaction): void {
    this.heardAt[type] = Date.now();
    this.start(type, !this.muted && canStartAudio());
    this.view.handlers.current.onReaction?.(type);
  }

  private start(clip: SellyClip, audible: boolean): void {
    this.release();
    this.view.setBlockedClip(null);
    const token = claimChannel(this.interrupt);
    if (!ownsChannel(token)) return;
    this.token = token;
    this.clock = { clip, startedAt: Date.now() };
    const source = audible ? SELLY_CLIPS[clip].source : null;
    if (source) this.attachPlayer(clip, source, token);
    this.view.setPlayback({ clip, position: 0, duration: SELLY_CLIPS[clip].fallbackSeconds, withAudio: channel.player !== null });
    this.timer = setInterval(this.tick, TICK_MS);
  }

  private attachPlayer(clip: SellyClip, source: AudioSource, token: number): void {
    try {
      const player = createAudioPlayer(source, { updateInterval: TICK_MS });
      channel.player = player;
      player.muted = this.muted;
      this.subscription = player.addListener('playbackStatusUpdate', (status) => {
        if (!ownsChannel(token) || channel.player !== player) return;
        if (status.didJustFinish) this.finish(clip);
        else if (status.error) this.continueSilently();
      });
      player.play();
    } catch {
      this.dropAudio();
    }
  }

  private dropAudio(): void {
    this.subscription?.remove();
    this.subscription = null;
    dropChannelPlayer();
  }

  private continueSilently(): void {
    const clock = this.clock;
    const player = channel.player;
    if (!clock || !player || !ownsChannel(this.token)) return;
    clock.startedAt = Date.now() - player.currentTime * 1000;
    this.dropAudio();
    this.view.setPlayback((s) => (s ? { ...s, withAudio: false } : s));
  }

  private readonly tick = () => {
    const clock = this.clock;
    if (!clock || !ownsChannel(this.token)) return;
    const player = channel.player;
    const duration = player && player.duration > 0 ? player.duration : SELLY_CLIPS[clock.clip].fallbackSeconds;
    const position = player ? player.currentTime : (Date.now() - clock.startedAt) / 1000;
    if (position >= duration) {
      this.finish(clock.clip);
      return;
    }
    this.view.setPlayback((s) => (s && s.clip === clock.clip ? { ...s, position, duration } : s));
  };

  private finish(clip: SellyClip): void {
    this.release();
    this.view.setPlayback(null);
    if (clip !== 'briefing') {
      this.heardAt[clip] = Date.now();
      this.drainQueue();
    }
    this.view.handlers.current.onEnd?.(clip, true);
  }

  private drainQueue(): void {
    if (!this.pending || this.queueTimer) return;
    const gate = channel.token;
    this.queueTimer = setTimeout(() => {
      this.queueTimer = null;
      const next = this.pending;
      this.pending = null;
      if (next && channel.token === gate) this.begin(next);
    }, QUEUE_GAP_MS);
  }

  private clearQueue(): void {
    this.pending = null;
    if (this.queueTimer) clearTimeout(this.queueTimer);
    this.queueTimer = null;
  }

  private readonly interrupt = () => {
    const clip = this.clock?.clip ?? null;
    this.clearQueue();
    this.detach();
    this.view.setPlayback(null);
    if (clip) this.view.handlers.current.onEnd?.(clip, false);
  };

  private detach(): number | null {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.subscription?.remove();
    this.subscription = null;
    this.clock = null;
    const token = this.token;
    this.token = null;
    return token;
  }

  private release(): void {
    const token = this.detach();
    if (ownsChannel(token)) vacateChannel();
  }
}

export function useSellyVoice({ onReaction, onEnd }: SellyVoiceHandlers = {}): SellyVoice {
  const [playback, setPlayback] = useState<Playback | null>(null);
  const [blockedClip, setBlockedClip] = useState<SellyClip | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const handlers = useRef<SellyVoiceHandlers>({ onReaction, onEnd });
  const [engine] = useState(() => new SellyVoiceEngine({ setPlayback, setBlockedClip, handlers }));

  useEffect(() => {
    handlers.current = { onReaction, onEnd };
  }, [onReaction, onEnd]);

  useEffect(() => {
    void prepareAudioMode();
    return () => engine.stop();
  }, [engine]);

  const playBriefing = useCallback(() => engine.playBriefing(), [engine]);
  const playReaction = useCallback((type: SellyReaction) => engine.playReaction(type), [engine]);
  const stop = useCallback(() => engine.stop(), [engine]);
  const toggleMute = useCallback(() => {
    const next = !engine.muted;
    engine.setMuted(next);
    setIsMuted(next);
  }, [engine]);

  return {
    activeClip: playback?.clip ?? blockedClip,
    isPlaying: playback !== null,
    isAudible: playback !== null && playback.withAudio && !isMuted,
    isBlocked: blockedClip !== null,
    isMuted,
    position: playback?.position ?? 0,
    progress: playback && playback.duration > 0 ? Math.min(1, playback.position / playback.duration) : 0,
    playBriefing,
    playReaction,
    stop,
    toggleMute,
  };
}
