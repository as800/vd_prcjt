"""Generate the soundtrack for the BounceLoop video: a smooth 10 s music loop and
the bounce / spring / gem sound effects, in sync with the animation.

Everything is synthesised with numpy (no network, no samples). Both files are
exactly one loop long and built on a circle: any sound or reverb tail that runs
past the end continues at the start, so the audio loops as seamlessly as the
picture. Event times are read from src/BounceLoop/logic.ts, so after changing
the level layout just run this again.

Usage:  python3 scripts/make_bounce_audio.py
        (writes public/audio/bounce_music.wav and public/audio/bounce_sfx.wav)
"""
import json
import os
import subprocess
import wave

import numpy as np

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "public", "audio")
SR = 48000
rng = np.random.default_rng(42)


# ---------------------------------------------------------------- events

def load_events():
    js = """
import * as L from './src/BounceLoop/logic.ts';
const land = L.landingsBetween(0, 0).map((l) => ({
  t: l.t, x: l.x, kind: l.kind, level: ((l.level % 12) + 12) % 12, index: l.index,
}));
const gems = L.gemsBetween(0, 0).map((g) => ({ t: g.t, x: g.x, index: g.index }));
console.log(JSON.stringify({ loop: L.LOOP, width: L.W, land, gems }));
"""
    out = subprocess.run(
        ["node", "--no-warnings", "--input-type=module", "-e", js],
        cwd=ROOT, check=True, capture_output=True, text=True,
    ).stdout
    return json.loads(out)


EV = load_events()
LOOP = EV["loop"]
N = int(round(LOOP * SR))


# ---------------------------------------------------------------- helpers

def midi(n):
    return 440.0 * 2 ** ((n - 69) / 12)


def tvec(dur):
    return np.arange(int(dur * SR)) / SR


def place(buf, t, sig, pan=0.0):
    """Add a mono signal to a stereo circular buffer at time t (wraps around)."""
    start = int(round(t * SR)) % N
    idx = (start + np.arange(len(sig))) % N
    a = (pan + 1) * np.pi / 4
    np.add.at(buf[:, 0], idx, sig * np.cos(a))
    np.add.at(buf[:, 1], idx, sig * np.sin(a))


def phase(freq):
    """Phase of a signal whose frequency changes over time (array of Hz)."""
    return 2 * np.pi * np.cumsum(freq) / SR


def fft_filter(x, lo=None, hi=None):
    """Smooth circular band filter (for noise shaping, IRs and the loop)."""
    X = np.fft.rfft(x, axis=0)
    f = np.fft.rfftfreq(x.shape[0], 1 / SR)
    g = np.ones_like(f)
    if hi:
        g /= np.sqrt(1 + (f / hi) ** 4)
    if lo:
        g *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1e-6)) ** 4)
    if x.ndim == 2:
        g = g[:, None]
    return np.fft.irfft(X * g, n=x.shape[0], axis=0)


def reverb(x, decay=2.2, wet=0.3, hi=6000, predelay=0.02):
    """Circular stereo convolution reverb: tails wrap to the start of the loop."""
    t = np.arange(N) / SR
    env = np.exp(-6.9 * t / decay)  # -60 dB after `decay` seconds
    env[: int(predelay * SR)] = 0
    ir = rng.standard_normal((N, 2)) * env[:, None]
    ir = fft_filter(ir, lo=150, hi=hi)
    ir /= np.sqrt((ir ** 2).sum(axis=0, keepdims=True))
    X = np.fft.rfft(x, axis=0)
    wetsig = np.fft.irfft(X * np.fft.rfft(ir, axis=0), n=N, axis=0)
    return x * (1 - wet) + wetsig * wet * 2.2


def circular_delay(x, delay, feedback=0.4, taps=5, pingpong=True):
    out = x.copy()
    d = int(round(delay * SR))
    cur = x
    for k in range(1, taps + 1):
        cur = np.roll(cur, d, axis=0) * feedback
        if pingpong:
            cur = cur[:, ::-1]
        out = out + cur
    return out


def write_wav(path, x):
    x = np.clip(x, -1, 1)
    data = (x * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


def pan_for_x(x):
    return float(np.clip((x - EV["width"] / 2) / (EV["width"] / 2), -1, 1)) * 0.55


# ---------------------------------------------------------------- sound effects

def bounce(freq, amp=1.0):
    """Rubbery 'bloop': tuned body with a quick pitch drop, a soft thump and a tick."""
    t = tvec(0.42)
    f = freq * (1 + 0.85 * np.exp(-t / 0.014))
    ph = phase(f)
    body = np.sin(ph) + 0.22 * np.sin(2 * ph) + 0.06 * np.sin(3 * ph)
    body *= (1 - np.exp(-t / 0.0015)) * np.exp(-t / 0.11)
    thump = np.sin(phase(85 * (1 + 1.6 * np.exp(-t / 0.012)))) * np.exp(-t / 0.045)
    tick = fft_filter(rng.standard_normal(len(t)), lo=2500, hi=9000)
    tick *= np.exp(-t / 0.0025) * 0.25
    return amp * (0.75 * body + 0.55 * thump + tick)


def spring_boing(amp=1.0):
    """Spring launch: a wobbling rising 'boing' plus an upward whoosh."""
    t = tvec(0.9)
    f = (170 + 560 * (1 - np.exp(-t / 0.16)))
    f *= 1 + 0.10 * np.sin(2 * np.pi * 23 * t) * np.exp(-t / 0.35)
    ph = phase(f)
    boing = (np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.1 * np.sin(3 * ph))
    boing *= (1 - np.exp(-t / 0.003)) * np.exp(-t / 0.25)
    # Whoosh: noise through a lowpass that sweeps open, rising and fading.
    noise = rng.standard_normal(len(t))
    cutoff = 500 + 3500 * (1 - np.exp(-t / 0.2))
    a = np.exp(-2 * np.pi * cutoff / SR)
    whoosh = np.empty_like(noise)
    y = 0.0
    for i in range(len(noise)):
        y = a[i] * y + (1 - a[i]) * noise[i]
        whoosh[i] = y
    whoosh = fft_filter(whoosh, lo=300)
    whoosh *= np.sin(np.pi * np.clip(t / 0.75, 0, 1)) ** 2 * 1.6
    out = amp * (0.7 * boing + 0.5 * whoosh)
    hit = bounce(midi(59), 0.6 * amp)
    out[: len(hit)] += hit
    return out


def chime(freq, amp=1.0):
    """Gem pickup: small glassy bell."""
    t = tvec(1.2)
    att = 1 - np.exp(-t / 0.002)
    s = (np.sin(2 * np.pi * freq * t) * np.exp(-t / 0.32)
         + 0.35 * np.sin(2 * np.pi * 2 * freq * t) * np.exp(-t / 0.18)
         + 0.12 * np.sin(2 * np.pi * 3.01 * freq * t) * np.exp(-t / 0.09))
    return amp * att * s


# D major pentatonic, one step per level: the pitch climbs with the ball and
# drops back to the low D when the loop starts again (level 12 = level 0).
PENTA = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83, 86, 88]
GEM_NOTES = [93, 90, 83, 86, 90, 95, 95, 88, 93]  # fit the chord under each gem


def make_sfx():
    buf = np.zeros((N, 2))
    seen_levels = set()
    for l in EV["land"]:
        pan = pan_for_x(l["x"])
        if l["kind"] == "spring":
            place(buf, l["t"], spring_boing(0.9), pan)
        else:
            # The small settle hop lands on the same level again: softer.
            amp = 0.55 if l["level"] in seen_levels else 0.85
            place(buf, l["t"], bounce(midi(PENTA[l["level"]] - 12), amp), pan)
        seen_levels.add(l["level"])
    for g in EV["gems"]:
        place(buf, g["t"], chime(midi(GEM_NOTES[g["index"] % len(GEM_NOTES)]), 0.22),
              pan_for_x(g["x"]))
    buf = reverb(buf, decay=1.2, wet=0.14, hi=7000)
    return buf


# ---------------------------------------------------------------- music

BPM = 96
BEAT = 60 / BPM          # 0.625 s: 16 beats = 4 bars = exactly 10 s
BAR = 4 * BEAT
assert abs(4 * BAR - LOOP) < 1e-9

# Dmaj9 - Bm11 - Gmaj9 - A6/9sus, with the top voices kept close together.
CHORDS = [
    {"bass": 38, "pad": [57, 61, 64, 66], "arp": [69, 73, 76, 78, 81]},
    {"bass": 35, "pad": [57, 62, 64, 66], "arp": [66, 69, 71, 74, 76]},
    {"bass": 31, "pad": [57, 59, 62, 66], "arp": [67, 71, 74, 78, 79]},
    {"bass": 33, "pad": [57, 59, 64, 66], "arp": [69, 71, 76, 78, 83]},
]


def pad_note(freq, dur, attack=0.9, release=1.6, cutoff=1500):
    t = tvec(dur + release)
    sig = np.zeros(len(t))
    for detune in (-0.006, 0.0, 0.0065):
        f = freq * (1 + detune)
        ph0 = rng.uniform(0, 2 * np.pi)
        k = 1
        while k * f < 7000 and k <= 24:
            w = (1 / k) / np.sqrt(1 + (k * f / cutoff) ** 4)
            sig += w * np.sin(2 * np.pi * k * f * t + ph0 * k)
            k += 1
    env = np.clip(t / attack, 0, 1) ** 2
    rel = np.clip((t - dur) / release, 0, 1)
    env *= np.cos(rel * np.pi / 2) ** 2
    return sig * env / 3


def bass_note(freq, dur):
    t = tvec(dur + 0.4)
    env = (1 - np.exp(-t / 0.03)) * np.exp(-t / 2.5)
    env *= np.clip((dur + 0.4 - t) / 0.4, 0, 1)
    ph = 2 * np.pi * freq * t
    return (np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)) * env


def pluck(freq):
    t = tvec(1.4)
    env = (1 - np.exp(-t / 0.004)) * np.exp(-t / 0.38)
    ph = 2 * np.pi * freq * t
    return (np.sin(ph) + 0.25 * np.sin(2 * ph) * np.exp(-t / 0.12)) * env


# Eighth-note slots per bar that play, and which chord tone each one plays.
ARP_PATTERN = [(0, 0), (2, 2), (3, 1), (5, 3), (6, 4), (7, 2)]


def make_music():
    pad = np.zeros((N, 2))
    bass = np.zeros((N, 2))
    arp = np.zeros((N, 2))
    for b, ch in enumerate(CHORDS):
        t0 = b * BAR
        for i, n in enumerate(ch["pad"]):
            place(pad, t0 - 0.15, pad_note(midi(n), BAR), pan=(i - 1.5) * 0.25)
        place(bass, t0, bass_note(midi(ch["bass"]), BAR * 0.5))
        place(bass, t0 + BAR * 0.5, 0.7 * bass_note(midi(ch["bass"]), BAR * 0.5))
        for slot, tone in ARP_PATTERN:
            vel = 0.75 + 0.25 * ((slot + b) % 3 == 0)
            place(arp, t0 + slot * BEAT / 2, vel * pluck(midi(ch["arp"][tone])),
                  pan=0.3 if slot % 2 else -0.3)
    # Slow breathing swell on the pad, two cycles per loop.
    swell = 0.85 + 0.15 * np.sin(2 * np.pi * 2 * np.arange(N) / N)
    pad *= swell[:, None]
    arp = circular_delay(arp, BEAT * 0.75, feedback=0.35, taps=4)
    arp = fft_filter(arp, lo=200, hi=5000)
    bass = fft_filter(bass, hi=900)
    mix = 0.55 * pad + 0.55 * bass + 0.18 * arp
    mix = reverb(mix, decay=2.6, wet=0.32, hi=5500)
    return mix


# ---------------------------------------------------------------- main

def normalize(x, peak):
    return x * (peak / np.max(np.abs(x)))


def main():
    os.makedirs(OUT, exist_ok=True)
    music = normalize(make_music(), 0.5)
    sfx = make_sfx()
    sfx = np.tanh(normalize(sfx, 1.8)) * 0.89  # soft clip: tames the spikes, lifts the body
    write_wav(os.path.join(OUT, "bounce_music.wav"), music)
    write_wav(os.path.join(OUT, "bounce_sfx.wav"), sfx)
    print(f"wrote {N} samples ({LOOP} s) at {SR} Hz:",
          "public/audio/bounce_music.wav, public/audio/bounce_sfx.wav")


if __name__ == "__main__":
    main()
