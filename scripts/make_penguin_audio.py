"""Narration (with word timings), sound effects and music for the "Penguin di Padang Pasir" book.

Like make_buku_audio.py (whose helpers this script reuses), but the lines in quotation marks are
read by the characters: Piko the penguin (a small, bright voice) and Bara the camel (a calm, deep
voice). Each part is synthesised separately with Edge TTS, trimmed, levelled and joined with short
pauses; the word timings are shifted to match, so the page text still highlights every word.

Usage:  python3 scripts/make_penguin_audio.py             (voices, sfx, music)
        python3 scripts/make_penguin_audio.py --sfx-only  (sfx and music only)
        python3 scripts/make_penguin_audio.py --env-only  (mouth envelopes from existing narration)

Writes public/buku/penguin/*.mp3, src/BukuPenguin/timings.json and src/BukuPenguin/envelopes.json.
"""
import asyncio
import json
import os
import subprocess
import sys

import numpy as np

import make_buku_audio as kit
from make_buku_audio import SR, bell, env, fade, hp_fast, kalimba, lowpass, lp_fast, page_flip, t

ROOT = os.path.join(os.path.dirname(__file__), "..")
OUT = os.path.join(ROOT, "public", "buku", "penguin")
TIMINGS = os.path.join(ROOT, "src", "BukuPenguin", "timings.json")
ENVELOPES = os.path.join(ROOT, "src", "BukuPenguin", "envelopes.json")
rng = np.random.default_rng(23)

# voice, rate, pitch
VOICES = {
    "narator": ("id-ID-GadisNeural", "-8%", "+0Hz"),
    "piko": ("id-ID-GadisNeural", "+4%", "+30Hz"),
    "bara": ("id-ID-ArdiNeural", "-10%", "-4Hz"),
}

Q1, Q2 = "\u201c", "\u201d"

# Page text, printed in the book and read aloud word for word: keep it in sync with
# src/BukuPenguin/story.ts (the build checks that the word counts match).
# The list names who says each quoted line, in order.
PAGES = {
    "cover": ("Penguin di Padang Pasir.", []),
    "s1": ("Ini Piko, penguin kecil dari negeri es. Piko suka sekali meluncur. Syuuut! "
           "Piko juga ingin melihat dunia yang luas.", []),
    "s2": ("Suatu hari, Piko tertidur di atas es kecil. Saat bangun, Piko sudah di tengah laut! "
           "Esnya meleleh, makin kecil, makin kecil.", []),
    "s3": (f"Ombak membawa Piko ke pantai. {Q1}Aduh, panas, panas!{Q2} seru Piko sambil melompat-lompat. "
           f"Tiba-tiba, ada bayangan besar. {Q1}Halo, aku Bara si unta,{Q2} katanya ramah.", ["piko", "bara"]),
    "s4": (f"Bara menggendong Piko di punggungnya. {Q1}Punukmu isinya air, ya?{Q2} tanya Piko. "
           f"{Q1}Bukan, isinya lemak, bekal tenagaku,{Q2} jawab Bara. Mereka berjalan melewati bukit pasir.",
           ["piko", "bara"]),
    "s5": ("Lalu, mereka tiba di oasis, kolam di tengah gurun. Byur! Piko berenang dengan gembira. "
           "Bara minum air yang segar. Glek, glek, glek!", []),
    "s6": ("Malam pun tiba, dan gurun menjadi dingin. Piko senang sekali! "
           "Ia mengajari Bara meluncur di bukit pasir. Syuuut! Mereka tertawa bersama.", []),
    "s7": (f"Pagi harinya, seekor paus baik hati mau mengantar Piko pulang. "
           f"{Q1}Kalau rindu, lihatlah bulan,{Q2} kata Bara. {Q1}Terima kasih, Bara!{Q2} seru Piko sambil melambai.",
           ["bara", "piko"]),
    "end": ("Walau berbeda, kita bisa bersahabat. Tamat.", []),
}


def segments(text, speakers):
    """Split the page into runs of tokens read by one voice: the narrator, or a quoted character."""
    segs = []
    cur = None
    quote = 0
    inside = False
    for tok in text.split():
        if not inside and tok.startswith(Q1):
            inside = True
            cur = {"who": speakers[quote], "toks": []}
            quote += 1
            segs.append(cur)
        elif cur is None or (cur["who"] != "narator" and not inside):
            cur = {"who": "narator", "toks": []}
            segs.append(cur)
        cur["toks"].append(tok)
        if inside and Q2 in tok:
            inside = False
    if quote != len(speakers):
        raise SystemExit(f"{len(speakers)} speakers given for {quote} quotes in: {text}")
    return segs


def decode(path, sr=SR):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(sr), "-f", "s16le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype="<i2").astype(np.float64) / 32768.0


def speech_bounds(x, sr=SR):
    """First and last sample of speech (10 ms windows above a threshold below the loudest one)."""
    hop = sr // 100
    n = len(x) // hop
    rms = np.array([np.sqrt(np.mean(x[i * hop:(i + 1) * hop] ** 2)) for i in range(n)])
    db = 20 * np.log10(rms + 1e-9)
    thr = max(-52.0, db.max() - 42)
    on = np.nonzero(db > thr)[0]
    start = max(0, (on[0] - 2) * hop)
    end = min(len(x), (on[-1] + 6) * hop)
    loud = rms[db > db.max() - 30]
    return start, end, float(np.sqrt(np.mean(loud ** 2)))


def gap_after(tok, who, next_who):
    if tok.endswith(","):
        return 0.12
    if who == "narator" and next_who != "narator":
        return 0.28
    return 0.2


def make_voices(pages=None, voices=None, out_dir=None, dest=None):
    """Narration for every page (defaults: this book). Other books pass their own pages and voices."""
    pages, voices, out_dir = pages or PAGES, voices or VOICES, out_dir or OUT
    timings = {}
    for pid, (text, speakers) in pages.items():
        segs = segments(text, speakers)
        parts = []
        for k, seg in enumerate(segs):
            voice, rate, pitch = voices[seg["who"]]
            say = " ".join(seg["toks"]).replace(Q1, "").replace(Q2, "")
            raw = os.path.join(out_dir, f"_part{k}.mp3")
            words = asyncio.run(kit.tts(say, raw, voice, rate, pitch))
            x = decode(raw)
            os.remove(raw)
            a, b, level = speech_bounds(x)
            parts.append({"seg": seg, "x": x[a:b], "lead": a / SR, "words": words, "level": level})
        ref = next(p["level"] for p in parts if p["seg"]["who"] == "narator")
        audio = []
        pos = 0.0
        word_times = []
        for k, p in enumerate(parts):
            gain = ref / p["level"]
            audio.append(p["x"] * gain)
            seg_words = [(w, s - p["lead"] + pos, e - p["lead"] + pos) for (w, s, e) in p["words"]]
            word_times += kit.align(" ".join(p["seg"]["toks"]), seg_words)
            pos += len(p["x"]) / SR
            if k < len(parts) - 1:
                g = gap_after(p["seg"]["toks"][-1], p["seg"]["who"], parts[k + 1]["seg"]["who"])
                audio.append(np.zeros(int(g * SR)))
                pos += g
        y = np.concatenate(audio + [np.zeros(int(0.15 * SR))])
        peak = np.max(np.abs(y))
        if peak > 0.97:
            y *= 0.97 / peak
        wav = os.path.join(out_dir, f"narasi_{pid}.wav")
        kit_write_wav(wav, y)
        out = os.path.join(out_dir, f"narasi_{pid}.mp3")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-b:a", "160k", out], check=True)
        os.remove(wav)
        word_times = [[max(0.0, round(s, 3)), max(0.0, round(e, 3))] for s, e in word_times]
        timings[pid] = {"duration": round(kit.duration(out), 3), "words": word_times}
        who = " + ".join(f"{s['who']}({len(s['toks'])})" for s in segs)
        print(f"{pid}: {timings[pid]['duration']:.2f}s  {who}")
    with open(dest or TIMINGS, "w") as fh:
        json.dump(timings, fh, indent=1)


def kit_write_wav(path, y):
    import wave

    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(y, -1, 1) * 32767).astype("<i2").tobytes())


# ---------------------------------------------------------------- sound effects

def write(name, x, gain=0.9):
    kit.write(name, x, gain, out=OUT)


def noise(sec):
    return rng.standard_normal(int(sec * SR))


def sweep_noise(sec, lo, hi, shape_pow=1.5):
    """Noise through a low-pass whose cutoff rises from lo to hi and falls back (a whoosh)."""
    tt = t(sec)
    p = tt / sec
    cut = lo + (hi - lo) * np.sin(np.pi * p) ** shape_pow
    nz = noise(sec)
    return lowpass(nz, cut) - lowpass(nz, cut * 0.2), p


def chirp(f0, f1, sec, tau):
    tt = t(sec)
    f = f0 * (f1 / f0) ** (tt / sec)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(tt), 0.002, tau)


def place(dst, src, at, gain=1.0):
    s = int(at * SR)
    e = min(len(dst), s + len(src))
    if e > s:
        dst[s:e] += src[: e - s] * gain


def gull_call():
    """One 'kee-ow' of a seagull: a raspy harmonic tone that rises, then falls."""
    sec = 0.42
    tt = t(sec)
    p = tt / sec
    f0 = np.where(p < 0.2, 950 + 650 * (p / 0.2), 1600 - 750 * np.clip((p - 0.2) / 0.8, 0, 1) ** 0.8)
    ph = 2 * np.pi * np.cumsum(f0) / SR
    x = np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.25 * np.sin(3 * ph)
    x *= 1 + 0.5 * np.sin(2 * np.pi * 55 * tt)
    x += hp_fast(noise(sec), 2000) * 0.15
    return x * np.sin(np.pi * np.clip(p * 1.1, 0, 1)) ** 0.7


def waves(sec, period=4.6):
    tt = t(sec)
    swell = 0.5 - 0.5 * np.cos(2 * np.pi * tt / period + 0.4 * np.sin(2 * np.pi * tt / 11))
    nz = noise(sec)
    body = lowpass(nz, 250 + 1100 * swell ** 2) * (0.25 + 0.75 * swell)
    wash = hp_fast(lp_fast(noise(sec), 6000), 1500) * np.roll(swell, int(0.5 * SR)) ** 3 * 0.35
    return body + wash


def wind(sec, lo, hi, gust=1.3, whistle=0.0):
    tt = t(sec)
    nz = noise(sec)
    cut = lo + (hi - lo) * (0.5 + 0.5 * np.sin(2 * np.pi * tt / 5.3)) * (0.7 + 0.3 * np.sin(2 * np.pi * tt / gust))
    x = lowpass(nz, cut) - lowpass(nz, cut * 0.3)
    if whistle:
        f = 620 + 90 * np.sin(2 * np.pi * tt / 3.1)
        x += whistle * np.sin(2 * np.pi * np.cumsum(f) / SR) * (0.5 + 0.5 * np.sin(2 * np.pi * tt / 4.4)) ** 2
    return x


def make_sfx():
    write("sfx_flip", page_flip(0.75), 0.6)
    write("sfx_buka", page_flip(1.1, heavy=True), 0.7)

    notes = [783.99, 987.77, 1174.66, 1567.98, 1975.53]
    x = np.zeros(int(2.8 * SR))
    for k, f in enumerate(notes):
        place(x, bell(f, 2.0, 0.7) * (0.8 - k * 0.1), k * 0.11)
    write("sfx_kilau", fade(x, 0.0, 0.6), 0.5)
    write("sfx_ting", fade(bell(1046.5, 1.6, 0.6) + 0.6 * bell(1318.5, 1.6, 0.5), 0, 0.4), 0.4)

    # Cold wind over the ice (12 s), with a faint whistle
    write("sfx_angin_es", fade(wind(12, 300, 1400, whistle=0.06), 1.0, 1.0), 0.45)
    # Warm desert breeze (12 s), lower and softer
    write("sfx_angin_gurun", fade(wind(12, 160, 700, gust=2.1), 1.0, 1.0), 0.4)

    # Sea: waves (12 s) and a beach with gulls (12 s)
    sea = waves(12)
    write("sfx_ombak", fade(sea, 1.0, 1.0), 0.55)
    beach = waves(12, 5.4)
    for at, g in [(1.2, 0.5), (1.7, 0.4), (6.3, 0.35), (9.1, 0.45), (9.55, 0.35)]:
        place(beach, gull_call(), at, g)
    write("sfx_pantai", fade(beach, 1.0, 1.0), 0.55)

    # Two gull calls, as a cue
    x = np.zeros(int(1.4 * SR))
    place(x, gull_call(), 0.0, 1)
    place(x, gull_call() * 0.8, 0.5, 1)
    write("sfx_camar", fade(x, 0, 0.2), 0.45)

    # Sliding whoosh on ice (Syuuut!)
    w, p = sweep_noise(1.2, 300, 3600)
    scrape = hp_fast(noise(1.2), 3000) * np.sin(np.pi * p) ** 2 * 0.25
    write("sfx_luncur", fade(w * np.sin(np.pi * p) ** 1.2 + scrape, 0.02, 0.2), 0.6)
    # Sliding down sand: longer, lower, grainy
    w, p = sweep_noise(1.6, 200, 1800)
    grains = np.zeros(len(w))
    for _ in range(180):
        s = rng.integers(0, len(w) - 200)
        grains[s:s + 120] += hp_fast(rng.standard_normal(120), 2500) * env(120, 0.0003, 0.0015) * rng.uniform(0.2, 1)
    write("sfx_luncur_pasir", fade(w * np.sin(np.pi * p) + grains * np.sin(np.pi * p), 0.02, 0.3), 0.6)

    # Splash (Byur!): impact, a low bloop and droplets
    sec = 1.4
    x = np.zeros(int(sec * SR))
    imp = lp_fast(noise(0.5), 3500) * env(int(0.5 * SR), 0.003, 0.09)
    place(x, imp, 0.0, 1.0)
    place(x, chirp(190, 70, 0.35, 0.12), 0.0, 0.8)
    for k in range(16):
        f0 = rng.uniform(700, 1500)
        place(x, chirp(f0, f0 * 1.8, 0.05, 0.02), 0.12 + rng.uniform(0, 0.9), rng.uniform(0.08, 0.25) * (1 - k / 20))
    write("sfx_byur", fade(x, 0, 0.3), 0.7)

    # Gulp (glek)
    x = chirp(300, 120, 0.22, 0.07) + 0.3 * chirp(600, 240, 0.22, 0.04)
    write("sfx_glek", fade(x, 0.002, 0.05), 0.45)

    # Hot sand sizzle (tsss)
    sec = 0.55
    tt = t(sec)
    x = hp_fast(noise(sec), 3800) * np.exp(-tt / 0.22) * (1 - np.exp(-tt / 0.01))
    for _ in range(25):
        s = rng.integers(0, int(0.4 * SR))
        x[s:s + 60] += rng.standard_normal(60) * env(60, 0.0002, 0.0008) * 2
    write("sfx_desis", fade(x, 0, 0.1), 0.35)

    # Ice cracking as the floe gets smaller
    sec = 0.7
    x = np.zeros(int(sec * SR))
    for k in range(22):
        ln = int(rng.uniform(0.002, 0.006) * SR)
        click = hp_fast(rng.standard_normal(ln), 1500) * env(ln, 0.0002, 0.0015)
        place(x, click, 0.01 + (k / 22) ** 1.6 * 0.3 + rng.uniform(0, 0.01), rng.uniform(0.4, 1))
    place(x, lp_fast(noise(0.5), 160) * env(int(0.5 * SR), 0.004, 0.12), 0.05, 2.5)
    place(x, chirp(1400, 2300, 0.06, 0.03), 0.42, 0.3)
    write("sfx_retak", fade(x, 0, 0.15), 0.6)

    # Whale: blow (spout) and a low, friendly song
    w, p = sweep_noise(1.4, 500, 4200, 0.8)
    blow = w * np.exp(-p * 2.2) * (1 - np.exp(-p * 40))
    spray = hp_fast(noise(1.4), 4000) * np.sin(np.pi * p) ** 2 * 0.3
    write("sfx_semprot", fade(blow + spray, 0.005, 0.3), 0.6)
    sec = 2.2
    tt = t(sec)
    p = tt / sec
    f0 = 150 + 90 * np.sin(np.pi * p) ** 2 - 40 * p + 4 * np.sin(2 * np.pi * 5 * tt)
    ph = 2 * np.pi * np.cumsum(f0) / SR
    song = (np.sin(ph) + 0.4 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)) * np.sin(np.pi * p) ** 1.5
    write("sfx_paus", fade(lp_fast(song, 900), 0.1, 0.4), 0.5)

    # Crickets at night (12 s), as in the first book
    sec = 12
    tt = t(sec)
    pulses = np.zeros_like(tt)
    for g in np.arange(0.2, sec - 0.5, 0.71):
        for k in range(3):
            s = int((g + k * 0.05) * SR)
            ln = int(0.028 * SR)
            pulses[s:s + ln] += np.sin(np.linspace(0, np.pi, ln)) ** 2
    cr = np.sin(2 * np.pi * 4400 * tt) * pulses
    cr2 = np.roll(np.sin(2 * np.pi * 4700 * tt) * pulses, int(0.33 * SR)) * 0.6
    write("sfx_jangkrik", fade(np.stack([cr, cr2], 1), 1.0, 1.0), 0.16)

    # Birdsong at the oasis (12 s)
    sec = 12
    n = int(sec * SR)
    birds = np.zeros((n, 2))
    tpos = 0.4
    while tpos < sec - 1:
        pan = rng.uniform(0.2, 0.8)
        base = rng.uniform(2200, 3800)
        for k in range(int(rng.integers(2, 5))):
            ln = rng.uniform(0.06, 0.12)
            tt2 = t(ln)
            fr = base * (1 + 0.3 * np.sin(np.pi * tt2 / ln)) + 500 * np.sin(2 * np.pi * 30 * tt2)
            c = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.pi * tt2 / ln) ** 2
            s = int((tpos + k * (ln + 0.04)) * SR)
            e = min(n, s + len(c))
            birds[s:e, 0] += c[: e - s] * (1 - pan)
            birds[s:e, 1] += c[: e - s] * pan
        tpos += rng.uniform(0.8, 2.0)
    write("sfx_burung", fade(birds, 0.8, 1.0), 0.24)


# ---------------------------------------------------------------- music

def marimba(freq, sec=1.6):
    tt = t(sec)
    n = len(tt)
    x = np.sin(2 * np.pi * freq * tt) * env(n, 0.002, 0.45)
    x += 0.3 * np.sin(2 * np.pi * freq * 4 * tt) * env(n, 0.001, 0.06)
    x += 0.08 * np.sin(2 * np.pi * freq * 9.9 * tt) * env(n, 0.0005, 0.02)
    return x


def make_music(sec=165):
    """A light, bouncy kalimba and marimba tune in F major, with soft pads and a shaker."""
    n = int(sec * SR)
    mus = np.zeros((n, 2))
    beat = 0.5
    bar = beat * 4
    F, Dm, Bb, C = ([349.23, 440.0, 523.25], [293.66, 349.23, 440.0],
                    [233.08, 293.66, 349.23], [261.63, 329.63, 392.0])
    prog = [F, Dm, Bb, C, F, Bb, C, F]
    A4, Bb4, C5, D5, E5, F5, G5, A5 = 440.0, 466.16, 523.25, 587.33, 659.25, 698.46, 783.99, 880.0
    melody = [
        [C5, A4, C5, F5], [E5, D5, A4, None], [D5, F5, D5, Bb4], [C5, E5, G5, None],
        [F5, E5, F5, A5], [G5, F5, D5, None], [E5, G5, E5, C5], [F5, None, C5, None],
    ]
    i = 0
    tpos = 1.0
    while tpos < sec - bar:
        chord = prog[i % len(prog)]
        s = int(tpos * SR)
        ln = bar * 1.15
        tt = t(ln)
        pad = sum(np.sin(2 * np.pi * f / 2 * tt) for f in chord) / 3
        pad *= np.sin(np.pi * np.clip(tt / ln, 0, 1)) ** 1.2 * 0.2
        place(mus[:, 0], pad, tpos)
        place(mus[:, 1], pad, tpos)
        b = np.sin(2 * np.pi * chord[0] / 2 * t(1.2)) * env(int(1.2 * SR), 0.01, 0.4) * 0.34
        b2 = np.sin(2 * np.pi * chord[2] / 4 * t(0.8)) * env(int(0.8 * SR), 0.01, 0.3) * 0.22
        for ch in (0, 1):
            place(mus[:, ch], b, tpos)
            place(mus[:, ch], b2, tpos + 2 * beat)
        for k in range(8):
            f = chord[[0, 2, 1, 2, 0, 2, 1, 2][k]] * 2
            nt = kalimba(f, 1.2) * 0.14
            pan = 0.3 + 0.4 * (k % 2)
            place(mus[:, 0], nt * (1 - pan), tpos + k * beat / 2)
            place(mus[:, 1], nt * pan, tpos + k * beat / 2)
            sh = hp_fast(rng.standard_normal(int(0.04 * SR)), 6000) * env(int(0.04 * SR), 0.004, 0.012)
            place(mus[:, 0], sh * (0.035 if k % 2 else 0.018), tpos + k * beat / 2)
            place(mus[:, 1], sh * (0.035 if k % 2 else 0.018), tpos + k * beat / 2 + 0.006)
        section = (i // 8) % 2
        if i >= 2 and section == 0:
            for k, f in enumerate(melody[i % len(melody)]):
                if f is not None:
                    nt = marimba(f, 1.4) * 0.3
                    place(mus[:, 0], nt * 0.9, tpos + k * beat)
                    place(mus[:, 1], nt, tpos + k * beat)
        elif section == 1:
            # a softer answer: long kalimba notes on the chord's top
            nt = kalimba(chord[2] * 2, 2.2) * 0.2
            place(mus[:, 0], nt, tpos + beat)
            place(mus[:, 1], nt, tpos + beat)
        i += 1
        tpos += bar
    write("musik_gurun", fade(mus, 2.0, 4.0), 0.75)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(os.path.dirname(TIMINGS), exist_ok=True)
    if "--env-only" not in sys.argv:
        if "--sfx-only" not in sys.argv:
            make_voices()
        make_sfx()
        make_music()
    kit.make_envelopes(list(PAGES), OUT, ENVELOPES)
    for f in sorted(os.listdir(OUT)):
        if f.endswith(".mp3"):
            print(f"{f}: {kit.duration(os.path.join(OUT, f)):.2f}s")
