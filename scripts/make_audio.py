"""Generate narration, dialogue, sound effects and music for the NemesisAjax video.

Voices: Microsoft Edge TTS (id-ID-GadisNeural, id-ID-ArdiNeural), needs network access
to speech.platform.bing.com. Sound effects and music are synthesised here with numpy,
so they need nothing but numpy and ffmpeg.

Usage:  python3 scripts/make_audio.py          (writes public/audio/* and public/audio/durations.json)
        python3 scripts/make_audio.py --sfx-only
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

# id, voice, rate, pitch, text, extra ffmpeg filter
LINES = [
    ("n01_judul", "id-ID-GadisNeural", "-5%", "+0Hz", "Nemesis, dan kesombongan Ajax.", None),
    ("n02_nemesis", "id-ID-GadisNeural", "-5%", "+0Hz",
     "Nemesis adalah dewi pembalasan. Ia menghukum hubris: kesombongan manusia yang menantang para dewa.", None),
    ("n03_ajax", "id-ID-GadisNeural", "-5%", "+0Hz",
     "Ajax dari Lokris adalah pejuang hebat di Perang Troya. Tapi ia punya satu kelemahan: hatinya penuh kesombongan.", None),
    ("n04a_kuil", "id-ID-GadisNeural", "-5%", "+0Hz", "Saat Troya jatuh, Ajax menodai kuil Athena.", None),
    ("d04_teman", "id-ID-ArdiNeural", "+5%", "+12Hz", "Ajax, hormati kuil Athena!", None),
    ("d04_ajax", "id-ID-ArdiNeural", "+0%", "-10Hz", "Aku tak takut pada dewa!", None),
    ("n04b_kuil", "id-ID-GadisNeural", "-5%", "+0Hz", "Ia diperingatkan, tapi tak peduli.", None),
    ("n05_badai", "id-ID-GadisNeural", "-5%", "+0Hz",
     "Athena murka. Dalam perjalanan pulang, badai dahsyat menghancurkan kapal-kapalnya.", None),
    ("n06_batu", "id-ID-GadisNeural", "-5%", "+0Hz",
     "Poseidon menyelamatkannya ke sebuah batu karang. Tapi Ajax justru membual.", None),
    ("d06_ajax", "id-ID-ArdiNeural", "+0%", "-10Hz", "Aku selamat, walau para dewa menentangku!", None),
    ("d07_poseidon", "id-ID-ArdiNeural", "-15%", "-28Hz", "Kau menantang para dewa?",
     "aecho=0.8:0.7:90|180:0.35|0.2,volume=1.4"),
    ("d07_ajax", "id-ID-ArdiNeural", "+10%", "-5Hz", "Tidaaak!", None),
    ("n07_trisula", "id-ID-GadisNeural", "-5%", "+0Hz",
     "Poseidon membelah batu itu dengan trisulanya, dan Ajax tenggelam ditelan laut.", None),
    ("d08_nemesis", "id-ID-GadisNeural", "-12%", "-6Hz", "Kesombongan selalu menemukan balasannya.",
     "aecho=0.8:0.6:120|240:0.3|0.15"),
]


async def tts(voice, rate, pitch, text, path):
    import edge_tts

    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    c = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, proxy=proxy)
    await c.save(path)


def duration(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


def make_voices():
    for lid, voice, rate, pitch, text, filt in LINES:
        raw = os.path.join(OUT, f"{lid}.raw.mp3")
        out = os.path.join(OUT, f"{lid}.mp3")
        asyncio.run(tts(voice, rate, pitch, text, raw))
        af = "silenceremove=start_periods=1:start_threshold=-50dB,areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse"
        if filt:
            af += "," + filt + ",apad=pad_dur=0.6"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af", af, "-ar", str(SR), "-b:a", "160k", out],
                       check=True)
        os.remove(raw)
        print(f"{lid}: {duration(out):.2f}s")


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


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    if "--sfx-only" not in sys.argv:
        make_voices()
    make_sfx()
    make_music()
    durs = {f[:-4]: round(duration(os.path.join(OUT, f)), 3) for f in sorted(os.listdir(OUT)) if f.endswith(".mp3")}
    with open(os.path.join(OUT, "durations.json"), "w") as fh:
        json.dump(durs, fh, indent=2)
    print(json.dumps(durs, indent=2))
