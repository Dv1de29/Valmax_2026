"""Builds the hearing test's audio: trimmed, level-matched digits and a speech-shaped noise.

usage: python build_hearing_audio.py <raw dir> <out dir>
"""
import pathlib
import sys
import wave

import numpy as np

RATE = 22050
DIGITS = [0, 1, 2, 3, 4, 5, 6, 8, 9]
DIGIT_RMS_DBFS = -20.0
NOISE_RMS_DBFS = -26.0  # digits at full volume are then +6 dB above the noise
NOISE_SECONDS = 3.6
FADE_SECONDS = 0.15
SILENCE_DBFS = -45.0


def read(path):
    with wave.open(str(path)) as w:
        assert w.getframerate() == RATE and w.getnchannels() == 1 and w.getsampwidth() == 2
        return np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768


def write(path, samples):
    clipped = np.clip(samples, -1, 1)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes((clipped * 32767).astype(np.int16).tobytes())


def rms(samples):
    return np.sqrt(np.mean(samples ** 2))


def trim(samples):
    window = int(RATE * 0.01)
    frames = len(samples) // window
    levels = [20 * np.log10(rms(samples[i * window:(i + 1) * window]) + 1e-9) for i in range(frames)]
    loud = [i for i, level in enumerate(levels) if level > SILENCE_DBFS]
    start = max(0, (loud[0] - 2) * window)
    end = min(len(samples), (loud[-1] + 3) * window)
    out = samples[start:end].copy()
    fade = int(RATE * 0.01)
    out[:fade] *= np.linspace(0, 1, fade)
    out[-fade:] *= np.linspace(1, 0, fade)
    return out


def at_level(samples, dbfs):
    return samples * (10 ** (dbfs / 20) / rms(samples))


def speech_shaped_noise(speech, seconds):
    n = int(RATE * seconds)
    spectrum = np.abs(np.fft.rfft(np.resize(speech, n)))
    # Smooth the long-term spectrum so the noise is a steady hiss, not a ghost of the words.
    kernel = np.ones(64) / 64
    smooth = np.convolve(spectrum, kernel, mode='same')
    phases = np.exp(2j * np.pi * np.random.default_rng(7).random(len(smooth)))
    noise = np.fft.irfft(smooth * phases, n)
    fade = int(RATE * FADE_SECONDS)
    noise[:fade] *= np.linspace(0, 1, fade)
    noise[-fade:] *= np.linspace(1, 0, fade)
    return noise


def main(raw_dir, out_dir):
    raw_dir, out_dir = pathlib.Path(raw_dir), pathlib.Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    digits = {d: at_level(trim(read(raw_dir / f'raw_{d}.wav')), DIGIT_RMS_DBFS) for d in DIGITS}
    for d, samples in digits.items():
        peak = 20 * np.log10(np.max(np.abs(samples)))
        write(out_dir / f'digit-{d}.wav', samples)
        print(f'digit-{d}.wav  {len(samples) / RATE:.2f}s  peak {peak:.1f} dBFS')
    noise = at_level(speech_shaped_noise(np.concatenate(list(digits.values())), NOISE_SECONDS), NOISE_RMS_DBFS)
    write(out_dir / 'noise.wav', noise)
    print(f'noise.wav  {NOISE_SECONDS}s  peak {20 * np.log10(np.max(np.abs(noise))):.1f} dBFS')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
