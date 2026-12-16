"""Narration, voices, sound effects and music for the LangitKeempat video
("Cahaya di Langit Keempat").

Reuses the voice, effect and music machinery of make_audio_dua_hakim.py (same Edge TTS voices,
same narrator); only the lines, the characters, the effects and the score are this film's own.

Usage (from the project root):
  python3 scripts/make_audio_langit_keempat.py --voices        # TTS -> public/langit-keempat, audio-data.json
  node scripts/export_langit_keempat_timeline.ts               # timeline.json + subtitles (.srt)
  python3 scripts/make_audio_langit_keempat.py --sfx --music   # effects, and a score fitted to the timeline
"""
import json
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import make_audio_dua_hakim as base  # noqa: E402
from make_audio_dua_hakim import (  # noqa: E402
    ARDI, SR, bp, env, fade, hp, hz, lp, loopable, noise, put, save, stereo, t,
)

OUT = os.path.join(base.ROOT, "public", "langit-keempat")
base.OUT = OUT
base.DATA = os.path.join(base.ROOT, "src", "LangitKeempat", "audio-data.json")
base.TIMELINE = os.path.join(OUT, "timeline.json")
rng = np.random.default_rng(57)

base.CHARACTERS = {
    "narator": base.CHARACTERS["narator"],
    # Nabi Idris: an old, patient man; slow, low and soft, close to a whisper.
    "idris": (ARDI, "-18%", "-6Hz", 0.92,
              "highpass=f=110,lowpass=f=7000,equalizer=f=160:t=q:w=1:g=2,equalizer=f=5000:t=q:w=1:g=3,"
              "acompressor=threshold=-26dB:ratio=3:attack=10:release=250:makeup=2"),
    # The angel who guards the gate of the heaven: light, airy, doubled and far away.
    "malaikat": (ARDI, "-12%", "+12Hz", 1.12,
                 "highpass=f=140,equalizer=f=3200:t=q:w=1.2:g=3,"
                 "chorus=0.6:0.85:45|62:0.35|0.3:0.3|0.45:1.6|1.1,"
                 "acompressor=threshold=-24dB:ratio=2.5:attack=8:release=200:makeup=2"),
}

# Arabic words as they should sound; the subtitles keep the usual spelling.
base.SAY_AS = [("Allah", "Alloh")]

base.ROOMS = {
    "dekat": base.ROOMS["dekat"],
    "kamar": "aecho=0.9:0.35:18|33:0.1|0.06",  # a small room of mud brick
    "cahaya": "aecho=0.85:0.55:70|140|230:0.22|0.15|0.09",  # as the light comes down
    "langit": "aecho=0.8:0.7:90|170|260|380|520:0.32|0.24|0.17|0.11|0.07",  # the vast heaven
}

PBUH = "Nabi Muhammad ﷺ"
PBUH_SAY = "Nabi Muhammad, sallallohu 'alaihi wasallam,"

# id, who, room, [(text, pause after in s, rate override or None, text for TTS or None), ...]
base.LINES = [
    ("n00_judul", "narator", "dekat", [("Cahaya di Langit Keempat.", 0, "-14%", None)]),
    # 1. The earth at night
    ("n01_zaman", "narator", "dekat", [
        ("Di zaman dahulu, hidup seorang hamba Allah bernama Idris.", 0, None, None),
    ]),
    ("n02_tekun", "narator", "dekat", [
        ("Ia dikenal sabar, rajin beribadah, dan tekun belajar.", 0.45, None, None),
        ("Ia percaya bahwa ilmu harus dicatat agar bermanfaat bagi orang sesudahnya.", 0, None, None),
    ]),
    ("n03_riwayat", "narator", "dekat", [
        ("Dalam riwayat yang disampaikan para ulama tafsir, ia juga disebut sebagai orang yang pertama "
         "menulis dengan pena.", 0.5, None, None),
        ("Namun, kisah ini berasal dari riwayat, bukan dari teks Al-Qur'an itu sendiri.", 0, None,
         "Namun, kisah ini berasal dari riwayat, bukan dari teks Al-Quran itu sendiri."),
    ]),
    # 2. Steadfastness that Allah remembers
    ("n04_quran", "narator", "dekat", [
        ("Al-Qur'an menyebut Idris dalam surah Maryam sebagai seorang yang benar dan seorang nabi.", 0.5,
         None, "Al-Quran menyebut Idris dalam surah Maryam sebagai seorang yang benar dan seorang nabi."),
        ("Allah menyebutkan bahwa Idris diangkat ke tempat yang tinggi.", 0, None, None),
    ]),
    ("i01_idris", "idris", "cahaya", [("Jika ini jalan-Mu, aku menerimanya dengan sabar.", 0, None, None)]),
    # 3. The night of Isra' Mi'raj
    ("n05_isra", "narator", "dekat", [
        (f"Dalam perjalanan malam Isra' Mi'raj, {PBUH} naik melewati berlapis-lapis langit.", 0, None,
         f"Dalam perjalanan malam Isra Mikraj, {PBUH_SAY} naik melewati berlapis-lapis langit."),
    ]),
    ("n06_hadis", "narator", "dekat", [
        ("Hadis yang diriwayatkan Imam Muslim, dari Anas bin Malik, mencatat bahwa di langit keempat "
         "beliau bertemu dengan Nabi Idris.", 0, None, None),
    ]),
    # 4. The meeting in the fourth heaven
    ("m01_malaikat", "malaikat", "langit", [
        ("Selamat datang, wahai saudara yang shalih dan nabi yang shalih.", 0, None,
         "Selamat datang, wahai saudara yang sholih, dan nabi yang sholih."),
    ]),
    ("n07_sambut", "narator", "dekat", [
        ("Dalam hadis itu, Idris menyambut dengan penuh kehangatan.", 0.5, None, None),
        ("Perjumpaan ini menjadi tanda kedekatan para nabi yang hidup dalam kesabaran dan ketaatan.", 0,
         None, None),
    ]),
    # 5. The lesson
    ("n08_pelajaran", "narator", "dekat", [
        ("Kisah Idris mengajarkan bahwa ilmu yang dicatat dan diamalkan dapat menjadi cahaya bagi banyak "
         "orang.", 0.55, None, None),
        ("Kesabaran dan ketekunan membawa seseorang kepada kedudukan yang tinggi di sisi Allah.", 0, None,
         None),
    ]),
    # 6. Closing
    ("n09_penutup", "narator", "dekat", [
        ("Dan Kami telah mengangkatnya ke tempat yang tinggi.", 0, "-14%", None),
    ]),
]

# Their light breathes with their voice.
base.ENVELOPE_FOR = {"idris", "malaikat"}


# ---------------------------------------------------------------- sound effects

def bell(f, sec, decay=1.2, partials=((1, 1), (2.76, 0.28), (5.4, 0.1))):
    tt = t(sec)
    return sum(a * np.sin(2 * np.pi * f * m * tt) for m, a in partials) * env(len(tt), 0.004, decay)


def make_sfx():
    # Night: crickets and a little wind, 14 s loop.
    sec = 15
    n = int(sec * SR)
    x = np.zeros((n, 2))
    for k in range(4):
        f = rng.uniform(3900, 5200)
        pan = rng.uniform(0.15, 0.85)
        chirp_len = int(0.018 * SR)
        tp = rng.uniform(0, 0.8)
        while tp < sec - 0.5:
            for j in range(3):  # a trill of three pulses
                s = int((tp + j * 0.032) * SR)
                c = np.sin(2 * np.pi * f * t(chirp_len / SR)) * np.hanning(chirp_len)
                x[s:s + chirp_len] += stereo(c * rng.uniform(0.12, 0.3), pan)[: n - s]
            tp += rng.uniform(0.35, 0.9) if rng.random() > 0.2 else rng.uniform(1.5, 3)
    wind = np.stack([bp(noise(sec), 120, 700), bp(noise(sec), 120, 700)], 1) * 0.12
    wind *= (0.6 + 0.4 * np.sin(2 * np.pi * t(sec) / 7.5) ** 2)[:, None]
    save("sfx_malam", loopable(x + wind, 1.0), 0.4)

    # Oil lamp: the soft hiss and tiny crackles of a small flame, 8 s loop.
    sec = 9
    n = int(sec * SR)
    hiss = lp(noise(sec), 900) * 0.25
    cr = np.zeros(n)
    for _ in range(40):
        s = rng.integers(0, n - 400)
        cr[s:s + 400] += noise(400 / SR) * env(400, 0.0003, 0.002) * rng.uniform(0.2, 0.8)
    save("sfx_lampu", loopable(np.stack([hiss + hp(cr, 1500), hiss + hp(cr, 1500)], 1), 0.8), 0.3)

    # Reed pen on paper: short scratchy strokes, 6 s.
    sec = 6
    n = int(sec * SR)
    pen = np.zeros(n)
    tp = 0.2
    while tp < sec - 0.6:
        d = rng.uniform(0.12, 0.45)
        m = int(d * SR)
        stroke = bp(noise(d), 2500, 9000) * np.sin(np.pi * np.arange(m) / m) ** 0.6
        stroke *= 0.6 + 0.4 * np.abs(np.sin(2 * np.pi * rng.uniform(9, 16) * t(d)))
        put(pen, stroke * rng.uniform(0.4, 0.9), tp)
        tp += d + rng.uniform(0.06, 0.35)
    save("sfx_pena", fade(pen, 0.05, 0.3), 0.4)

    # Light coming down: a soft rising swell with high bells.
    sec = 5
    tt = t(sec)
    swell = sum(np.sin(2 * np.pi * f * tt + rng.uniform(0, 6)) for f in (293.66, 440.0, 587.33, 880.0))
    swell *= np.clip(tt / 2.5, 0, 1) ** 2 * np.clip((sec - tt) / 1.5, 0, 1) * 0.15
    air = bp(noise(sec), 3000, 12000) * np.clip(tt / 3, 0, 1) * np.clip((sec - tt) / 1.5, 0, 1) * 0.08
    bells = np.zeros(len(tt))
    for k, f in enumerate([1174.66, 1479.98, 1760.0, 2349.32, 2959.96]):
        put(bells, bell(f, 2.5, 0.9) * 0.18, 1.2 + k * 0.32)
    save("sfx_cahaya", stereo(swell + air + bells, 0.5), 0.6)

    # A gate of the heaven opening: a deep soft whoosh and a golden chime.
    sec = 3.5
    tt = t(sec)
    whoosh = bp(noise(sec), 150, 1400) * np.sin(np.pi * np.clip(tt / 2.2, 0, 1)) ** 2 * 0.5
    low = np.sin(2 * np.pi * 73.4 * tt) * env(len(tt), 0.3, 1.0) * 0.4
    chime = bell(587.33, sec, 1.4) * 0.35 + bell(880.0, sec, 1.2) * 0.2
    save("sfx_gerbang", fade(whoosh + low + chime, 0.02, 0.6), 0.6)

    # Fourth heaven: a quiet, glittering air, 12 s loop.
    sec = 13
    n = int(sec * SR)
    x = np.zeros((n, 2))
    scale = [1174.66, 1318.51, 1479.98, 1760.0, 1975.53, 2349.32]
    tp = 0.3
    while tp < sec - 2.5:
        b = bell(rng.choice(scale), 2.4, rng.uniform(0.6, 1.4)) * rng.uniform(0.05, 0.14)
        s = int(tp * SR)
        x[s:s + len(b)] += stereo(b, rng.uniform(0.2, 0.8))[: n - s]
        tp += rng.uniform(0.3, 1.1)
    air = np.stack([bp(noise(sec), 2000, 9000), bp(noise(sec), 2000, 9000)], 1) * 0.02
    save("sfx_surga", loopable(x + air, 1.0), 0.35)

    # Shared with DuaHakim: the paper rustle between scenes.
    base.OUT = os.path.join(base.ROOT, "public", "dua-hakim")
    if not os.path.exists(os.path.join(base.OUT, "sfx_kertas.mp3")):
        base.make_sfx()
    base.OUT = OUT


# ---------------------------------------------------------------- music

base.MOODS = {
    "malam": (62, [0, 1, 3, 5, 7, 8, 10], 0.0, True, False),  # D phrygian, the quiet night
    "tekun": (62, [0, 2, 3, 5, 7, 9, 10], 0.62, True, False),  # D dorian, slow plucked study
    "cahaya": (62, [0, 2, 4, 5, 7, 9, 11], 0.0, True, False),  # D major, the light comes down
    "mikraj": (62, [0, 1, 4, 5, 7, 8, 10], 0.5, False, True),  # D hijaz, the ascent
    "langit": (69, [0, 2, 4, 6, 7, 9, 11], 0.55, True, False),  # A lydian, the heaven
    "pelajaran": (62, [0, 2, 4, 5, 7, 9, 11], 0.48, True, False),  # D major, warm lamp light
    "penutup": (62, [0, 2, 4, 5, 7, 9, 11], 0.0, True, False),  # D major, slow ending
}
base.CUES = [("judul", "malam"), ("bumi", "malam"), ("bumi:menulis", "tekun"), ("ketekunan", "tekun"),
             ("ketekunan:cahaya", "cahaya"), ("mikraj", "mikraj"), ("langit", "langit"),
             ("pelajaran", "pelajaran"), ("penutup", "penutup")]

_section = base.section


def section(mood, sec, seed):
    """The shared score, plus a high bell line in the heavenly sections."""
    out = _section(mood, sec, seed)
    if mood in ("cahaya", "langit", "mikraj", "penutup"):
        r = np.random.default_rng(seed + 7)
        root, steps = base.MOODS[mood][0], base.MOODS[mood][1]
        notes = [hz(root + 12 + s) for s in steps] + [hz(root + 24 + s) for s in steps[:3]]
        tp = 1.0
        gap = 1.4 if mood != "mikraj" else 0.9
        while tp < sec - 3:
            b = bell(notes[r.integers(0, len(notes))], 3.0, 1.3) * 0.05
            put_st = stereo(b, r.uniform(0.25, 0.75))
            s = int(tp * SR)
            e = min(len(out), s + len(put_st))
            out[s:e] += put_st[: e - s]
            tp += gap * r.uniform(0.7, 1.6)
    return out


base.section = section


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    args = sys.argv[1:] or ["--voices", "--sfx"]
    if "--voices" in args:
        voice_data = base.make_voices()
        os.makedirs(os.path.dirname(base.DATA), exist_ok=True)
        with open(base.DATA, "w") as fh:
            json.dump(voice_data, fh, separators=(",", ":"), ensure_ascii=False)
        print("total speech:", round(sum(v["dur"] for v in voice_data.values()), 1), "s")
    if "--sfx" in args:
        make_sfx()
    if "--music" in args:
        base.make_music()
