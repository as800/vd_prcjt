"""Audio for the HijrahGuaTsur video: voices (Edge TTS), sound effects and music (numpy), one final mix.

The script is also the single source of timing: it writes src/Hijrah/timeline*.json (cue times, captions,
mouth envelopes), which the 3D scene reads. Change a pause here and the picture follows.

Usage:  python3 scripts/make_hijrah_audio.py [panjang|short]    voices (cached), timeline, music, effects, mix
        python3 scripts/make_hijrah_audio.py --timeline         voices and timelines only (fast)
        python3 scripts/make_hijrah_audio.py --keep-timing      new voices in the old timeline: rendered pictures stay valid
"""
import json
import os
import sys

import numpy as np

from popup_audio import *  # noqa: F401,F403
from popup_audio import ARDI, GADIS, RASUL, ROOT, SAW, SR, build_timeline, build_voices, mix, whisper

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
        (f"{RASUL} {SAW}| dan Abu Bakar As Siddiq| meninggalkan Makkah menuju Madinah.",
         "Rasulullah ﷺ |dan Abu Bakar Ash-Shiddiq |meninggalkan Makkah menuju Madinah.", 0)]),
    ("n2b", "narator", [
        ("Mereka memilih jalan yang tidak biasa dilalui orang,| dan bersembunyi di Gua Tsur, di Jabal Tsur.",
         "Mereka memilih jalan yang tidak biasa dilalui orang, |dan bersembunyi di Gua Tsur di Jabal Tsur.", 0)]),
    ("a2", "abubakar", [
        ("Ya Rasululloh,", "Ya Rasulullah, ", 0.25),
        ("biar aku masuk dulu.", "biar aku masuk dulu.", 0.5),
        ("Jika ada ular atau binatang berbahaya di dalam,| biar aku yang terkena lebih dulu.",
         "Jika ada ular atau binatang berbahaya di dalam, |biar aku yang terkena lebih dulu.", 0)]),
    ("r2", "rasul", [("Masuklah,", "Masuklah, ", 0.2), ("wahai Abu Bakar.", "wahai Abu Bakar.", 0)]),
    ("n3", "narator", [
        ("Di dalam gua,| Abu Bakar mendengar suara orang-orang Quraisy mendekat.",
         "Di dalam gua, |Abu Bakar mendengar suara orang-orang Quraisy mendekat.", 0.5),
        ("Langkah kaki mereka| terdengar semakin dekat.", "Langkah kaki mereka |terdengar semakin dekat.", 0)]),
    ("a3", "abubakar", [
        ("Ya Rasululloh...", "Ya Rasulullah... ", 0.55),
        ("jika salah seorang dari mereka melihat ke bawah kakinya,",
         "jika salah seorang dari mereka melihat ke bawah kakinya,", 0.3),
        ("pasti ia melihat kita.", "pasti ia melihat kita.", 0)]),
    ("r4", "rasul", [
        ("Wahai Abu Bakar,", "Wahai Abu Bakar, ", 0.45),
        ("apa pendapatmu tentang dua orang| yang ketiganya adalah Alloh?",
         "apa pendapatmu tentang dua orang |yang ketiganya adalah Allah?", 0)]),
    ("n4a", "narator", [
        ("Alloh menurunkan ketenangan| kepada hati Abu Bakar.",
         "Allah menurunkan ketenangan |kepada hati Abu Bakar.", 0)]),
    ("n4b", "narator", [
        ("Dalam Al Quran, Alloh berfirman,", "Dalam Al-Qur'an, Allah berfirman,", 0.4),
        ("Janganlah kamu bersedih,| sesungguhnya Alloh bersama kita.",
         "“Janganlah kamu bersedih, |sesungguhnya Allah bersama kita.”", 0.5),
        ("Surah At Taubah, ayat empat puluh.", "(QS. At-Taubah: 40)", 0)]),
    ("n5a", "narator", [
        ("Tiga malam berlalu.", "Tiga malam berlalu.", 0.6),
        (f"Ketika situasi aman,| {RASUL} {SAW} dan Abu Bakar| melanjutkan perjalanan hijrah ke Madinah.",
         "Ketika situasi aman, |Rasulullah ﷺ dan Abu Bakar |melanjutkan perjalanan hijrah ke Madinah.", 0)]),
    ("n5b", "narator", [
        ("Dari peristiwa ini, kita belajar| bahwa iman yang kuat membuat hati tetap tenang,",
         "Dari peristiwa ini, kita belajar |bahwa iman yang kuat membuat hati tetap tenang,", 0.35),
        ("dan pertolongan Alloh| selalu datang tepat pada waktunya.",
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


# ---------------------------------------------------------------- music
def music(tl):
    c = tl["cues"]
    bus = Score(tl["duration"])
    A = lambda k: c[k][0]
    Z = lambda k: c[k][1]

    chord_bed, arpeggio, melody = bus.chord_bed, bus.arpeggio, bus.melody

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
def effects(tl):
    c = tl["cues"]
    A = lambda k: c[k][0]
    Z = lambda k: c[k][1]
    dry, cave = Bus(tl["duration"]), Bus(tl["duration"])

    def bed(x, at, gain, a=1.2, b=1.2, pan=0.0):
        dry.add(fade(x, a, b), at, gain, pan)

    book_sounds(c, "turn_makkah", dry)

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


def treat(lid, who, dry):
    """Abu Bakar whispers; in the cave his voice trembles."""
    if who == "abubakar":
        return whisper(dry, 0.38 if lid == "a2" else 0.45, 0.0 if lid == "a2" else 0.35)
    return dry


if __name__ == "__main__":
    picked = [c for c in CUTS if c in sys.argv] or list(CUTS)
    for cut in picked:
        edit, tl_name, mp3 = CUTS[cut]
        path = os.path.join(ROOT, "src", "Hijrah", tl_name)
        keep = "--keep-timing" in sys.argv
        old = json.load(open(path)) if keep else None
        vo = build_voices(LINES, edit, VOICES, treat, old and old["cues"])
        for v in vo.values():
            v["gain"] = 0.9 if v["who"] == "abubakar" else 1.0
        tl = old or build_timeline(vo, edit, path)
        print(f"{cut}: {tl['duration']:.1f}s, {tl['frames']} frames")
        if "--timeline" not in sys.argv:
            mix(tl, vo, {k: v[4] for k, v in VOICES.items()}, music, effects,
                os.path.join(ROOT, "public", "hijrah", mp3))
