/**
 * The digits-in-noise hearing test, as pure maths (no audio, no React).
 *
 * Each round plays three spoken digits over a steady hiss; the player types them. The voice's loudness
 * compared with the hiss (the signal-to-noise ratio, SNR, in dB) adapts: all three right → 2 dB quieter,
 * any wrong → 2 dB louder. That homes in on the SNR where the player gets about half of the rounds right:
 * the speech reception threshold (SRT), the test's score. Lower is better. Because the score is a ratio
 * between two sounds from the same speaker, phone volume and speaker quality mostly cancel out.
 */

/** The spoken digits (7 is left out: "seven" has two syllables, so it's easier to hear than the rest). */
export const DIN_DIGITS = [0, 1, 2, 3, 4, 5, 6, 8, 9] as const;
export type DinDigit = (typeof DIN_DIGITS)[number];
export type Triplet = readonly [DinDigit, DinDigit, DinDigit];

export const DIN = {
  /** Rounds per test (about a minute). */
  rounds: 10,
  /** The first rounds only find the level; the score averages from this round (1-based) on (rounds 4-10). */
  scoredFromRound: 4,
  /** The first round's SNR: the voice as loud as the hiss, easy to hear. */
  startSnr: 0,
  stepDb: 2,
  minSnr: -24,
  /** The digit files are 6 dB louder than the noise file, so +6 dB is the digits at full volume. */
  maxSnr: 6,
} as const;

/** Three different random digits. */
export function randomTriplet(random: () => number = Math.random): Triplet {
  const pool: DinDigit[] = [...DIN_DIGITS];
  const pick = () => pool.splice(Math.floor(random() * pool.length), 1)[0];
  return [pick(), pick(), pick()];
}

/** Whether the typed answer (e.g. "492") is exactly the triplet, in order. */
export function isCorrect(triplet: Triplet, answer: string): boolean {
  return answer === triplet.join('');
}

/** The next round's SNR: 2 dB harder after a right answer, 2 dB easier after a wrong one. */
export function nextSnr(snr: number, correct: boolean): number {
  const next = snr + (correct ? -DIN.stepDb : DIN.stepDb);
  return Math.min(DIN.maxSnr, Math.max(DIN.minSnr, next));
}

/**
 * The score (SRT, dB SNR) from the SNRs of every round played, in order, plus the level the last answer
 * pointed to: the average from round `scoredFromRound` on, rounded to 0.1 dB.
 */
export function speechThreshold(roundSnrs: readonly number[], snrAfterLast: number): number {
  const scored = [...roundSnrs.slice(DIN.scoredFromRound - 1), snrAfterLast];
  const mean = scored.reduce((sum, snr) => sum + snr, 0) / scored.length;
  return Math.round(mean * 10) / 10;
}

/** The digit player's volume (0..1) for an SNR, with the noise at full volume. */
export function digitVolume(snr: number): number {
  return Math.pow(10, (snr - DIN.maxSnr) / 20);
}

export type HearingVerdict = 'better' | 'same' | 'slightly-worse' | 'clearly-worse';

/**
 * How the "after" score compares with the "before" one. `shift` is after − before in dB: positive means the
 * voice had to be louder, so hearing got worse. A repeat of the test varies by about ±1 dB on its own.
 */
export function compareScores(before: number, after: number): { shift: number; verdict: HearingVerdict } {
  const shift = Math.round((after - before) * 10) / 10;
  const verdict: HearingVerdict =
    shift < -1 ? 'better' : shift <= 1 ? 'same' : shift <= 3 ? 'slightly-worse' : 'clearly-worse';
  return { shift, verdict };
}

/** `-8.5 dB`, `+1.0 dB`. */
export function formatDb(value: number, { signed = false } = {}): string {
  const text = value.toFixed(1);
  return `${signed && value > 0 ? '+' : ''}${text.replace('-', '−')} dB`;
}
