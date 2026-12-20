"""Makes src/renderer/orin/sounds/tear.ogg: the sound of the universe being torn. Everything is computed, nothing is recorded.

    python tools/tear_sound.py        (needs numpy, scipy and ffmpeg)

The seconds belong to the scene in finale.js and rift.js: the hands meet at 1.97, the line cuts at 3.0, the sky bursts open at 3.75.
"""
import os
import subprocess
import wave

import numpy as np
from scipy.signal import butter, fftconvolve, sosfilt

RATE, LENGTH, CLAP, CUT, BURST = 44100, 10.7, 1.97, 3.0, 3.75
TARGET = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'renderer', 'orin', 'sounds', 'tear.ogg')
rng = np.random.default_rng(45)


def band(data, kind, hz, order=2):
    return sosfilt(butter(order, hz, kind, fs=RATE, output='sos'), data)


def ease(t, a, b):
    k = np.clip((t - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


def noise(n):
    return rng.normal(size=n)


def hall(data, seconds, wet):
    n = int(RATE * seconds)
    room = noise((n, 2)) * np.exp(-6 * np.arange(n) / n)[:, None]
    room = np.stack([band(room[:, c], 'lowpass', 3600) for c in (0, 1)], 1)
    room /= np.sqrt((room ** 2).sum(0))
    return data + wet * np.stack([fftconvolve(data[:, c], room[:, c])[:len(data)] for c in (0, 1)], 1)


def add(out, at, piece, side=.5):
    i = int(RATE * at)
    piece = piece[:len(out) - i]
    out[i:i + len(piece)] += piece[:, None] * np.array([np.sqrt(1 - side), np.sqrt(side)]) * 1.41


def main():
    t = np.arange(int(RATE * LENGTH)) / RATE
    out = np.zeros((len(t), 2))
    # the light is pressed together between his hands: a tone that climbs and shakes, and air that is drawn in
    press = ease(t, 0, 1.75) * (t < CLAP)
    phase = 2 * np.pi * np.cumsum(48 * 2 ** (press * 1.1) * (1 + .02 * press * np.sin(2 * np.pi * 17 * t))) / RATE
    out += ((np.sin(phase) + .6 * np.sin(2.01 * phase) + .3 * np.sin(5.02 * phase)) * (.18 + .5 * press) * (t < CLAP))[:, None]
    out += (band(noise(len(t)), 'bandpass', [300, 2600]) * press ** 2 * 1.1)[:, None]
    k = np.arange(int(RATE * .5)) / RATE
    add(out, CLAP, np.sin(2 * np.pi * (52 * k + 60 * (1 - np.exp(-k * 30)) / 30)) * np.exp(-k * 13) * 1.5
        + band(noise(len(k)), 'bandpass', [700, 5000]) * np.exp(-k * 55) * 1.2)
    # nothing for a breath, only a thin ringing; then one line: a blade that falls through the octaves and back up
    out += (np.sin(2 * np.pi * 3520 * t) * .012 * ease(t, CLAP + .1, CLAP + .4) * (t < CUT))[:, None]
    n = int(RATE * .36)
    k = np.arange(n) / n
    sweep = 5200 * 2 ** (-3.4 * np.sin(np.pi * np.clip(k * 1.15, 0, 1)) ** .8)
    blade = np.sin(2 * np.pi * np.cumsum(sweep) / RATE) * .55 + np.sin(2 * np.pi * np.cumsum(sweep * 1.505) / RATE) * .3 + band(noise(n), 'highpass', 2500) * .5
    add(out, CUT, blade * np.minimum(1, k / .012) * (1 - k) ** 1.7 * 1.5)
    # the sky gives way: a deep blow, then the long tearing of layers with cracks running through it
    k = np.arange(int(RATE * 5)) / RATE
    add(out, BURST, np.sin(2 * np.pi * (29 * k + 70 * (1 - np.exp(-k * 8)) / 8)) * np.exp(-k * .9) * 1.5
        + band(noise(len(k)), 'lowpass', 380) * np.exp(-k * 1.2) * 2.6 + band(noise(len(k)), 'highpass', 1800) * np.exp(-k * 9) * .9)
    tear = ease(t, BURST, BURST + .12) * (1 - ease(t, 8.6, LENGTH - .15))
    for side, low, high, pace in ((.2, 140, 900, 3.1), (.8, 220, 1500, 4.3), (.5, 900, 4200, 7.7)):
        slow = band(noise(len(t)), 'lowpass', pace * 3)
        grain = .5 + .5 * np.abs(slow) / np.std(slow)
        out += (band(noise(len(t)), 'bandpass', [low, high]) * np.clip(grain, .4, 2) * tear * .55)[:, None] * np.array([1 - side, side]) * 1.4
    sink = 2 * np.pi * np.cumsum(62 * 2 ** (-ease(t, BURST, LENGTH) * .9)) / RATE
    out += ((np.sin(sink) + .5 * np.sin(1.5 * sink)) * tear * .5)[:, None]
    for _ in range(90):
        size = int(RATE * rng.uniform(.02, .14))
        k = np.arange(size) / RATE
        add(out, BURST + (9.6 - BURST) * rng.random() ** 1.2, band(noise(size), 'highpass', rng.uniform(900, 4200)) * np.exp(-k * rng.uniform(30, 90)) * rng.uniform(.3, 1), rng.uniform(.1, .9))
    wet = hall(out, 1.6, .16)
    for start, stop in ((CLAP + .28, CUT - .004), (CUT + .42, BURST - .004)):  # the two silences stay silent
        wet *= (1 - .97 * ease(t, start - .12, start) * (t < stop))[:, None]
    wet *= (1 - ease(t, LENGTH - .6, LENGTH - .02))[:, None]
    wet = np.tanh(wet / np.abs(wet).max() * 2.2)
    wet *= .2 / np.sqrt((wet ** 2).mean())
    wet *= min(1, .93 / np.abs(wet).max())
    temp = TARGET + '.wav'
    with wave.open(temp, 'wb') as file:
        file.setnchannels(2)
        file.setsampwidth(2)
        file.setframerate(RATE)
        file.writeframes((wet * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', temp, '-c:a', 'libvorbis', '-q:a', '5', '-map_metadata', '-1', TARGET], check=True)
    os.remove(temp)


if __name__ == '__main__':
    main()
