"""Audio for the HijrahGuaTsur video: voices (Edge TTS), sound effects and music (numpy), one final mix.

The script is also the single source of timing: it writes src/Hijrah/timeline*.json (cue times, captions,
mouth envelopes), which the 3D scene reads. Change a pause here and the picture follows.

Usage:  python3 scripts/make_hijrah_audio.py [panjang|short]    voices (cached), timeline, music, effects, mix
        python3 scripts/make_hijrah_audio.py --timeline         voices and timelines only (fast)
"""
import asyncio
import hashlib
import json
import os
import re
import subprocess
import sys

import numpy as np
from scipy.signal import butter, fftconvolve, lfilter, sosfilt, stft, istft

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "public", "hijrah")
CACHE = os.path.join(ROOT, "out", "hijrah-tts-cache")
SR = 44100
FPS = 30

GADIS, ARDI = "id-ID-GadisNeural", "id-ID-ArdiNeural"

# ---------------------------------------------------------------- script
# who -> voice, rate, pitch, ffmpeg colour, reverb amount
VOICES = {
    "narator": (GADIS, "-10%", "-2Hz",
                "highpass=f=70,equalizer=f=200:t=q:w=1:g=2.5,equalizer=f=3200:t=q:w=1.5:g=1.5,"
                "acompressor=threshold=-22dB:ratio=3:attack=5:release=150:makeup=2", 0.05),
    # The Prophet's lines: unhurried, warm, a soft hall around the voice.
    "rasul": (ARDI, "-18%", "-3Hz",
              "highpass=f=70,equalizer=f=180:t=q:w=1:g=3,equalizer=f=6500:t=h:w=3000:g=-3,"
              "acompressor=threshold=-22dB:ratio=2.5:attack=8:release=200:makeup=2", 0.22),
    # Abu Bakar: lighter and breathy (see whisper()), close to the ear.
    "abubakar": (ARDI, "-8%", "+16Hz",
                 "highpass=f=130,equalizer=f=2600:t=q:w=1.2:g=2.5,"
                 "acompressor=threshold=-24dB:ratio=3:attack=4:release=120:makeup=2", 0.10),
    # Quraysh leader: heavy and hard.
    "quraisy": (ARDI, "+4%", "-14Hz",
                "asetrate=44100*0.93,aresample=44100,atempo=1.06,equalizer=f=170:t=q:w=1:g=5,"
                "equalizer=f=2400:t=q:w=1:g=4,acompressor=threshold=-20dB:ratio=5:attack=2:release=90:makeup=3", 0.12),
}

SAW = "sallallahu alaihi wasallam"
# id, who, [(spoken, caption, pause after)]; "|" splits captions at the same place in both texts.
LINES = [
    ("n1a", "narator", [
        (f"Tiga belas tahun lamanya,| Nabi Muhammad {SAW}| dan para pengikutnya| menghadapi tekanan di Makkah.",
         "Tiga belas tahun lamanya, |Nabi Muhammad ﷺ |dan para pengikutnya |menghadapi tekanan di Makkah.", 0)]),
    ("n1b", "narator", [
        ("Malam itu, kaum Quraisy mendengar kabar| bahwa beliau telah pergi.",
         "Malam itu, kaum Quraisy mendengar kabar |bahwa beliau telah pergi.", 0.45),
        ("Mereka menyusun rencana untuk mengejarnya.", "Mereka menyusun rencana untuk mengejarnya.", 0)]),
    ("q1", "quraisy", [
        ("Cari mereka sampai ketemu!", "Cari mereka sampai ketemu!", 0.35),
        ("Jangan biarkan Muhammad lolos!", "Jangan biarkan Muhammad lolos!", 0)]),
    ("n2a", "narator", [
        (f"Rasulullah {SAW}| dan Abu Bakar As Siddiq| meninggalkan Makkah menuju Madinah.",
         "Rasulullah ﷺ |dan Abu Bakar Ash-Shiddiq |meninggalkan Makkah menuju Madinah.", 0)]),
    ("n2b", "narator", [
        ("Mereka memilih jalan yang tidak biasa dilalui orang,| dan bersembunyi di Gua Tsur, di Jabal Tsur.",
         "Mereka memilih jalan yang tidak biasa dilalui orang, |dan bersembunyi di Gua Tsur di Jabal Tsur.", 0)]),
    ("a2", "abubakar", [
        ("Ya Rasulullah,", "Ya Rasulullah, ", 0.25),
        ("biar aku masuk dulu.", "biar aku masuk dulu.", 0.5),
        ("Jika ada ular atau binatang berbahaya di dalam,| biar aku yang terkena lebih dulu.",
         "Jika ada ular atau binatang berbahaya di dalam, |biar aku yang terkena lebih dulu.", 0)]),
    ("r2", "rasul", [("Masuklah,", "Masuklah, ", 0.2), ("wahai Abu Bakar.", "wahai Abu Bakar.", 0)]),
    ("n3", "narator", [
        ("Di dalam gua,| Abu Bakar mendengar suara orang-orang Quraisy mendekat.",
         "Di dalam gua, |Abu Bakar mendengar suara orang-orang Quraisy mendekat.", 0.5),
        ("Langkah kaki mereka| terdengar semakin dekat.", "Langkah kaki mereka |terdengar semakin dekat.", 0)]),
    ("a3", "abubakar", [
        ("Ya Rasulullah...", "Ya Rasulullah... ", 0.55),
        ("jika salah seorang dari mereka melihat ke bawah kakinya,",
         "jika salah seorang dari mereka melihat ke bawah kakinya,", 0.3),
        ("pasti ia melihat kita.", "pasti ia melihat kita.", 0)]),
    ("r4", "rasul", [
        ("Wahai Abu Bakar,", "Wahai Abu Bakar, ", 0.45),
        ("apa pendapatmu tentang dua orang| yang ketiganya adalah Allah?",
         "apa pendapatmu tentang dua orang |yang ketiganya adalah Allah?", 0)]),
    ("n4a", "narator", [
        ("Allah menurunkan ketenangan| kepada hati Abu Bakar.",
         "Allah menurunkan ketenangan |kepada hati Abu Bakar.", 0)]),
    ("n4b", "narator", [
        ("Dalam Al Quran, Allah berfirman,", "Dalam Al-Qur'an, Allah berfirman,", 0.4),
        ("Janganlah kamu bersedih,| sesungguhnya Allah bersama kita.",
         "“Janganlah kamu bersedih, |sesungguhnya Allah bersama kita.”", 0.5),
        ("Surah At Taubah, ayat empat puluh.", "(QS. At-Taubah: 40)", 0)]),
    ("n5a", "narator", [
        ("Tiga malam berlalu.", "Tiga malam berlalu.", 0.6),
        (f"Ketika situasi aman,| Rasulullah {SAW} dan Abu Bakar| melanjutkan perjalanan hijrah ke Madinah.",
         "Ketika situasi aman, |Rasulullah ﷺ dan Abu Bakar |melanjutkan perjalanan hijrah ke Madinah.", 0)]),
    ("n5b", "narator", [
        ("Dari peristiwa ini, kita belajar| bahwa iman yang kuat membuat hati tetap tenang,",
         "Dari peristiwa ini, kita belajar |bahwa iman yang kuat membuat hati tetap tenang,", 0.35),
        ("dan pertolongan Allah| selalu datang tepat pada waktunya.",
         "dan pertolongan Allah |selalu datang tepat pada waktunya.", 0)]),
]

# The edit: ("beat", id, seconds) is picture without speech, ("say", id) a line, ("turn", spread) a page turn.
EDIT = [
    ("beat", "cover", 7.0), ("turn", "makkah", 3.2),
    ("beat", "makkah_look", 3.4), ("say", "n1a"), ("beat", "g1", 0.8), ("say", "n1b"),
    ("beat", "pace", 4.2), ("say", "q1"), ("beat", "run", 5.0),
    ("turn", "gurun", 3.0),
    ("beat", "walk1", 3.6), ("say", "n2a"), ("beat", "walk2", 2.2), ("say", "n2b"), ("beat", "walk3", 3.6),
    ("turn", "mulut", 3.0),
    ("beat", "arrive", 2.6), ("say", "a2"), ("beat", "g2", 1.2), ("say", "r2"), ("beat", "enter", 3.4),
    ("turn", "gua", 3.0),
    ("beat", "check", 12.0), ("beat", "relief", 4.2), ("beat", "dusk", 3.6),
    ("say", "n3"), ("beat", "steps", 4.4), ("beat", "scouts", 4.6), ("say", "a3"), ("beat", "silence", 3.4),
    ("beat", "hands", 6.0), ("say", "r4"), ("beat", "breath", 7.0), ("say", "n4a"), ("beat", "g4", 1.0),
    ("say", "n4b"), ("beat", "look", 6.0), ("beat", "leave", 7.0),
    ("turn", "fajar", 3.2),
    ("beat", "sunrise", 6.0), ("say", "n5a"), ("beat", "out", 3.0), ("say", "n5b"), ("beat", "g5", 1.6),
    ("beat", "ayat", 9.5), ("beat", "close", 4.0),
]

# The Short: under three minutes. Whole sentences are left out, never reworded; the talk in the cave and the
# verse stay complete. A third item on "say" lists the sentences kept from that line.
EDIT_SHORT = [
    ("beat", "cover", 1.8), ("turn", "makkah", 3.0),
    ("beat", "makkah_look", 0.4), ("say", "n1a"), ("beat", "g1", 0.3), ("say", "n1b", [0]),
    ("beat", "pace", 0.9), ("say", "q1"), ("beat", "run", 2.6),
    ("turn", "gurun", 2.9),
    ("beat", "walk1", 0.3), ("say", "n2a"), ("beat", "walk2", 0.4), ("say", "n2b"), ("beat", "walk3", 0.7),
    ("turn", "mulut", 2.9),
    ("beat", "arrive", 0.5), ("say", "a2"), ("beat", "g2", 0.6), ("say", "r2"), ("beat", "enter", 2.5),
    ("turn", "gua", 2.9),
    ("beat", "check", 0.0), ("beat", "relief", 0.0), ("beat", "dusk", 0.9),
    ("say", "n3", [0]), ("beat", "steps", 2.6), ("beat", "scouts", 3.0), ("say", "a3"), ("beat", "silence", 2.0),
    ("beat", "hands", 3.6), ("say", "r4"), ("beat", "breath", 4.4), ("say", "n4a"), ("beat", "g4", 0.5),
    ("say", "n4b"), ("beat", "look", 3.2), ("beat", "leave", 4.0),
    ("turn", "fajar", 3.0),
    ("beat", "sunrise", 2.8), ("say", "n5a"), ("beat", "out", 0.5), ("say", "n5b"), ("beat", "g5", 0.6),
    ("beat", "ayat", 6.2), ("beat", "close", 2.2),
]

CUTS = {
    "panjang": (EDIT, "timeline.json", "audio.mp3"),
    "short": (EDIT_SHORT, "timeline-short.json", "audio-short.mp3"),
}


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


def build_voices(edit):
    out = {}
    keep = {s[1]: s[2] for s in edit if s[0] == "say" and len(s) > 2}
    for lid, who, segs in LINES:
        segs = [segs[i] for i in keep.get(lid, range(len(segs)))]
        voice, rate, pitch, chain, _ = VOICES[who]
        parts, caps, pos = [], [], 0.0
        for spoken, caption, pause in segs:
            x, words = tts(spoken.replace("|", ""), voice, rate, pitch)
            for st, text in zip(chunk_starts(spoken, words), caption.split("|")):
                caps.append([pos + st, text.strip()])
            parts += [x, np.zeros(int(pause * SR))]
            pos += len(x) / SR + int(pause * SR) / SR
        dry = np.concatenate(parts)
        if who == "abubakar":
            dry = whisper(dry, 0.38 if lid == "a2" else 0.45, 0.0 if lid == "a2" else 0.35)
        dry = level(colour(dry, chain))
        out[lid] = {"who": who, "x": dry, "caps": caps, "dur": len(dry) / SR}
    return out


# ---------------------------------------------------------------- timeline
def merge_captions(caps, end):
    """Join chunks into captions of at most ~64 letters, so a line is read as a phrase, not word by word."""
    res = []
    for i, (st, text) in enumerate(caps):
        if res and len(res[-1]["text"]) + len(text) < 66 and res[-1]["text"][-1] not in ".!?”…)" \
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


# ---------------------------------------------------------------- music
def music(tl):
    c = tl["cues"]
    bus = Bus(tl["duration"])
    A = lambda k: c[k][0]
    Z = lambda k: c[k][1]

    def chord_bed(t0, chords, each, bright, gain):
        for i, ch in enumerate(chords):
            bus.add(pad([N(n) for n in ch.split()], each + 1.8, bright), t0 + i * each, gain)

    def arpeggio(t0, chords, each, pattern, step, gain):
        for i, ch in enumerate(chords):
            ns = [N(n) for n in ch.split()]
            k = 0
            while k * step < each - 1e-6:
                p = pattern[k % len(pattern)]
                if p is not None:
                    v = 0.85 if k == 0 else rng.uniform(0.45, 0.65)
                    bus.add(oud(ns[p % len(ns)] * 2 ** (p // len(ns)), 2.4, v),
                            t0 + i * each + k * step + rng.uniform(0, 0.012), gain, 0.25 * np.sin(k * 1.7))
                k += 1

    def melody(t0, notes, gain, inst="ney", until=1e9):
        prev = None
        pos = t0
        for n, d in notes:
            if pos + d > until + 0.3:
                return
            if n:
                f = N(n)
                if inst == "ney":
                    bus.add(ney(f, d * 1.04, 1.0, prev), pos, gain, 0.15)
                else:
                    bus.add(oud(f, max(1.6, d * 1.5), 0.8), pos, gain, -0.1)
                prev = f
            else:
                prev = None
            pos += d

    # 0 - cover: the storyteller sits down. Free oud phrase over a warm pad.
    chord_bed(0.0, ["D3 A3 D4 F4", "Bb2 F3 Bb3 D4", "F3 A3 C4 F4"][: 3 if Z("cover") > 5 else 1], 3.6, 800, 0.55)
    melody(0.5, [("D4", .45), ("E4", .45), ("F4", .9), ("A4", .9), ("G4", .3), ("F4", .3), ("E4", .6), ("D4", 1.2),
                 ("A3", .45), ("D4", .45), ("F4", .9), ("E4", 1.6)], 0.42, "oud", A("makkah_look") + 0.5)
    if Z("cover") > 5:
        melody(5.2, [("A4", 1.6), ("G4", .5), ("F4", .5), ("E4", 2.4)], 0.13)

    # 1 - Makkah: Hijaz over a drone, the daf enters and the pulse tightens; it stops dead as the men scatter.
    t0, stop = A("makkah_look"), Z("q1") + 1.6
    L = stop - t0
    dr = pad([N("D2"), N("A2"), N("D3")], L + 0.4, 500, 3, 0.25)
    dr *= np.linspace(0.6, 1.15, len(dr))[:, None]
    bus.add(dr, t0, 0.8)
    rise0 = max(t0, A("pace") - 6)
    rs = pad([N("D4"), N("Eb4"), N("A4")], stop - rise0, 1600, 6, 0.12)
    rs *= (np.linspace(0, 1, len(rs)) ** 2 * (0.7 + 0.3 * np.sin(2 * np.pi * 7 * tt(len(rs) / SR)[: len(rs)])))[:, None]
    bus.add(rs, rise0, 0.55)
    hij = ["D3", "Eb3", "F#3", "G3", "A3", "Bb3", "C4", "D4"]
    pos, k = t0 + 1.0, 0
    ph = [0, None, 2, 1, 0, None, 4, 3, 2, 1, 2, None, 5, 4, 3, 2, 1, None, 0, None]
    while pos < stop - 0.6:
        p = ph[k % len(ph)]
        if p is not None:
            bus.add(oud(N(hij[p]), 2.0, 0.6), pos, 0.34, 0.2 * (-1) ** k)
        k += 1
        pos += 0.48
    pos, k, beat = A("n1b"), 0, 0.96
    while pos < stop - 0.2:
        g = 0.25 + 0.5 * (pos - A("n1b")) / (stop - A("n1b"))
        bus.add(daf(1.0, True), pos, g)
        bus.add(daf(0.6, False), pos + beat * 0.5, g * 0.7, 0.3)
        if k % 2:
            bus.add(daf(0.5, False), pos + beat * 0.75, g * 0.6, -0.3)
        beat = max(0.62, beat * 0.985)
        pos += beat
        k += 1
    bus.add(daf(1.3, True), stop, 0.9)

    # 2 - night journey: a walking oud ostinato, ney above it.
    t0, end = A("turn_gurun") + 1.2, A("a2") - 0.6
    ch = ["D3 A3 D4 F4", "Bb2 F3 Bb3 D4", "G2 D3 G3 Bb3", "A2 E3 A3 C4"]
    each = 3.84
    n = int((end - t0) // each) + 1
    chs = [ch[i % 4] for i in range(n)]
    chord_bed(t0, chs, each, 750, 0.5)
    arpeggio(t0 + 0.4, chs[:-1], each, [0, 1, 2, 3, 2, 1, 2, 1], 0.48, 0.30)
    for i in range(int((end - t0 - 2) / 0.96)):
        bus.add(daf(0.5, i % 4 == 0), t0 + 0.4 + i * 0.96, 0.16)
    melody(t0 + each, [("A4", 1.9), ("G4", .5), ("F4", .5), ("E4", 1.0), ("F4", 2.4), (None, 1.4),
                       ("G4", 1.4), ("A4", .5), ("Bb4", 1.4), ("A4", 2.6), (None, 2.0),
                       ("D5", 1.6), ("C5", .5), ("Bb4", .5), ("A4", 3.0)], 0.10, until=end)
    # At the cave mouth only a held breath, then a warm chord on the answer.
    chord_bed(end, ["D3 A3 D4"], A("r2") - end, 500, 0.35)
    chord_bed(A("r2") - 0.4, ["Bb2 F3 Bb3 D4", "F3 A3 C4 F4"], 3.0, 800, 0.55)
    # Checking the corners: sparse, careful plucks; relief opens to F major.
    if Z("check") - A("check") > 5:
        t1 = A("check")
        bus.add(pad([N("D2"), N("A2")], Z("check") - t1 + 1, 420, 2, 1.5), t1, 0.6)
        for i, nn in enumerate(["D3", "F3", "Eb3", "D3", "A3", "G3", "F3", "Eb3"]):
            bus.add(oud(N(nn), 2.4, 0.5), t1 + 1.0 + i * 1.35, 0.32, 0.3 * (-1) ** i)
        t2 = A("relief")
        chord_bed(t2, ["F3 A3 C4 F4", "Bb2 F3 Bb3 D4"], 3.4, 900, 0.6)
        melody(t2 + 0.2, [("C4", .4), ("F4", .4), ("A4", .4), ("C5", 1.6), ("A4", .4), ("G4", .4), ("F4", 1.8)], 0.34, "oud")

    # 3 - footsteps: drone, heartbeat, a semitone rubbing; cut to nothing after the whisper.
    t0, cut = A("n3") - 1.0, Z("a3") + 0.25
    bed = pad([N("D2"), N("D3"), N("A2")], cut - t0, 420, 3, 0.2)
    bus.add(bed * np.linspace(0.6, 1.1, len(bed))[:, None], t0, 0.85)
    ten = pad([N("D4"), N("Eb4")], cut - A("steps") + 2, 1500, 5, 0.15)
    m = len(ten)
    trem = 0.6 + 0.4 * np.sin(2 * np.pi * 8 * np.arange(m) / SR)
    duck = 1 - 0.45 * np.clip((np.arange(m) / SR - (A("a3") - A("steps") + 2)) / 0.8, 0, 1)
    bus.add(ten * (trem * np.linspace(0.1, 1, m) * duck)[:, None], A("steps") - 2, 0.42)
    pos, gap = A("n3") + 3, 1.15
    while pos < cut - 0.3:
        bus.add(heart(), pos, 0.75 + 0.35 * (pos - A("n3")) / (cut - A("n3")))
        gap = max(0.78, gap * 0.975)
        pos += gap

    # 4 - calm: it returns as light, F major, slow.
    t0 = A("hands") + 2.0
    end = A("turn_fajar")
    prog = ["F2 C3 F3 A3", "Bb2 F3 Bb3 D4", "F2 C3 A3 C4", "C3 G3 C4 E4", "D3 A3 D4 F4", "Bb2 F3 Bb3 D4",
            "F2 C3 F3 A3", "C3 G3 Bb3 E4"]
    each = 5.6
    n = int((end - t0) // each) + 1
    chs = [prog[i % 8] for i in range(n)]
    chord_bed(t0, chs, each, 850, 0.62)
    arpeggio(A("breath"), chs[2:], each, [0, None, 1, None, 2, None, 3, None], 0.7, 0.20)
    melody(A("breath") + 0.6, [("C5", 2.4), ("A4", .8), ("G4", .8), ("F4", 2.6)], 0.11)
    melody(A("look") + 0.3, [("F4", 1.4), ("G4", .7), ("A4", 2.1), ("C5", 1.4), ("Bb4", .7), ("A4", 1.4), ("G4", 1.4),
                             ("F4", 2.8)], 0.10, until=end + 0.5)

    # 5 - dawn: the opening theme comes home in major; last chord rings into the dark.
    t0 = A("turn_fajar") + 1.0
    prog = ["F2 C3 F3 A3", "C3 G3 C4 E4", "D3 A3 D4 F4", "Bb2 F3 Bb3 D4"]
    each = 4.0
    n = int((Z("ayat") - 2.5 - t0) // each)
    n -= n % 4
    each = (Z("ayat") - 2.5 - t0) / n
    chs = [prog[i % 4] for i in range(n)]
    chord_bed(t0, chs, each, 1100, 0.66)
    arpeggio(t0, chs, each, [0, 1, 2, 3, 2, 3, 2, 1], each / 8, 0.27)
    th = [("C5", 1.5), ("A4", .5), ("G4", 1.0), ("F4", 1.0), ("G4", 3.0), (None, 1.0),
          ("A4", 1.5), ("C5", .5), ("D5", 1.0), ("C5", 1.0), ("A4", 3.0), (None, 1.0)]
    melody(t0 + each * 0.5, th, 0.12, until=A("out"))
    melody(A("out"), th[:6], 0.10, until=A("ayat"))
    melody(A("ayat") + 0.4, [("F4", .8), ("A4", .8), ("C5", 2.0), ("D5", 1.0), ("C5", 1.0), ("A4", 2.4)], 0.12, until=Z("ayat"))
    bus.add(pad([N(x) for x in "F2 C3 F3 A3 C4".split()], 7.0, 1000, 1.0, 5.0), Z("ayat") - 2.5, 0.75)
    for i, nn in enumerate(["F2", "C3", "F3", "A3", "C4", "F4"]):
        bus.add(oud(N(nn), 4.0, 0.6), Z("ayat") - 2.5 + i * 0.09, 0.35)
    wet = hall(bus.x, 2.8, 0.42)[: len(bus.x)]
    # The two written silences are silences: no reverb tail hanging over them beyond a short decay.
    g = np.ones(len(wet))
    for a, b in [(Z("a3") + 0.35, A("hands") + 1.9)]:
        i, j = int(a * SR), int(b * SR)
        k = int(0.7 * SR)
        g[i:i + k] = np.linspace(1, 0, k) ** 1.5
        g[i + k:j] = 0
    return wet * g[:, None]


# ---------------------------------------------------------------- sound effects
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


def effects(tl):
    c = tl["cues"]
    A = lambda k: c[k][0]
    Z = lambda k: c[k][1]
    dry, cave = Bus(tl["duration"]), Bus(tl["duration"])

    def bed(x, at, gain, a=1.2, b=1.2, pan=0.0):
        dry.add(fade(x, a, b), at, gain, pan)

    # The book itself: cover opens, pages turn, pieces stand up.
    for k in c:
        if k.startswith("turn_"):
            dry.add(page_turn(), A(k) + (0.5 if k == "turn_makkah" else 0.85), 0.34)
            for i in range(9):
                dry.add(fwip(rng.uniform(0.75, 1.35)), A(k) + 1.75 + i * 0.17 + rng.uniform(0, 0.05), 0.13,
                        rng.uniform(-0.6, 0.6))
            if k != "turn_makkah":
                for i in range(4):
                    dry.add(fwip(rng.uniform(0.7, 1.0))[::-1], A(k) + 0.1 + i * 0.12, 0.09, rng.uniform(-0.5, 0.5))
    t = tt(1.0)
    thud = filt(noise(1.0), "low", 260) * np.exp(-t / 0.07) * 2.2
    dry.add(thud, A("turn_makkah") + 1.25, 0.5)

    # Makkah: fire, night insects, pacing feet, then men running off.
    s, e = A("turn_makkah") + 2.2, Z("run") + 0.8
    bed(fire(e - s), s, 0.09)
    bed(crickets(e - s), s, 0.018, pan=-0.4)
    pos = s + 1
    while pos < A("q1") - 0.4:
        dry.add(step("rock"), pos, 0.10, 0.2 * np.sin(pos))
        pos += 0.56
    for i in range(26):
        dry.add(step("rock"), Z("q1") + 0.7 + i * 0.15 + rng.uniform(0, 0.05), 0.24 * np.exp(-i / 10), 0.2 + i * 0.028)

    # Desert night.
    s, e = A("turn_gurun") + 1.8, A("turn_gua") + 1
    bed(wind(e - s), s, 0.16)
    bed(crickets(e - s), s, 0.013, pan=0.5)
    pos = A("walk1") - 0.4
    while pos < A("turn_mulut"):
        dry.add(step("sand"), pos, 0.075, -0.1)
        dry.add(step("sand"), pos + 0.21, 0.055, 0.15)
        pos += 0.52
    for i in range(6):
        dry.add(step("rock"), A("enter") + 0.5 + i * 0.42, 0.13 * (1 - i * 0.1))

    # The cave: drips, careful steps, cloth.
    s, e = A("turn_gua") + 2.0, A("turn_fajar") + 0.4
    bed(wind(e - s, 90, 260), s, 0.10)
    for x in np.arange(s + 1.5, e - 1, 4.7):
        if not (Z("a3") < x < A("hands") + 2):
            cave.add(drip(), x + rng.uniform(-1, 1), 0.045, rng.uniform(-0.6, 0.6))
    if Z("check") - A("check") > 5:
        for a, b in [(0.2, 2.6), (4.4, 7.0), (8.8, 10.4)]:
            for x in np.arange(a, b, 0.5):
                cave.add(step("rock"), A("check") + x, 0.10)
        cave.add(breath(1.6), A("relief") + 0.5, 0.10)
    for x in (A("dusk") + 1.2, A("n3") + 2.0, A("steps") + 1.0):
        cave.add(cloth(), x, 0.06)
    # Quraysh steps come closer, stop above the cave, and later go away.
    a0, a1 = A("n3") + 1.6, A("steps") + 0.6 + min(4.4, (Z("scouts") - A("steps")) * 0.5) + 0.5
    pos = a0
    while pos < a1:
        p = (pos - a0) / (a1 - a0)
        cave.add(filt(step("rock"), "low", 600 + 5000 * p), pos, 0.05 + 0.30 * p ** 1.5, 0.75 - 0.6 * p)
        cave.add(filt(step("rock"), "low", 600 + 5000 * p), pos + 0.23, 0.04 + 0.22 * p ** 1.5, 0.8 - 0.4 * p)
        pos += 0.55
    s, e = A("scouts") - 0.5, Z("a3") + 0.4
    bed(fire(e - s), s, 0.10, 1.5, 0.5, 0.2)
    # Trembling breath, then one long calm one.
    for i in range(3):
        cave.add(breath(0.7, i % 2 == 0), A("hands") + 1.1 + i * 0.95 * min(1, (Z("hands") - A("hands")) / 4.4), 0.055)
    k = min(1, (Z("breath") - A("breath")) / 7)
    cave.add(breath(2.0 * k, False), A("breath") + 1.6 * k, 0.10)
    cave.add(breath(2.6 * k, True), A("breath") + 3.8 * k, 0.12)
    s = A("look")
    bed(fire(Z("leave") - s), s, 0.07, 1.0, 5.5, 0.2)
    for i in range(16):
        cave.add(step("rock"), A("leave") + 0.8 + i * 0.36, 0.20 * np.exp(-i / 6), 0.2 + i * 0.045)

    # Dawn: light wind and birds, steps leaving.
    s, e = A("turn_fajar") + 1.8, tl["duration"]
    bed(wind(e - s, 250, 900), s, 0.07, 2, 3)
    for x in np.arange(s + 1.2, Z("ayat") - 1, 2.9):
        x += rng.uniform(-0.8, 0.8)
        f, pn = rng.uniform(2700, 3900), rng.uniform(-0.8, 0.8)
        for j in range(rng.integers(2, 5)):
            dry.add(chirp(f + rng.uniform(-200, 200)), x + j * 0.19, 0.022, pn)
    pos = A("n5a") + 1
    while pos < A("ayat") + 1:
        dry.add(step("sand"), pos, 0.045)
        dry.add(step("sand"), pos + 0.21, 0.035)
        pos += 0.52
    out = hall(dry.x, 0.7, 0.10)[: len(dry.x)] + hall(cave.x, 2.0, 0.55)[: len(cave.x)]
    # "Hening total": after the whisper even the cave holds its breath.
    q = np.arange(len(out)) / SR
    hush = np.clip((q - Z("a3") - 0.2) / 0.7, 0, 1) * np.clip((A("hands") + 1.4 - q) / 0.8, 0, 1)
    return out * (1 - 0.92 * hush)[:, None]


# ---------------------------------------------------------------- mix
def mix(tl, voices, name):
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(2) as ex:
        fm, fe = ex.submit(music, tl), ex.submit(effects, tl)
        mus, sfx = fm.result(), fe.result()
    n = int(tl["duration"] * SR)
    speech, talk = np.zeros((n + 6 * SR, 2)), np.zeros(n + 6 * SR)
    for lid, v in voices.items():
        s = int(tl["cues"][lid][0] * SR)
        y = hall(v["x"], 1.9, VOICES[v["who"]][4])
        y = y[: len(speech) - s]
        speech[s:s + len(y)] += y * (0.9 if v["who"] == "abubakar" else 1.0)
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
    os.makedirs(OUT, exist_ok=True)
    dst = os.path.join(OUT, name)
    raw = ["-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-"]
    pcm = out.astype(np.float32).tobytes()
    # Plain gain to -16 LUFS and a limiter: quiet passages stay quiet, unlike with dynamic loudnorm.
    r = subprocess.run(["ffmpeg", "-hide_banner", *raw, "-af", "ebur128", "-f", "null", "-"], input=pcm, capture_output=True)
    lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r.stderr.decode())[-1])
    subprocess.run(["ffmpeg", "-y", "-v", "error", *raw, "-af",
                    f"volume={-16 - lufs:.2f}dB,alimiter=limit=0.80:attack=4:release=80:level=false",
                    "-ar", "48000", "-b:a", "224k", dst], input=pcm, check=True)
    print(name, round(os.path.getsize(dst) / 1e6, 1), "MB")


if __name__ == "__main__":
    picked = [c for c in CUTS if c in sys.argv] or list(CUTS)
    for cut in picked:
        edit, tl_name, mp3 = CUTS[cut]
        vo = build_voices(edit)
        tl = build_timeline(vo, edit, os.path.join(ROOT, "src", "Hijrah", tl_name))
        print(f"{cut}: {tl['duration']:.1f}s, {tl['frames']} frames")
        if "--timeline" not in sys.argv:
            mix(tl, vo, mp3)
