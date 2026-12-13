import { type AudioPlayer, type AudioSource, createAudioPlayer, setAudioModeAsync } from 'expo-audio';

import { DIN_DIGITS, type DinDigit, digitVolume, type Triplet } from '@/utils/digits-in-noise';

/** The fixed recordings (assets/audio/hearing): one per digit, plus the hiss, 6 dB quieter than the digits. */
const NOISE: AudioSource = require('@/assets/audio/hearing/noise.wav');
const DIGIT_FILES: Record<DinDigit, AudioSource> = {
  0: require('@/assets/audio/hearing/digit-0.wav'),
  1: require('@/assets/audio/hearing/digit-1.wav'),
  2: require('@/assets/audio/hearing/digit-2.wav'),
  3: require('@/assets/audio/hearing/digit-3.wav'),
  4: require('@/assets/audio/hearing/digit-4.wav'),
  5: require('@/assets/audio/hearing/digit-5.wav'),
  6: require('@/assets/audio/hearing/digit-6.wav'),
  8: require('@/assets/audio/hearing/digit-8.wav'),
  9: require('@/assets/audio/hearing/digit-9.wav'),
};

/** When each digit starts within a round, and when the round (the 3.6 s hiss) ends, in ms. */
const DIGIT_ONSETS_MS = [600, 1500, 2400] as const;
const ROUND_MS = 3600;

/** Stops a player for good (`remove()` alone keeps playing on native). */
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

/**
 * Plays digits-in-noise rounds: the hiss at full volume and three digits over it, at a volume set by the
 * round's SNR. One player per file, created once and reused. Call `dispose()` when done.
 */
export class DinPlayer {
  private readonly noise = createAudioPlayer(NOISE);
  private readonly digits = new Map<DinDigit, AudioPlayer>(
    DIN_DIGITS.map((digit) => [digit, createAudioPlayer(DIGIT_FILES[digit])]),
  );
  private timers: ReturnType<typeof setTimeout>[] = [];
  private finishRound: (() => void) | null = null;

  constructor() {
    void setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'doNotMix', shouldPlayInBackground: false }).catch(() => {});
  }

  /** Plays one round; resolves when its sound has ended (or `stop()` was called). */
  async playRound(triplet: Triplet, snr: number): Promise<void> {
    this.stop();
    const players = triplet.map((digit) => this.player(digit));
    await Promise.all([this.noise, ...players].map((player) => player.seekTo(0).catch(() => {})));
    players.forEach((player) => {
      player.volume = digitVolume(snr);
    });
    this.noise.volume = 1;
    this.noise.play();
    return new Promise<void>((resolve) => {
      this.finishRound = resolve;
      players.forEach((player, index) => this.timers.push(setTimeout(() => player.play(), DIGIT_ONSETS_MS[index])));
      this.timers.push(setTimeout(() => this.stop(), ROUND_MS));
    });
  }

  /** Silences everything now; a round in progress resolves. */
  stop(): void {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    [this.noise, ...this.digits.values()].forEach((player) => {
      try {
        player.pause();
      } catch {}
    });
    this.finishRound?.();
    this.finishRound = null;
  }

  dispose(): void {
    this.stop();
    [this.noise, ...this.digits.values()].forEach(halt);
    this.digits.clear();
  }

  private player(digit: DinDigit): AudioPlayer {
    const player = this.digits.get(digit);
    if (!player) throw new Error(`No recording for digit ${digit}`);
    return player;
  }
}
