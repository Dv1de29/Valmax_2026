import { useCallback, useEffect, useRef, useState } from 'react';

import { DIN, isCorrect, nextSnr, randomTriplet, speechThreshold, type Triplet } from '@/utils/digits-in-noise';

import { DinPlayer } from './din-player';

export type DinStatus = 'idle' | 'playing' | 'answering' | 'finished';

/** A short pause between an answer and the next round's sound. */
const NEXT_ROUND_DELAY_MS = 500;
/** The sample on the setup screen: the voice as loud as the hiss. */
const SAMPLE_SNR = 0;

/**
 * Runs one digits-in-noise test: plays a round, waits for the typed answer, adapts the level, and after
 * the last round calls `onFinish` with the score (dB SNR, lower is better). Sound stops when the screen
 * unmounts. Answers are never shown as right or wrong, so the level can't be steered on purpose.
 */
export function useDigitsInNoise(onFinish: (score: number) => void) {
  const player = useRef<DinPlayer | null>(null);
  /** Changes on every start/stop, so a round finishing after a stop doesn't open the answer box. */
  const run = useRef(0);
  const snr = useRef<number>(DIN.startSnr);
  const roundSnrs = useRef<number[]>([]);
  const triplet = useRef<Triplet | null>(null);
  const [status, setStatus] = useState<DinStatus>('idle');
  const [round, setRound] = useState(0);
  const [isSamplePlaying, setIsSamplePlaying] = useState(false);

  const getPlayer = () => (player.current ??= new DinPlayer());

  useEffect(
    () => () => {
      run.current += 1;
      player.current?.dispose();
      player.current = null;
    },
    [],
  );

  const playRound = useCallback(async (number: number, token: number) => {
    const next = randomTriplet();
    triplet.current = next;
    roundSnrs.current.push(snr.current);
    setRound(number);
    setStatus('playing');
    await getPlayer().playRound(next, snr.current);
    if (run.current === token) setStatus('answering');
  }, []);

  const start = useCallback(() => {
    const token = ++run.current;
    snr.current = DIN.startSnr;
    roundSnrs.current = [];
    void playRound(1, token);
  }, [playRound]);

  /** The typed answer for the current round. */
  const submit = useCallback(
    (answer: string) => {
      if (status !== 'answering' || !triplet.current) return;
      snr.current = nextSnr(snr.current, isCorrect(triplet.current, answer));
      if (round >= DIN.rounds) {
        setStatus('finished');
        onFinish(speechThreshold(roundSnrs.current, snr.current));
        return;
      }
      const token = run.current;
      setStatus('playing');
      setTimeout(() => {
        if (run.current === token) void playRound(round + 1, token);
      }, NEXT_ROUND_DELAY_MS);
    },
    [status, round, onFinish, playRound],
  );

  const stop = useCallback(() => {
    run.current += 1;
    player.current?.stop();
    setStatus('idle');
    setRound(0);
  }, []);

  /** One example round on the setup screen, to set the volume. */
  const playSample = useCallback(async () => {
    setIsSamplePlaying(true);
    await getPlayer().playRound(randomTriplet(), SAMPLE_SNR);
    setIsSamplePlaying(false);
  }, []);

  return { status, round, start, submit, stop, playSample, isSamplePlaying };
}
