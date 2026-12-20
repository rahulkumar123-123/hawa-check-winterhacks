"""Synthesises the sound effects from build/cues.json into build/sfx.wav (48 kHz stereo)."""
import json
import sys
import wave
from pathlib import Path

import numpy as np

SR = 48000
ROOT = Path(__file__).resolve().parent
rng = np.random.default_rng(7)


def t_axis(dur):
    return np.arange(int(dur * SR)) / SR


def env(t, attack, decay):
    return np.minimum(t / max(attack, 1e-4), 1) * np.exp(-t / decay)


def lowpass(x, cutoff):
    """One-pole low-pass; cutoff may be an array (Hz per sample)."""
    cutoff = np.broadcast_to(cutoff, x.shape)
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc
        y[i] = acc
    return y


def sweep(f0, f1, dur, curve=1.0):
    t = t_axis(dur)
    f = f0 + (f1 - f0) * (t / dur) ** curve
    return np.sin(2 * np.pi * np.cumsum(f) / SR), t


def pop_in():
    out = np.zeros(int(0.16 * SR))
    for off, f in ((0.0, 1050), (0.055, 1500)):
        s, t = sweep(f, f * 1.08, 0.07)
        s *= env(t, 0.002, 0.018)
        i = int(off * SR)
        out[i:i + len(s)] += s
    return 0.32 * out


def pop_out():
    s, t = sweep(520, 1500, 0.09, 0.6)
    return 0.3 * s * env(t, 0.003, 0.03)


def key():
    t = t_axis(0.05)
    n = rng.standard_normal(len(t)) * env(t, 0.0005, 0.004)
    thump = np.sin(2 * np.pi * 180 * t) * env(t, 0.001, 0.012)
    return 0.22 * (lowpass(n, 5000) * 2 + 0.6 * thump)


def thud():
    s, t = sweep(95, 38, 0.6, 0.5)
    crack = lowpass(rng.standard_normal(len(t)), 1800) * env(t, 0.001, 0.02)
    return 0.75 * (s * env(t, 0.004, 0.22) + 1.5 * crack)


def scratch():
    dur = 0.5
    t = t_axis(dur)
    # back-and-forth platter motion: playback speed swings positive and negative
    speed = np.sin(2 * np.pi * 5.5 * t) * (1 - t / dur * 0.4)
    phase = np.cumsum(np.abs(speed)) / SR
    tone = np.sign(np.sin(2 * np.pi * 220 * phase * 8)) * 0.4 + rng.standard_normal(len(t)) * 0.6
    tone = lowpass(tone, 600 + 3800 * np.abs(speed))
    return 0.9 * tone * np.abs(speed) ** 0.7 * env(t, 0.005, 0.4)


def riser():
    t = t_axis(0.28)
    n = rng.standard_normal(len(t))
    return 0.25 * lowpass(n, 500 + 9000 * (t / t[-1]) ** 2) * (t / t[-1]) ** 2


def boom():
    s, t = sweep(130, 42, 1.4, 0.35)
    crack = lowpass(rng.standard_normal(len(t)), 3000) * env(t, 0.001, 0.035)
    return 0.9 * (s * env(t, 0.003, 0.45) + 1.2 * crack)


def whoosh(dur=0.5, vol=0.45):
    t = t_axis(dur)
    bell = np.sin(np.pi * t / dur) ** 2
    n = rng.standard_normal(len(t))
    return vol * lowpass(n, 300 + 4500 * bell) * bell * 2.2


def click():
    t = t_axis(0.04)
    n = rng.standard_normal(len(t))
    c = lowpass(n, 6000) * env(t, 0.0003, 0.0025)
    c2 = np.roll(c, int(0.012 * SR)) * 0.6
    return 0.5 * (c + c2)


def bell(freqs, dur=1.2, vol=0.2):
    t = t_axis(dur)
    s = sum(np.sin(2 * np.pi * f * t) * (0.6 ** i) for i, f in enumerate(freqs))
    return vol * s * env(t, 0.002, 0.35)


def ding():
    return bell([1320, 2640, 3960])


def ding2():
    a, b = bell([1175, 2350]), bell([1568, 3136])
    out = np.zeros(len(a) + int(0.09 * SR))
    out[:len(a)] += a
    out[int(0.09 * SR):] += b
    return out


FX = dict(pop_in=pop_in, pop_out=pop_out, key=key, thud=thud, scratch=scratch, riser=riser, boom=boom,
          whoosh=whoosh, swish=lambda: whoosh(0.32, 0.22), click=click, ding=ding, ding2=ding2)


def main():
    duration = float(sys.argv[1]) if len(sys.argv) > 1 else 35.0
    cues = json.loads((ROOT / 'build/cues.json').read_text())
    mix = np.zeros((int((duration + 2) * SR), 2))
    for c in cues:
        s = FX[c['type']]()
        i = int(c['t'] * SR)
        pan = {'pop_in': -0.15, 'pop_out': 0.2, 'click': 0.1}.get(c['type'], 0.0)
        n = min(len(s), len(mix) - i)
        mix[i:i + n, 0] += s[:n] * (1 - pan)
        mix[i:i + n, 1] += s[:n] * (1 + pan)
    mix = mix[:int(duration * SR)]
    peak = np.abs(mix).max()
    mix = 0.95 * np.tanh(mix / 0.95)  # soft-clip the stacked hits instead of turning everything down
    pcm = (mix * 32767).astype('<i2')
    with wave.open(str(ROOT / 'build/sfx.wav'), 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())
    print(f'build/sfx.wav: {len(cues)} cues, peak {peak:.2f}')


main()
