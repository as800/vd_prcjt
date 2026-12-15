"""Narration, music and sound effects for "Prometheus dan Api" (Part 1 and Part 2).

Narration: Microsoft Edge TTS (id-ID-GadisNeural), needs network access to
speech.platform.bing.com. Names are respelled for the voice (SAY) so they sound Indonesian. Word timings come from the TTS word boundaries, so the
captions can highlight each word as it is spoken.
Music and sound effects are synthesised here with numpy; they need only numpy and ffmpeg.

Usage:  python3 scripts/make_audio_prometheus.py                 (everything)
        python3 scripts/make_audio_prometheus.py --voices-only | --sfx-only

Writes public/audio/prometheus/*.mp3 and src/Prometheus/audio-data.json
(durations of every file, and per narration line its phrases and words with times in seconds).
"""
import asyncio
import json
import os
import subprocess
import sys
import wave

import numpy as np

ROOT = os.path.join(os.path.dirname(__file__), "..")
OUT = os.path.join(ROOT, "public", "audio", "prometheus")
DATA = os.path.join(ROOT, "src", "Prometheus", "audio-data.json")
SR = 44100
rng = np.random.default_rng(11)

VOICE = "id-ID-GadisNeural"
# Warm and calm storyteller. Every line is spoken as one utterance, so the voice keeps its
# natural sentence melody; the calm pace comes from a slightly slower rate and from extra
# silence slipped into the pauses the voice already makes, never from chopping sentences.
NARRATOR_RATE = "-4%"
NARRATOR_PITCH = "+0Hz"
NARRATOR_CHAIN = ("highpass=f=70,equalizer=f=190:t=q:w=1:g=3,equalizer=f=3000:t=q:w=1.5:g=1.5,"
                  "equalizer=f=7500:t=q:w=2:g=-2,"
                  "acompressor=threshold=-22dB:ratio=3:attack=6:release=180:makeup=2,"
                  "aecho=0.9:0.25:32|53:0.08|0.05")

# How the names are spelled for the voice, so they sound the way they are said in
# Indonesian. Captions keep the usual spelling.
SAY = {"Prometheus": "Prometeus", "Zeus": "Zéus", "Olympus": "Olimpus"}

# Extra silence (s) added where the voice already pauses (about 0.4 s at a comma and 0.9 s
# after a sentence): a little after a comma, and more at a "|" beat, a storyteller's pause.
PAUSE_SENTENCE = 0.0
PAUSE_COMMA = 0.06
PAUSE_BEAT = 0.32
PAUSE_BEAT_SENTENCE = 0.12

# id, text ("|" marks a beat), optional rate for the whole line
LINES = [
    # ---- Part 1 ----
    ("p1_s1", "Di zaman awal, manusia hidup dalam gelap dan dingin. | "
              "Mereka tidak mengenal api, dan malam terasa sangat panjang.", None),
    ("p1_s2", "Di puncak Olympus, para dewa menjaga api untuk diri mereka sendiri.", None),
    ("p1_s3a", "Prometheus melihat penderitaan manusia, | dan memutuskan untuk membantu mereka.", None),
    ("p1_s3b", "Ia mencuri api, | dan membawanya turun ke bumi.", "-8%"),
    ("p1_s4", "Sejak saat itu, manusia bisa memasak, menghangatkan tubuh, "
              "dan bekerja hingga malam tiba.", None),
    ("p1_tease", "Apa yang akan dilakukan Zeus ke Prometheus? | Apakah Zeus akan menghukumnya?", None),
    ("p1_close", "Kita lanjut di part dua.", None),
    # ---- Part 2 ----
    ("p2_recap", "Sebelumnya, Prometheus mencuri api dari Olympus, dan memberikannya kepada manusia.", None),
    ("p2_s5", "Zeus mengetahui pencurian itu. | "
              "Ia memerintahkan agar Prometheus dihukum seberat-beratnya.", None),
    ("p2_s6a", "Setiap hari, elang itu datang dan memakan hatinya.", None),
    ("p2_s6b", "Setiap malam, hatinya tumbuh kembali, | sehingga siksaan itu tidak pernah berakhir.", None),
    ("p2_s7a", "Meski Prometheus menderita, api yang ia berikan tetap menyala di hati manusia.", None),
    ("p2_s7b", "Bagi orang Yunani, kisah ini menjadi lambang pengorbanan, "
               "demi pengetahuan dan kemajuan.", None),
    ("p2_s8", "Dan begitulah, | api pertama dibawa turun dari langit.", "-8%"),
]

TARGET_RMS_DB = -15.5


# ---------------------------------------------------------------- narration

async def tts(text, rate, path):
    """Synthesise one phrase; returns its word boundaries as (text, start s, end s)."""
    import edge_tts

    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    c = edge_tts.Communicate(text, VOICE, rate=rate, pitch=NARRATOR_PITCH, proxy=proxy,
                             boundary="WordBoundary")
    words = []
    with open(path, "wb") as f:
        async for chunk in c.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                s = chunk["offset"] / 1e7
                words.append((chunk["text"], s, s + chunk["duration"] / 1e7))
    return words


def align(text, boundaries):
    """Attach the TTS word timings to the written words, so captions keep punctuation."""
    tokens = text.split()
    starts = []
    pos = 0
    for tok in tokens:
        i = text.index(tok, pos)
        starts.append(i)
        pos = i + len(tok)
    times = [[None, None] for _ in tokens]
    cursor = 0
    low = text.lower()
    for w, s, e in boundaries:
        i = low.find(w.lower(), cursor)
        if i < 0:
            continue
        cursor = i + len(w)
        k = max(j for j, st in enumerate(starts) if st <= i)
        if times[k][0] is None:
            times[k][0] = s
        times[k][1] = e
    # Fill any word the TTS did not report by sharing time with its neighbours.
    for k in range(len(tokens)):
        if times[k][0] is None:
            prev_end = times[k - 1][1] if k else 0.0
            nxt = next((times[j][0] for j in range(k + 1, len(tokens)) if times[j][0] is not None), prev_end + 0.3)
            times[k] = [prev_end, nxt]
    return [{"t": tok, "s": round(a, 3), "e": round(b, 3)} for tok, (a, b) in zip(tokens, times)]


def duration(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


def decode(path, af=None):
    cmd = ["ffmpeg", "-v", "error", "-i", path]
    if af:
        cmd += ["-af", af]
    cmd += ["-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout,
                         dtype=np.float32).astype(np.float64)


def trim_silence(x, thresh_db=-45):
    """Returns the trimmed audio and how many seconds were cut from the start.
    Keeps a generous lead-in so soft first sounds (the z of Zeus) are not clipped."""
    idx = np.where(np.abs(x) > 10 ** (thresh_db / 20))[0]
    if len(idx) == 0:
        return x, 0.0
    a = max(0, idx[0] - int(0.09 * SR))
    return x[a: idx[-1] + int(0.02 * SR)], a / SR


def trim_tail(x, thresh_db=-55):
    idx = np.where(np.abs(x) > 10 ** (thresh_db / 20))[0]
    return x[: idx[-1] + int(0.05 * SR)] if len(idx) else x


def normalise(x):
    frame = int(0.03 * SR)
    n = len(x) // frame
    rms = np.sqrt(np.mean(x[: n * frame].reshape(n, frame) ** 2, axis=1) + 1e-12)
    voiced = rms[rms > np.max(rms) * 0.1]
    level = np.sqrt(np.mean(voiced ** 2)) if len(voiced) else 1e-3
    x = x * (10 ** (TARGET_RMS_DB / 20) / level)
    return np.tanh(x * 1.1) / np.tanh(1.1) * 0.95 if np.max(np.abs(x)) > 0.9 else x


def write_wav(path, x, channels=1):
    with wave.open(path, "wb") as w:
        w.setnchannels(channels)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())


def spoken(token):
    """The written word as the voice should say it (punctuation kept)."""
    core = token.strip(",.?!")
    return token.replace(core, SAY[core]) if core in SAY else token


def quiet_point(x, a, b):
    """The quietest sample between a and b (sample indices), to slip a pause in cleanly."""
    a, b = max(0, a), min(len(x), b)
    if b - a < int(0.03 * SR):
        return (a + b) // 2
    win = int(0.01 * SR)
    energy = np.convolve(x[a:b] ** 2, np.ones(win), "same")
    return a + int(np.argmin(energy))


def make_voices():
    lines = {}
    tmp = os.path.join(OUT, "_tmp.mp3")
    for lid, text, rate in LINES:
        raw = text.split()
        tokens, beats = [], set()
        for tok in raw:
            if tok == "|":
                beats.add(len(tokens) - 1)
            else:
                tokens.append(tok)
        say = " ".join(spoken(tok) for tok in tokens)
        bounds = asyncio.run(tts(say, rate or NARRATOR_RATE, tmp))
        audio, cut = trim_silence(decode(tmp))
        os.remove(tmp)
        words = align(say, [(w, s - cut, e - cut) for w, s, e in bounds])
        for w, tok in zip(words, tokens):
            w["t"] = tok

        # Slip extra silence into the pauses, from the end backwards so indices stay valid.
        n = len(words)
        extra = [0.0] * n
        for k in range(n - 1):
            tok = tokens[k]
            if tok.endswith((".", "?", "!")):
                extra[k] = PAUSE_BEAT_SENTENCE if k in beats else PAUSE_SENTENCE
            elif k in beats:
                extra[k] = PAUSE_BEAT
            elif tok.endswith(","):
                extra[k] = PAUSE_COMMA
        for k in range(n - 2, -1, -1):
            if not extra[k]:
                continue
            at = quiet_point(audio, int(words[k]["e"] * SR), int(words[k + 1]["s"] * SR))
            audio = np.concatenate([audio[:at], np.zeros(int(extra[k] * SR)), audio[at:]])
            for w in words[k + 1:]:
                w["s"] = round(w["s"] + extra[k], 3)
                w["e"] = round(w["e"] + extra[k], 3)
        for w in words:
            w["s"] = round(max(0.0, w["s"]), 3)
            w["e"] = round(min(len(audio) / SR, w["e"]), 3)

        # Phrases end at punctuation or a beat; captions split them into pages.
        phrases, cur = [], []
        for k, w in enumerate(words):
            cur.append(w)
            if k == n - 1 or k in beats or tokens[k].endswith((",", ".", "?", "!")):
                phrases.append({"text": " ".join(x["t"] for x in cur), "s": cur[0]["s"],
                                "e": cur[-1]["e"], "words": cur})
                cur = []

        dry = np.concatenate([audio, np.zeros(int(0.6 * SR))])
        wav = os.path.join(OUT, "_dry.wav")
        write_wav(wav, dry)
        wet = trim_tail(normalise(decode(wav, NARRATOR_CHAIN)))
        os.remove(wav)
        out_wav = os.path.join(OUT, f"{lid}.wav")
        write_wav(out_wav, wet)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", out_wav, "-ac", "2", "-b:a", "192k",
                        os.path.join(OUT, f"{lid}.mp3")], check=True)
        os.remove(out_wav)
        lines[lid] = phrases
        print(f"{lid}: {len(wet) / SR:.2f}s")
    return lines


# ---------------------------------------------------------------- synthesis helpers

def t(sec):
    return np.arange(int(sec * SR)) / SR


def noise(sec):
    return rng.standard_normal(int(sec * SR))


def lp_fast(x, cutoff, passes=2):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** (2 * passes))
    return np.fft.irfft(X, len(x))


def hp_fast(x, cutoff):
    return x - lp_fast(x, cutoff)


def bp_fast(x, lo, hi):
    return hp_fast(lp_fast(x, hi), lo)


def lowpass(x, cutoff):
    """One-pole low-pass with a per-sample cutoff (slow, but cutoff can move)."""
    a = np.exp(-2 * np.pi * np.broadcast_to(np.asarray(cutoff, dtype=float), x.shape) / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc
        y[i] = acc
    return y


def env(n, attack, decay_tau):
    tt = np.arange(n) / SR
    return np.exp(-np.maximum(tt - attack, 0) / decay_tau) * np.clip(tt / max(attack, 1e-4), 0, 1)


def adsr(n, a, r):
    """Flat envelope with linear attack and release, in seconds."""
    e = np.ones(n)
    ia, ir = min(n, int(a * SR)), min(n, int(r * SR))
    if ia:
        e[:ia] = np.linspace(0, 1, ia)
    if ir:
        e[-ir:] *= np.linspace(1, 0, ir)
    return e


def fade(x, fin=0.05, fout=0.3):
    e = adsr(len(x), fin, fout)
    return x * (e if x.ndim == 1 else e[:, None])


def stereo(x, pan=0.5):
    return np.stack([x * (1 - pan) * 2 ** 0.5, x * pan * 2 ** 0.5], 1) if x.ndim == 1 else x


def place(buf, x, at, pan=0.5):
    """Add mono or stereo x into stereo buf at time `at` (s)."""
    x = stereo(x, pan)
    s = int(at * SR)
    if s >= len(buf):
        return
    e = min(len(buf), s + len(x))
    buf[s:e] += x[: e - s]


def reverb(x, sec=2.5, tau=0.7, wet=0.35):
    """Convolution with decaying, decorrelated noise: a soft hall."""
    x = stereo(x)
    n = int(sec * SR)
    out = np.zeros((len(x) + n - 1, 2))
    for ch in range(2):
        ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR / tau)
        ir = lp_fast(ir, 5000)
        ir /= np.sqrt(np.sum(ir ** 2))
        size = 1 << int(np.ceil(np.log2(len(x) + n)))
        y = np.fft.irfft(np.fft.rfft(x[:, ch], size) * np.fft.rfft(ir, size), size)[: len(x) + n - 1]
        out[:, ch] = y * wet
    out[: len(x)] += x * (1 - wet * 0.5)
    return out[: len(x)]


def pluck(freq, sec, damp=0.996, bright=1.0):
    """Karplus-Strong plucked string (lyre / harp / pizzicato)."""
    n = int(sec * SR)
    p = max(2, int(SR / freq))
    buf = rng.uniform(-1, 1, p)
    if bright < 1:
        buf = lp_fast(np.tile(buf, 4), 1500 * bright + 200)[:p]
    out = np.empty(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = damp * 0.5 * (buf[i % p] + buf[(i + 1) % p])
    return out


def bell(freq, sec, tau=1.2):
    tt = t(sec)
    x = sum(a * np.sin(2 * np.pi * freq * m * tt) for m, a in [(1, 1), (2.76, 0.4), (5.4, 0.2), (8.9, 0.1)])
    return x * env(len(tt), 0.005, tau)


def pad_note(freq, sec, attack=1.2, release=1.5, bright=0.35):
    """Warm string-like pad: detuned sines with a few soft harmonics and slow vibrato."""
    tt = t(sec)
    x = np.zeros(len(tt))
    for det in (-0.004, 0.0, 0.005):
        f = freq * (1 + det)
        vib = 0.002 * np.sin(2 * np.pi * 5.2 * tt + rng.uniform(0, 6))
        ph = 2 * np.pi * np.cumsum(f * (1 + vib)) / SR
        x += np.sin(ph) + bright * 0.5 * np.sin(2 * ph) + bright * 0.25 * np.sin(3 * ph)
    return x / 3 * adsr(len(tt), attack, release)


def brass_note(freq, sec, attack=0.35, release=0.8):
    """Soft horn: band-limited saw with a brightness swell."""
    tt = t(sec)
    x = np.zeros(len(tt))
    for det in (-0.003, 0.003):
        ph = 2 * np.pi * freq * (1 + det) * tt
        x += sum(np.sin(k * ph) / k for k in range(1, 14) if k * freq < 6000)
    x = lp_fast(x, min(2200, freq * 5))
    return x * 0.3 * adsr(len(tt), attack, release)


def timpani(freq, sec=2.0, amp=1.0):
    tt = t(sec)
    f = freq * (1 + 0.15 * np.exp(-tt / 0.03))
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(tt), 0.003, 0.7)
    hit = lp_fast(noise(sec), 400) * env(len(tt), 0.001, 0.05) * 2
    return (body + hit) * amp


def chord(root_midi, kind="maj"):
    iv = {"maj": [0, 4, 7], "min": [0, 3, 7], "sus": [0, 5, 7]}[kind]
    return [440 * 2 ** ((root_midi + i - 69) / 12) for i in iv]


def midi(m):
    return 440 * 2 ** ((m - 69) / 12)


def write(name, x, gain=0.9):
    x = stereo(np.asarray(x, dtype=np.float64))
    peak = np.max(np.abs(x)) or 1.0
    x = x / peak * gain
    path = os.path.join(OUT, f"{name}.wav")
    write_wav(path, x.reshape(-1), channels=2)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", path, "-b:a", "192k", os.path.join(OUT, f"{name}.mp3")],
                   check=True)
    os.remove(path)
    print(f"{name}: {len(x) / SR:.1f}s")


# ---------------------------------------------------------------- sound effects

def make_sfx():
    # Soft night wind in the valley: low band noise with slow gusts.
    sec = 14
    tt = t(sec)
    n = noise(sec)
    cut = 260 + 160 * np.sin(2 * np.pi * tt / 5.0) ** 2
    w = lowpass(n, cut) - lowpass(n, cut * 0.4)
    gust = 0.55 + 0.45 * np.sin(2 * np.pi * tt / 6.5 + 1) ** 2
    write("sfx_wind_soft", fade(stereo(w * gust, 0.45) + stereo(np.roll(w, 9000) * gust, 0.55), 1.5, 1.5), 0.5)

    # Cold mountain wind: higher, with a thin whistle that rises and falls.
    sec = 16
    tt = t(sec)
    n = noise(sec)
    cut = 420 + 380 * np.sin(2 * np.pi * tt / 4.3) ** 2
    w = lowpass(n, cut) - lowpass(n, cut * 0.55)
    whistle = lowpass(n, cut * 2.2) - lowpass(n, cut * 2.0)
    gust = 0.5 + 0.5 * np.sin(2 * np.pi * tt / 5.7) ** 2
    write("sfx_wind_mountain", fade(stereo((w + whistle * 3) * gust, 0.4), 1.5, 1.5), 0.55)

    # Shivering breaths: band-passed breath noise with a fast tremble.
    sec = 7
    x = np.zeros((int(sec * SR), 2))
    for k, at in enumerate([0.3, 1.6, 2.9, 4.3, 5.5]):
        d = rng.uniform(0.7, 1.0)
        b = bp_fast(noise(d), 500, 2300)
        tremble = 0.7 + 0.3 * np.sin(2 * np.pi * 9 * t(d))
        e = np.sin(np.pi * np.linspace(0, 1, len(b))) ** 1.5
        place(x, b * e * tremble * rng.uniform(0.6, 1.0), at, 0.3 + 0.1 * k)
    write("sfx_breath", fade(x, 0.1, 0.5), 0.45)

    # Creaking branch: a slowing train of tiny clicks through a woody resonance.
    sec = 4.0
    x = np.zeros(int(sec * SR))
    for start, length in [(0.2, 0.9), (2.1, 1.2)]:
        tt = 0.0
        while tt < length:
            rate = 40 + 50 * np.sin(np.pi * tt / length)
            s = int((start + tt) * SR)
            x[s] += rng.uniform(0.6, 1.0)
            tt += 1 / rate
    ir = np.sin(2 * np.pi * 760 * t(0.03)) * np.exp(-t(0.03) / 0.006) + \
        0.6 * np.sin(2 * np.pi * 1330 * t(0.03)) * np.exp(-t(0.03) / 0.004)
    x = np.convolve(x, ir)[: len(x)]
    write("sfx_creak", fade(reverb(x, 1.2, 0.3, 0.25), 0, 0.3), 0.5)

    # Low thunder rumble (no crack): distant majesty of Olympus.
    sec = 5.5
    n = int(sec * SR)
    rumble = lp_fast(noise(sec), 110) * env(n, 0.25, 1.6)
    rumble *= 1 + 0.5 * np.sin(2 * np.pi * 1.3 * t(sec))
    write("sfx_thunder_low", fade(reverb(rumble, 2.0, 0.8, 0.3), 0.0, 1.0), 0.9)

    # Thunder: crack and long rumble.
    sec = 5.0
    n = int(sec * SR)
    crack = hp_fast(noise(sec), 1800) * env(n, 0.002, 0.07)
    crack += hp_fast(noise(sec), 900) * env(n, 0.12, 0.05) * 0.6
    rumble = lp_fast(noise(sec), 140) * env(n, 0.04, 1.3) * 6
    rumble *= 1 + 0.5 * np.sin(2 * np.pi * 1.7 * t(sec))
    write("sfx_thunder", fade(reverb(crack * 0.7 + rumble, 2.0, 0.8, 0.3), 0.0, 0.8), 0.95)

    # Soft barefoot steps on marble.
    sec = 4.0
    x = np.zeros((int(sec * SR), 2))
    for k in range(6):
        at = 0.15 + k * 0.62 + rng.uniform(-0.03, 0.03)
        d = 0.25
        thud = lp_fast(noise(d), 300) * env(int(d * SR), 0.004, 0.04) * 2
        scuff = bp_fast(noise(d), 1500, 5000) * env(int(d * SR), 0.01, 0.03) * 0.25
        place(x, thud + scuff, at, 0.35 + 0.05 * k)
    write("sfx_steps", fade(reverb(x, 1.5, 0.45, 0.35), 0, 0.3), 0.6)

    # Reed catching fire: a soft rising whoosh into a gentle hiss.
    sec = 2.8
    tt = t(sec)
    n = noise(sec)
    whoosh = lowpass(n, 300 + 2600 * np.clip(tt / 0.6, 0, 1) ** 2) * env(len(tt), 0.45, 0.4)
    hiss = hp_fast(noise(sec), 2500) * adsr(len(tt), 0.4, 1.2) * 0.25
    pops = np.zeros(len(tt))
    for _ in range(25):
        s = rng.integers(int(0.5 * SR), len(tt) - 600)
        pops[s:s + 300] += noise(300 / SR) * env(300, 0.0005, 0.002) * rng.uniform(0.2, 0.7)
    write("sfx_ignite", fade(whoosh + hiss + hp_fast(pops, 1200), 0.02, 0.6), 0.7)

    # The small flame on the reed: soft hiss and a few crackles (loops).
    sec = 8
    tt = t(sec)
    hiss = hp_fast(noise(sec), 3000) * (0.6 + 0.4 * np.sin(2 * np.pi * 0.7 * tt) ** 2) * 0.3
    crack = np.zeros(len(tt))
    for _ in range(40):
        s = rng.integers(0, len(tt) - 600)
        crack[s:s + 300] += noise(300 / SR) * env(300, 0.0005, 0.002) * rng.uniform(0.2, 0.8)
    write("sfx_hiss", fade(hiss + hp_fast(crack, 1500), 0.5, 0.5), 0.4)

    # Campfire: low roar, wood crackles and a few pops (loops).
    sec = 10
    tt = t(sec)
    roar = lp_fast(noise(sec), 500) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.4 * tt) ** 2) * 0.35
    crack = np.zeros(len(tt))
    for _ in range(170):
        s = rng.integers(0, len(tt) - 3000)
        crack[s:s + 400] += noise(400 / SR) * env(400, 0.0005, 0.002) * rng.uniform(0.2, 1)
    for _ in range(14):
        s = rng.integers(0, len(tt) - 3000)
        crack[s:s + 2400] += lp_fast(noise(2400 / SR), 2500) * env(2400, 0.001, 0.008) * rng.uniform(1, 2)
    write("sfx_fire", fade(stereo(roar + hp_fast(crack, 1200), 0.5), 0.8, 0.8), 0.55)

    # Slow-motion spark falling to earth: a deep descending swell and slow, ringing bells.
    sec = 6.0
    tt = t(sec)
    f = 140 * np.exp(-tt / 3.5) + 40
    boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * adsr(len(tt), 0.8, 2.5) * 0.8
    air = lowpass(noise(sec), 900 * np.exp(-tt / 2.0) + 150) * adsr(len(tt), 1.0, 2.0) * 1.5
    x = stereo(boom + air)
    for k, m in enumerate([93, 88, 86, 81, 78, 74]):
        place(x, bell(midi(m), 4.0, 1.8) * 0.18, 0.4 + k * 0.6, 0.3 + 0.08 * k)
    write("sfx_slowmo", fade(reverb(x, 3.0, 1.1, 0.45), 0.2, 1.2), 0.8)

    # Warm glow spreading: a rising shimmer of bells.
    x = np.zeros((int(3.5 * SR), 2))
    for k, m in enumerate([74, 78, 81, 86, 90, 93]):
        place(x, bell(midi(m), 2.6, 0.9) * (0.8 - k * 0.07), k * 0.13, 0.3 + 0.08 * k)
    write("sfx_shimmer", fade(reverb(x, 2.0, 0.6, 0.35), 0, 0.8), 0.6)

    # Paper rustle for the torn-paper transitions.
    sec = 1.2
    tt = t(sec)
    rustle = bp_fast(noise(sec), 1500, 9000) * np.sin(np.pi * np.clip(tt / 0.9, 0, 1)) ** 2
    crinkle = np.zeros(len(tt))
    for _ in range(45):
        s = rng.integers(0, int(0.95 * SR))
        crinkle[s:s + 200] += noise(200 / SR) * env(200, 0.0003, 0.0015) * rng.uniform(0.3, 1)
    tear = bp_fast(noise(sec), 800, 4000) * env(len(tt), 0.25, 0.25) * 0.6
    write("sfx_paper", fade(rustle * 0.5 + hp_fast(crinkle, 2500) + tear, 0.02, 0.2), 0.55)

    # Eagle wings: heavy, airy flaps.
    sec = 6.0
    x = np.zeros((int(sec * SR), 2))
    for k in range(9):
        at = 0.2 + k * 0.58
        d = 0.55
        tt = t(d)
        flap = lowpass(noise(d), 350 + 900 * np.exp(-tt / 0.08)) * env(len(tt), 0.04, 0.12) * 3
        flap += lp_fast(noise(d), 120) * env(len(tt), 0.02, 0.06) * 4
        place(x, flap * (0.6 + 0.4 * np.sin(np.pi * k / 8)), at, 0.35 + 0.03 * k)
    write("sfx_wings", fade(reverb(x, 1.5, 0.5, 0.3), 0.05, 0.5), 0.7)

    # A soft, held-back groan: voiced hum through "o" formants, sliding down.
    sec = 2.4
    tt = t(sec)
    f0 = 118 - 16 * tt / sec + 1.5 * np.sin(2 * np.pi * 5 * tt)
    ph = np.cumsum(f0) / SR
    glottal = (ph % 1.0) * 2 - 1
    voice = sum(lp_fast(bp_fast(glottal, lo, hi), hi) * g for lo, hi, g in [(300, 560, 1.0), (650, 1000, 0.5)])
    breath = bp_fast(noise(sec), 400, 1800) * 0.08
    groan = (voice + breath) * np.sin(np.pi * np.clip(tt / sec, 0, 1)) ** 1.2
    write("sfx_groan", fade(reverb(groan, 1.5, 0.5, 0.3), 0.1, 0.5), 0.5)

    # Chains: inharmonic metallic clinks.
    sec = 2.5
    x = np.zeros((int(sec * SR), 2))
    for k in range(7):
        at = 0.1 + k * 0.17 + rng.uniform(0, 0.08)
        d = 0.5
        tt = t(d)
        base = rng.uniform(1700, 2300)
        clink = sum(np.sin(2 * np.pi * base * r * tt) * np.exp(-tt / (0.12 / r)) * a
                    for r, a in [(1, 1), (1.47, 0.6), (2.09, 0.4), (2.83, 0.25)])
        clink += hp_fast(noise(d), 3000) * env(len(tt), 0.0005, 0.004) * 0.5
        place(x, clink * rng.uniform(0.4, 1.0), at, 0.3 + 0.06 * k)
    write("sfx_chains", fade(reverb(x, 1.2, 0.35, 0.25), 0, 0.3), 0.5)

    # Whoosh up through the clouds.
    sec = 2.8
    tt = t(sec)
    cut = 200 + 2400 * np.sin(np.pi * np.clip(tt / sec, 0, 1)) ** 2
    wh = lowpass(noise(sec), cut) - lowpass(noise(sec), cut * 0.3)
    write("sfx_whoosh_up", fade(wh * np.sin(np.pi * tt / sec) ** 1.5, 0.05, 0.2), 0.6)

    # Closing chime.
    x = bell(midi(62), 4.5, 1.8) + 0.7 * bell(midi(69), 4.5, 1.6) + 0.5 * bell(midi(74), 4.5, 1.4)
    write("sfx_chime", fade(reverb(x, 2.5, 0.9, 0.35), 0, 1.0), 0.55)

    # Paper title "thump": a soft low knock for title cards.
    sec = 1.0
    knock = lp_fast(noise(sec), 200) * env(int(sec * SR), 0.002, 0.08) * 3 + timpani(midi(38), sec, 0.6)
    write("sfx_thump", fade(reverb(knock, 1.2, 0.4, 0.3), 0, 0.2), 0.7)


# ---------------------------------------------------------------- music cues

def score(sec):
    return np.zeros((int(sec * SR), 2))


def make_music():
    # Cold valley: a dark drone in D minor and sparse glassy notes.
    sec = 22
    x = score(sec)
    tt = t(sec)
    drone = (np.sin(2 * np.pi * midi(38) * tt) + 0.6 * np.sin(2 * np.pi * midi(45) * tt)
             + 0.3 * np.sin(2 * np.pi * midi(50) * tt)) * (0.75 + 0.25 * np.sin(2 * np.pi * tt / 9))
    place(x, drone * adsr(len(tt), 3, 3) * 0.25, 0)
    for at, m in [(1.5, 77), (4.5, 76), (7.0, 74), (10.0, 69), (13.0, 77), (15.5, 72), (18.0, 74)]:
        place(x, bell(midi(m), 4.0, 2.0) * 0.12, at, rng.uniform(0.3, 0.7))
    for at, notes in [(0, [62, 65, 69]), (8, [58, 62, 65]), (15, [57, 61, 64])]:
        for m in notes:
            place(x, pad_note(midi(m), 8, 2.5, 3, 0.15) * 0.09, at, 0.5)
    write("mus_cold", fade(reverb(x, 3.0, 1.2, 0.45), 2.0, 3.0), 0.7)

    # Olympus: majestic horns over strings, timpani and golden bells, D major.
    sec = 26
    x = score(sec)
    prog = [(62, "maj"), (67, "maj"), (69, "maj"), (62, "maj"), (71, "min"), (67, "maj"), (69, "maj"), (62, "maj")]
    beat = 3.0
    for i, (root, kind) in enumerate(prog):
        at = 0.3 + i * beat
        for f in chord(root, kind):
            place(x, brass_note(f / 2, beat + 0.6, 0.4, 0.9) * 0.22, at, 0.45)
            place(x, pad_note(f, beat + 1.0, 0.8, 1.2, 0.3) * 0.12, at, 0.55)
        place(x, pad_note(midi(root - 24), beat + 0.8, 0.5, 1.0, 0.5) * 0.25, at, 0.5)
        place(x, timpani(midi(root - 24 if root - 24 >= 36 else root - 12), 2.0, 0.55), at, 0.5)
        if i % 2 == 0:
            for k, m in enumerate([root + 12, root + 16, root + 19, root + 24]):
                place(x, bell(midi(m), 2.0, 0.8) * 0.08, at + 1.2 + k * 0.18, 0.3 + 0.12 * k)
    # timpani roll at the start
    for k in range(18):
        place(x, timpani(midi(38), 0.6, 0.15 + 0.02 * k), k * 0.07, 0.5)
    write("mus_olympus", fade(reverb(x, 3.0, 1.2, 0.4), 0.3, 3.0), 0.8)

    # Stealth: soft pizzicato steps in D minor, with a hushed pad.
    sec = 20
    x = score(sec)
    line = [50, 53, 57, 55, 53, 52, 50, 45, 50, 53, 57, 60, 58, 57, 55, 52]
    beat = 0.46
    k = 0
    at = 0.2
    while at < sec - 2:
        m = line[k % len(line)]
        place(x, pluck(midi(m), 1.2, 0.975, 0.6) * 0.5, at, 0.35 + 0.3 * ((k % 4) / 3))
        if k % 4 == 0:
            place(x, pluck(midi(m - 12), 1.5, 0.98, 0.5) * 0.4, at, 0.5)
        k += 1
        at += beat
    for at, notes in [(0, [62, 65, 69]), (7.4, [58, 62, 65]), (14.7, [57, 61, 64])]:
        for m in notes:
            place(x, pad_note(midi(m), 8, 2, 2.5, 0.1) * 0.06, at, 0.5)
    write("mus_stealth", fade(reverb(x, 2.2, 0.8, 0.35), 0.3, 2.5), 0.7)

    # Warm and cheerful: lyre arpeggios in D major over a soft pad.
    sec = 34
    x = score(sec)
    prog = [(62, "maj"), (67, "maj"), (69, "maj"), (62, "maj"), (71, "min"), (67, "maj"), (69, "sus"), (69, "maj")]
    beat = 0.3
    bar = beat * 8
    for rep in range(2):
        for i, (root, kind) in enumerate(prog):
            at0 = 0.2 + (rep * len(prog) + i) * bar
            if at0 > sec - 3:
                break
            c = chord(root, kind)
            arp = [c[0], c[1], c[2], c[1] * 2, c[2], c[1], c[0] * 2, c[2]]
            for j, f in enumerate(arp):
                place(x, pluck(f, 1.6, 0.993) * 0.3, at0 + j * beat, 0.3 + 0.4 * (j % 2))
            for f in c:
                place(x, pad_note(f / 2, bar + 1.0, 0.6, 1.0, 0.25) * 0.07, at0, 0.5)
            place(x, pluck(c[0] / 4, 2.0, 0.995) * 0.35, at0, 0.5)
    write("mus_warm", fade(reverb(x, 2.0, 0.7, 0.3), 0.5, 3.0), 0.7)

    # Tension: low ostinato, a creeping cluster and timpani blows.
    sec = 20
    x = score(sec)
    tt = t(sec)
    k = 0
    at = 0.0
    while at < sec - 1:
        accent = 1.0 if k % 4 == 0 else 0.6
        d = 0.24
        n_ = brass_note(midi(38), d, 0.01, 0.1) * env(int(d * SR), 0.005, 0.09) * accent
        place(x, lp_fast(n_, 600) * 1.4, at, 0.5)
        k += 1
        at += 0.25
    for m in [62, 63, 69]:
        cl = pad_note(midi(m), sec, 6, 2, 0.6) * np.clip(tt / sec, 0, 1) ** 1.5
        place(x, cl * 0.2, 0, 0.3 if m == 63 else 0.6)
    for at in [0.0, 4.0, 8.0, 12.0, 14.0, 16.0]:
        place(x, timpani(midi(38), 2.0, 0.9), at, 0.5)
    write("mus_tense", fade(reverb(x, 2.5, 0.9, 0.35), 0.1, 2.0), 0.85)

    # Lament: cold, sparse; a slow pad and a lonely lyre.
    sec = 26
    x = score(sec)
    prog = [([50, 57, 62, 65], 0), ([46, 53, 58, 62], 6), ([43, 50, 55, 58], 12), ([45, 52, 57, 61], 18)]
    for notes, at in prog:
        for m in notes:
            place(x, pad_note(midi(m), 7.5, 2.5, 2.5, 0.12) * 0.1, at, 0.5)
    for at, m in [(1.0, 74), (2.5, 72), (4.0, 69), (7.0, 70), (8.5, 69), (10.0, 65),
                  (13.0, 67), (14.5, 65), (16.0, 62), (19.0, 64), (20.5, 61), (22.5, 62)]:
        place(x, pluck(midi(m), 3.0, 0.996) * 0.25, at, rng.uniform(0.35, 0.65))
    write("mus_lament", fade(reverb(x, 3.0, 1.3, 0.45), 2.0, 3.0), 0.7)

    # Finale: rising, warm, from minor to a full D major.
    sec = 24
    x = score(sec)
    prog = [(62, "min", 0), (70, "maj", 3), (65, "maj", 6), (72, "maj", 9),
            (67, "maj", 12), (69, "maj", 15), (62, "maj", 18)]
    for root, kind, at in prog:
        c = chord(root, kind)
        lvl = 0.5 + 0.5 * at / 18
        dur = 3.6 if at < 18 else 6.0
        for f in c:
            place(x, pad_note(f, dur, 1.0, 1.4, 0.3) * 0.12 * lvl, at, 0.5)
            if at >= 9:
                place(x, brass_note(f / 2, dur, 0.6, 1.4) * 0.18 * lvl, at, 0.5)
        place(x, pad_note(midi(root - 24 + (12 if root - 24 < 36 else 0)), dur, 0.8, 1.2, 0.4) * 0.2 * lvl, at, 0.5)
        steps = 6 if at < 9 else 12
        for j in range(steps):
            f = [c[0], c[1], c[2], c[0] * 2][j % 4] * (2 if j >= 8 else 1)
            place(x, pluck(f, 1.6, 0.993) * 0.25 * lvl, at + j * 3.0 / steps, 0.3 + 0.4 * (j % 2))
        if at >= 15:
            place(x, timpani(midi(38), 2.0, 0.5), at, 0.5)
    for k, m in enumerate([74, 78, 81, 86]):
        place(x, bell(midi(m), 4.0, 1.6) * 0.12, 18.2 + k * 0.2, 0.3 + 0.12 * k)
    write("mus_finale", fade(reverb(x, 3.0, 1.2, 0.4), 0.5, 2.5), 0.8)

    # The last chord, after a moment of silence.
    sec = 9
    x = score(sec)
    for f in chord(62, "maj") + [midi(50), midi(74)]:
        place(x, pad_note(f, 7.0, 1.0, 4.0, 0.25) * 0.15, 0.0, 0.5)
    for k, m in enumerate([62, 66, 69, 74, 78]):
        place(x, pluck(midi(m), 3.0, 0.996) * 0.3, 0.1 + k * 0.22, 0.3 + 0.1 * k)
    place(x, bell(midi(74), 5.0, 2.0) * 0.15, 1.3, 0.5)
    write("mus_end", fade(reverb(x, 3.5, 1.4, 0.45), 0.3, 3.5), 0.7)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(os.path.dirname(DATA), exist_ok=True)
    data = json.load(open(DATA)) if os.path.exists(DATA) else {"durations": {}, "lines": {}}
    if "--sfx-only" not in sys.argv:
        data["lines"] = make_voices()
    if "--voices-only" not in sys.argv:
        make_sfx()
        make_music()
    data["durations"] = {f[:-4]: round(duration(os.path.join(OUT, f)), 3)
                         for f in sorted(os.listdir(OUT)) if f.endswith(".mp3")}
    with open(DATA, "w") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)
    print(json.dumps({k: v for k, v in data["durations"].items() if k.startswith("p")}, indent=1))
