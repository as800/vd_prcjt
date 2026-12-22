"""Narration (with word timings), sound effects and music for the pop-up book "Gigo Sakit Gigi".

Like make_penguin_audio.py (whose voice pipeline this script reuses): lines in quotation marks are
read by the characters. Timo the monkey (small and quick), Nila the hippo (soft and round) and
Gigo the crocodile (deep).

Usage:  python3 scripts/make_gigo_audio.py             (voices, sfx, music)
        python3 scripts/make_gigo_audio.py --sfx-only  (sfx and music only)
        python3 scripts/make_gigo_audio.py --env-only  (mouth envelopes from existing narration)

Writes public/buku/gigo/*.mp3, src/BukuGigo/timings.json and src/BukuGigo/envelopes.json.
"""
import os
import sys

import numpy as np

import make_buku_audio as kit
import make_penguin_audio as pk
from make_buku_audio import SR, bell, env, fade, hp_fast, kalimba, lowpass, lp_fast, page_flip, t
from make_penguin_audio import Q1, Q2, chirp, marimba, noise, place, sweep_noise

ROOT = os.path.join(os.path.dirname(__file__), "..")
OUT = os.path.join(ROOT, "public", "buku", "gigo")
TIMINGS = os.path.join(ROOT, "src", "BukuGigo", "timings.json")
ENVELOPES = os.path.join(ROOT, "src", "BukuGigo", "envelopes.json")
rng = np.random.default_rng(41)

# voice, rate, pitch
VOICES = {
    "narator": ("id-ID-GadisNeural", "-8%", "+0Hz"),
    "timo": ("id-ID-GadisNeural", "+6%", "+38Hz"),
    "nila": ("id-ID-GadisNeural", "-12%", "-34Hz"),
    "gigo": ("id-ID-ArdiNeural", "-8%", "+0Hz"),
}

# Page text, printed in the book and read aloud word for word: keep it in sync with
# src/BukuGigo/story.ts (the build checks that the word counts match).
# The list names who says each quoted line, in order.
PAGES = {
    "cover": ("Gigo Sakit Gigi.", []),
    "s1": ("Di tepi sungai, tinggallah Timo, monyet kecil yang lincah. Hap! Hap! Hap! "
           "Timo melompat dari pohon ke pohon.", []),
    "s2": (f"Di sungai, ada Nila, kuda nil yang suka berendam. Blubuk, blubuk, blubuk! "
           f"{Q1}Ayo main air, Timo!{Q2} ajak Nila.", ["nila"]),
    "s3": (f"Tiba-tiba, air sungai bergoyang. Muncullah seekor buaya besar! {Q1}Aaaaa!{Q2} "
           f"Mulutnya terbuka lebar sekali. Timo kaget dan bersembunyi.", ["gigo"]),
    "s4": (f"Tetapi, buaya itu malah menangis. {Q1}Huhuhu, gigiku sakit,{Q2} kata Gigo si buaya. "
           f"Ternyata, ada tulang ikan tersangkut di giginya!", ["gigo"]),
    "s5": (f"{Q1}Tenang, aku bantu!{Q2} kata Timo dengan berani. Nila menahan mulut Gigo. "
           f"Timo menarik tulang itu. Satu, dua, tiga... Plop!", ["timo"]),
    "s6": (f"{Q1}Hore, sudah tidak sakit!{Q2} seru Gigo. Lalu, Timo mengajarinya menyikat gigi. "
           f"Sikat, sikat, sikat! Gigi Gigo jadi putih berkilau.", ["gigo"]),
    "s7": (f"Sejak hari itu, mereka selalu bermain bersama. Punggung Gigo jadi perosotan, dan Nila jadi perahu. "
           f"{Q1}Wiii!{Q2} teriak Timo gembira.", ["timo"]),
    "end": ("Jangan takut menolong teman. Dan jangan lupa sikat gigi, ya! Tamat.", []),
}


# ---------------------------------------------------------------- sound effects

def write(name, x, gain=0.9):
    kit.write(name, x, gain, out=OUT)


def blank(sec):
    return np.zeros(int(sec * SR))


def bubble(f0, sec=0.09):
    """One bubble: a sine that chirps upwards as it bursts."""
    return chirp(f0, f0 * 2.1, sec, sec * 0.45)


def stream(sec):
    """Water flowing: soft filtered noise with many tiny bubbles."""
    tt = t(sec)
    x = lowpass(noise(sec), 700 + 250 * np.sin(2 * np.pi * tt / 3.7)) * 0.5
    for _ in range(int(sec * 16)):
        place(x, bubble(rng.uniform(500, 1500), rng.uniform(0.03, 0.07)), rng.uniform(0, sec - 0.1), rng.uniform(0.01, 0.05))
    return x


def splash(sec=1.5, size=1.0):
    x = blank(sec)
    place(x, lp_fast(noise(0.6), 3400) * env(int(0.6 * SR), 0.003, 0.1 * size), 0, 1)
    place(x, chirp(200, 62, 0.4, 0.13), 0, 0.9 * size)
    for k in range(18):
        place(x, bubble(rng.uniform(600, 1500), 0.05), 0.12 + rng.uniform(0, 0.95), rng.uniform(0.06, 0.22) * (1 - k / 22))
    return x


def bird_trill(base, notes, ln, wob):
    x = blank(notes * (ln + 0.04) + 0.05)
    for k in range(notes):
        tt = t(ln)
        fr = base * (1 + 0.28 * np.sin(np.pi * tt / ln)) + wob * np.sin(2 * np.pi * 32 * tt)
        place(x, np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.pi * tt / ln) ** 2, k * (ln + 0.04))
    return x


def make_sfx():
    write("sfx_flip", page_flip(0.75), 0.6)
    write("sfx_buka", page_flip(1.1, heavy=True), 0.7)

    # Pop-ups standing up out of the page: a paper swish, a crinkle and three rising pops
    x = blank(0.9)
    place(x, page_flip(0.5), 0, 0.8)
    for k, f in enumerate((300, 390, 500)):
        place(x, chirp(f, f * 1.9, 0.09, 0.035), 0.12 + 0.11 * k, 0.7)
    write("sfx_popup", fade(x, 0, 0.15), 0.6)

    x = blank(2.8)
    for k, f in enumerate([783.99, 987.77, 1174.66, 1567.98, 1975.53]):
        place(x, bell(f, 2.0, 0.7) * (0.8 - k * 0.1), k * 0.11)
    write("sfx_kilau", fade(x, 0.0, 0.6), 0.5)
    write("sfx_ting", fade(bell(1318.5, 1.6, 0.6) + 0.6 * bell(1760.0, 1.6, 0.5), 0, 0.4), 0.4)

    # Hap! A springy leap: a quick swish and a wobbling boing
    w, p = sweep_noise(0.32, 500, 3200)
    x = blank(0.55)
    place(x, w * np.sin(np.pi * p), 0, 0.7)
    tt = t(0.42)
    fr = 260 + 260 * (tt / 0.42) + 45 * np.sin(2 * np.pi * 17 * tt)
    place(x, np.sin(2 * np.pi * np.cumsum(fr) / SR) * env(len(tt), 0.004, 0.11), 0.05, 0.6)
    write("sfx_hap", fade(x, 0, 0.1), 0.5)

    # Blubuk: a round double bubble
    x = blank(0.4)
    place(x, bubble(190, 0.16), 0, 1)
    place(x, bubble(270, 0.13), 0.12, 0.8)
    place(x, bubble(520, 0.07), 0.2, 0.3)
    write("sfx_blubuk", fade(x, 0, 0.08), 0.55)

    # Something big rises out of the river: rumble, surge, then water running off
    sec = 2.4
    tt = t(sec)
    p = tt / sec
    rum = lp_fast(noise(sec), 110) * np.sin(np.pi * np.clip(p * 1.3, 0, 1)) ** 1.5 * 5
    surge, _ = sweep_noise(sec, 250, 2600)
    x = rum + surge * np.sin(np.pi * p) ** 1.3
    place(x, splash(1.4), 0.75, 1.2)
    write("sfx_muncul", fade(x, 0.05, 0.5), 0.75)

    write("sfx_byur", fade(splash(), 0, 0.3), 0.7)

    # A tear drop falling into the water
    x = blank(0.5)
    place(x, bubble(900, 0.08), 0, 1)
    place(x, bubble(1300, 0.05), 0.1, 0.35)
    write("sfx_tetes", fade(x, 0, 0.1), 0.35)

    # Pulling hard: a rubbery creak that climbs with every tug
    x = blank(1.9)
    for k in range(3):
        tt = t(0.5)
        fr = (170 + 70 * k) * (1 + 0.5 * (tt / 0.5)) + 14 * np.sin(2 * np.pi * 26 * tt)
        ph = 2 * np.pi * np.cumsum(fr) / SR
        c = (np.sin(ph) + 0.5 * np.sin(2 * ph) + 0.3 * np.sin(3 * ph)) * np.sin(np.pi * tt / 0.5) ** 0.8
        place(x, c, 0.62 * k, 0.6 + 0.2 * k)
    write("sfx_tarik", fade(lp_fast(x, 1800), 0.01, 0.1), 0.32)

    # Plop! A cork pop with a happy tail
    x = blank(0.9)
    place(x, chirp(240, 980, 0.12, 0.05), 0, 1.2)
    place(x, lp_fast(noise(0.08), 2500) * env(int(0.08 * SR), 0.0005, 0.015), 0, 0.8)
    place(x, bell(1568, 0.8, 0.25), 0.1, 0.25)
    write("sfx_plop", fade(x, 0, 0.2), 0.7)

    # One round of brushing: four short scrubs
    x = blank(0.62)
    for k in range(4):
        ln = 0.12
        tt = t(ln)
        c = hp_fast(lp_fast(noise(ln), 6500 if k % 2 else 5200), 1800) * np.sin(np.pi * tt / ln) ** 1.2
        place(x, c, 0.15 * k, 1 if k % 2 else 0.8)
    write("sfx_sikat", fade(x, 0, 0.05), 0.35)

    # Sliding down a back, then into the water
    tt = t(0.85)
    fr = 1250 * (330 / 1250) ** (tt / 0.85) + 12 * np.sin(2 * np.pi * 7 * tt)
    ph = 2 * np.pi * np.cumsum(fr) / SR
    x = blank(1.0)
    place(x, (np.sin(ph) + 0.15 * np.sin(2 * ph)) * np.sin(np.pi * np.clip(tt / 0.85, 0, 1)) ** 0.5, 0, 0.5)
    write("sfx_seluncur", fade(x, 0.02, 0.1), 0.3)

    # The riverside in the jungle (14 s): water, birds left and right, an insect hum
    sec = 14
    base = stream(sec) * 0.8
    amb = np.stack([base, np.roll(base, int(0.21 * SR))], 1)
    tpos = 0.5
    while tpos < sec - 1.4:
        b = bird_trill(rng.uniform(1700, 3900), int(rng.integers(2, 6)), rng.uniform(0.05, 0.13), rng.uniform(80, 600))
        pan = rng.uniform(0.1, 0.9)
        g = rng.uniform(0.07, 0.2)
        place(amb[:, 0], b, tpos, g * (1 - pan))
        place(amb[:, 1], b, tpos, g * pan)
        tpos += rng.uniform(0.5, 1.6)
    tt = t(sec)
    hum = np.sin(2 * np.pi * 5200 * tt) * (0.5 + 0.5 * np.sin(2 * np.pi * 31 * tt)) * (0.5 + 0.5 * np.sin(2 * np.pi * tt / 4.9)) ** 3
    amb += hum[:, None] * 0.012
    write("sfx_hutan", fade(amb, 1.0, 1.0), 0.4)

    # Night by the river (14 s): crickets, water and two frogs
    x = stream(sec) * 0.35
    pulses = np.zeros_like(tt)
    for g in np.arange(0.2, sec - 0.5, 0.68):
        for k in range(3):
            s = int((g + k * 0.05) * SR)
            ln = int(0.028 * SR)
            pulses[s:s + ln] += np.sin(np.linspace(0, np.pi, ln)) ** 2
    x += np.sin(2 * np.pi * 4500 * tt) * pulses * 0.07
    for at, f in [(1.4, 210), (1.75, 210), (5.2, 260), (8.3, 210), (8.65, 210), (11.4, 260)]:
        ft = t(0.22)
        frog = np.sin(2 * np.pi * f * ft) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 34 * ft))) * np.sin(np.pi * ft / 0.22)
        place(x, lp_fast(frog, 1500), at, 0.14)
    write("sfx_malam", fade(x, 1.0, 1.0), 0.35)


# ---------------------------------------------------------------- music

def make_music(sec=180):
    """A bouncy marimba tune in G major with plucked bass and soft bongos."""
    n = int(sec * SR)
    mus = np.zeros((n, 2))
    beat = 0.46
    bar = beat * 4
    G, C, D, Em = ([196.0, 246.94, 293.66], [261.63, 329.63, 392.0], [293.66, 369.99, 440.0], [164.81, 196.0, 246.94])
    prog = [G, G, C, G, Em, C, D, G]
    g4, a4, b4, c5, d5, e5, fs5, g5 = 392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 739.99, 783.99
    # eighth notes per bar; None = rest
    tune = [
        [d5, None, b4, d5, None, g5, None, None], [e5, d5, b4, None, a4, None, b4, None],
        [c5, None, e5, None, g5, None, e5, c5], [d5, None, b4, None, g4, None, None, None],
        [e5, None, g5, e5, None, b4, None, None], [c5, None, e5, d5, c5, None, a4, None],
        [d5, fs5, None, a4, d5, None, c5, None], [b4, None, d5, None, g5, None, None, None],
    ]
    i = 0
    tpos = 0.6
    while tpos < sec - bar:
        chord = prog[i % len(prog)]
        ln = bar * 1.1
        tt = t(ln)
        pad = sum(np.sin(2 * np.pi * f * tt) for f in chord) / 3 * np.sin(np.pi * tt / ln) ** 1.2 * 0.09
        for ch in (0, 1):
            place(mus[:, ch], pad, tpos)
            for b, f in ((0, chord[0] / 2), (1.5, chord[0] / 2), (2, chord[2] / 2), (3, chord[1] / 2)):
                bs = np.sin(2 * np.pi * f * t(0.5)) * env(int(0.5 * SR), 0.004, 0.14)
                place(mus[:, ch], bs, tpos + b * beat, 0.3)
        # bongos: high-low pattern
        for b, f in ((0.5, 330), (1, 220), (1.5, 330), (2.5, 330), (2.75, 330), (3, 220), (3.5, 330)):
            hit = chirp(f * 1.25, f, 0.12, 0.035)
            place(mus[:, 0], hit, tpos + b * beat, 0.05)
            place(mus[:, 1], hit, tpos + b * beat, 0.09)
        for k in range(8):
            nt = kalimba(chord[[0, 2, 1, 2, 0, 1, 2, 1][k]] * 2, 0.9) * 0.08
            place(mus[:, 0], nt, tpos + k * beat / 2, 0.8 if k % 2 else 0.3)
            place(mus[:, 1], nt, tpos + k * beat / 2, 0.3 if k % 2 else 0.8)
        section = (i // 8) % 3
        if i >= 2 and section != 2:
            for k, f in enumerate(tune[i % len(tune)]):
                if f is not None:
                    nt = marimba(f, 1.0) * (0.27 if section == 0 else 0.2)
                    if section == 1:
                        nt = nt + kalimba(f * 2, 1.0) * 0.07
                    place(mus[:, 0], nt, tpos + k * beat / 2, 0.9)
                    place(mus[:, 1], nt, tpos + k * beat / 2, 1.0)
        i += 1
        tpos += bar
    write("musik_hutan", fade(mus, 1.5, 4.0), 0.75)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(os.path.dirname(TIMINGS), exist_ok=True)
    if "--env-only" not in sys.argv:
        if "--sfx-only" not in sys.argv:
            pk.make_voices(PAGES, VOICES, OUT, TIMINGS)
        make_sfx()
        make_music()
    kit.make_envelopes(list(PAGES), OUT, ENVELOPES)
    for f in sorted(os.listdir(OUT)):
        if f.endswith(".mp3"):
            print(f"{f}: {kit.duration(os.path.join(OUT, f)):.2f}s")
