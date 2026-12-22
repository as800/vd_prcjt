"""Shared by the audio scripts of the pop-up films: speech (Edge TTS), captions, timeline, instruments,
sound effects and the final mix. Each film has its own script with the words, the edit and the score."""
import asyncio
import hashlib
import json
import os
import re
import subprocess

import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, sosfilt, stft, istft

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
CACHE = os.path.join(ROOT, "out", "hijrah-tts-cache")
SR = 44100
FPS = 30

GADIS, ARDI = "id-ID-GadisNeural", "id-ID-ArdiNeural"

# Spoken spellings. "Allah" is said as in Arabic: the l held and heavy, the long vowel dark (tafkhim). The
# Indonesian voices only do so when it is written "Alloh"; the captions keep the usual spelling.
RASUL = "Rasululloh"
SAW = "shollallohu alaihi wasallam"


# ---------------------------------------------------------------- helpers
def decode(path, af=None):
    cmd = ["ffmpeg", "-v", "error", "-i", path] + (["-af", af] if af else [])
    cmd += ["-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).astype(float)


def colour(x, af):
    cmd = ["ffmpeg", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-", "-af", af,
           "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    r = subprocess.run(cmd, input=x.astype(np.float32).tobytes(), capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).astype(float)


async def _tts(text, voice, rate, pitch):
    import edge_tts
    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    audio, words = b"", []
    async for ch in edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, proxy=proxy,
                                         boundary="WordBoundary").stream():
        if ch["type"] == "audio":
            audio += ch["data"]
        elif ch["type"] == "WordBoundary":
            words.append((ch["text"], ch["offset"] / 1e7, ch["duration"] / 1e7))
    return audio, words


def tts(text, voice, rate, pitch):
    """Returns (samples, words) with leading and trailing silence cut; cached on disk."""
    os.makedirs(CACHE, exist_ok=True)
    key = hashlib.sha1("|".join([text, voice, rate, pitch]).encode()).hexdigest()[:16]
    mp3, js = os.path.join(CACHE, key + ".mp3"), os.path.join(CACHE, key + ".json")
    if not os.path.exists(js):
        for attempt in range(4):
            try:
                audio, words = asyncio.run(_tts(text, voice, rate, pitch))
                break
            except Exception:
                if attempt == 3:
                    raise
        open(mp3, "wb").write(audio)
        json.dump(words, open(js, "w"))
    x, words = decode(mp3), json.load(open(js))
    loud = np.where(np.abs(x) > 10 ** (-45 / 20))[0]
    a, b = max(0, loud[0] - int(0.03 * SR)), loud[-1] + int(0.06 * SR)
    return x[a:b], [(w, max(0, s - a / SR), d) for w, s, d in words]


def letters(s):
    return sum(c.isalnum() for c in s)


def chunk_starts(spoken, words):
    """Start time of every "|" chunk, matched by counting letters through the word boundaries."""
    starts, done, i = [], 0, 0
    for part in spoken.split("|"):
        starts.append(words[min(i, len(words) - 1)][1])
        done += letters(part)
        while i < len(words) and sum(letters(w[0]) for w in words[: i + 1]) <= done:
            i += 1
    return starts


def whisper(x, breath, tremble=0.0):
    """Blend in a noise-excited copy (breath) and, for a shaky voice, a slow pitch wobble."""
    if tremble:
        n = np.arange(len(x))
        x = np.interp(n + tremble * SR / 1000 * np.sin(2 * np.pi * 5.3 * n / SR), n, x)
        x *= 1 - 0.18 * (0.5 + 0.5 * np.sin(2 * np.pi * 5.3 * n / SR + 1))
    f, _, Z = stft(x, SR, nperseg=1024, noverlap=768)
    ph = np.exp(2j * np.pi * np.random.default_rng(3).random(Z.shape))
    tilt = np.clip(f / 1800, 0.12, 1.6)[:, None]
    _, w = istft(np.abs(Z) * ph * tilt, SR, nperseg=1024, noverlap=768)
    w = np.pad(w, (0, max(0, len(x) - len(w))))[: len(x)]
    return (1 - 0.45 * breath) * x + breath * w


def level(x, db=-19.0):
    f = int(0.03 * SR)
    m = len(x) // f
    rms = np.sqrt(np.mean(x[: m * f].reshape(m, f) ** 2, axis=1) + 1e-12)
    v = rms[rms > rms.max() * 0.1]
    x = x * (10 ** (db / 20) / np.sqrt(np.mean(v ** 2)))
    return np.tanh(x * 1.1) / np.tanh(1.1)


def envelope(x):
    hop = SR // FPS
    m = len(x) // hop + 1
    xs = np.pad(x, (0, m * hop - len(x)))
    rms = np.sqrt(np.mean(xs.reshape(m, hop) ** 2, axis=1))
    e = np.clip(rms / (np.percentile(rms[rms > 0], 90) + 1e-9), 0, 1)
    e = np.convolve(e, [0.25, 0.5, 0.25], mode="same")
    e[e < 0.12] = 0
    return [round(float(v), 2) for v in e]


def build_voices(lines, edit, voices, treat=None, fit=None):
    """lines: (id, who, [(spoken, caption, pause)]); treat(id, who, samples) changes the dry voice.
    fit: cue times of an earlier timeline; every line is then stretched to exactly its old length."""
    out = {}
    keep = {s[1]: s[2] for s in edit if s[0] == "say" and len(s) > 2}
    for lid, who, segs in lines:
        if ("say", lid) not in {s[:2] for s in edit}:
            continue
        segs = [segs[i] for i in keep.get(lid, range(len(segs)))]
        voice, rate, pitch, chain, _ = voices[who]
        parts, caps, pos = [], [], 0.0
        for spoken, caption, pause in segs:
            x, words = tts(spoken.replace("|", ""), voice, rate, pitch)
            for st, text in zip(chunk_starts(spoken, words), caption.split("|")):
                caps.append([pos + st, text.strip()])
            parts += [x, np.zeros(int(pause * SR))]
            pos += len(x) / SR + int(pause * SR) / SR
        dry = np.concatenate(parts)
        if fit:
            k = len(dry) / SR / (fit[lid][1] - fit[lid][0])
            print(f"  {lid}: {'%+.1f' % ((k - 1) * 100)} % length")
            dry = colour(dry, f"atempo={k:.5f}")
            dry = np.pad(dry, (0, SR))[: round((fit[lid][1] - fit[lid][0]) * SR)]
        if treat:
            dry = treat(lid, who, dry)
        dry = level(colour(dry, chain))
        out[lid] = {"who": who, "x": dry, "caps": caps, "dur": len(dry) / SR}
    return out


# ---------------------------------------------------------------- timeline
def merge_captions(caps, end):
    """Join chunks into captions of at most ~64 letters, so a line is read as a phrase, not word by word."""
    res = []
    for i, (st, text) in enumerate(caps):
        if res and "\n" not in res[-1]["text"] + text and len(res[-1]["text"]) + len(text) < 66 and res[-1]["text"][-1] not in ".!?”…)" \
                and text[0] != "“":
            res[-1]["text"] += " " + text
        else:
            res.append({"start": st, "text": text})
    for a, b in zip(res, res[1:]):
        a["end"] = b["start"] - 0.04
    res[-1]["end"] = end
    return res


def build_timeline(voices, edit, path):
    t, cues, caps, env = 0.0, {}, [], {}
    for step in edit:
        kind, cid = step[0], step[1]
        if kind == "say":
            v = voices[cid]
            cues[cid] = [round(t, 3), round(t + v["dur"], 3)]
            for c in merge_captions(v["caps"], v["dur"] + 0.35):
                caps.append({"start": round(t + c["start"], 3), "end": round(t + c["end"], 3),
                             "who": v["who"], "text": c["text"]})
            env[cid] = envelope(v["x"])
            t += v["dur"]
        else:
            name = ("turn_" if kind == "turn" else "") + cid
            cues[name] = [round(t, 3), round(t + step[2], 3)]
            t += step[2]
    data = {"fps": FPS, "duration": round(t, 3), "frames": int(np.ceil(t * FPS)), "cues": cues,
            "captions": caps, "envelopes": env}
    json.dump(data, open(path, "w"), ensure_ascii=False, separators=(",", ":"))
    return data


# ---------------------------------------------------------------- instruments
rng = np.random.default_rng(11)


def filt(x, kind, fc, order=2):
    return sosfilt(butter(order, np.asarray(fc) / (SR / 2), kind, output="sos"), x)


def tt(sec):
    return np.arange(int(sec * SR)) / SR


def noise(sec):
    return rng.standard_normal(int(sec * SR))


def fade(x, a=0.02, b=0.1):
    e = np.ones(len(x))
    i, o = int(a * SR), int(b * SR)
    if i:
        e[:i] = np.linspace(0, 1, i)
    if o:
        e[-o:] *= np.linspace(1, 0, o) ** 1.5
    return x * e


def oud(f, sec=2.6, vel=1.0):
    """Double-course plucked string (Karplus-Strong) with a wooden body resonance."""
    y = 0
    for det in (0.9985, 1.0015):
        # Loop delay = n + 0.5 (string damping) + frac, so every note is in tune.
        p = SR / (f * det) - 0.5
        n = int(p)
        burst = filt(rng.uniform(-1, 1, n), "low", min(1400 + 2600 * vel, 9000), 1)
        x = np.zeros(int(sec * SR))
        x[:n] = burst - burst.mean()
        frac = p - n
        a = np.zeros(n + 3)
        a[0] = 1
        a[n: n + 3] = -0.9965 * np.array([0.5 * (1 - frac), 0.5, 0.5 * frac])
        y = y + lfilter([1.0], a, x)
    body = y + 0.8 * filt(y, "band", [90, 180]) + 0.5 * filt(y, "band", [330, 520])
    body /= np.max(np.abs(body)) + 1e-9
    return fade(body * vel, 0.001, 0.5)


def ney(f, sec, vel=1.0, f0=None):
    """Breathy reed flute with a late vibrato and an optional slide from f0."""
    t = tt(sec)
    fr = np.full(len(t), f, float)
    if f0:
        fr = f + (f0 - f) * np.exp(-t / 0.07)
    vib = 1 + 0.006 * np.clip((t - 0.35) / 0.5, 0, 1) * np.sin(2 * np.pi * 5.1 * t)
    ph = 2 * np.pi * np.cumsum(fr * vib) / SR
    tone = np.sin(ph) + 0.32 * np.sin(2 * ph) + 0.16 * np.sin(3 * ph) + 0.05 * np.sin(4 * ph)
    br = filt(noise(sec), "band", [max(200, f * 0.9), min(f * 3.5, 9000)])
    e = np.minimum(1, t / 0.12) * np.minimum(1, (sec - t) / min(0.35, sec / 3))
    swell = 0.75 + 0.25 * np.sin(np.pi * t / sec)
    return (tone * 0.6 + br * 0.35) * e * swell * vel


def pad(freqs, sec, bright=900, a=1.5, r=2.0):
    """Soft string pad, stereo."""
    t = tt(sec)
    out = np.zeros((len(t), 2))
    for i, f in enumerate(freqs):
        for ch in (0, 1):
            for det in (-0.0035, 0.0012, 0.004):
                ph = f * (1 + det * (1 if ch else -1)) * t + rng.random()
                out[:, ch] += 2 * (ph % 1) - 1
    for ch in (0, 1):
        out[:, ch] = filt(out[:, ch], "low", bright, 2)
    e = np.minimum(1, t / a) * np.minimum(1, (sec - t) / r)
    return out / (len(freqs) * 3) * e[:, None]


def daf(vel=1.0, low=True):
    t = tt(0.9)
    f = 68 + 45 * np.exp(-t / 0.03) if low else 150 + 60 * np.exp(-t / 0.02)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (0.22 if low else 0.09))
    x += 0.25 * filt(noise(0.9), "band", [900, 4500]) * np.exp(-t / 0.035)
    x += 0.10 * filt(noise(0.9), "high", 6000) * np.exp(-t / 0.12)
    return x * vel


def heart(vel=1.0):
    t = tt(0.8)
    th = lambda d, g: g * np.sin(2 * np.pi * (52 * (t - d) + 1.1 * (1 - np.exp(-np.maximum(t - d, 0) / 0.03)))) \
        * np.exp(-np.maximum(t - d, 0) / 0.075) * (t > d)
    return (th(0.0, 1.0) + th(0.24, 0.7)) * vel


def hall(x, sec=2.4, wet=0.3, dark=4200):
    """Stereo convolution reverb with an exponentially decaying noise tail."""
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    t = tt(sec)
    r = np.random.default_rng(5)
    out = []
    for ch in (0, 1):
        ir = filt(r.standard_normal(len(t)), "low", dark, 1) * np.exp(-t / (sec / 5.5))
        ir[: int(0.012 * SR)] = 0
        ir /= np.sqrt(np.sum(ir ** 2))
        w = fftconvolve(x[:, ch], ir)
        d = np.pad(x[:, ch], (0, len(w) - len(x)))
        out.append(d + wet * w)
    return np.stack(out, 1)


class Bus:
    def __init__(self, sec):
        self.x = np.zeros((int((sec + 6) * SR), 2))

    def add(self, y, at, gain=1.0, pan=0.0):
        if at < 0:
            return
        if y.ndim == 1:
            y = np.stack([y * np.sqrt((1 - pan) / 2), y * np.sqrt((1 + pan) / 2)], 1) * 1.25
        s = int(at * SR)
        y = y[: max(0, len(self.x) - s)]
        self.x[s: s + len(y)] += y * gain


def N(name):
    """Note name to frequency, e.g. D3, Eb4, F#4."""
    semis = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}
    s = semis[name[0]] + name.count("#") - name[1:].count("b")
    return 440 * 2 ** ((s + 12 * (int(name[-1]) + 1) - 69) / 12)


class Score(Bus):
    """A bus that plays chords, broken chords and tunes written as note names."""

    def chord_bed(self, t0, chords, each, bright, gain):
        for i, ch in enumerate(chords):
            self.add(pad([N(n) for n in ch.split()], each + 1.8, bright), t0 + i * each, gain)

    def arpeggio(self, t0, chords, each, pattern, step, gain):
        for i, ch in enumerate(chords):
            ns = [N(n) for n in ch.split()]
            k = 0
            while k * step < each - 1e-6:
                p = pattern[k % len(pattern)]
                if p is not None:
                    v = 0.85 if k == 0 else rng.uniform(0.45, 0.65)
                    self.add(oud(ns[p % len(ns)] * 2 ** (p // len(ns)), 2.4, v),
                             t0 + i * each + k * step + rng.uniform(0, 0.012), gain, 0.25 * np.sin(k * 1.7))
                k += 1

    def melody(self, t0, notes, gain, inst="ney", until=1e9):
        prev = None
        pos = t0
        for n, d in notes:
            if pos + d > until + 0.3:
                return
            if n:
                f = N(n)
                if inst == "ney":
                    self.add(ney(f, d * 1.04, 1.0, prev), pos, gain, 0.15)
                else:
                    self.add(oud(f, max(1.6, d * 1.5), 0.8), pos, gain, -0.1)
                prev = f
            else:
                prev = None
            pos += d


# ---------------------------------------------------------------- sound effects
def book_sounds(c, first, dry):
    """The book itself: the cover opens, pages turn, pieces stand up. first: the turn that opens the cover."""
    A = lambda k: c[k][0]
    for k in c:
        if k.startswith("turn_"):
            dry.add(page_turn(), A(k) + (0.5 if k == first else 0.85), 0.34)
            for i in range(9):
                dry.add(fwip(rng.uniform(0.75, 1.35)), A(k) + 1.75 + i * 0.17 + rng.uniform(0, 0.05), 0.13,
                        rng.uniform(-0.6, 0.6))
            if k != first:
                for i in range(4):
                    dry.add(fwip(rng.uniform(0.7, 1.0))[::-1], A(k) + 0.1 + i * 0.12, 0.09, rng.uniform(-0.5, 0.5))
    t = tt(1.0)
    thud = filt(noise(1.0), "low", 260) * np.exp(-t / 0.07) * 2.2
    dry.add(thud, A(first) + 1.25, 0.5)


def metal(f, sec=0.5, vel=1.0):
    """One small piece of metal struck: chain links and coins."""
    t = tt(sec)
    x = sum(g * np.sin(2 * np.pi * f * r * t + rng.random() * 6) * np.exp(-t / (d * sec))
            for r, g, d in [(1, 1, .16), (1.53, .7, .12), (2.31, .55, .09), (3.17, .4, .06), (4.6, .25, .04)])
    return (x + 0.8 * filt(noise(sec), "high", 3000) * np.exp(-t / 0.006)) * vel * 0.4


def clinks(n, sec, lo, hi, vel=1.0):
    out = np.zeros(int((sec + 0.6) * SR))
    for _ in range(n):
        x = metal(rng.uniform(lo, hi), 0.45, vel * rng.uniform(0.3, 1))
        i = int(rng.beta(1.3, 2.2) * sec * SR)
        out[i:i + len(x)] += x
    return out


def wings(sec=0.9, rate=9):
    t = tt(sec)
    return filt(noise(sec), "band", [500, 3200]) * np.clip(np.sin(2 * np.pi * rate * t), 0, 1) ** 2 * np.sin(np.pi * t / sec)


def murmur(sec, voices, dark=1500):
    """A crowd: short grains of the given speech, shuffled so that no word is left."""
    out = np.zeros((int(sec * SR), 2))
    g = int(0.20 * SR)
    w = np.hanning(g)
    for v in range(9):
        src = voices[v % len(voices)]
        r = rng.uniform(0.82, 1.18)
        src = np.interp(np.arange(0, len(src) - 1, r), np.arange(len(src)), src)
        pan, pos = rng.uniform(-0.8, 0.8), rng.integers(0, g)
        while pos < len(out) - g:
            if rng.random() < 0.72:
                i = rng.integers(0, len(src) - g)
                y = src[i:i + g] * w
                out[pos:pos + g, 0] += y * np.sqrt((1 - pan) / 2)
                out[pos:pos + g, 1] += y * np.sqrt((1 + pan) / 2)
            pos += g // 2
    for ch in (0, 1):
        out[:, ch] = filt(out[:, ch], "band", [160, dark])
    return out


def page_turn():
    s = 1.5
    t = tt(s)
    sw = filt(noise(s), "band", [500, 5000]) * np.sin(np.pi * np.clip(t / s, 0, 1)) ** 1.6
    sw *= 0.7 + 0.3 * filt(noise(s), "low", 18) * 8
    cr = np.zeros(len(t))
    for _ in range(70):
        i = int(rng.beta(2, 2) * (len(t) - 900))
        cr[i:i + 500] += filt(noise(500 / SR), "high", 1800) * np.exp(-np.arange(500) / 60) * rng.uniform(0.1, 0.7)
    land = np.zeros(len(t))
    i = int(1.18 * SR)
    m = len(t) - i
    land[i:] = filt(noise(m / SR + 0.01)[:m], "low", 500) * np.exp(-np.arange(m) / SR / 0.05) * 2.2
    return fade(sw * 0.6 + cr * 0.5 + land, 0.05, 0.1)


def fwip(p=1.0):
    s = 0.32
    t = tt(s)
    x = filt(noise(s), "band", [700 * p, 5200]) * np.sin(np.pi * np.clip(t / 0.2, 0, 1)) ** 2
    k = np.exp(-np.maximum(t - 0.19, 0) / 0.02) * (t > 0.19)
    return x * 0.6 + k * np.sin(2 * np.pi * 210 * p * t) * 0.5 + k * filt(noise(s), "band", [300, 2500]) * 0.6


def step(kind="sand"):
    s = 0.28
    t = tt(s)
    if kind == "sand":
        return filt(noise(s), "band", [500, 3600]) * np.sin(np.pi * np.clip(t / 0.2, 0, 1)) ** 2 * (0.7 + 0.3 * rng.random())
    x = filt(noise(s), "low", 420) * np.exp(-t / 0.03) * 2.5
    grit = np.zeros(len(t))
    for _ in range(9):
        i = rng.integers(0, len(t) - 700)
        grit[i:i + 300] += filt(noise(300 / SR), "band", [1200, 6000]) * np.exp(-np.arange(300) / 50) * rng.uniform(.1, .5)
    return x + grit


def wind(sec, lo=180, hi=700):
    n = noise(sec)
    a, b = filt(n, "band", [lo, hi]), filt(n, "band", [hi * 0.7, hi * 1.8])
    m = 0.5 + 0.5 * np.sin(2 * np.pi * tt(sec) / 6.3 + 1)
    return a * (0.5 + 0.5 * (1 - m)) + b * 0.4 * m


def fire(sec):
    x = filt(noise(sec), "band", [80, 700]) * 0.2
    x *= 1 + 0.5 * filt(noise(sec), "low", 9) * 10
    n = len(x)
    for _ in range(int(sec * 13)):
        i = rng.integers(0, n - 800)
        x[i:i + 400] += filt(noise(400 / SR), "high", 1500) * np.exp(-np.arange(400) / 45) * rng.uniform(0.15, 0.9)
    return x


def crickets(sec):
    t = tt(sec)
    x = 0
    for f, r, p in [(4150, 0.83, 0), (4520, 0.71, 0.4), (3890, 0.94, 0.7)]:
        g = (np.sin(2 * np.pi * 26 * t) > 0) * (((t * r + p) % 1) < 0.36)
        x = x + np.sin(2 * np.pi * f * t) * filt(g.astype(float), "low", 90)
    return x / 3


def drip():
    t = tt(0.5)
    return np.sin(2 * np.pi * (900 * t + 260 * t ** 2 * 6)) * np.exp(-t / 0.035)


def breath(sec, out=True):
    t = tt(sec)
    x = filt(noise(sec), "band", [350, 2600] if out else [700, 4200])
    return x * np.sin(np.pi * np.clip(t / sec, 0, 1) ** (0.6 if out else 1.3)) ** 2


def chirp(f):
    t = tt(0.16)
    return np.sin(2 * np.pi * np.cumsum(f + 900 * np.sin(2 * np.pi * 14 * t)) / SR) * np.sin(np.pi * t / 0.16) ** 2


def cloth():
    t = tt(0.5)
    return filt(noise(0.5), "band", [900, 4500]) * np.sin(np.pi * t / 0.5) ** 2 * (0.6 + 0.4 * np.sin(2 * np.pi * 11 * t))


# ---------------------------------------------------------------- mix
def mix(tl, voices, reverb, music, effects, dst):
    """reverb: who -> wet amount; music(tl) and effects(tl) return stereo tracks."""
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(2) as ex:
        fm, fe = ex.submit(music, tl), ex.submit(effects, tl)
        mus, sfx = fm.result(), fe.result()
    n = int(tl["duration"] * SR)
    speech, talk = np.zeros((n + 6 * SR, 2)), np.zeros(n + 6 * SR)
    for lid, v in voices.items():
        s = int(tl["cues"][lid][0] * SR)
        y = hall(v["x"], 1.9, reverb[v["who"]])
        y = y[: len(speech) - s]
        speech[s:s + len(y)] += y * v.get("gain", 1.0)
        talk[max(0, s - int(0.25 * SR)): s + len(v["x"]) + int(0.2 * SR)] = 1
    k = int(0.5 * SR)
    talk = np.convolve(np.pad(talk, k, mode="edge")[::50], np.ones(k // 50) / (k // 50), mode="same")
    talk = np.interp(np.arange(n), np.arange(len(talk)) * 50 - k, talk)[:, None]
    mus = mus[:n] / np.percentile(np.abs(mus), 99.9) * 0.40
    mus, sfx = mus * (1 - 0.66 * talk), sfx[:n] * (1 - 0.40 * talk)
    on = talk[:, 0] > 0.95
    db = lambda x: 10 * np.log10(np.mean(x ** 2) + 1e-12)
    print(f"under speech: voice {db(speech[:n][on]):.1f} dB, music {db(mus[on]):.1f}, effects {db(sfx[on]):.1f}; "
          f"between: music {db(mus[talk[:, 0] < 0.05]):.1f}, effects {db(sfx[talk[:, 0] < 0.05]):.1f}")
    out = speech[:n] + mus + sfx
    f = int(2.6 * SR)
    out[-f:] *= (np.linspace(1, 0, f) ** 1.3)[:, None]
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    raw = ["-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-"]
    pcm = out.astype(np.float32).tobytes()
    # Plain gain to -16 LUFS and a limiter: quiet passages stay quiet, unlike with dynamic loudnorm.
    r = subprocess.run(["ffmpeg", "-hide_banner", *raw, "-af", "ebur128", "-f", "null", "-"], input=pcm, capture_output=True)
    lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr.decode())[-1])
    subprocess.run(["ffmpeg", "-y", "-v", "error", *raw, "-af",
                    f"volume={-16 - lufs:.2f}dB,alimiter=limit=0.80:attack=4:release=80:level=false",
                    "-ar", "48000", "-b:a", "224k", dst], input=pcm, check=True)
    print(os.path.basename(dst), round(os.path.getsize(dst) / 1e6, 1), "MB")
