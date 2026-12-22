"""Audio for the BilalSuaraAhad film: voices, the call to prayer, sound effects and music, one final mix.

The script is also the single source of timing: it writes src/Bilal/timeline*.json (cue times, captions,
mouth envelopes), which the 3D scene reads. Change a pause here and the picture follows.

Usage:  python3 scripts/make_bilal_audio.py [panjang|short]    voices (cached), timeline, music, effects, mix
        python3 scripts/make_bilal_audio.py --timeline         voices and timelines only (fast)
"""
import os
import sys

import numpy as np

from adzan import adzan
from popup_audio import *  # noqa: F401,F403
from popup_audio import ARDI, GADIS, RASUL, ROOT, SAW, SR, build_timeline, build_voices, level, mix, whisper

# ---------------------------------------------------------------- script
# who -> voice, rate, pitch, ffmpeg colour, reverb amount
VOICES = {
    "narator": (GADIS, "-10%", "-2Hz",
                "highpass=f=70,equalizer=f=200:t=q:w=1:g=2.5,equalizer=f=3200:t=q:w=1.5:g=1.5,"
                "acompressor=threshold=-22dB:ratio=3:attack=5:release=150:makeup=2", 0.05),
    # Rasulullah's line: unhurried, warm, a soft hall around the voice.
    "rasul": (ARDI, "-18%", "-3Hz",
              "highpass=f=70,equalizer=f=180:t=q:w=1:g=3,equalizer=f=6500:t=h:w=3000:g=-3,"
              "acompressor=threshold=-22dB:ratio=2.5:attack=8:release=200:makeup=2", 0.22),
    "abubakar": (ARDI, "-8%", "+15Hz",
                 "highpass=f=110,equalizer=f=2600:t=q:w=1.2:g=2,"
                 "acompressor=threshold=-24dB:ratio=3:attack=4:release=120:makeup=2", 0.08),
    # Umayyah: big, hard, full of himself.
    "umayyah": (ARDI, "+2%", "-12Hz",
                "asetrate=44100*0.91,aresample=44100,atempo=1.08,equalizer=f=150:t=q:w=1:g=6,"
                "equalizer=f=2300:t=q:w=1:g=4,acompressor=threshold=-20dB:ratio=5:attack=2:release=90:makeup=3", 0.09),
    "bilal": (ARDI, "-12%", "+2Hz",
              "highpass=f=80,equalizer=f=220:t=q:w=1:g=3,equalizer=f=2500:t=q:w=1.2:g=1.5,"
              "acompressor=threshold=-24dB:ratio=3:attack=5:release=140:makeup=2", 0.10),
    # The one word he says under the stone, in Arabic.
    "ahad": ("ar-AE-HamdanNeural", "-35%", "-4Hz",
             "highpass=f=80,equalizer=f=220:t=q:w=1:g=3,equalizer=f=2700:t=q:w=1.2:g=2,"
             "acompressor=threshold=-24dB:ratio=3:attack=5:release=140:makeup=2", 0.12),
    "adzan": (None, "", "", "", 0.42),
}

# id, who, [(spoken, caption, pause after)]; "|" splits captions at the same place in both texts.
LINES = [
    ("n1a", "narator", [
        ("Di Makkah,| seorang budak muda bernama Bilal bin Rabah| hidup di bawah kekuasaan tuannya,| Umayyah bin Khalaf.",
         "Di Makkah, |seorang budak muda bernama Bilal bin Rabah |hidup di bawah kekuasaan tuannya, |Umayyah bin Khalaf.", 0)]),
    ("n1b", "narator", [
        ("Bilal berasal dari Habasyah.", "Bilal berasal dari Habasyah.", 0.45),
        ("Ia memeluk Islam,| dan keimanannya membuat Umayyah sangat marah.",
         "Ia memeluk Islam, |dan keimanannya membuat Umayyah sangat marah.", 0)]),
    ("u1", "umayyah", [
        ("Kau sudah berani meninggalkan berhala-berhala kami?", "Kau sudah berani meninggalkan berhala-berhala kami?", 0.5),
        ("Kembali kepada Latta dan Uzza,| atau kau akan menanggung akibatnya!",
         "Kembali kepada Latta dan Uzza, |atau kau akan menanggung akibatnya!", 0)]),
    ("n2a", "narator", [
        ("Setiap hari,| Bilal dibiarkan di bawah terik matahari| dengan batu berat di dadanya.",
         "Setiap hari, |Bilal dibiarkan di bawah terik matahari |dengan batu berat di dadanya.", 0.5),
        ("Tubuhnya lelah,| tetapi hatinya tidak goyah.", "Tubuhnya lelah, |tetapi hatinya tidak goyah.", 0)]),
    ("u2", "umayyah", [
        ("Tinggalkan Muhammad,| dan kau akan bebas dari siksaan ini!",
         "Tinggalkan Muhammad, |dan kau akan bebas dari siksaan ini!", 0)]),
    ("b2", "ahad", [("أحد.", "Ahad...", 1.15), ("أحد.", "Ahad...", 0)]),
    ("n2b", "narator", [
        ("Bilal hanya mengulang satu kata.", "Bilal hanya mengulang satu kata:", 0.3),
        ("Ahad,| yang berarti Alloh Maha Esa.", "Ahad, |yang berarti Allah Maha Esa.", 0.5),
        ("Setiap kali ia mengucapkannya,| hatinya terasa semakin kuat.",
         "Setiap kali ia mengucapkannya, |hatinya terasa semakin kuat.", 0)]),
    ("n3a", "narator", [
        ("Abu Bakar As Shiddiq| melihat penderitaan Bilal.", "Abu Bakar Ash-Shiddiq |melihat penderitaan Bilal.", 0.4),
        ("Ia mendekati Umayyah| dan menawarkan untuk membeli Bilal.",
         "Ia mendekati Umayyah |dan menawarkan untuk membeli Bilal.", 0)]),
    ("a3", "abubakar", [
        ("Wahai Umayyah,", "Wahai Umayyah,", 0.25), ("juallah budak itu kepadaku.", "juallah budak itu kepadaku.", 0)]),
    ("u3", "umayyah", [
        ("Hahaha!", "Ha ha ha!", 0.45),
        ("Dia milikku,| dan aku bisa berbuat apa saja dengannya.",
         "Dia milikku, |dan aku bisa berbuat apa saja dengannya.", 0)]),
    ("n3b", "narator", [
        ("Maka Abu Bakar membeli Bilal,| dan memerdekakannya| karena Alloh.",
         "Maka Abu Bakar membeli Bilal |dan memerdekakannya |karena Allah.", 0)]),
    ("b4", "bilal", [("Terima kasih,", "Terima kasih,", 0.3), ("wahai Abu Bakar.", "wahai Abu Bakar.", 0)]),
    ("a4", "abubakar", [
        ("Pergilah dengan tenang,| wahai saudaraku.", "Pergilah dengan tenang, |wahai saudaraku.", 0.5),
        ("Engkau sekarang merdeka.", "Engkau sekarang merdeka.", 0)]),
    ("n5a", "narator", [
        (f"Setelah hijrah,| {RASUL} {SAW}| membangun Masjid Nabawi di Madinah.",
         "Setelah hijrah, |Rasulullah ﷺ |membangun Masjid Nabawi di Madinah.", 0.45),
        ("Kaum Muslimin membutuhkan cara| untuk memanggil shalat.",
         "Kaum Muslimin membutuhkan cara |untuk memanggil shalat.", 0.4),
        (f"Para sahabat bermusyawarah,| lalu {RASUL} {SAW}| memilih seorang muadzin.",
         "Para sahabat bermusyawarah, |lalu Rasulullah ﷺ |memilih seorang muadzin.", 0)]),
    ("r5", "rasul", [
        ("Wahai Bilal,", "Wahai Bilal,", 0.4), ("berdirilah,| dan serukanlah azan.", "berdirilah |dan serukanlah adzan.", 0)]),
    ("n5b", "narator", [
        ("Suara Bilal yang merdu dan lantang| menjadi panggilan pertama| untuk shalat dalam Islam.",
         "Suara Bilal yang merdu dan lantang |menjadi panggilan pertama |untuk shalat dalam Islam.", 0)]),
    ("n6a", "narator", [
        ("Bertahun-tahun kemudian,| Makkah dibebaskan| tanpa pertumpahan darah yang besar.",
         "Bertahun-tahun kemudian, |Makkah dibebaskan |tanpa pertumpahan darah yang besar.", 0.45),
        (f"Pada hari itu,| {RASUL} {SAW}| memerintahkan Bilal untuk naik ke atas Kakbah| dan mengumandangkan azan.",
         "Pada hari itu, |Rasulullah ﷺ |memerintahkan Bilal untuk naik ke atas Ka'bah |dan mengumandangkan adzan.", 0)]),
    ("n6b", "narator", [
        ("Suara yang dulu hanya mengucapkan,| Ahad, Ahad,| kini menggema di atas rumah Alloh.",
         "Suara yang dulu hanya mengucapkan |“Ahad, Ahad” |kini menggema di atas rumah Allah.", 0)]),
    ("n7", "narator", [
        ("Dari kisah Bilal, kita belajar| bahwa derajat seseorang| tidak ditentukan oleh status| atau warna kulitnya,",
         "Dari kisah Bilal, kita belajar |bahwa derajat seseorang |tidak ditentukan oleh status |atau warna kulitnya,", 0.3),
        ("melainkan oleh ketakwaan| dan keteguhannya kepada Alloh.",
         "melainkan oleh ketakwaan |dan keteguhannya kepada Allah.", 0)]),
]

TAKBIR = "اللهُ أَكْبَر، اللهُ أَكْبَر\nAllah Maha Besar, Allah Maha Besar"
CALLS = {  # id -> recording, [(caption, number of its first phrase)]
    "azan5": ("adzan-madinah", [(TAKBIR, 0), ("حَيَّ عَلَى الصَّلَاة\nMarilah menunaikan shalat", 2)]),
    "azan6": ("adzan-kabah", [(TAKBIR, 0)]),
}

# The edit: ("beat", id, seconds) is picture without speech, ("say", id) a line, ("turn", spread) a page turn.
EDIT = [
    ("beat", "cover", 5.6), ("turn", "makkah", 3.2),
    ("beat", "look1", 2.8), ("say", "n1a"), ("beat", "g1", 0.7), ("say", "n1b"), ("beat", "come", 2.2), ("say", "u1"),
    ("beat", "after1", 2.0),
    ("turn", "padang", 3.0),
    ("beat", "heat", 2.4), ("say", "n2a"), ("beat", "g2", 0.8), ("say", "u2"), ("beat", "face", 3.0), ("say", "b2"),
    ("beat", "g2b", 1.2), ("say", "n2b"), ("beat", "hope", 3.0),
    ("turn", "lorong", 3.0),
    ("beat", "walk3", 3.6), ("say", "n3a"), ("beat", "g3", 0.6), ("say", "a3"), ("beat", "g3b", 0.5), ("say", "u3"),
    ("beat", "gold", 5.4), ("say", "n3b"), ("beat", "g3c", 1.0),
    ("turn", "merdeka", 3.0),
    ("beat", "chain", 3.8), ("beat", "rise", 3.2), ("say", "b4"), ("beat", "g4", 0.7), ("say", "a4"), ("beat", "doves", 3.4),
    ("turn", "madinah", 3.0),
    ("beat", "city", 2.6), ("say", "n5a"), ("beat", "g5", 0.8), ("say", "r5"), ("beat", "climb", 5.0),
    ("beat", "breath", 2.4), ("say", "azan5"), ("beat", "g5b", 1.0), ("say", "n5b"), ("beat", "g5c", 1.0),
    ("turn", "fathu", 3.0),
    ("beat", "enter", 3.0), ("say", "n6a"), ("beat", "top", 2.4), ("say", "azan6"), ("beat", "echo", 2.0),
    ("say", "n6b"), ("beat", "g6", 1.2),
    ("turn", "senja", 3.0),
    ("beat", "dusk", 2.2), ("say", "n7"), ("beat", "g7", 1.0), ("beat", "ayat", 8.5), ("beat", "close", 3.6),
]

# The Short: under three minutes. Whole sentences are left out, never reworded; the third item on "say" lists
# the sentences kept from that line.
EDIT_SHORT = [
    ("beat", "cover", 1.4), ("turn", "makkah", 2.9),
    ("beat", "look1", 0.2), ("say", "n1a"), ("beat", "g1", 0.3), ("say", "n1b", [1]), ("beat", "come", 0.4), ("say", "u1", [1]),
    ("beat", "after1", 0.4),
    ("turn", "padang", 2.7),
    ("beat", "heat", 0.2), ("say", "n2a", [0]), ("beat", "g2", 0.4), ("say", "u2"), ("beat", "face", 1.6), ("say", "b2"),
    ("beat", "g2b", 0.6), ("say", "n2b", [0, 1]), ("beat", "hope", 0.7),
    ("turn", "lorong", 2.7),
    ("beat", "walk3", 0.3), ("say", "n3a", [0]), ("beat", "g3", 0.3), ("say", "a3"), ("beat", "g3b", 0.3), ("say", "u3"),
    ("beat", "gold", 3.2), ("say", "n3b"), ("beat", "g3c", 0.2),
    ("turn", "merdeka", 2.7),
    ("beat", "chain", 1.6), ("beat", "rise", 2.0), ("say", "b4"), ("beat", "g4", 0.3), ("say", "a4"), ("beat", "doves", 0.9),
    ("turn", "madinah", 2.7),
    ("beat", "city", 0.2), ("say", "n5a", [2]), ("beat", "g5", 0.4), ("say", "r5"), ("beat", "climb", 3.4),
    ("beat", "breath", 1.0), ("say", "azan5"), ("beat", "g5b", 0.0), ("beat", "g5c", 0.0),
    ("turn", "fathu", 2.7),
    ("beat", "enter", 0.2), ("say", "n6a"), ("beat", "top", 0.8), ("say", "azan6", [1]), ("beat", "echo", 0.6),
    ("say", "n6b"), ("beat", "g6", 0.3),
    ("turn", "senja", 2.7),
    ("beat", "dusk", 0.2), ("say", "n7"), ("beat", "g7", 0.3), ("beat", "ayat", 5.6), ("beat", "close", 1.9),
]

CUTS = {
    "panjang": (EDIT, "timeline.json", "audio.mp3"),
    "short": (EDIT_SHORT, "timeline-short.json", "audio-short.mp3"),
}


def treat(lid, who, dry):
    """Under the stone and in tears his voice is half breath."""
    if who == "ahad":
        return whisper(dry, 0.10)
    if who == "bilal":
        return whisper(dry, 0.16, 0.22)
    return dry


def calls(edit, voices):
    for step in edit:
        if step[0] == "say" and step[1] in CALLS:
            name, caps = CALLS[step[1]]
            pick = step[2] if len(step) > 2 else None
            x, spans = adzan(name, pick)
            if pick == [1]:
                caps = [("اللهُ أَكْبَر\nAllah Maha Besar", 0)]
            dur = len(x) / SR
            x = level(x, -17.5)
            # From a rooftop, and later from the valley's hills, the voice comes back.
            y = np.zeros(len(x) + int(2.6 * SR))
            for d, g in ([(0, 1.0), (0.29, 0.22), (0.61, 0.10)] if name == "adzan-madinah"
                         else [(0, 1.0), (0.38, 0.32), (0.83, 0.20), (1.35, 0.11)]):
                i = int(d * SR)
                y[i:i + len(x)] += x * g
            last = len(spans) - 1
            voices[step[1]] = {"who": "adzan", "x": y, "dur": dur, "gain": 0.92,
                               "caps": [[spans[a][0], c] for c, a in caps if a <= last]}
    return voices


# ---------------------------------------------------------------- music
def music(tl):
    c = tl["cues"]
    bus = Score(tl["duration"])
    chord_bed, arpeggio, melody = bus.chord_bed, bus.arpeggio, bus.melody
    A = lambda k: c[k][0]
    Z = lambda k: c[k][1]
    long = Z("cover") > 4

    # 0 - cover: free oud over a warm pad.
    chord_bed(0.0, ["D3 A3 D4 F4", "Bb2 F3 Bb3 D4"][: 2 if long else 1], 3.2, 800, 0.55)
    melody(0.3, [("A3", .4), ("D4", .4), ("E4", .4), ("F4", .9), ("E4", .3), ("D4", .3), ("F4", .6), ("A4", 1.3),
                 ("G4", .4), ("F4", .4), ("E4", .4), ("D4", 1.8)], 0.42, "oud", A("look1") - 0.4)

    # 1 - Makkah at noon: a drone in the heat, Hijaz on the low strings, the daf heavier with every step of Umayyah.
    t0, stop = A("look1") - 1.0, Z("u1") + 0.5
    L = stop - t0
    dr = pad([N("D2"), N("A2"), N("D3")], L + 0.4, 480, 2.5, 0.3)
    bus.add(dr * np.linspace(0.6, 1.2, len(dr))[:, None], t0, 0.8)
    hij = ["D3", "Eb3", "F#3", "G3", "A3", "Bb3"]
    ph = [0, None, None, 1, 2, None, 1, 0, None, None, 4, 3, 2, None, 1, None]
    pos, k = t0 + 1.0, 0
    while pos < stop - 0.8:
        p = ph[k % len(ph)]
        if p is not None:
            bus.add(oud(N(hij[p]), 2.2, 0.6), pos, 0.33, 0.2 * (-1) ** k)
        k += 1
        pos += 0.54
    pos = A("come") - 3.2
    while pos < stop - 0.3:
        g = 0.35 + 0.5 * np.clip((pos - A("come") + 3) / 6, 0, 1)
        bus.add(daf(1.0, True), pos, g)
        bus.add(daf(0.6, False), pos + 0.55, g * 0.55, 0.3)
        pos += 1.1
    ten = pad([N("D4"), N("Eb4")], stop - A("come") + 0.2, 1500, 3, 0.15)
    m = len(ten)
    bus.add(ten * (0.6 + 0.4 * np.sin(2 * np.pi * 7 * np.arange(m) / SR) * np.linspace(0.2, 1, m))[:, None], A("come"), 0.36)
    bus.add(daf(1.3, True), stop, 0.85)
    if Z("after1") - stop > 1.2:
        melody(stop + 0.4, [("A4", .5), ("Bb4", .3), ("A4", .3), ("F#4", 1.0)], 0.08)

    # 2 - under the stone: a grieving ney over almost nothing; after the word the chords lift, step by step.
    t0, word = A("heat") - 1.2, A("b2")
    bus.add(pad([N("D2"), N("A2"), N("D3"), N("F3")], word - t0, 430, 2.5, 1.0), t0, 0.75)
    melody(t0 + 1.0, [("D5", 1.6), ("C5", .4), ("Bb4", .5), ("A4", 2.2), (None, .8), ("Bb4", .9), ("A4", .4), ("G4", .5),
                      ("F4", 2.0), (None, .8), ("G4", .7), ("F4", .4), ("E4", .6), ("D4", 2.4)], 0.11, until=A("u2") - 0.3)
    bus.add(pad([N("D4"), N("Eb4")], Z("u2") - A("u2") + 0.6, 1300, 1.0, 0.4), A("u2") - 0.3, 0.22)
    pos = A("face") + 0.2
    while pos < A("g2b"):
        bus.add(heart(), pos, 0.55)
        pos += 1.08
    t0, end = A("g2b") + 0.2, A("turn_lorong") + 0.8
    prog = ["D3 A3 D4 F4", "Bb2 F3 Bb3 D4", "F2 C3 F3 A3", "C3 G3 C4 E4", "F2 C3 A3 C4", "Bb2 F3 Bb3 F4", "F2 C3 F3 A3"]
    n = max(2, round((end - t0) / 3.3))
    each = (end - t0) / n
    chs = prog[: n - 1] + ["F2 C3 A3 C4"]
    chord_bed(t0, chs, each, 820, 0.55)
    arpeggio(t0 + each * min(2, n - 1), chs[min(2, n - 1):], each, [0, 1, 2, 3, 2, 1], each / 6, 0.22)
    melody(A("hope") - 1.0, [("F4", .7), ("A4", .7), ("C5", 2.2)], 0.11, until=end)

    # 3 - Abu Bakar walks fast: a pulse that knows where it is going. Umayyah's laugh darkens it, the gold stops it.
    t0, end = A("walk3") - 1.2, A("u3") - 0.2
    ch = ["D3 A3 D4 F4", "C3 G3 C4 E4", "Bb2 F3 Bb3 D4", "A2 E3 A3 C4"]
    n = max(1, round((end - t0) / 2.88))
    each = (end - t0) / n
    chs = [ch[i % 4] for i in range(n)]
    chord_bed(t0, chs, each, 750, 0.42)
    arpeggio(t0, chs, each, [0, 2, 1, 3, 2, 1, 3, 2], each / 8, 0.27)
    q = each / 4
    for i in range(int((end - t0) / q)):
        bus.add(daf(0.7, i % 2 == 0), t0 + i * q, 0.26)
    bus.add(pad([N("D2"), N("A2"), N("Eb3")], Z("u3") - A("u3") + 1.0, 420, 0.6, 1.0), A("u3") - 0.2, 0.75)
    g0 = A("gold")
    for i, nn in enumerate(["D3", "A3", "D4", "F4", "A4"]):
        if g0 + 0.8 + i * 0.75 < A("n3b") - 0.3:
            bus.add(oud(N(nn), 2.6, 0.5), g0 + 0.8 + i * 0.75, 0.30, 0.2 * (-1) ** i)
    L = A("turn_merdeka") + 0.8 - A("n3b")
    chord_bed(A("n3b") - 0.3, ["Bb2 F3 Bb3 D4", "F2 C3 F3 A3"], L / 2, 850, 0.58)
    melody(Z("n3b") - 1.8, [("A4", .6), ("G4", .4), ("F4", 1.8)], 0.09)

    # 4 - free: light like the first of dawn.
    t0, end = A("chain") - 1.0, A("turn_madinah") + 0.6
    prog = ["F2 C3 F3 A3", "C3 G3 C4 E4", "D3 A3 D4 F4", "Bb2 F3 Bb3 D4"]
    n = max(4, 4 * round((end - t0) / 4 / 3.6))
    each = (end - t0) / n
    chs = [prog[i % 4] for i in range(n)]
    chord_bed(t0, chs, each, 1000, 0.58)
    arpeggio(t0 + each, chs[1:], each, [0, 1, 2, 3, 2, 3, 2, 1], each / 8, 0.24)
    melody(A("rise") - 0.4, [("C5", 1.2), ("A4", .4), ("G4", .6), ("F4", .6), ("G4", 2.0)], 0.11, until=A("b4") + 0.4)
    melody(Z("a4") - 0.2, [("A4", .6), ("C5", .6), ("D5", .8), ("C5", 1.8)], 0.12, until=end + 0.4)

    # 5 - Madinah: easy evening strings. They end before the call; nothing plays under the words of the adzan.
    t0, end = A("city") - 1.2, A("r5") - 0.2
    prog = ["F2 C3 F3 A3", "Bb2 F3 Bb3 D4", "G2 D3 G3 Bb3", "C3 G3 Bb3 E4"]
    n = max(2, round((end - t0) / 3.4))
    each = (end - t0) / n
    chs = [prog[i % 4] for i in range(n)]
    chord_bed(t0, chs, each, 880, 0.5)
    arpeggio(t0, chs, each, [0, 2, 1, 3, 2, 3, 1, 2], each / 8, 0.25)
    for i in range(int((end - t0) / (each / 2))):
        bus.add(daf(0.45, i % 2 == 0), t0 + i * each / 2, 0.16)
    call = A("breath") - 0.2
    bus.add(pad([N(x) for x in "F2 C3 F3 C4".split()], call - A("r5") + 0.8, 760, 1.0, 1.6), A("r5") - 0.6, 0.55)
    if "n5b" in c:
        t0, end = Z("azan5") + 0.7, A("turn_fathu") + 0.6
        chord_bed(t0, ["Bb2 F3 Bb3 D4", "F2 C3 F3 A3"], (end - t0) / 2, 900, 0.5)

    # 6 - the day Makkah opens: drums of a glad crowd. Again silence for the call.
    t0, end = A("enter") - 1.0, A("top") + 0.6 * (Z("top") - A("top"))
    prog = ["D3 A3 D4 F#4", "G2 D3 G3 B3", "A2 E3 A3 C#4", "D3 A3 D4 F#4"]
    n = max(4, round((end - t0) / 2.8))
    each = (end - t0) / n
    chs = [prog[i % 4] for i in range(n - 1)] + ["D3 A3 D4 F#4"]
    chord_bed(t0, chs, each, 1000, 0.5)
    arpeggio(t0, chs, each, [0, 1, 2, 3, 1, 2, 3, 2], each / 8, 0.26)
    for i in range(n * 8 - 4):
        hit = [1, 0, .5, 0, .9, 0, .5, .4][i % 8]
        if hit:
            bus.add(daf(hit, i % 8 in (0, 4)), t0 + i * each / 8, 0.30, 0.25 * (i % 3 - 1))
    melody(t0 + 0.6, [("F#4", .7), ("A4", .7), ("D5", 1.6), ("C#5", .5), ("B4", .5), ("A4", 1.6)], 0.10, until=A("n6a") + 0.5)
    t0, end = Z("azan6") + 1.0, A("turn_senja") + 0.6
    chord_bed(t0, ["G2 D3 G3 B3", "D3 A3 D4 F#4"], (end - t0) / 2, 950, 0.55)
    melody(Z("n6b") - 1.2, [("A4", .5), ("D5", 1.8)], 0.10)

    # 7 - sunset: the tune of his freedom comes back and rests.
    t0 = A("dusk") - 1.0
    last = Z("ayat") - 1.6
    prog = ["F2 C3 F3 A3", "C3 G3 C4 E4", "D3 A3 D4 F4", "Bb2 F3 Bb3 D4"]
    n = max(4, 4 * round((last - t0) / 4 / 3.7))
    each = (last - t0) / n
    chs = [prog[i % 4] for i in range(n)]
    chord_bed(t0, chs, each, 1050, 0.62)
    arpeggio(t0, chs, each, [0, 1, 2, 3, 2, 3, 2, 1], each / 8, 0.25)
    th = [("C5", 1.2), ("A4", .4), ("G4", .6), ("F4", .6), ("G4", 2.0), (None, .8), ("A4", .6), ("C5", .6), ("D5", .8),
          ("C5", 2.2)]
    melody(A("n7") + 1.0, th, 0.09, until=Z("n7"))
    melody(A("ayat") + 0.3, th[6:] + [("A4", .5), ("G4", .5), ("F4", 1.8)], 0.12, until=last + 0.6)
    bus.add(pad([N(x) for x in "F2 C3 F3 A3 C4".split()], 6.5, 1000, 0.8, 4.6), last, 0.75)
    for i, nn in enumerate(["F2", "C3", "F3", "A3", "C4", "F4"]):
        bus.add(oud(N(nn), 4.0, 0.6), last + i * 0.09, 0.34)
    wet = hall(bus.x, 2.6, 0.40)[: len(bus.x)]
    # The call stands alone: even the reverb of the music is gone before its first word.
    q = np.arange(len(wet)) / SR
    g = np.ones(len(wet))
    for k, before in (("azan5", 0.5), ("azan6", 0.3)):
        g *= 1 - np.clip((q - A(k) + before + 0.6) / 0.6, 0, 1) * np.clip((Z(k) + 0.9 - q) / 0.3, 0, 1)
    return wet * g[:, None]


# ---------------------------------------------------------------- sound effects
def effects(tl):
    c = tl["cues"]
    A = lambda k: c[k][0]
    Z = lambda k: c[k][1]
    dry, far = Bus(tl["duration"]), Bus(tl["duration"])
    crowd = [level(decode_line(i)) for i in ("a3", "u3", "a4")]

    def bed(x, at, gain, a=1.2, b=1.2, pan=0.0):
        e = fade(np.ones(len(x)), a, b)
        dry.add(x * (e if x.ndim == 1 else e[:, None]), at, gain, pan)

    def steps(a, b, gap, kind, gain, pan=0.0):
        for x in np.arange(a, b, gap):
            dry.add(step(kind), x + rng.uniform(0, 0.03), gain * rng.uniform(0.8, 1.1), pan)

    def birds(a, b, every, gain):
        for x in np.arange(a, b, every):
            x += rng.uniform(-0.8, 0.8)
            f, pn = rng.uniform(2700, 3900), rng.uniform(-0.8, 0.8)
            for j in range(rng.integers(2, 5)):
                dry.add(chirp(f + rng.uniform(-200, 200)), x + j * 0.19, gain, pn)

    book_sounds(c, "turn_makkah", dry)

    # Makkah at noon: hot wind, people muttering; Umayyah walks up and they fall silent.
    s, e = A("turn_makkah") + 2.2, A("turn_padang") + 0.6
    bed(wind(e - s, 220, 800), s, 0.11)
    bed(murmur(A("u1") - s, crowd), s, 0.16, 1.5, 1.0)
    steps(A("come") - 1.6, Z("come") - 0.1, 0.58, "rock", 0.20, 0.25)

    # The desert: wind, a chain that shifts, his breath.
    # The wind holds its breath for the word: it would cover the soft h of "Ahad".
    s, e = A("turn_padang") + 1.8, A("turn_lorong") + 0.8
    w = wind(e - s, 260, 1000)
    q = s + np.arange(len(w)) / SR
    hush = 1 - 0.8 * np.clip((q - A("b2") + 0.9) / 0.8, 0, 1) * np.clip((Z("b2") + 0.9 - q) / 0.8, 0, 1)
    bed(w * (hush if w.ndim == 1 else hush[:, None]), s, 0.15)
    t = tt(1.0)
    dry.add(filt(noise(1.0), "low", 200) * np.exp(-t / 0.10) * 2.4, A("heat") + 0.1, 0.55)
    dry.add(clinks(7, 0.7, 1500, 2600, 0.8), A("n2a") + 2.0, 0.05, -0.2)
    dry.add(clinks(5, 0.5, 1500, 2600, 0.8), A("face") + 0.3, 0.05, -0.2)
    dry.add(breath(0.9, False), A("face") + 0.45 * (Z("face") - A("face")), 0.10)
    dry.add(breath(0.8, True), A("b2") + 0.95, 0.05)

    # The lanes: quick steps, the crowd nearer, a purse of gold.
    s, e = A("turn_lorong") + 1.9, A("turn_merdeka") + 0.6
    bed(wind(e - s, 200, 700), s, 0.07)
    bed(murmur(A("a3") - s, crowd), s, 0.13, 2.0, 0.8, 0.3)
    steps(A("walk3") - 0.8, min(Z("walk3") + 2.6, A("a3") - 0.6), 0.36, "rock", 0.15, -0.2)
    dry.add(clinks(16, 0.9, 3000, 5600), A("gold") + 0.34 * (Z("gold") - A("gold")), 0.13, 0.1)
    dry.add(clinks(9, 0.5, 3000, 5600), A("gold") + 0.62 * (Z("gold") - A("gold")), 0.10, 0.25)

    # Free: the links open and drop into the sand; doves.
    k = Z("chain") - A("chain")
    dry.add(clinks(8, 0.6, 1500, 2700), A("chain") + 0.30 * k, 0.10)
    dry.add(clinks(26, 0.55, 1200, 2500), A("chain") + 0.62 * k, 0.20)
    dry.add(filt(noise(1.0), "low", 300) * np.exp(-t / 0.05) * 2.0, A("chain") + 0.66 * k, 0.30)
    dry.add(cloth(), A("rise") + 0.4, 0.08)
    s, e = A("turn_merdeka") + 1.8, A("turn_madinah") + 0.6
    bed(wind(e - s, 250, 900), s, 0.06)
    birds(A("rise"), e - 1, 3.1, 0.018)
    for i in range(5):
        dry.add(wings(0.9, rng.uniform(8, 11)), A("doves") + 0.1 + i * 0.22, 0.13, -0.6 + i * 0.3)

    # Madinah in the evening: birds, people at work; Bilal climbs; doors and feet answer the call.
    s, e = A("turn_madinah") + 1.8, A("turn_fathu") + 0.6
    bed(wind(e - s, 250, 900), s, 0.05)
    birds(s + 0.5, A("breath") - 1, 2.8, 0.020)
    steps(A("climb") + 0.10 * (Z("climb") - A("climb")), Z("climb") - 0.4, 0.44, "rock", 0.12)
    dry.add(breath(min(1.3, Z("breath") - A("breath")), False), A("breath") + max(0, Z("breath") - A("breath") - 1.45), 0.13)
    for i in range(34):
        x = A("azan5") + 4.0 + i * 0.32 + rng.uniform(0, 0.12)
        if x < e:
            far.add(step("sand"), x, 0.045 * min(1, i / 8), rng.uniform(-0.8, 0.8))

    # The day of victory: many feet, glad voices, then everyone listens.
    s, e = A("turn_fathu") + 1.9, A("turn_senja") + 0.6
    bed(wind(e - s, 250, 900), s, 0.05)
    bed(murmur(Z("top") - s, crowd, 2300), s, 0.17, 1.5, 1.6)
    for x in np.arange(A("enter") - 0.8, A("n6a") + 4, 0.17):
        dry.add(step("sand"), x + rng.uniform(0, 0.08), 0.05, rng.uniform(-0.8, 0.8))

    # Sunset.
    s, e = A("turn_senja") + 1.8, tl["duration"]
    bed(wind(e - s, 200, 760), s, 0.09, 2, 3)
    bed(crickets(e - s), s, 0.008, 3, 3, -0.4)
    return hall(dry.x, 0.7, 0.10)[: len(dry.x)] + hall(far.x, 1.6, 0.5)[: len(far.x)]


def decode_line(lid):
    """The plain speech of one line, as raw material for the crowd."""
    _, who, segs = next(x for x in LINES if x[0] == lid)
    v = VOICES[who]
    return np.concatenate([tts(s.replace("|", ""), v[0], v[1], v[2])[0] for s, *_ in segs])


if __name__ == "__main__":
    picked = [c for c in CUTS if c in sys.argv] or list(CUTS)
    for cut in picked:
        edit, tl_name, mp3 = CUTS[cut]
        vo = calls(edit, build_voices(LINES, edit, VOICES, treat))
        vo["b2"]["gain"] = 1.2
        os.makedirs(os.path.join(ROOT, "src", "Bilal"), exist_ok=True)
        tl = build_timeline(vo, edit, os.path.join(ROOT, "src", "Bilal", tl_name))
        print(f"{cut}: {tl['duration']:.1f}s, {tl['frames']} frames")
        if "--timeline" not in sys.argv:
            mix(tl, vo, {k: v[4] for k, v in VOICES.items()}, music, effects,
                os.path.join(ROOT, "public", "bilal", mp3))
