import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ConciergeContext, ConciergeStop, ConciergeTurn, ValmaxMapAi } from '../services/aiTypes';
import { aiRecentlyFailed, markAiFailure, markAiSuccess, withTimeout } from '../utils/aiCircuit';
import { fallbackConcierge } from './conciergeFallback';
import { resolveStops } from './conciergeStops';

export type SellyAnswerSource = 'gemini' | 'offline';

export interface SellyTurn {
  id: string;
  role: 'user' | 'selly';
  text: string;
  stops: ConciergeStop[];
  source: SellyAnswerSource | null;
}

export interface SellyLive {
  turns: SellyTurn[];
  thinking: boolean;
  speaking: boolean;
  voiceOn: boolean;
  ask: (message: string) => void;
  toggleVoice: () => void;
  stopSpeaking: () => void;
}

export interface UseSellyLiveOptions {
  ai?: ValmaxMapAi;
  getContext: () => ConciergeContext;
  onSpeak?: () => void;
}

interface Answer {
  reply: string;
  stops: ConciergeStop[];
  source: SellyAnswerSource;
}

type Subscription = ReturnType<AudioPlayer['addListener']>;

const CONCIERGE_TIMEOUT_MS = 8_000;
const PLAYBACK_START_TIMEOUT_MS = 5_000;
const HISTORY_TURNS = 6;
const MAX_REPLY = 600;

function releasePlayer(player: AudioPlayer): void {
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

async function answer(ai: ValmaxMapAi | undefined, message: string, history: ConciergeTurn[], context: ConciergeContext): Promise<Answer> {
  if (ai && !aiRecentlyFailed()) {
    try {
      const raw = await withTimeout(ai.askConcierge({ message, history, context }), CONCIERGE_TIMEOUT_MS);
      const reply = typeof raw?.reply === 'string' ? raw.reply.trim().slice(0, MAX_REPLY) : '';
      if (reply) {
        markAiSuccess();
        return { reply, stops: resolveStops(raw.recommendations, context), source: 'gemini' };
      }
      markAiFailure();
    } catch {
      markAiFailure();
    }
  }
  const fallback = fallbackConcierge(message, context);
  return { reply: fallback.reply, stops: fallback.recommendations, source: 'offline' };
}

export function useSellyLive({ ai, getContext, onSpeak }: UseSellyLiveOptions): SellyLive {
  const [turns, setTurns] = useState<SellyTurn[]>([]);
  const [thinking, setThinking] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [voiceOn, setVoiceOn] = useState(true);
  const turnsRef = useRef(turns);
  const voiceRef = useRef(voiceOn);
  const getContextRef = useRef(getContext);
  const onSpeakRef = useRef(onSpeak);
  const aiRef = useRef(ai);
  const busy = useRef(false);
  const mounted = useRef(true);
  const seq = useRef(0);
  const speechToken = useRef(0);
  const playerRef = useRef<AudioPlayer | null>(null);
  const subRef = useRef<Subscription | null>(null);
  const startTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    turnsRef.current = turns;
    voiceRef.current = voiceOn;
    getContextRef.current = getContext;
    onSpeakRef.current = onSpeak;
    aiRef.current = ai;
  });

  const cleanupAudio = useCallback(() => {
    if (startTimerRef.current) {
      clearTimeout(startTimerRef.current);
      startTimerRef.current = null;
    }
    subRef.current?.remove();
    subRef.current = null;
    const player = playerRef.current;
    playerRef.current = null;
    if (player) releasePlayer(player);
  }, []);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      speechToken.current += 1;
      cleanupAudio();
      void Speech.stop();
    };
  }, [cleanupAudio]);

  const stopSpeaking = useCallback(() => {
    speechToken.current += 1;
    cleanupAudio();
    void Speech.stop();
    setSpeaking(false);
  }, [cleanupAudio]);

  const speakFallback = useCallback((text: string, token: number) => {
    if (!mounted.current || token !== speechToken.current || !voiceRef.current) return;
    void Speech.stop();
    onSpeakRef.current?.();
    const settle = () => {
      if (mounted.current && token === speechToken.current) setSpeaking(false);
    };
    Speech.speak(text, {
      language: 'ro-RO',
      rate: 1.02,
      pitch: 1.05,
      onStart: () => {
        if (mounted.current && token === speechToken.current) setSpeaking(true);
      },
      onDone: settle,
      onStopped: settle,
      onError: settle,
    });
  }, []);

  const speak = useCallback(
    (text: string) => {
      const token = ++speechToken.current;
      cleanupAudio();
      void Speech.stop();
      onSpeakRef.current?.();

      const synthesize = aiRef.current?.synthesizeSpeech;
      if (!synthesize || aiRecentlyFailed()) {
        speakFallback(text, token);
        return;
      }

      setSpeaking(true);
      void synthesize(text).then(async (audioUrl) => {
        if (!mounted.current || token !== speechToken.current || !voiceRef.current) return;
        if (!audioUrl) {
          speakFallback(text, token);
          return;
        }
        await setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'duckOthers', shouldPlayInBackground: false }).catch(() => {});
        if (!mounted.current || token !== speechToken.current || !voiceRef.current) return;
        onSpeakRef.current?.();
        try {
          const player = createAudioPlayer({ uri: audioUrl }, { updateInterval: 150 });
          playerRef.current = player;
          let started = false;
          startTimerRef.current = setTimeout(() => {
            if (!started && token === speechToken.current) {
              cleanupAudio();
              speakFallback(text, token);
            }
          }, PLAYBACK_START_TIMEOUT_MS);
          subRef.current = player.addListener('playbackStatusUpdate', (status) => {
            if (token !== speechToken.current || playerRef.current !== player) return;
            if (status.playing || player.currentTime > 0) {
              started = true;
              if (startTimerRef.current) {
                clearTimeout(startTimerRef.current);
                startTimerRef.current = null;
              }
            }
            if (status.didJustFinish) {
              cleanupAudio();
              if (mounted.current) setSpeaking(false);
            } else if (status.error) {
              cleanupAudio();
              if (!started) speakFallback(text, token);
              else if (mounted.current) setSpeaking(false);
            }
          });
          player.play();
        } catch {
          cleanupAudio();
          speakFallback(text, token);
        }
      });
    },
    [cleanupAudio, speakFallback],
  );

  const ask = useCallback(
    (raw: string) => {
      const message = raw.trim();
      if (!message || busy.current) return;
      busy.current = true;
      stopSpeaking();
      const history = turnsRef.current.slice(-HISTORY_TURNS).map((turn): ConciergeTurn => ({ role: turn.role, text: turn.text }));
      const userTurn: SellyTurn = { id: `turn-${++seq.current}`, role: 'user', text: message, stops: [], source: null };
      setTurns((list) => [...list, userTurn]);
      setThinking(true);
      void answer(aiRef.current, message, history, getContextRef.current()).then((result) => {
        busy.current = false;
        if (!mounted.current) return;
        setThinking(false);
        setTurns((list) => [...list, { id: `turn-${++seq.current}`, role: 'selly', text: result.reply, stops: result.stops, source: result.source }]);
        if (voiceRef.current) speak(result.reply);
      });
    },
    [speak, stopSpeaking],
  );

  const toggleVoice = useCallback(() => {
    const next = !voiceRef.current;
    if (!next) stopSpeaking();
    setVoiceOn(next);
  }, [stopSpeaking]);

  return { turns, thinking, speaking, voiceOn, ask, toggleVoice, stopSpeaking };
}