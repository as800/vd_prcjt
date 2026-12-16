"""Narration, music and sound effects for "Persephone dan Musim" (Part 1 and Part 2).

Narration: Microsoft Edge TTS (id-ID-ArdiNeural, the same narrator as Thermopylae), needs network
access to speech.platform.bing.com. The lines are told in relaxed, everyday Indonesian, the way a friend
tells a story, and slow down in the sad parts. Names are respelled for the voice (SAY);
captions keep the usual spelling. Music and sound effects are synthesised with numpy; the shared
helpers live in make_audio_prometheus.py and make_audio_thermopylae.py.

Usage:  python3 scripts/make_audio_persephone.py                 (everything)
        python3 scripts/make_audio_persephone.py --voices-only | --sfx-only

Writes public/audio/persephone/*.mp3 and src/Persephone/audio-data.json.
"""
import json
import os
import sys

import numpy as np

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import make_audio_prometheus as base  # noqa: E402
import make_audio_thermopylae as thermo  # noqa: E402
from make_audio_prometheus import (  # noqa: E402
    SR, adsr, bell, bp_fast, chord, duration, env, fade, hp_fast, lowpass, lp_fast, midi, noise,
    pad_note, place, pluck, reverb, stereo, t, timpani,
)
from make_audio_thermopylae import drone, score  # noqa: E402

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "public", "audio", "persephone")
DATA = os.path.join(ROOT, "src", "Persephone", "audio-data.json")
rng = np.random.default_rng(7)

# The same narrator as Thermopylae: a deep, calm male voice at a medium-slow tempo; sad lines
# get their own slower rate. Each line is one utterance so the melody stays natural.
VOICE = "id-ID-ArdiNeural"
NARRATOR_RATE = "-8%"
NARRATOR_PITCH = "-6Hz"
NARRATOR_CHAIN = ("highpass=f=60,equalizer=f=140:t=q:w=1:g=3,equalizer=f=2600:t=q:w=1.5:g=2,"
                  "equalizer=f=7500:t=q:w=2:g=-2,"
                  "acompressor=threshold=-22dB:ratio=3.2:attack=5:release=160:makeup=2,"
                  "aecho=0.9:0.3:38|61:0.07|0.04")

# How words are spelled for the voice; captions keep the usual spelling. "Persepon" is how the
# name is said here; "Zeus" is read as written, in one syllable.
SAY = {"Persephone": "Persepon", "Demeter": "Dèmèter"}

# Extra silence slipped into the voice's own pauses. "|" is a beat, "||" a long beat.
PAUSE_COMMA = 0.06
PAUSE_SENTENCE = 0.0
PAUSE_BEAT = 0.3
PAUSE_LONG = 0.75
# Optional (comma, sentence) caps on the voice's own pauses; None keeps them.
PAUSE_CAP = None

LINES = [
    # ---- Part 1 ----
    ("p1_s1", "Di bumi, Demeter bikin tanaman dan ladang tumbuh subur. "
              "Putrinya, Persephone, tumbuh di sisinya dengan penuh tawa.", None),
    ("p1_s2", "Suatu hari, Persephone lagi asyik memetik bunga. Dia nggak sadar, | "
              "tanah di bawahnya mulai terbuka.", None),
    ("p1_s3", "Tiba-tiba, Hades, penguasa dunia bawah, membawa Persephone ke kerajaannya. || "
              "Sejak itu, | dunianya jadi sunyi.", "-10%"),
    ("p1_s4", "Demeter mencari putrinya ke seluruh penjuru bumi. || Saking sedihnya, "
              "dia lupa sama tugasnya, | dan ladang-ladang pun mulai mati.", "-11%"),
    ("p1_s5", "Helios, si dewa matahari, melihat semuanya dan cerita ke Demeter. "
              "Akhirnya, Zeus memutuskan: | Persephone harus dikembalikan.", None),
    ("p1_tease", "Tapi, | apa Persephone benar-benar bisa pulang?", "-9%"),
    ("p1_close", "Kita lanjut di part dua, ya!", None),
    # ---- Part 2 ----
    ("p2_recap", "Sebelumnya, Persephone dibawa Hades ke dunia bawah, dan Zeus memutuskan dia harus pulang.", None),
    ("p2_s6a", "Tapi sebelum pergi, Persephone sempat makan beberapa biji delima dari dunia bawah.", "-9%"),
    ("p2_s6b", "Gara-gara itu, | dia jadi terikat sama dunia bawah.", "-11%"),
    ("p2_s7", "Akhirnya, mereka sepakat: sebagian tahun, Persephone tinggal bersama Hades, "
              "sisanya, dia pulang ke bumi.", None),
    ("p2_s8a", "Nah, buat orang Yunani, inilah asal-usul musim. Waktu Demeter sedih ditinggal putrinya, | "
               "bumi jadi dingin.", None),
    ("p2_s8b", "Dan waktu Persephone pulang, | bumi hidup lagi.", None),
    ("p2_s9", "Dan begitulah, | setiap tahun, bumi mengingat lagi cerita seorang gadis yang pulang kembali.", "-11%"),
]


def nz(n):
    """Exactly n samples of noise."""
    return noise((n + 0.5) / SR)


def write(name, x, gain=0.9):
    thermo.write(name, x, gain)


# ---------------------------------------------------------------- instruments

def flute(freq, sec, attack=0.08, release=0.25, vib=5.2, amp=1.0):
    """A soft wooden flute: nearly pure tone, a little breath and a gentle vibrato."""
    tt = t(sec)
    v = 1 + 0.006 * np.sin(2 * np.pi * vib * tt) * np.clip(tt / 0.4, 0, 1)
    ph = 2 * np.pi * np.cumsum(freq * v) / SR
    tone = np.sin(ph) + 0.25 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    breath = bp_fast(noise(sec), freq * 0.8, freq * 3) * 0.12
    return (tone + breath) * adsr(len(tt), attack, release) * amp


def chirp(f0, f1, sec, amp=1.0):
    """One bird call: a fast pitch sweep with a little trill."""
    tt = t(sec)
    f = f0 + (f1 - f0) * (tt / sec) + 180 * np.sin(2 * np.pi * 38 * tt)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / sec) ** 2 * amp


def wind(sec, lo, hi, period, gustiness=0.5, seed_shift=0):
    tt = t(sec)
    n = noise(sec)
    cut = lo + (hi - lo) * np.sin(2 * np.pi * tt / period + seed_shift) ** 2
    w = lowpass(n, cut) - lowpass(n, cut * 0.3)
    gust = (1 - gustiness) + gustiness * np.sin(2 * np.pi * tt / (period * 1.3) + 0.7) ** 2
    return w * gust


# ---------------------------------------------------------------- sound effects

def make_sfx():
    # Birdsong in a sunny meadow (loops).
    sec = 12
    x = score(sec)
    at = 0.3
    while at < sec - 1:
        kind = rng.integers(0, 3)
        pan = rng.uniform(0.15, 0.85)
        if kind == 0:  # a run of short chirps
            for k in range(rng.integers(3, 7)):
                f = rng.uniform(3000, 4800)
                place(x, chirp(f, f * rng.uniform(1.1, 1.4), 0.06, 0.5), at + k * 0.09, pan)
        elif kind == 1:  # a falling whistle
            f = rng.uniform(2600, 3600)
            place(x, chirp(f * 1.3, f * 0.8, 0.35, 0.45), at, pan)
        else:  # two-note call
            f = rng.uniform(2200, 3200)
            place(x, chirp(f, f, 0.16, 0.45), at, pan)
            place(x, chirp(f * 1.25, f * 1.25, 0.2, 0.4), at + 0.22, pan)
        at += rng.uniform(0.35, 1.1)
    write("sfx_birds", fade(reverb(x, 1.5, 0.5, 0.3), 0.8, 0.8), 0.45)

    # A light breeze through grass and wheat (loops).
    sec = 14
    b = wind(14, 700, 1800, 5.0, 0.5)
    rustle = bp_fast(noise(sec), 2500, 7000) * 0.1 * (0.6 + 0.4 * np.sin(2 * np.pi * t(sec) / 3.3) ** 2)
    write("sfx_breeze", fade(stereo(b + rustle, 0.4) + stereo(np.roll(b, 9000) * 0.8, 0.6), 1.5, 1.5), 0.45)

    # Picking flowers: little stem snaps and a leafy rustle.
    sec = 3
    x = score(sec)
    for at in [0.25, 1.1, 2.0]:
        snap = hp_fast(noise(0.03), 2500) * env(int(0.03 * SR), 0.0003, 0.004)
        leaves = bp_fast(noise(0.35), 2000, 8000) * env(int(0.35 * SR), 0.02, 0.08) * 0.35
        place(x, snap * 1.2, at, 0.5)
        place(x, leaves, at - 0.05, 0.5)
    write("sfx_pick", fade(reverb(x, 1.0, 0.3, 0.2), 0, 0.3), 0.45)

    # The ground starts to open, quietly: a low creak and trickling soil.
    sec = 3.5
    tt = t(sec)
    creak = np.sin(2 * np.pi * np.cumsum(48 + 10 * np.sin(2 * np.pi * 0.7 * tt)) / SR) * adsr(len(tt), 1.2, 1.0)
    grit = np.zeros(len(tt))
    for _ in range(260):
        s = rng.integers(int(0.5 * SR), len(tt) - 400)
        grit[s:s + 300] += bp_fast(nz(300), 1500, 5000) * env(300, 0.0005, 0.002) * rng.uniform(0.1, 0.5)
    write("sfx_crack_soft", fade(reverb(creak * 0.6 + grit * np.clip(tt / 2.5, 0, 1), 1.8, 0.6, 0.3), 0.3, 0.6), 0.5)

    # The earth splitting open: a deep boom, cracking rock and a rumble.
    sec = 5
    tt = t(sec)
    boom = np.sin(2 * np.pi * np.cumsum(42 * (1 + 0.8 * np.exp(-tt / 0.08))) / SR) * env(len(tt), 0.003, 1.2)
    rumble = lp_fast(noise(sec), 120) * adsr(len(tt), 0.05, 2.5) * 3
    cracks = np.zeros(len(tt))
    for _ in range(40):
        s = rng.integers(0, int(2.5 * SR))
        d = int(rng.uniform(0.02, 0.08) * SR)
        cracks[s:s + d] += bp_fast(nz(d), 400, 3000) * env(d, 0.001, 0.01) * rng.uniform(0.4, 1.2)
    write("sfx_earth_split", fade(reverb(boom + rumble + cracks, 2.5, 0.9, 0.35), 0, 1.0), 0.85)

    # Black horses and chariot wheels: galloping hooves over a rolling rumble.
    sec = 4
    x = score(sec)
    gait = [0, 0.09, 0.2, 0.26]
    for bar in np.arange(0.1, sec - 0.5, 0.42):
        for g in gait:
            d = 0.08
            hoof = lp_fast(noise(d), 600) * env(int(d * SR), 0.001, 0.015) * 2 + \
                bp_fast(noise(d), 1500, 4000) * env(int(d * SR), 0.0005, 0.006)
            place(x, hoof * rng.uniform(0.6, 1.0), bar + g, 0.45)
    wheels = lp_fast(noise(sec), 160) * 1.5
    x += stereo(wheels * adsr(int(sec * SR), 0.3, 1.0))
    write("sfx_hooves", fade(reverb(x, 1.8, 0.6, 0.3), 0.2, 0.8), 0.6)

    # Cold wind: hollow and whistling (loops).
    sec = 14
    tt = t(sec)
    c = wind(sec, 300, 1100, 4.2, 0.6)
    whistle = bp_fast(noise(sec), 900, 1300) * (0.5 + 0.5 * np.sin(2 * np.pi * tt / 6.1) ** 4) * 0.6
    write("sfx_wind_cold", fade(stereo(c + whistle, 0.4) + stereo(np.roll(c, 12000) * 0.8, 0.6), 1.5, 1.5), 0.5)

    # A torch burning (loops).
    sec = 10
    tt = t(sec)
    roar = lp_fast(noise(sec), 600) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.5 * tt) ** 2) * 0.35
    crack = np.zeros(len(tt))
    for _ in range(120):
        s = rng.integers(0, len(tt) - 3000)
        crack[s:s + 400] += nz(400) * env(400, 0.0005, 0.002) * rng.uniform(0.2, 1)
    write("sfx_torch", fade(stereo(roar + hp_fast(crack, 1200), 0.5), 0.8, 0.8), 0.45)

    # Sunlight, a glimmer of hope: soft rising bells.
    x = score(3)
    for k, m in enumerate([79, 83, 86, 91]):
        place(x, bell(midi(m), 2.2, 0.8) * (0.5 - k * 0.06), k * 0.14, 0.3 + 0.13 * k)
    write("sfx_shimmer", fade(reverb(x, 2.0, 0.8, 0.45), 0, 0.6), 0.4)

    # A pomegranate seed bitten: a tiny juicy crunch.
    sec = 1.2
    x = score(sec)
    for k in range(3):
        d = 0.05
        pop = bp_fast(noise(d), 1800, 6000) * env(int(d * SR), 0.001, 0.008)
        place(x, pop * (0.8 - k * 0.2), 0.1 + k * 0.07, 0.5)
    juice = bp_fast(noise(0.3), 800, 3000) * env(int(0.3 * SR), 0.02, 0.06) * 0.25
    place(x, juice, 0.12, 0.5)
    write("sfx_bite", fade(reverb(x, 0.8, 0.2, 0.15), 0, 0.2), 0.4)

    # Petals in the air: a soft whoosh.
    sec = 2
    tt = t(sec)
    whoosh = bp_fast(noise(sec), 600, 5000) * np.sin(np.pi * tt / sec) ** 3
    write("sfx_petals", fade(stereo(whoosh, 0.3) + stereo(np.roll(whoosh, 3000) * 0.7, 0.7), 0.05, 0.3), 0.35)

    # Flowers blooming: little rising plucks, like sparkles.
    x = score(3)
    for k, m in enumerate([72, 76, 79, 84, 88, 91]):
        place(x, pluck(midi(m), 1.5, 0.996, 0.9) * (0.5 - k * 0.04), k * 0.16, 0.2 + 0.12 * k)
    write("sfx_bloom", fade(reverb(x, 2.0, 0.7, 0.45), 0, 0.6), 0.4)

    # A heavy hit for titles and cuts, and the paper rustle of the transitions.
    sec = 2.5
    tt = t(sec)
    boom = np.sin(2 * np.pi * np.cumsum(60 * (1 + 0.6 * np.exp(-tt / 0.05))) / SR) * env(len(tt), 0.002, 0.5)
    write("sfx_thump", fade(reverb(boom + lp_fast(noise(sec), 300) * env(len(tt), 0.001, 0.04) * 2, 2.0, 0.7, 0.3),
                            0, 0.8), 0.7)
    sec = 1.2
    tt = t(sec)
    rustle = bp_fast(noise(sec), 1500, 9000) * np.sin(np.pi * np.clip(tt / 0.9, 0, 1)) ** 2
    tear = bp_fast(noise(sec), 800, 4000) * env(len(tt), 0.25, 0.25) * 0.6
    write("sfx_paper", fade(rustle * 0.5 + tear, 0.02, 0.2), 0.5)


# ---------------------------------------------------------------- music

def lyre_arp(x, ch, start, beats, beat, amp=0.28, pan0=0.35):
    for k in range(beats):
        f = ch[k % 3] * (2 if (k // 3) % 2 else 1)
        place(x, pluck(f, 1.8, 0.996, 0.8) * amp, start + k * beat, pan0 + 0.3 * (k % 2))


def melody(x, notes, start, beat, amp=0.3, pan=0.5):
    at = start
    for m, d in notes:
        if m:
            place(x, flute(midi(m), d * beat + 0.15, amp=amp), at, pan)
        at += d * beat
    return at


def make_music():
    # The green world: a light dance in G major, lyre and flute.
    sec = 24
    x = score(sec)
    beat = 0.42
    prog = [chord(55, "maj"), chord(60, "maj"), chord(62, "maj"), chord(55, "maj")]
    for b in range(int(sec / (8 * beat))):
        lyre_arp(x, prog[b % 4], 0.4 + b * 8 * beat, 8, beat, 0.24)
        place(x, pluck(prog[b % 4][0] / 2, 2.5, 0.997, 0.6) * 0.3, 0.4 + b * 8 * beat, 0.5)
    tune = [(79, 1), (78, 0.5), (76, 0.5), (74, 1), (76, 1), (79, 1.5), (81, 0.5), (79, 2),
            (76, 1), (74, 1), (72, 1), (74, 1), (71, 2), (0, 2)]
    melody(x, tune, 0.4 + 8 * beat, beat, 0.22, 0.55)
    melody(x, tune, 0.4 + 24 * beat, beat, 0.2, 0.45)
    write("mus_meadow", fade(reverb(x, 2.0, 0.6, 0.3), 0.5, 2.5), 0.75)

    # Picking flowers: the dance quietens, then one strange low note creeps in.
    sec = 18
    x = score(sec)
    beat = 0.48
    prog = [chord(55, "maj"), chord(64, "min"), chord(60, "maj"), chord(62, "maj")]
    for b in range(3):
        lyre_arp(x, prog[b % 4], 0.3 + b * 8 * beat, 8, beat, 0.2 - b * 0.03)
    melody(x, [(83, 1), (81, 1), (79, 2), (78, 1), (76, 1), (74, 2)], 0.3 + 2 * beat, beat, 0.16, 0.55)
    tt = t(sec)
    creep = (np.sin(2 * np.pi * midi(37) * tt) + 0.6 * np.sin(2 * np.pi * midi(38) * tt))
    creep *= np.clip((tt - 9) / 4, 0, 1) * 0.12
    x += stereo(creep)
    write("mus_flowers", fade(reverb(x, 2.2, 0.8, 0.35), 0.3, 2.0), 0.75)

    # The abduction: darkness, a low cluster, timpani and falling strings.
    sec = 20
    x = score(sec)
    tt = t(sec)
    cluster = (np.sin(2 * np.pi * midi(33) * tt) + 0.7 * np.sin(2 * np.pi * midi(34) * tt)
               + 0.5 * np.sin(2 * np.pi * midi(40) * tt)) * (0.75 + 0.25 * np.sin(2 * np.pi * tt / 2.7))
    x += stereo(cluster * 0.13 * adsr(len(tt), 0.4, 3.0))
    for k, at in enumerate([0.1, 1.4, 2.7, 4.6, 7.0]):
        place(x, timpani(midi(33), 2.5, 0.9 - k * 0.12), at, 0.5)
    for start, ch in [(0.5, chord(45, "min")), (5.0, chord(41, "maj")), (9.5, chord(45, "min"))]:
        for f in ch:
            place(x, pad_note(f, 5.0, 0.6, 2.0, 0.3) * 0.16, start, 0.5)
    for k, m in enumerate([69, 68, 67, 65, 64]):
        place(x, pad_note(midi(m), 2.6, 0.3, 1.2, 0.45) * 0.12, 6 + k * 1.6, 0.6)
    write("mus_dark", fade(reverb(x, 3.5, 1.3, 0.45), 0.05, 3.0), 0.8)

    # Demeter's grief: slow strings in D minor and a lonely flute.
    sec = 24
    x = score(sec)
    prog = [(chord(50, "min"), 0), (chord(46, "maj"), 6), (chord(43, "min"), 12), (chord(45, "maj"), 18)]
    for ch, start in prog:
        for f in ch + [ch[0] / 2]:
            place(x, pad_note(f, 7.0, 2.5, 3.0, 0.25) * 0.15, start + 0.5, 0.5)
    melody(x, [(69, 2), (67, 1), (65, 3), (0, 1), (64, 2), (62, 1), (61, 3), (0, 1),
               (65, 2), (64, 1), (62, 4)], 2.0, 0.85, 0.2, 0.55)
    write("mus_sad", fade(reverb(x, 3.5, 1.3, 0.45), 2.0, 3.0), 0.75)

    # Helios and Zeus: the music brightens, a hopeful rise from minor to major.
    sec = 24
    x = score(sec)
    prog = [(chord(50, "min"), 0), (chord(46, "maj"), 4), (chord(48, "maj"), 8), (chord(53, "maj"), 12),
            (chord(55, "maj"), 16), (chord(50, "maj"), 20)]
    for ch, start in prog:
        for f in ch + [ch[0] / 2]:
            place(x, pad_note(f, 4.8, 1.5, 1.8, 0.3) * 0.15, start + 0.3, 0.5)
        lyre_arp(x, ch, start + 0.3, 8, 0.5, 0.15)
    melody(x, [(65, 2), (67, 2), (69, 4), (72, 2), (74, 2), (77, 4), (76, 2), (74, 2), (78, 6)],
           4.3, 0.5, 0.2, 0.5)
    write("mus_hope", fade(reverb(x, 3.0, 1.1, 0.4), 1.5, 2.5), 0.75)

    # The cliffhanger: a question left hanging.
    sec = 14
    x = score(sec)
    for f in chord(50, "min"):
        place(x, pad_note(f, 12, 1.5, 3.0, 0.3) * 0.15, 0.2, 0.5)
    for k, m in enumerate([74, 77, 76, 73]):
        place(x, bell(midi(m), 3.0, 1.2) * 0.16, 0.8 + k * 1.3, 0.35 + 0.1 * k)
    place(x, timpani(midi(38), 2.0, 0.5), 6.5, 0.5)
    write("mus_tease", fade(reverb(x, 3.0, 1.1, 0.45), 0.5, 2.5), 0.75)

    # The underworld: a dim, glassy drone with slow low bells.
    sec = 22
    x = score(sec)
    x += stereo(drone(sec, [(38, 1), (45, 0.5), (53, 0.25)], 0.12, 7) * adsr(int(sec * SR), 2.0, 3.0))
    for k, at in enumerate(np.arange(1.0, sec - 3, 3.2)):
        place(x, bell(midi([62, 65, 61, 62, 58, 62][k % 6]), 4.0, 1.6) * 0.14, at, 0.3 + 0.4 * (k % 2))
    glass = sum(np.sin(2 * np.pi * midi(m) * t(sec)) for m in (86, 89)) * 0.015
    x += stereo(glass * adsr(int(sec * SR), 4, 4))
    write("mus_under", fade(reverb(x, 4.0, 1.5, 0.5), 1.5, 3.0), 0.75)

    # Mother and daughter: a tender theme in F major.
    sec = 24
    x = score(sec)
    prog = [(chord(53, "maj"), 0), (chord(57, "min"), 5), (chord(58, "maj"), 10), (chord(60, "maj"), 15),
            (chord(53, "maj"), 19)]
    for ch, start in prog:
        for f in ch + [ch[0] / 2]:
            place(x, pad_note(f, 6.0, 2.0, 2.5, 0.28) * 0.15, start + 0.5, 0.5)
        lyre_arp(x, ch, start + 0.5, 9, 0.55, 0.16)
    melody(x, [(72, 2), (74, 1), (76, 3), (77, 1), (76, 1), (74, 3), (72, 2), (70, 2), (69, 4),
               (67, 1), (69, 1), (72, 6)], 1.5, 0.6, 0.22, 0.5)
    write("mus_tender", fade(reverb(x, 3.0, 1.2, 0.45), 1.5, 3.0), 0.75)

    # The seasons: cold and sparse in D minor, then spring breaks out in D major.
    sec = 26
    x = score(sec)
    for f in chord(50, "min"):
        place(x, pad_note(f, 10.5, 2.0, 2.5, 0.2) * 0.15, 0.3, 0.5)
    for k, at in enumerate(np.arange(0.8, 10, 1.8)):
        place(x, bell(midi([74, 72, 69, 67, 65][k % 5]), 3.0, 1.4) * 0.12, at, 0.3 + 0.1 * k)
    beat = 0.4
    prog = [chord(62, "maj"), chord(55, "maj"), chord(57, "maj"), chord(62, "maj")]
    for b in range(4):
        start = 11.0 + b * 8 * beat
        lyre_arp(x, prog[b % 4], start, 8, beat, 0.22)
        for f in prog[b % 4]:
            place(x, pad_note(f, 8 * beat, 0.5, 1.0, 0.35) * 0.1, start, 0.5)
    melody(x, [(78, 1), (81, 1), (86, 2), (85, 1), (83, 1), (81, 2), (83, 1), (81, 1), (78, 2), (76, 1),
               (78, 1), (81, 4)], 11.0 + 4 * beat, beat, 0.22, 0.55)
    write("mus_seasons", fade(reverb(x, 2.5, 0.9, 0.35), 1.0, 2.5), 0.75)

    # The end: the meadow theme slows to one soft note.
    sec = 13
    x = score(sec)
    for ch, start in [(chord(55, "maj"), 0.2), (chord(60, "maj"), 3.2), (chord(55, "maj"), 6.2)]:
        lyre_arp(x, ch, start, 6, 0.5, 0.18)
        for f in ch + [ch[0] / 2]:
            place(x, pad_note(f, 3.4 if start < 6 else 6.5, 1.0, 2.5 if start < 6 else 5.0, 0.25) * 0.14, start, 0.5)
    melody(x, [(79, 2), (78, 1), (76, 1), (74, 2), (71, 2), (74, 2), (79, 6)], 0.7, 0.55, 0.2, 0.5)
    place(x, bell(midi(79), 6.0, 2.5) * 0.1, 6.3, 0.5)
    write("mus_end", fade(reverb(x, 4.0, 1.6, 0.45), 0.3, 4.0), 0.7)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(os.path.dirname(DATA), exist_ok=True)
    base.rng = rng  # the shared helpers draw their noise from our seed
    thermo.rng = rng
    # The narration machinery is shared with Thermopylae; only the voice and the lines differ.
    for name in ("VOICE", "NARRATOR_RATE", "NARRATOR_PITCH", "NARRATOR_CHAIN", "SAY", "PAUSE_COMMA",
                 "PAUSE_SENTENCE", "PAUSE_BEAT", "PAUSE_LONG", "PAUSE_CAP", "LINES", "OUT"):
        setattr(thermo, name, globals()[name])
    data = json.load(open(DATA)) if os.path.exists(DATA) else {"durations": {}, "lines": {}}
    if "--sfx-only" not in sys.argv:
        data["lines"] = thermo.make_voices()
    if "--voices-only" not in sys.argv:
        make_sfx()
        make_music()
    data["durations"] = {f[:-4]: round(duration(os.path.join(OUT, f)), 3)
                         for f in sorted(os.listdir(OUT)) if f.endswith(".mp3")}
    with open(DATA, "w") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)
    print(json.dumps({k: v for k, v in data["durations"].items() if k.startswith("p")}, indent=1))
