import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ConciergeContext, ConciergeStop, ConciergeTurn, ValmaxMapAi } from '../services/aiTypes';
import { aiRecentlyFailed, markAiFailure, markAiSuccess, withTimeout } from '../utils/aiCircuit';
import { resolveStops } from './conciergeStops';
import { fallbackConcierge } from './conciergeFallback';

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

const CONCIERGE_TIMEOUT_MS = 8_000;
const HISTORY_TURNS = 6;
const MAX_REPLY = 600;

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

  useEffect(() => {
    turnsRef.current = turns;
    voiceRef.current = voiceOn;
    getContextRef.current = getContext;
    onSpeakRef.current = onSpeak;
    aiRef.current = ai;
  });

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      void Speech.stop();
    };
  }, []);

  const stopSpeaking = useCallback(() => {
    void Speech.stop();
    setSpeaking(false);
  }, []);

  const speak = useCallback((text: string) => {
    void Speech.stop();
    onSpeakRef.current?.();
    const settle = () => {
      if (mounted.current) setSpeaking(false);
    };
    Speech.speak(text, {
      language: 'ro-RO',
      rate: 1.02,
      pitch: 1.05,
      onStart: () => {
        if (mounted.current) setSpeaking(true);
      },
      onDone: settle,
      onStopped: settle,
      onError: settle,
    });
  }, []);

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
