"""Voices, sound effects and music for the NenekPakande video (3D felt diorama).

Voices: Microsoft Edge TTS (id-ID-ArdiNeural, id-ID-GadisNeural), which needs network
access to speech.platform.bing.com. Everything else (night ambience, wind, owl, stinger,
footsteps, door, kecapi tune and the dark drone) is synthesised here with numpy + ffmpeg.

Usage:  python3 scripts/make_audio_pakande.py              (everything)
        python3 scripts/make_audio_pakande.py --voices-only | --sfx-only
Writes public/pakande/*.mp3 and src/Pakande/audio-data.json (durations, and per-frame
mouth envelopes for lip sync).
"""
import asyncio
import json
import os
import subprocess
import sys
import wave

import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "public", "pakande")
DATA = os.path.join(HERE, "..", "src", "Pakande", "audio-data.json")
SR = 44100
rng = np.random.default_rng(11)

GADIS = "id-ID-GadisNeural"
ARDI = "id-ID-ArdiNeural"


def kid(ratio):
    """Shift pitch and formants up together (a smaller vocal tract), keep the tempo."""
    return f"asetrate={SR}*{ratio},aresample={SR},atempo={1 / ratio:.4f}"


# character: (TTS voice, rate, pitch, ffmpeg chain giving it its own sound)
CHARACTERS = {
    # Storyteller: low, close and warm, like someone telling a tale by the lamp.
    "narator": (ARDI, "-12%", "-6Hz",
                "highpass=f=60,equalizer=f=160:t=q:w=1:g=3,equalizer=f=3000:t=q:w=1.5:g=2,"
                "acompressor=threshold=-22dB:ratio=3:attack=5:release=150:makeup=2,"
                "aecho=0.9:0.3:30|52:0.10|0.06"),
    # Mother calling from inside the stilt house: a little distant and roomy.
    "ibu": (GADIS, "+2%", "-4Hz",
            "highpass=f=180,lowpass=f=6500,equalizer=f=1800:t=q:w=1:g=3,"
            "aecho=0.85:0.5:45|90:0.28|0.16"),
    # Becce, a girl of about eight.
    "becce": (GADIS, "+6%", "+18Hz",
              kid(1.16) + ",equalizer=f=3500:t=q:w=1:g=2,"
              "acompressor=threshold=-20dB:ratio=3:attack=4:release=100:makeup=2"),
    # Baco, a boy of about nine.
    "baco": (ARDI, "+4%", "+38Hz",
             kid(1.27) + ",equalizer=f=250:t=q:w=1:g=-2,equalizer=f=3000:t=q:w=1:g=2,"
             "acompressor=threshold=-20dB:ratio=3:attack=4:release=100:makeup=2"),
    # Ancu, the youngest: only screams.
    "ancu": (GADIS, "+10%", "+30Hz", kid(1.22)),
    # Nenek Pakande: an old, shaky voice with a whisper doubling it in a long hall.
    "nenek": (GADIS, "-22%", "-14Hz",
              f"asetrate={SR}*0.93,aresample={SR},atempo={1 / 0.93:.4f},"
              "vibrato=f=6.5:d=0.22,"
              "asplit[a][b];[b]highpass=f=2600,adelay=28,volume=0.55[w];[a][w]amix=inputs=2:normalize=0,"
              "chorus=0.6:0.9:38|55:0.30|0.25:0.30|0.40:1.6|2.1,"
              "equalizer=f=6500:t=h:w=3000:g=3,equalizer=f=250:t=q:w=1:g=2,"
              "aecho=0.85:0.55:120|260|420:0.32|0.22|0.14"),
}

# id, character, [(text, pause after in s, rate override or None, pitch override or None), ...]
LINES = [
    ("n00_judul", "narator", [("Nenek... Pakande.", 0, "-22%", "-10Hz")]),
    ("n01_kampung", "narator", [("Di sebuah kampung Bugis,", 0.3, None, None),
                                ("saat matahari terbenam,", 0.35, None, None),
                                ("para orang tua selalu berpesan...", 0, "-15%", None)]),
    ("d01_ibu", "ibu", [("Baco! Becce!", 0.35, None, None),
                        ("Pulang, Nak! Sudah malam!", 0.3, None, None),
                        ("Nanti Nenek Pakande datang!", 0, "-4%", None)]),
    ("d02_becce", "becce", [("Sebentar lagi, Mak!", 0, None, None)]),
    ("d03_baco", "baco", [("Ayo main petak umpet!", 0.25, "+8%", None),
                          ("Aku yang jaga!", 0, None, None)]),
    ("n02_tidak", "narator", [("Tapi anak-anak", 0.15, None, None),
                              ("tak mau mendengar.", 0, "-15%", None)]),
    ("d04a_hitung", "baco", [("Satu...", 0.45, None, None), ("dua...", 0.45, None, None),
                             ("tiga...", 0, None, None)]),
    ("n03_angin", "narator", [("Tiba-tiba,", 0.3, "-15%", None),
                              ("angin dingin berhembus.", 0.45, None, None),
                              ("Bulan bersembunyi di balik awan...", 0, "-15%", None)]),
    ("d04b_hitung", "baco", [("Em... pat...", 0.7, "-25%", "+30Hz"), ("li... ma...", 0, "-30%", "+28Hz")]),
    ("d05_nenek", "nenek", [("Hihihihi...", 0.45, None, None),
                            ("sedang main apa,", 0.2, None, None),
                            ("cucuku?", 0, "-30%", None)]),
    ("d06_baco", "baco", [("Ne... Nenek...", 0.15, "-5%", "+45Hz"), ("Pakandeee!", 0, "+5%", "+60Hz")]),
    ("d07_lari", "becce", [("Lariii!", 0, "-10%", "+40Hz")]),
    ("d07_jerit", "ancu", [("Huwaaaa!", 0, "-30%", "+40Hz")]),
    ("d08_nenek", "nenek", [("Hihihihi...", 0.5, None, None),
                            ("besok malam...", 0.35, None, None),
                            ("Nenek datang lagi...", 0, "-28%", None)]),
    ("n04_pesan", "narator", [("Sejak malam itu,", 0.35, None, None),
                              ("anak-anak di kampung itu", 0.15, None, None),
                              ("selalu pulang sebelum magrib.", 0, "-14%", None)]),
]

TARGET_RMS_DB = -19.0


# ---------------------------------------------------------------- voices

async def tts(voice, rate, pitch, text, path):
    # The session's HTTPS proxy re-signs TLS with its own CA: trust that bundle when it exists.
    ca = "/root/.ccr/ca-bundle.crt"
    if os.path.exists(ca):
        import certifi

        certifi.where = lambda: ca
    import edge_tts

    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    c = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, proxy=proxy)
    await c.save(path)


def duration(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


def decode(path, af=None):
    cmd = ["ffmpeg", "-v", "error", "-i", path]
    if af:
        cmd += ["-af", af]
    cmd += ["-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    out = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype=np.float32).astype(np.float64)


def trim_silence(x, thresh_db=-45):
    idx = np.where(np.abs(x) > 10 ** (thresh_db / 20))[0]
    if len(idx) == 0:
        return x
    pad = int(0.02 * SR)
    return x[max(0, idx[0] - pad): idx[-1] + pad]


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


def envelope(x):
    """Mouth openness per video frame (30 fps), 0..1, for lip sync."""
    hop = SR // 30
    n = len(x) // hop + 1
    xs = np.pad(x, (0, n * hop - len(x)))
    rms = np.sqrt(np.mean(xs.reshape(n, hop) ** 2, axis=1))
    ref = np.percentile(rms[rms > 0], 90) if np.any(rms > 0) else 1
    e = np.clip(rms / (ref + 1e-9), 0, 1)
    e = np.convolve(e, [0.25, 0.5, 0.25], mode="same")
    e[e < 0.12] = 0
    return [round(float(v), 2) for v in e]


def save_wav(path, x, channels=1):
    with wave.open(path, "wb") as w:
        w.setnchannels(channels)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())


def write_mono(name, x):
    wav = os.path.join(OUT, f"{name}.wav")
    save_wav(wav, x)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-ac", "2", "-b:a", "192k",
                    os.path.join(OUT, f"{name}.mp3")], check=True)
    os.remove(wav)


def make_voices():
    env_data = {}
    tmp = os.path.join(OUT, "_tmp.mp3")
    for lid, who, segments in LINES:
        voice, rate, pitch, chain = CHARACTERS[who]
        parts = []
        for text, pause, seg_rate, seg_pitch in segments:
            asyncio.run(tts(voice, seg_rate or rate, seg_pitch or pitch, text, tmp))
            parts.append(trim_silence(decode(tmp)))
            if pause:
                parts.append(np.zeros(int(pause * SR)))
        os.remove(tmp)
        dry = np.concatenate(parts + [np.zeros(int(0.9 * SR))])  # room for the echoes to ring out
        wav = os.path.join(OUT, "_dry.wav")
        save_wav(wav, dry)
        wet = trim_tail(normalise(decode(wav, chain)))
        os.remove(wav)
        env_data[lid] = envelope(wet)
        write_mono(lid, wet)
        print(f"{lid}: {len(wet) / SR:.2f}s")
    return env_data


# ---------------------------------------------------------------- synthesis helpers

def write(name, x, gain=0.9):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = np.stack([x, x], axis=1)
    peak = np.max(np.abs(x)) or 1.0
    x = x / peak * gain
    wav = os.path.join(OUT, f"{name}.wav")
    save_wav(wav, x.reshape(-1), channels=2)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-b:a", "192k", os.path.join(OUT, f"{name}.mp3")],
                   check=True)
    os.remove(wav)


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
    """One-pole low-pass with a per-sample cutoff."""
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


def fade(x, fin=0.05, fout=0.3):
    n = len(x)
    e = np.ones(n)
    i, o = int(fin * SR), int(fout * SR)
    if i:
        e[:i] = np.linspace(0, 1, i)
    if o:
        e[-o:] = np.linspace(1, 0, o)
    return x * (e if x.ndim == 1 else e[:, None])


def add(dst, src, at):
    s = int(at * SR)
    end = min(len(dst), s + len(src))
    if end > s:
        dst[s:end] += src[: end - s]


def pluck(freq, sec, damp=0.996):
    """Karplus-Strong plucked string: close enough to a kecapi."""
    n = int(sec * SR)
    p = int(SR / freq)
    buf = rng.uniform(-1, 1, p)
    out = np.empty(n)
    for i in range(n):
        out[i] = buf[i % p]
        buf[i % p] = damp * 0.5 * (buf[i % p] + buf[(i + 1) % p])
    return out


def bell(freq, sec, tau=1.2):
    tt = t(sec)
    x = sum(a * np.sin(2 * np.pi * freq * m * tt) for m, a in [(1, 1), (2.76, 0.4), (5.4, 0.2), (8.9, 0.1)])
    return x * env(len(tt), 0.005, tau)


def thump(sec, f0, tau, bright=900):
    """A soft low knock: decaying sine with a pitch drop plus a little filtered noise."""
    n = int(sec * SR)
    tt = np.arange(n) / SR
    freq = f0 * (1 + 1.5 * np.exp(-tt / 0.012))
    body = np.sin(2 * np.pi * np.cumsum(freq) / SR) * env(n, 0.001, tau)
    click = lp_fast(rng.standard_normal(n), bright) * env(n, 0.0005, tau * 0.35)
    return body + 0.5 * click


def reverb(x, sec=2.0, mix=0.35):
    """Cheap hall: convolve with decaying noise."""
    n = int(sec * SR)
    ir = rng.standard_normal(n) * np.exp(-np.arange(n) / SR / (sec / 5))
    ir = lp_fast(ir, 4000)
    ir /= np.sqrt(np.sum(ir ** 2))
    wet = np.fft.irfft(np.fft.rfft(x, len(x) + n) * np.fft.rfft(ir, len(x) + n))[: len(x) + n]
    out = np.concatenate([x, np.zeros(n)])
    return out * (1 - mix) + wet * mix * 3


# ---------------------------------------------------------------- effects

def make_sfx():
    # Night ambience, 24 s loop: crickets, frogs, a soft breeze.
    sec = 24
    n = int(sec * SR)
    tt = t(sec)
    amb = lp_fast(noise(sec), 400) * 0.08
    for k, (f, rate, pan) in enumerate([(4300, 14, 0.3), (5100, 17, 0.7), (4700, 11, 0.5)]):
        chirp = np.sin(2 * np.pi * f * tt) * (np.sin(2 * np.pi * rate * tt) > 0.3)
        gate = (np.sin(2 * np.pi * tt / (1.3 + 0.4 * k) + k) > -0.2).astype(float)
        gate = lp_fast(gate, 20)
        amb = amb + chirp * gate * 0.05
    frogs = np.zeros(n)
    for _ in range(36):
        at = rng.uniform(0, sec - 0.5)
        f = rng.uniform(260, 420)
        d = 0.16
        m = int(d * SR)
        x = np.sign(np.sin(2 * np.pi * f * np.arange(m) / SR)) * env(m, 0.01, 0.05)
        add(frogs, lp_fast(x, 1400) * rng.uniform(0.2, 0.5), at)
        add(frogs, lp_fast(x, 1400) * rng.uniform(0.1, 0.3), at + 0.22)
    amb = amb + frogs * 0.35
    # Loop seamlessly: cross-fade the end into the start.
    xf = int(1.0 * SR)
    amb[:xf] = amb[:xf] * np.linspace(0, 1, xf) + amb[-xf:] * np.linspace(1, 0, xf)
    write("amb_night", amb[:-xf], 0.5)

    # Torch crackle, 8 s loop.
    sec = 8
    base = lp_fast(noise(sec), 700) * 0.25
    crack = np.zeros(int(sec * SR))
    for _ in range(110):
        s = rng.integers(0, len(crack) - 2000)
        crack[s:s + 400] += noise(400 / SR) * env(400, 0.0005, 0.002) * rng.uniform(0.3, 1)
    write("sfx_fire", fade(base + hp_fast(crack, 1500), 0.3, 0.3), 0.45)

    # Cold wind gust, 6 s.
    sec = 6
    tt = t(sec)
    shape = np.sin(np.pi * tt / sec) ** 1.5
    cutoff = 250 + 900 * shape
    nz = noise(sec)
    w = lowpass(nz, cutoff) - lowpass(nz, cutoff * 0.3)
    whistle = np.sin(2 * np.pi * (520 + 160 * shape) * tt) * 0.04 * shape
    l = (w * (0.4 + 0.6 * shape) + whistle)
    r = np.roll(l, int(0.03 * SR))
    write("sfx_wind", fade(np.stack([l, r], 1), 0.3, 0.8), 0.7)

    # Owl: two soft hoots.
    sec = 2.2
    x = np.zeros(int(sec * SR))
    for at, f, d in [(0.1, 395, 0.35), (0.7, 380, 0.25), (1.05, 370, 0.55)]:
        m = int(d * SR)
        tt = np.arange(m) / SR
        freq = f * (1 + 0.05 * np.sin(np.pi * tt / d)) * (1 + 0.01 * np.sin(2 * np.pi * 9 * tt))
        hoot = np.sin(2 * np.pi * np.cumsum(freq) / SR) * np.sin(np.pi * tt / d) ** 0.8
        hoot += lp_fast(rng.standard_normal(m), 900) * 0.06 * np.sin(np.pi * tt / d)
        add(x, hoot, at)
    write("sfx_owl", reverb(x, 1.6, 0.4), 0.55)

    # Riser: reversed swell that leads into the reveal, 3 s.
    sec = 3
    tt = t(sec)
    k = (tt / sec) ** 2.2
    tone = sum(np.sin(2 * np.pi * f * (1 + 0.6 * k) * tt) for f in [110, 116.5, 233, 246.9]) * 0.15
    air = lowpass(noise(sec), 300 + 5000 * k) * 0.8
    write("sfx_riser", (tone + air) * k, 0.75)

    # Stinger: a deep hit with a shrill, dissonant cluster on top.
    sec = 4.0
    n = int(sec * SR)
    tt = t(sec)
    boom = thump(sec, 42, 0.9, 300) * 2.0
    cluster = np.zeros(n)
    for f in [880, 932.3, 987.8, 1046.5, 1318.5, 1396.9]:
        vib = 1 + 0.008 * np.sin(2 * np.pi * rng.uniform(5, 7) * tt + rng.uniform(0, 6))
        saw = 2 * ((np.cumsum(f * vib) / SR) % 1) - 1
        cluster += lp_fast(saw, 4000) * 0.12
    cluster *= env(n, 0.01, 1.2)
    write("sfx_stinger", reverb(boom + cluster, 2.2, 0.35), 0.95)

    # Heartbeat, 4 s.
    sec = 4.2
    x = np.zeros(int(sec * SR))
    for b in range(5):
        at = 0.1 + b * 0.82
        add(x, thump(0.3, 55, 0.08, 200), at)
        add(x, thump(0.3, 50, 0.1, 200) * 0.7, at + 0.22)
    write("sfx_heartbeat", x, 0.8)

    # Children running away: quick steps on dirt, then up a bamboo ladder.
    sec = 3.4
    x = np.zeros(int(sec * SR))
    at = 0.05
    for i in range(22):
        add(x, lp_fast(noise(0.09), 700) * env(int(0.09 * SR), 0.002, 0.025) * rng.uniform(0.5, 1), at)
        at += rng.uniform(0.07, 0.11)
    for i in range(7):
        add(x, thump(0.25, rng.uniform(170, 220), 0.05, 2200) * 0.8, 2.0 + i * 0.17)
    write("sfx_run", x, 0.85)

    # Wooden door slam, then the shutter clacks shut.
    sec = 1.6
    x = thump(sec, 70, 0.25, 1800) * 1.6
    rattle = np.zeros(int(sec * SR))
    for i in range(6):
        add(rattle, thump(0.1, 300 + 40 * i, 0.015, 3000) * 0.25 * (0.8 ** i), 0.05 + i * 0.045)
    write("sfx_door", reverb(x + rattle, 0.8, 0.2), 0.9)
    write("sfx_shutter", reverb(thump(0.6, 140, 0.06, 3000), 0.6, 0.2), 0.7)

    # Ghost whoosh: airy rush with a falling moan, 3 s.
    sec = 3
    tt = t(sec)
    shape = np.sin(np.pi * tt / sec) ** 2
    air = lowpass(noise(sec), 400 + 2500 * shape) * shape
    moan = np.sin(2 * np.pi * np.cumsum(520 - 260 * tt / sec) / SR) * shape * 0.25
    moan *= 1 + 0.3 * np.sin(2 * np.pi * 5 * tt)
    write("sfx_ghost", reverb(air + moan, 1.8, 0.4), 0.7)

    # Gentle end chime.
    x = bell(392.0, 3.5, 1.6) + 0.7 * bell(587.33, 3.5, 1.4) + 0.5 * bell(783.99, 3.5, 1.2)
    write("sfx_chime", fade(x, 0, 0.8), 0.55)


# ---------------------------------------------------------------- music

def make_music():
    # Playful kecapi tune (pentatonic) for the children at play, 26 s.
    sec = 26
    n = int(sec * SR)
    mus = np.zeros((n, 2))
    scale = [293.66, 329.63, 392.0, 440.0, 493.88, 587.33, 659.25, 783.99]
    melody = [0, 2, 4, 5, 4, 2, 3, 1, 2, 4, 6, 5, 4, 3, 2, 0,
              4, 5, 7, 6, 5, 4, 2, 3, 4, 2, 1, 0, 2, 3, 4, 2]
    beat = 0.32
    tpos, i = 0.2, 0
    while tpos < sec - 2.5:
        f = scale[melody[i % len(melody)]]
        p = pluck(f, 1.6, 0.994) * (0.38 if i % 4 == 0 else 0.28)
        pan = 0.5 + 0.25 * np.sin(i * 0.7)
        s = int(tpos * SR)
        end = min(n, s + len(p))
        mus[s:end, 0] += p[: end - s] * (1 - pan)
        mus[s:end, 1] += p[: end - s] * pan
        if i % 4 == 0:  # low drone string on the downbeat
            b = pluck(scale[0] / 2, 2.4, 0.997) * 0.3
            end = min(n, s + len(b))
            mus[s:end] += b[: end - s, None]
        i += 1
        tpos += beat * (2 if i % 8 == 7 else 1)
    write("music_kecapi", fade(mus, 0.5, 3.0), 0.75)

    # Dark drone for the haunting, 40 s: low cluster, slow detuned bells, breathing pad.
    sec = 40
    n = int(sec * SR)
    tt = t(sec)
    drone = np.zeros(n)
    for f, a in [(55, 1), (58.27, 0.7), (82.4, 0.5), (110, 0.35), (116.5, 0.3)]:
        drone += a * np.sin(2 * np.pi * f * tt + 0.3 * np.sin(2 * np.pi * 0.07 * tt))
    drone *= 0.22 * (0.75 + 0.25 * np.sin(2 * np.pi * tt / 6.5))
    pad = lp_fast(noise(sec), 600) * (0.5 + 0.5 * np.sin(2 * np.pi * tt / 4.3) ** 2) * 0.25
    bells = np.zeros(n)
    for k, at in enumerate(np.arange(1.0, sec - 4, 3.1)):
        f = [622.25, 659.25, 698.46, 587.33][k % 4]
        add(bells, bell(f, 4, 1.8) * 0.18, at)
    l = drone + pad + bells
    r = drone + np.roll(pad, int(0.4 * SR)) + np.roll(bells, int(0.02 * SR))
    write("music_dark", fade(np.stack([l, r], 1), 3.0, 4.0), 0.8)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    data = json.load(open(DATA)) if os.path.exists(DATA) else {"durations": {}, "envelopes": {}}
    if "--sfx-only" not in sys.argv:
        data["envelopes"] = make_voices()
    if "--voices-only" not in sys.argv:
        make_sfx()
        make_music()
    data["durations"] = {f[:-4]: round(duration(os.path.join(OUT, f)), 3)
                         for f in sorted(os.listdir(OUT)) if f.endswith(".mp3")}
    with open(DATA, "w") as fh:
        json.dump(data, fh, separators=(",", ":"))
    print(json.dumps(data["durations"], indent=2))
