"""Generate narration (with word timings), sound effects and music for the BukuCerita video.

Narration: Microsoft Edge TTS (id-ID-GadisNeural) via edge-tts, which needs network access to
speech.platform.bing.com. Word boundaries from the TTS stream are aligned to the words printed
on each page, so the page text can highlight each word as it is read.
Sound effects and music are synthesised here with numpy, so they need nothing but numpy and ffmpeg.

Usage:  python3 scripts/make_buku_audio.py              (voices, sfx, music)
        python3 scripts/make_buku_audio.py --sfx-only   (sfx and music only)

        python3 scripts/make_buku_audio.py --env-only   (mouth envelopes from existing narration)

Writes public/buku/audio/*.mp3, src/BukuCerita/timings.json and src/BukuCerita/envelopes.json
(per-frame loudness of each narration, used to move the characters' mouths when they speak).
"""
import asyncio
import json
import os
import re
import subprocess
import sys
import wave

import numpy as np

ROOT = os.path.join(os.path.dirname(__file__), "..")
OUT = os.path.join(ROOT, "public", "buku", "audio")
TIMINGS = os.path.join(ROOT, "src", "BukuCerita", "timings.json")
ENVELOPES = os.path.join(ROOT, "src", "BukuCerita", "envelopes.json")
FPS = 30
SR = 44100
VOICE = "id-ID-GadisNeural"
RATE = "-8%"
rng = np.random.default_rng(11)

# The page text. It is printed in the book and read aloud word for word, so keep it in sync with
# src/BukuCerita/story.ts (the build checks that the word counts match).
PAGES = {
    "cover": "Kuku dan Layang-Layang Daun.",
    "s1": "Di tepi Danau Teduh, tinggallah seekor kura-kura kecil bernama Kuku. "
          "Setiap sore, Kuku memandangi layang-layang yang menari di atas Bukit Angin.",
    "s2": "Teman-temannya, Lala si Kelinci dan Pipit si Burung, selalu tiba di bukit lebih dulu. "
          "\u201cAyo, Kuku!\u201d seru mereka. Tapi langkah Kuku sangat pelan.",
    "s3": "Malam itu, Kuku punya ide. \u201cAku memang lambat, tapi aku bisa sabar,\u201d bisiknya. "
          "Ia merangkai daun pisang, bambu, dan benang. Jahitan demi jahitan, pelan tapi rapi.",
    "s4": "Pagi-pagi sekali, Kuku berangkat membawa layang-layang barunya. "
          "Pelan... pelan... tapi ia tidak pernah berhenti. Akhirnya, Kuku sampai juga di puncak bukit.",
    "s5": "Tiba-tiba, angin bertiup sangat kencang! "
          "Layang-layang kertas Lala dan Pipit berputar-putar, lalu robek dan jatuh.",
    "s6": "Tapi layang-layang daun milik Kuku tetap kuat. Ia terbang tinggi, tenang, dan gagah di langit biru. "
          "\u201cHebat, Kuku!\u201d sorak teman-temannya.",
    "s7": "Sore itu, Kuku mengajari teman-temannya membuat layang-layang daun. "
          "Kini langit penuh layang-layang hijau yang menari bersama.",
    "end": "Pelan tidak apa-apa, asal tidak pernah berhenti. Tamat.",
}


def norm(s):
    return re.sub(r"[^0-9a-z]", "", s.lower())


async def tts(text, path, voice=VOICE, rate=RATE, pitch="+0Hz"):
    import edge_tts

    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    c = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, proxy=proxy, boundary="WordBoundary")
    words = []
    with open(path, "wb") as fh:
        async for chunk in c.stream():
            if chunk["type"] == "audio":
                fh.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                start = chunk["offset"] / 1e7
                words.append((chunk["text"], start, start + chunk["duration"] / 1e7))
    return words


def align(text, words):
    """Give every whitespace-separated token of the page text a [start, end] from the TTS words."""
    tokens = text.split()
    out = []
    j = 0
    last_end = 0.0
    for tok in tokens:
        target = norm(tok)
        if not target or j >= len(words):
            out.append([round(last_end, 3), round(last_end, 3)])
            continue
        start = words[j][1]
        acc = ""
        end = words[j][2]
        while j < len(words) and len(acc) < len(target):
            acc += norm(words[j][0])
            end = words[j][2]
            j += 1
        if acc != target:
            print(f"  ! alignment drift at '{tok}' (tts: '{acc}')")
        out.append([round(start, 3), round(end, 3)])
        last_end = end
    return out


def duration(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


def make_voices():
    timings = {}
    for pid, text in PAGES.items():
        raw = os.path.join(OUT, f"narasi_{pid}.raw.mp3")
        out = os.path.join(OUT, f"narasi_{pid}.mp3")
        words = asyncio.run(tts(text, raw))
        # Trim only the trailing silence, so the word offsets stay valid.
        af = "areverse,silenceremove=start_periods=1:start_threshold=-50dB,areverse"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", raw, "-af", af, "-ar", str(SR), "-b:a", "160k", out],
                       check=True)
        os.remove(raw)
        timings[pid] = {"duration": round(duration(out), 3), "words": align(text, words)}
        print(f"{pid}: {timings[pid]['duration']:.2f}s, {len(words)} tts words, {len(text.split())} tokens")
    with open(TIMINGS, "w") as fh:
        json.dump(timings, fh, indent=1)


def make_envelopes(pages=None, out=None, dest=None):
    """Per-video-frame mouth openness (0..1) from each narration's loudness."""
    env = {}
    sr = 16000
    for pid in pages or PAGES:
        path = os.path.join(out or OUT, f"narasi_{pid}.mp3")
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "s16le", "-"],
                             capture_output=True, check=True).stdout
        x = np.frombuffer(raw, dtype="<i2").astype(np.float64) / 32768.0
        hop = sr / FPS
        n = int(len(x) / hop) + 1
        vals = []
        level = 0.0
        for i in range(n):
            seg = x[int(i * hop):int((i + 1) * hop)]
            rms = np.sqrt(np.mean(seg ** 2)) if len(seg) else 0.0
            db = 20 * np.log10(rms + 1e-9)
            target = float(np.clip((db + 30) / 12, 0, 1))
            # quick to open, a little slower to close, like a real mouth
            level = target if target > level else level * 0.4 + target * 0.6
            vals.append(round(level, 2))
        env[pid] = vals
    with open(dest or ENVELOPES, "w") as fh:
        json.dump(env, fh, separators=(",", ":"))
    print("envelopes:", {k: len(v) for k, v in env.items()})


# ---------- synthesis helpers ----------

def write(name, x, gain=0.9, out=None):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = np.stack([x, x], axis=1)
    peak = np.max(np.abs(x)) or 1.0
    x = x / peak * gain
    out = out or OUT
    path_wav = os.path.join(out, f"{name}.wav")
    with wave.open(path_wav, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", path_wav, "-b:a", "192k", os.path.join(out, f"{name}.mp3")],
                   check=True)
    os.remove(path_wav)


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


def bell(freq, sec, tau=1.2):
    tt = t(sec)
    x = sum(a * np.sin(2 * np.pi * freq * m * tt) for m, a in [(1, 1), (2.76, 0.4), (5.4, 0.2), (8.9, 0.1)])
    return x * env(len(tt), 0.005, tau)


def kalimba(freq, sec=2.2):
    """Soft music-box / kalimba note."""
    tt = t(sec)
    n = len(tt)
    x = np.sin(2 * np.pi * freq * tt) * env(n, 0.003, 0.9)
    x += 0.25 * np.sin(2 * np.pi * freq * 2 * tt) * env(n, 0.002, 0.35)
    x += 0.08 * np.sin(2 * np.pi * freq * 5.95 * tt) * env(n, 0.001, 0.08)
    return x


def page_flip(sec, heavy=False):
    """Paper swish: band-passed noise that swells and falls, with a little crinkle."""
    tt = t(sec)
    n = len(tt)
    p = tt / sec
    shape = np.sin(np.pi * np.clip(p * 1.15, 0, 1)) ** 2
    cutoff = 900 + 3800 * np.sin(np.pi * p) ** 1.5
    nz = noise(sec)
    swish = lowpass(nz, cutoff) - lowpass(nz, cutoff * 0.25)
    swish *= shape
    crinkle = np.zeros(n)
    for _ in range(14):
        s = rng.integers(0, int(n * 0.7))
        ln = int(rng.uniform(0.004, 0.012) * SR)
        seg = hp_fast(rng.standard_normal(ln), 2500) * env(ln, 0.0005, 0.003) * rng.uniform(.2, .6)
        crinkle[s:s + ln] += seg[: n - s]
    x = swish * 2.2 + crinkle * shape
    if heavy:
        s = int(0.78 * n)
        thump = lp_fast(rng.standard_normal(n - s), 180) * env(n - s, 0.003, 0.09) * 6
        x[s:] += thump
    return fade(x, 0.01, 0.08)


def make_sfx():
    write("sfx_flip", page_flip(0.75), 0.6)
    write("sfx_buka", page_flip(1.1, heavy=True), 0.7)

    # Twinkle: rising bell arpeggio (title, kite rising, ending)
    notes = [783.99, 987.77, 1174.66, 1567.98, 1975.53]
    x = np.zeros(int(2.8 * SR))
    for k, f in enumerate(notes):
        s = int(k * 0.11 * SR)
        b = bell(f, 2.0, 0.7)
        x[s:s + len(b)] += b[: len(x) - s] * (0.8 - k * 0.1)
    write("sfx_kilau", fade(x, 0.0, 0.6), 0.5)

    # Birdsong (12 s): little trills of FM chirps
    sec = 12
    n = int(sec * SR)
    birds = np.zeros((n, 2))
    tpos = 0.3
    while tpos < sec - 1:
        pan = rng.uniform(0.2, 0.8)
        base = rng.uniform(2600, 4200)
        for k in range(int(rng.integers(2, 6))):
            ln = rng.uniform(0.05, 0.11)
            tt = t(ln)
            sweep = base * (1 + 0.35 * np.sin(np.pi * tt / ln)) + 600 * np.sin(2 * np.pi * 38 * tt)
            ph = 2 * np.pi * np.cumsum(sweep) / SR
            c = np.sin(ph) * np.sin(np.pi * tt / ln) ** 2
            s = int((tpos + k * (ln + 0.03)) * SR)
            e = min(n, s + len(c))
            birds[s:e, 0] += c[: e - s] * (1 - pan)
            birds[s:e, 1] += c[: e - s] * pan
        tpos += rng.uniform(0.6, 1.8)
    write("sfx_burung", fade(birds, 0.8, 1.0), 0.28)

    # Crickets (12 s): pulsed ~4.6 kHz tone in groups of three
    sec = 12
    tt = t(sec)
    carrier = np.sin(2 * np.pi * 4600 * tt)
    pulses = np.zeros_like(tt)
    for g in np.arange(0.2, sec - 0.5, 0.62):
        for k in range(3):
            s = int((g + k * 0.045) * SR)
            ln = int(0.03 * SR)
            pulses[s:s + ln] += np.sin(np.linspace(0, np.pi, ln)) ** 2
    cr = carrier * pulses
    cr2 = np.roll(np.sin(2 * np.pi * 4300 * tt) * pulses, int(0.27 * SR)) * 0.6
    write("sfx_jangkrik", fade(np.stack([cr, cr2], 1), 1.0, 1.0), 0.18)

    # Strong wind gust (7 s)
    sec = 7
    tt = t(sec)
    nz = noise(sec)
    cutoff = 350 + 700 * np.sin(np.pi * tt / sec) ** 2 + 200 * np.sin(2 * np.pi * tt / 1.3) ** 2
    wind = lowpass(nz, cutoff) - lowpass(nz, cutoff * 0.3)
    wind *= 0.25 + 0.75 * np.sin(np.pi * tt / sec) ** 1.5
    write("sfx_angin", fade(wind, 0.4, 1.0), 0.75)

    # Paper rip (0.6 s)
    sec = 0.6
    n = int(sec * SR)
    rip = np.zeros(n)
    for k in range(70):
        s = int((k / 70) * 0.45 * SR + rng.uniform(0, 0.004) * SR)
        ln = int(0.006 * SR)
        rip[s:s + ln] += hp_fast(rng.standard_normal(ln), 1800) * env(ln, 0.0005, 0.002) * rng.uniform(0.4, 1)
    rip += hp_fast(lp_fast(noise(sec), 5000), 1200) * env(n, 0.02, 0.18) * 0.6
    write("sfx_robek", fade(rip, 0, 0.1), 0.55)

    # Soft pop for the page text highlight start / cheering sparkle
    x = bell(1046.5, 1.6, 0.6) + 0.6 * bell(1318.5, 1.6, 0.5)
    write("sfx_ting", fade(x, 0, 0.4), 0.4)


def make_music(sec=170):
    """Gentle kalimba lullaby in C major over a warm pad."""
    n = int(sec * SR)
    mus = np.zeros((n, 2))
    beat = 0.6
    bar = beat * 4
    # chord roots and tones (Hz), I - V - vi - IV, then I - IV - V - I
    C, G, Am, F = ([261.63, 329.63, 392.0], [246.94, 293.66, 392.0], [220.0, 261.63, 329.63], [174.61, 220.0, 261.63])
    prog = [C, G, Am, F, C, F, G, C]
    melody = [  # scale degrees over each bar (in octave 5), None = rest
        [659.25, 783.99, 880.0, 783.99], [587.33, 783.99, 587.33, None],
        [523.25, 659.25, 880.0, 659.25], [698.46, 659.25, 587.33, None],
        [659.25, 783.99, 1046.5, 987.77], [880.0, 698.46, 880.0, None],
        [783.99, 880.0, 987.77, 783.99], [1046.5, None, 783.99, None],
    ]
    tt_all = t(sec)
    i = 0
    tpos = 1.0
    while tpos < sec - bar:
        chord = prog[i % len(prog)]
        s = int(tpos * SR)
        # pad: slow swell of the chord, an octave down, soft sines
        ln = int(bar * 1.15 * SR)
        tt = t(bar * 1.15)
        pad = sum(np.sin(2 * np.pi * f / 2 * tt) for f in chord) / 3
        pad *= np.sin(np.pi * np.clip(tt / (bar * 1.15), 0, 1)) ** 1.2 * 0.22
        e = min(n, s + ln)
        mus[s:e] += pad[: e - s, None]
        # bass on beat 1
        b = np.sin(2 * np.pi * chord[0] / 2 * t(1.6)) * env(int(1.6 * SR), 0.01, 0.6) * 0.35
        e = min(n, s + len(b))
        mus[s:e] += b[: e - s, None]
        # kalimba arpeggio (8ths) and melody (quarters), skip the very first bars for a soft start
        for k in range(8):
            f = chord[[0, 1, 2, 1, 0, 2, 1, 2][k]] * 2
            nt = kalimba(f, 1.4) * 0.16
            ss = int((tpos + k * beat / 2) * SR)
            e = min(n, ss + len(nt))
            pan = 0.35 + 0.3 * (k % 2)
            mus[ss:e, 0] += nt[: e - ss] * (1 - pan)
            mus[ss:e, 1] += nt[: e - ss] * pan
        if i >= 2:
            for k, f in enumerate(melody[i % len(melody)]):
                if f is None:
                    continue
                nt = kalimba(f, 2.2) * 0.32
                ss = int((tpos + k * beat) * SR)
                e = min(n, ss + len(nt))
                mus[ss:e] += nt[: e - ss, None]
        i += 1
        tpos += bar
    mus *= (0.92 + 0.08 * np.sin(2 * np.pi * tt_all / 9))[:, None]
    write("musik_kalimba", fade(mus, 2.0, 4.0), 0.75)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    if "--env-only" in sys.argv:
        make_envelopes()
        sys.exit(0)
    if "--sfx-only" not in sys.argv:
        make_voices()
        make_envelopes()
    make_sfx()
    make_music()
    for f in sorted(os.listdir(OUT)):
        if f.endswith(".mp3"):
            print(f"{f}: {duration(os.path.join(OUT, f)):.2f}s")
