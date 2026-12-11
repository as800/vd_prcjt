"""Generate narration, dialogue, sound effects and music for the NemesisAjax video.

Voices: Microsoft Edge TTS (id-ID-GadisNeural, id-ID-ArdiNeural), needs network access
to speech.platform.bing.com. Sound effects and music are synthesised here with numpy,
so they need nothing but numpy and ffmpeg.

Usage:  python3 scripts/make_audio.py   (writes public/audio/*.mp3 and src/Nemesis/audio-data.json:
                                         durations, plus per-frame mouth envelopes for lip sync)
        python3 scripts/make_audio.py --voices-only | --sfx-only
"""
import asyncio
import json
import os
import subprocess
import sys
import wave

import numpy as np

OUT = os.path.join(os.path.dirname(__file__), "..", "public", "audio")
SR = 44100
rng = np.random.default_rng(7)

GADIS = "id-ID-GadisNeural"
ARDI = "id-ID-ArdiNeural"

# Each character: TTS voice, rate, pitch, and an ffmpeg chain that gives it its own sound.
CHARACTERS = {
    # Storyteller: warm, close, gently compressed, a hint of room.
    "narator": (GADIS, "-8%", "+0Hz",
                "highpass=f=70,equalizer=f=200:t=q:w=1:g=2,equalizer=f=3200:t=q:w=1.5:g=2,"
                "acompressor=threshold=-22dB:ratio=3:attack=5:release=150:makeup=2,"
                "aecho=0.9:0.3:28|47:0.10|0.06"),
    # Ajax: proud and punchy, chesty low end, hard compression.
    "ajax": (ARDI, "+3%", "-12Hz",
             "highpass=f=80,equalizer=f=220:t=q:w=1:g=4,equalizer=f=2500:t=q:w=1:g=3,"
             "acompressor=threshold=-20dB:ratio=5:attack=2:release=90:makeup=3,"
             "aecho=0.9:0.35:35:0.12"),
    # A comrade calling from across the temple: thinner, more distant.
    "teman": (ARDI, "+8%", "+18Hz",
              "highpass=f=260,lowpass=f=5200,equalizer=f=1500:t=q:w=1:g=3,"
              "aecho=0.85:0.55:70|130:0.30|0.20"),
    # Poseidon: pitched down further, huge low end, cavernous echo.
    "poseidon": (ARDI, "-18%", "-20Hz",
                 "asetrate=44100*0.84,aresample=44100,atempo=1.1905,"
                 "equalizer=f=110:t=q:w=1:g=7,equalizer=f=3000:t=q:w=1:g=-3,"
                 "acompressor=threshold=-20dB:ratio=4:attack=10:release=200:makeup=3,"
                 "aecho=0.85:0.6:140|290|460:0.40|0.28|0.18"),
    # Nemesis: calm, otherworldly, doubled voice and a long hall.
    "nemesis": (GADIS, "-14%", "-8Hz",
                "chorus=0.6:0.9:45|60:0.35|0.30:0.25|0.35:1.8|2.2,"
                "equalizer=f=7000:t=h:w=3000:g=3,"
                "aecho=0.85:0.6:160|330:0.35|0.22"),
}

# id, character, [(text, pause after in s, optional rate override), ...]
LINES = [
    ("n01_judul", "narator", [("Nemesis...", 0.45, "-15%"), ("dan kesombongan Ajax.", 0, "-12%")]),
    ("n02_nemesis", "narator", [("Nemesis adalah dewi pembalasan.", 0.5, None),
                                ("Ia menghukum hubris:", 0.35, "-12%"),
                                ("kesombongan manusia yang menantang para dewa.", 0, None)]),
    ("n03_ajax", "narator", [("Ajax dari Lokris adalah pejuang hebat di Perang Troya.", 0.55, None),
                             ("Tapi ia punya satu kelemahan:", 0.4, None),
                             ("hatinya penuh kesombongan.", 0, "-14%")]),
    ("n04a_kuil", "narator", [("Saat Troya jatuh,", 0.3, None), ("Ajax menodai kuil Athena.", 0, None)]),
    ("d04_teman", "teman", [("Ajax, hormati kuil Athena!", 0, None)]),
    ("d04_ajax", "ajax", [("Aku tak takut pada dewa!", 0, None)]),
    ("n04b_kuil", "narator", [("Ia diperingatkan,", 0.35, None), ("tapi tak peduli.", 0, "-12%")]),
    ("n05_badai", "narator", [("Athena murka.", 0.55, "-14%"), ("Dalam perjalanan pulang,", 0.25, None),
                              ("badai dahsyat menghancurkan kapal-kapalnya.", 0, None)]),
    ("n06_batu", "narator", [("Poseidon menyelamatkannya ke sebuah batu karang.", 0.55, None),
                             ("Tapi Ajax", 0.3, "-10%"), ("justru membual.", 0, "-12%")]),
    ("d06_ajax", "ajax", [("Aku selamat!", 0.3, "+5%"), ("Walau para dewa menentangku!", 0, "+3%")]),
    ("d07_poseidon", "poseidon", [("Kau...", 0.35, "-25%"), ("menantang para dewa?", 0, None)]),
    ("d07_ajax", "ajax", [("Tidaaaaak!", 0, "-15%")]),
    ("n07_trisula", "narator", [("Poseidon membelah batu itu dengan trisulanya,", 0.4, None),
                                ("dan Ajax", 0.3, "-12%"), ("tenggelam ditelan laut.", 0, "-16%")]),
    ("d08_nemesis", "nemesis", [("Kesombongan...", 0.45, None), ("selalu menemukan balasannya.", 0, None)]),
]

TARGET_RMS_DB = -19.0  # speech level for every line, before the mix


async def tts(voice, rate, pitch, text, path):
    import edge_tts

    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    c = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, proxy=proxy)
    await c.save(path)


def duration(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


def decode(path, af=None):
    """Decode any audio file to mono float32 at SR, optionally through an ffmpeg filter chain."""
    cmd = ["ffmpeg", "-v", "error", "-i", path]
    if af:
        cmd += ["-af", af]
    cmd += ["-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, dtype=np.float32).astype(
        np.float64)


def trim_silence(x, thresh_db=-45):
    a = np.abs(x)
    idx = np.where(a > 10 ** (thresh_db / 20))[0]
    if len(idx) == 0:
        return x
    pad = int(0.02 * SR)
    return x[max(0, idx[0] - pad): idx[-1] + pad]


def normalise(x):
    """Bring the voiced part to TARGET_RMS_DB, then soft-limit peaks."""
    frame = int(0.03 * SR)
    n = len(x) // frame
    rms = np.sqrt(np.mean(x[: n * frame].reshape(n, frame) ** 2, axis=1) + 1e-12)
    voiced = rms[rms > np.max(rms) * 0.1]
    level = np.sqrt(np.mean(voiced ** 2)) if len(voiced) else 1e-3
    x = x * (10 ** (TARGET_RMS_DB / 20) / level)
    return np.tanh(x * 1.1) / np.tanh(1.1) * 0.95 if np.max(np.abs(x)) > 0.9 else x


def falling_scream(x):
    """Pitch and speed slide down as Ajax falls, and he fades away."""
    n = len(x)
    speed = np.linspace(1.0, 0.62, n)
    pos = np.cumsum(speed)
    pos = pos[pos < n - 1]
    y = np.interp(pos, np.arange(n), x)
    y *= np.linspace(1.0, 0.25, len(y)) ** 1.5
    return y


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


def make_voices():
    env_data = {}
    tmp = os.path.join(OUT, "_tmp.mp3")
    for lid, who, segments in LINES:
        voice, rate, pitch, chain = CHARACTERS[who]
        parts = []
        for text, pause, seg_rate in segments:
            asyncio.run(tts(voice, seg_rate or rate, pitch, text, tmp))
            parts.append(trim_silence(decode(tmp)))
            if pause:
                parts.append(np.zeros(int(pause * SR)))
        os.remove(tmp)
        dry = np.concatenate(parts)
        if lid == "d07_ajax":
            dry = falling_scream(dry)
        # Character colour, with a tail so echoes ring out.
        dry = np.concatenate([dry, np.zeros(int(0.7 * SR))])
        wav = os.path.join(OUT, "_dry.wav")
        with wave.open(wav, "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes((np.clip(dry, -1, 1) * 32767).astype("<i2").tobytes())
        wet = trim_tail(normalise(decode(wav, chain)))
        os.remove(wav)
        env_data[lid] = envelope(wet)
        write_mono(lid, wet)
        print(f"{lid}: {len(wet) / SR:.2f}s")
    return env_data


def trim_tail(x, thresh_db=-55):
    idx = np.where(np.abs(x) > 10 ** (thresh_db / 20))[0]
    return x[: idx[-1] + int(0.05 * SR)] if len(idx) else x


def write_mono(name, x):
    wav = os.path.join(OUT, f"{name}.wav")
    with wave.open(wav, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-ac", "2", "-b:a", "192k",
                    os.path.join(OUT, f"{name}.mp3")], check=True)
    os.remove(wav)


# ---------- synthesis helpers ----------

def write(name, x, gain=0.9):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = np.stack([x, x], axis=1)
    peak = np.max(np.abs(x)) or 1.0
    x = x / peak * gain
    path_wav = os.path.join(OUT, f"{name}.wav")
    with wave.open(path_wav, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", path_wav, "-b:a", "192k", os.path.join(OUT, f"{name}.mp3")],
                   check=True)
    os.remove(path_wav)


def t(sec):
    return np.arange(int(sec * SR)) / SR


def noise(sec):
    return rng.standard_normal(int(sec * SR))


def lowpass(x, cutoff):
    """One-pole low-pass; cutoff may be an array (per-sample)."""
    a = np.exp(-2 * np.pi * np.broadcast_to(np.asarray(cutoff, dtype=float), x.shape) / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i in range(len(x)):
        acc = (1 - a[i]) * x[i] + a[i] * acc
        y[i] = acc
    return y


def lp_fast(x, cutoff, passes=2):
    """Fixed-cutoff low-pass via FFT (fast)."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** (2 * passes))
    return np.fft.irfft(X, len(x))


def hp_fast(x, cutoff):
    return x - lp_fast(x, cutoff)


def env(n, attack, decay_tau):
    tt = np.arange(n) / SR
    e = np.exp(-np.maximum(tt - attack, 0) / decay_tau)
    a = np.clip(tt / max(attack, 1e-4), 0, 1)
    return e * a


def fade(x, fin=0.05, fout=0.3):
    n = len(x)
    e = np.ones(n)
    i = int(fin * SR)
    o = int(fout * SR)
    if i:
        e[:i] = np.linspace(0, 1, i)
    if o:
        e[-o:] = np.linspace(1, 0, o)
    return x * (e if x.ndim == 1 else e[:, None])


def pluck(freq, sec, damp=0.996):
    """Karplus-Strong plucked string (lyre)."""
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


def make_sfx():
    # Title / Nemesis shimmer: rising bell arpeggio
    notes = [523.25, 659.25, 783.99, 1046.5, 1318.5]
    x = np.zeros(int(3.0 * SR))
    for k, f in enumerate(notes):
        s = int(k * 0.14 * SR)
        b = bell(f, 2.2, 0.9)
        x[s:s + len(b)] += b[: len(x) - s] * (0.8 - k * 0.08)
    write("sfx_shimmer", fade(x, 0.0, 0.6), 0.7)

    # Fire crackle (8 s)
    sec = 8
    base = lp_fast(noise(sec), 900) * 0.25
    crack = np.zeros(int(sec * SR))
    for _ in range(140):
        s = rng.integers(0, len(crack) - 2000)
        crack[s:s + 400] += noise(400 / SR) * env(400, 0.0005, 0.002) * rng.uniform(0.3, 1)
    write("sfx_fire", fade(base + hp_fast(crack, 1500), 0.4, 0.8), 0.5)

    # Rain (10 s)
    sec = 10
    rain = hp_fast(lp_fast(noise(sec), 6000), 900)
    write("sfx_rain", fade(rain, 1.0, 1.0), 0.45)

    # Sea waves (10 s) - slow swells of low-passed noise, stereo drift
    sec = 10
    tt = t(sec)
    l = lp_fast(noise(sec), 700) * (0.55 + 0.45 * np.sin(2 * np.pi * tt / 3.2) ** 2)
    r = lp_fast(noise(sec), 700) * (0.55 + 0.45 * np.sin(2 * np.pi * tt / 3.2 + 1.2) ** 2)
    write("sfx_waves", fade(np.stack([l, r], 1), 1.0, 1.0), 0.6)

    # Storm wind (10 s) - band-passed noise with moving centre
    sec = 10
    tt = t(sec)
    n = noise(sec)
    cutoff = 300 + 250 * np.sin(2 * np.pi * tt / 4.0) ** 2
    wind = lowpass(n, cutoff) - lowpass(n, cutoff * 0.35)
    write("sfx_wind", fade(wind * (0.6 + 0.4 * np.sin(2 * np.pi * tt / 5.5) ** 2), 1.0, 1.0), 0.55)

    # Thunder: sharp crack then long rumble
    sec = 4.5
    n = int(sec * SR)
    crackle = hp_fast(noise(sec), 2000) * env(n, 0.002, 0.08)
    rumble = lp_fast(noise(sec), 120) * env(n, 0.05, 1.3) * 6
    rumble *= 1 + 0.5 * np.sin(2 * np.pi * 1.7 * t(sec))
    write("sfx_thunder", fade(crackle * 0.6 + rumble, 0.0, 0.8), 0.95)

    # Ship breaking: wooden cracks + crash
    sec = 2.5
    x = np.zeros(int(sec * SR))
    for k in range(9):
        s = int((0.05 + k * 0.09 + rng.uniform(0, 0.05)) * SR)
        b = lp_fast(noise(0.12), 2500) * env(int(0.12 * SR), 0.001, 0.025)
        x[s:s + len(b)] += b * rng.uniform(0.5, 1)
    boom = lp_fast(noise(sec), 250) * env(len(x), 0.01, 0.5) * 3
    write("sfx_ship_break", fade(x + boom, 0, 0.5), 0.8)

    # Whoosh (trident descending): noise with rising low-pass, 1.4 s
    sec = 1.4
    tt = t(sec)
    cutoff = 200 + 3500 * (tt / sec) ** 2
    w = lowpass(noise(sec), cutoff) * (tt / sec) ** 1.5
    write("sfx_whoosh", fade(w, 0.05, 0.05), 0.8)

    # Rock split: huge impact, crack, crumbling stones
    sec = 3.0
    n = int(sec * SR)
    impact = lp_fast(noise(sec), 160) * env(n, 0.002, 0.45) * 5
    crack = hp_fast(noise(sec), 1200) * env(n, 0.001, 0.12)
    crumble = np.zeros(n)
    for _ in range(60):
        s = rng.integers(int(0.2 * SR), n - 3000)
        crumble[s:s + 1500] += lp_fast(noise(1500 / SR), 1800) * env(1500, 0.001, 0.01) * rng.uniform(0.2, 0.7)
    write("sfx_rock_split", fade(impact + crack + crumble, 0, 0.6), 0.95)

    # Splash
    sec = 1.8
    n = int(sec * SR)
    sp = hp_fast(lp_fast(noise(sec), 5000), 400) * env(n, 0.01, 0.35)
    sp += lp_fast(noise(sec), 300) * env(n, 0.005, 0.15) * 3
    write("sfx_splash", fade(sp, 0, 0.4), 0.85)

    # Final chime
    x = bell(392.0, 3.5, 1.6) + 0.7 * bell(587.33, 3.5, 1.4) + 0.5 * bell(783.99, 3.5, 1.2)
    write("sfx_chime", fade(x, 0, 0.8), 0.6)


def make_music():
    """60 s of ambient lyre music in D Dorian over a soft drone."""
    sec = 78
    n = int(sec * SR)
    mus = np.zeros((n, 2))
    tt = t(sec)
    drone = (np.sin(2 * np.pi * 73.42 * tt) + 0.5 * np.sin(2 * np.pi * 110.0 * tt)
             + 0.25 * np.sin(2 * np.pi * 146.83 * tt))
    drone *= 0.18 * (0.8 + 0.2 * np.sin(2 * np.pi * tt / 7))
    mus += np.stack([drone, drone], 1)
    scale = [293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33]
    pattern = [0, 2, 4, 7, 4, 2, 1, 3, 5, 3, 0, 4, 6, 4, 2, 0]
    beat = 0.6
    i = 0
    tpos = 0.5
    while tpos < sec - 3:
        f = scale[pattern[i % len(pattern)]]
        p = pluck(f, 2.5, 0.995) * 0.35
        s = int(tpos * SR)
        pan = 0.5 + 0.3 * np.sin(i * 0.9)
        end = min(n, s + len(p))
        mus[s:end, 0] += p[: end - s] * (1 - pan)
        mus[s:end, 1] += p[: end - s] * pan
        i += 1
        tpos += beat * (2 if i % 8 == 0 else 1)
    write("music_lyre", fade(mus, 2.0, 3.0), 0.8)


DATA = os.path.join(os.path.dirname(__file__), "..", "src", "Nemesis", "audio-data.json")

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
