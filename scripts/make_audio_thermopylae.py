"""Narration, music and sound effects for "Tiga Ratus di Thermopylae" (Part 1 and Part 2).

Narration: Microsoft Edge TTS (id-ID-ArdiNeural, a deep and firm male voice), needs network
access to speech.platform.bing.com. Names are respelled for the voice (SAY) so they sound
Indonesian; captions keep the usual spelling. Word timings come from the TTS word boundaries.
Music and sound effects are synthesised with numpy; the shared helpers live in
make_audio_prometheus.py.

Usage:  python3 scripts/make_audio_thermopylae.py                 (everything)
        python3 scripts/make_audio_thermopylae.py --voices-only | --sfx-only

Writes public/audio/thermopylae/*.mp3 and src/Thermopylae/audio-data.json.
"""
import asyncio
import json
import os
import subprocess
import sys

import numpy as np

sys.dont_write_bytecode = True
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import make_audio_prometheus as base  # noqa: E402
from make_audio_prometheus import (  # noqa: E402
    SR, adsr, align, bell, bp_fast, brass_note, chord, decode, duration, env, fade, hp_fast,
    lowpass, lp_fast, midi, noise, normalise, pad_note, place, pluck, quiet_point, reverb,
    stereo, t, timpani, trim_silence, trim_tail, write_wav,
)

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "public", "audio", "thermopylae")
DATA = os.path.join(ROOT, "src", "Thermopylae", "audio-data.json")
rng = np.random.default_rng(480)

VOICE = "id-ID-ArdiNeural"
# Deep and firm, medium tempo. Each line is one utterance so the melody stays natural.
NARRATOR_RATE = "-8%"
NARRATOR_PITCH = "-6Hz"
NARRATOR_CHAIN = ("highpass=f=60,equalizer=f=140:t=q:w=1:g=3,equalizer=f=2600:t=q:w=1.5:g=2,"
                  "equalizer=f=7500:t=q:w=2:g=-2,"
                  "acompressor=threshold=-22dB:ratio=3.2:attack=5:release=160:makeup=2,"
                  "aecho=0.9:0.3:38|61:0.07|0.04")

# How words are spelled for the voice; a value may be several words.
SAY = {
    "Xerxes": "Zerkses",
    "Thermopylae": "Termopilai",
    "Ephialtes": "Efi-altes",
}

# Extra silence slipped into the voice's own pauses. "|" is a beat, "||" a long beat.
PAUSE_COMMA = 0.06
PAUSE_SENTENCE = 0.0
PAUSE_BEAT = 0.3
PAUSE_LONG = 0.75
# Optional (comma, sentence) caps on the voice's own pauses, for a brisker teller; None keeps them.
PAUSE_CAP = None

# id, text, optional rate for the whole line
LINES = [
    # ---- Part 1 ----
    ("t1_s1", "Pada tahun 480 sebelum masehi, | Raja Xerxes dari Persia membawa pasukan yang sangat "
              "besar untuk menaklukkan Yunani.", None),
    ("t1_s2", "Di celah Thermopylae, | sebuah jalan sempit yang menjadi kunci Yunani, | "
              "berdiri sekelompok kecil orang yang menolak mundur.", None),
    ("t1_s3", "Raja Leonidas memimpin pasukan ini. | Baginya, Sparta tidak pernah mundur dari musuh.", None),
    ("t1_s4", "Selama dua hari, pasukan Persia menyerang berulang kali, | "
              "tetapi tidak satu pun berhasil menembus celah itu.", None),
    ("t1_s5", "Seorang penduduk lokal bernama Ephialtes menunjukkan jalan pintas di pegunungan. | "
              "Dengan itu, Persia bisa mengepung pasukan Yunani dari belakang.", None),
    ("t1_tease", "Apa yang akan dilakukan Leonidas? | Apakah ia akan mundur, | atau tetap bertahan?", None),
    ("t1_close", "Kita lanjut di part dua.", None),
    # ---- Part 2 ----
    ("t2_recap", "Sebelumnya, | tiga ratus prajurit Sparta dan sekutunya menahan pasukan Persia "
                 "di celah Thermopylae, | hingga seorang pengkhianat menunjukkan jalan pintas.", None),
    ("t2_s6a", "Sebagian besar pasukan diperintahkan mundur.", None),
    ("t2_s6b", "Tetapi Leonidas dan para prajuritnya memilih untuk tetap tinggal.", None),
    ("t2_s7", "Mereka bertempur hingga akhir, | dengan keberanian yang diingat sepanjang sejarah.", "-10%"),
    ("t2_s8", "Sparta mengirimkan pesan kepada dunia: || para prajuritnya telah memenuhi tugas mereka "
              "dengan setia pada hukum negeri.", "-10%"),
    ("t2_s9", "Dan dari celah sempit itu, || lahirlah legenda tentang keberanian yang tak pernah padam.",
     "-13%"),
]

ENDS = (",", ".", "?", "!", ":")


# ---------------------------------------------------------------- narration

async def tts(text, rate, path):
    import edge_tts

    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    c = edge_tts.Communicate(text, VOICE, rate=rate, pitch=NARRATOR_PITCH, proxy=proxy,
                             boundary="WordBoundary")
    words = []
    with open(path, "wb") as f:
        async for chunk in c.stream():
            if chunk["type"] == "audio":
                f.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                s = chunk["offset"] / 1e7
                words.append((chunk["text"], s, s + chunk["duration"] / 1e7))
    return words


def spoken(token):
    core = token.strip("".join(ENDS))
    return token.replace(core, SAY[core]) if core in SAY else token


def make_voices():
    lines = {}
    tmp = os.path.join(OUT, "_tmp.mp3")
    for lid, text, rate in LINES:
        tokens, beats = [], {}
        for tok in text.split():
            if tok in ("|", "||"):
                beats[len(tokens) - 1] = PAUSE_LONG if tok == "||" else PAUSE_BEAT
            else:
                tokens.append(tok)
        # Spoken words, each remembering which written word it belongs to.
        say_words, owner = [], []
        for k, tok in enumerate(tokens):
            for w in spoken(tok).split():
                say_words.append(w)
                owner.append(k)
        say = " ".join(say_words)
        bounds = asyncio.run(tts(say, rate or NARRATOR_RATE, tmp))
        audio, cut = trim_silence(decode(tmp))
        os.remove(tmp)
        sw = align(say, [(w, s - cut, e - cut) for w, s, e in bounds])
        words = []
        for k, tok in enumerate(tokens):
            mine = [sw[i] for i in range(len(sw)) if owner[i] == k]
            words.append({"t": tok, "s": min(w["s"] for w in mine), "e": max(w["e"] for w in mine)})

        n = len(words)
        if PAUSE_CAP:
            for k in range(n - 2, -1, -1):
                cap = PAUSE_CAP[1] if tokens[k].endswith((".", "?", "!")) else PAUSE_CAP[0]
                a, b = int(words[k]["e"] * SR), int(words[k + 1]["s"] * SR)
                cut = (b - a) - int(cap * SR)
                if cut <= 0:
                    continue
                q = quiet_point(audio, a, b)
                lo = min(max(a, q - cut // 2), b - cut)
                audio = np.concatenate([audio[:lo], audio[lo + cut:]])
                for w in words[k + 1:]:
                    w["s"] -= cut / SR
                    w["e"] -= cut / SR
        extra = [0.0] * n
        for k in range(n - 1):
            tok = tokens[k]
            if k in beats:
                extra[k] = beats[k] * (0.4 if tok.endswith((".", "?", "!")) else 1)
            elif tok.endswith((".", "?", "!")):
                extra[k] = PAUSE_SENTENCE
            elif tok.endswith((",", ":")):
                extra[k] = PAUSE_COMMA
        for k in range(n - 2, -1, -1):
            if not extra[k]:
                continue
            at = quiet_point(audio, int(words[k]["e"] * SR), int(words[k + 1]["s"] * SR))
            audio = np.concatenate([audio[:at], np.zeros(int(extra[k] * SR)), audio[at:]])
            for w in words[k + 1:]:
                w["s"] += extra[k]
                w["e"] += extra[k]
        for w in words:
            w["s"] = round(max(0.0, w["s"]), 3)
            w["e"] = round(min(len(audio) / SR, w["e"]), 3)

        phrases, cur = [], []
        for k, w in enumerate(words):
            cur.append(w)
            if k == n - 1 or k in beats or tokens[k].endswith(ENDS):
                phrases.append({"text": " ".join(x["t"] for x in cur), "s": cur[0]["s"],
                                "e": cur[-1]["e"], "words": cur})
                cur = []

        dry = np.concatenate([audio, np.zeros(int(0.7 * SR))])
        wav = os.path.join(OUT, "_dry.wav")
        write_wav(wav, dry)
        wet = trim_tail(normalise(decode(wav, NARRATOR_CHAIN)))
        os.remove(wav)
        out_wav = os.path.join(OUT, f"{lid}.wav")
        write_wav(out_wav, wet)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", out_wav, "-ac", "2", "-b:a", "192k",
                        os.path.join(OUT, f"{lid}.mp3")], check=True)
        os.remove(out_wav)
        lines[lid] = phrases
        print(f"{lid}: {len(wet) / SR:.2f}s")
    return lines


# ---------------------------------------------------------------- helpers

def write(name, x, gain=0.9):
    x = stereo(np.asarray(x, dtype=np.float64))
    peak = np.max(np.abs(x)) or 1.0
    x = x / peak * gain
    path = os.path.join(OUT, f"{name}.wav")
    write_wav(path, x.reshape(-1), channels=2)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", path, "-b:a", "192k", os.path.join(OUT, f"{name}.mp3")],
                   check=True)
    os.remove(path)
    print(f"{name}: {len(x) / SR:.1f}s")


def score(sec):
    return np.zeros((int(sec * SR), 2))


def lp_stereo(x, cutoff):
    return np.stack([lp_fast(x[:, ch], cutoff) for ch in range(2)], 1)


def bronze(freq, sec=0.6, tau=0.18, amp=1.0):
    """A bronze shield or blade ringing: inharmonic partials, quick decay."""
    tt = t(sec)
    x = sum(a * np.sin(2 * np.pi * freq * m * tt + rng.uniform(0, 6))
            for m, a in [(1, 1), (2.32, 0.6), (3.87, 0.45), (5.41, 0.3), (7.13, 0.18)])
    hit = hp_fast(noise(sec), 2000) * env(len(tt), 0.0005, 0.01) * 0.8
    return (x * env(len(tt), 0.001, tau) + hit) * amp


def drum(freq, sec=1.2, amp=1.0, skin=0.25):
    """A large frame drum: pitched body that falls a little, and a soft skin slap."""
    tt = t(sec)
    f = freq * (1 + 0.35 * np.exp(-tt / 0.025))
    body = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(tt), 0.002, 0.32)
    slap = lp_fast(noise(sec), 1200) * env(len(tt), 0.001, 0.03) * skin * 4
    return (body + slap) * amp


def crowd_voice(sec, vowel_f=(700, 1150), pitch=140, voices=24, tremble=5.0):
    """Many distant voices on one vowel: muffled war cries or a sigh of relief."""
    tt = t(sec)
    x = np.zeros(len(tt))
    for _ in range(voices):
        f0 = pitch * rng.uniform(0.8, 1.35)
        vib = 1 + 0.02 * np.sin(2 * np.pi * rng.uniform(4, 7) * tt + rng.uniform(0, 6))
        ph = 2 * np.pi * np.cumsum(f0 * vib) / SR
        saw = sum(np.sin(k * ph) / k for k in range(1, 18))
        x += saw * (0.7 + 0.3 * np.sin(2 * np.pi * tremble * rng.uniform(0.5, 1.5) * tt + rng.uniform(0, 6)))
    x /= voices
    f1, f2 = vowel_f
    y = bp_fast(x, f1 * 0.7, f1 * 1.3) + 0.6 * bp_fast(x, f2 * 0.8, f2 * 1.25)
    breath = bp_fast(noise(sec), 400, 3000) * 0.15
    return lp_fast(y + breath, 2400)


# ---------------------------------------------------------------- sound effects

def make_sfx():
    # Thousands of feet: dense, soft thuds with a slow left-right sway (loops).
    sec = 12
    x = score(sec)
    for _ in range(2600):
        at = rng.uniform(0, sec - 0.2)
        d = 0.12
        thud = lp_fast(noise(d), rng.uniform(140, 260)) * env(int(d * SR), 0.004, 0.03)
        place(x, thud * rng.uniform(0.3, 1.0), at, rng.uniform(0.15, 0.85))
    pulse = 0.75 + 0.25 * np.sin(2 * np.pi * t(sec) / 0.9) ** 2  # the gait of the columns
    x *= pulse[:, None]
    dust = bp_fast(noise(sec), 300, 2000) * 0.08
    write("sfx_march", fade(x + stereo(dust), 1.0, 1.0), 0.6)

    # Far war drums: a slow heavy pattern, low-passed by distance (loops).
    sec = 8
    x = score(sec)
    beat = 0.5
    pattern = [1, 0, 0.6, 0, 1, 0, 0.6, 0.4, 1, 0, 0.6, 0, 1, 0.5, 0.8, 0.6]
    for k, a in enumerate(pattern):
        if a:
            place(x, drum(midi(36) * rng.uniform(0.98, 1.02), 1.2, a), k * beat, 0.45)
    x = lp_stereo(x, 700)
    write("sfx_drums_far", fade(reverb(x, 2.5, 0.9, 0.45), 0.5, 0.8), 0.6)

    # Hot summer wind: wide airy noise with slow gusts (loops).
    sec = 14
    tt = t(sec)
    n = noise(sec)
    cut = 900 + 700 * np.sin(2 * np.pi * tt / 5.5) ** 2
    w = lowpass(n, cut) - lowpass(n, cut * 0.25)
    gust = 0.5 + 0.5 * np.sin(2 * np.pi * tt / 7 + 0.5) ** 2
    sand = hp_fast(noise(sec), 4000) * 0.12 * gust
    write("sfx_wind_hot", fade(stereo((w + sand) * gust, 0.4) + stereo(np.roll(w, 7000) * gust * 0.7, 0.6),
                               1.5, 1.5), 0.5)

    # Shields touching: a few soft bronze knocks in the silence.
    sec = 6
    x = score(sec)
    for at in [0.4, 1.3, 1.55, 2.6, 3.4, 3.62, 4.6, 5.2]:
        place(x, bronze(rng.uniform(380, 520), 0.8, 0.22, rng.uniform(0.25, 0.6)), at, rng.uniform(0.25, 0.75))
    write("sfx_shields", fade(reverb(x, 2.2, 0.7, 0.4), 0, 0.5), 0.5)

    # Firm steps on gravel: heavy heel, then a crunch.
    sec = 4
    x = score(sec)
    for k in range(5):
        at = 0.2 + k * 0.7
        d = 0.35
        heel = lp_fast(noise(d), 220) * env(int(d * SR), 0.003, 0.05) * 3
        crunch = bp_fast(noise(d), 1500, 6000) * env(int(d * SR), 0.02, 0.06)
        place(x, heel + crunch * 0.6, at, 0.4 + 0.05 * k)
    write("sfx_steps_firm", fade(reverb(x, 1.5, 0.4, 0.25), 0, 0.3), 0.6)

    # Battle in rhythm: clang of blades on shields and dull shield thuds, in waves (loops).
    sec = 12
    x = score(sec)
    bpm = 132
    step = 60 / bpm / 2
    k = 0
    while k * step < sec - 0.6:
        wave = 0.55 + 0.45 * np.sin(2 * np.pi * (k * step) / 3.0) ** 2  # attacks come and go
        if k % 2 == 0:
            place(x, drum(midi(41), 0.4, 0.9 * wave, 0.5), k * step, rng.uniform(0.3, 0.7))
        if rng.random() < 0.75 * wave:
            place(x, bronze(rng.uniform(500, 900), 0.5, 0.12, rng.uniform(0.3, 0.8) * wave), k * step + rng.uniform(0, 0.03),
                  rng.uniform(0.2, 0.8))
        k += 1
    write("sfx_clash", fade(reverb(x, 1.6, 0.5, 0.3), 0.2, 0.6), 0.75)

    # Muffled war cries from the distance.
    sec = 4
    cry = crowd_voice(sec, (680, 1100), 150, 30, 3.0) * adsr(int(sec * SR), 0.5, 1.5)
    write("sfx_cries", fade(reverb(lp_fast(cry, 1500), 2.0, 0.8, 0.45), 0.2, 1.0), 0.45)

    # A sigh of relief from many men: breathy "haaa" falling away.
    sec = 3
    tt = t(sec)
    sigh = bp_fast(noise(sec), 300, 1800) * np.exp(-tt / 0.9) * np.clip(tt / 0.15, 0, 1)
    sigh += crowd_voice(sec, (600, 1000), 110, 16, 2.0) * np.exp(-tt / 0.6) * np.clip(tt / 0.2, 0, 1) * 0.4
    write("sfx_sigh", fade(reverb(sigh, 1.5, 0.5, 0.3), 0, 0.6), 0.45)

    # Faint whispers: syllables of breath noise through changing formants.
    sec = 6
    x = score(sec)
    at = 0.3
    while at < sec - 0.6:
        d = rng.uniform(0.08, 0.2)
        f = rng.uniform(1500, 4500)
        syl = bp_fast(noise(d + 0.05), f * 0.8, f * 1.25) * np.sin(np.pi * np.linspace(0, 1, int((d + 0.05) * SR))) ** 2
        place(x, syl * rng.uniform(0.3, 0.8), at, 0.3 if rng.random() < 0.5 else 0.7)
        at += d + (rng.uniform(0.3, 0.9) if rng.random() < 0.25 else rng.uniform(0.03, 0.08))
    write("sfx_whisper", fade(reverb(x, 1.8, 0.6, 0.45), 0.3, 0.8), 0.35)

    # Careful steps on loose stones.
    sec = 7
    x = score(sec)
    for k in range(9):
        at = 0.3 + k * 0.72 + rng.uniform(-0.05, 0.05)
        d = 0.3
        step_ = lp_fast(noise(d), 400) * env(int(d * SR), 0.01, 0.04)
        pebbles = np.zeros(int(d * SR))
        for _ in range(6):
            s = rng.integers(0, int(0.2 * SR))
            pebbles[s:s + 600] += bronze(rng.uniform(2200, 4200), 600 / SR, 0.004, rng.uniform(0.05, 0.2))[:600]
        place(x, step_ + pebbles, at, 0.4 + 0.03 * k)
    write("sfx_stones", fade(reverb(x, 1.6, 0.5, 0.35), 0, 0.4), 0.5)

    # Campfire (loops).
    sec = 10
    tt = t(sec)
    roar = lp_fast(noise(sec), 500) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.4 * tt) ** 2) * 0.35
    crack = np.zeros(len(tt))
    for _ in range(170):
        s = rng.integers(0, len(tt) - 3000)
        crack[s:s + 400] += noise(400 / SR) * env(400, 0.0005, 0.002) * rng.uniform(0.2, 1)
    for _ in range(14):
        s = rng.integers(0, len(tt) - 3000)
        crack[s:s + 2400] += lp_fast(noise(2400 / SR), 2500) * env(2400, 0.001, 0.008) * rng.uniform(1, 2)
    write("sfx_fire", fade(stereo(roar + hp_fast(crack, 1200), 0.5), 0.8, 0.8), 0.55)

    # Slow-motion clashes: deep, stretched clangs that ring and grow fainter.
    sec = 11
    x = score(sec)
    for k, at in enumerate([0.3, 1.5, 2.6, 3.9, 5.1, 6.6, 8.0]):
        a = 1.0 - k * 0.12
        place(x, bronze(rng.uniform(140, 210), 3.0, 1.1, a), at, 0.3 + 0.07 * k)
        place(x, lp_fast(noise(1.5), 180) * env(int(1.5 * SR), 0.01, 0.4) * a * 1.5, at, 0.5)
    write("sfx_slow_clash", fade(reverb(x, 3.5, 1.3, 0.5), 0.05, 1.5), 0.75)

    # Sun glinting on a shield: a tiny high shimmer.
    x = score(1.8)
    for k, m in enumerate([96, 100, 103]):
        place(x, bell(midi(m), 1.5, 0.35) * (0.6 - k * 0.12), k * 0.06, 0.4 + 0.1 * k)
    write("sfx_glint", fade(reverb(x, 1.5, 0.5, 0.4), 0, 0.5), 0.35)

    # Dust in the empty pass: wind with sand hiss (loops).
    sec = 14
    tt = t(sec)
    n = noise(sec)
    cut = 500 + 500 * np.sin(2 * np.pi * tt / 4.5) ** 2
    w = lowpass(n, cut) - lowpass(n, cut * 0.3)
    gust = 0.45 + 0.55 * np.sin(2 * np.pi * tt / 6.3 + 1) ** 2
    hiss = hp_fast(noise(sec), 3500) * 0.18 * gust ** 2
    write("sfx_dust", fade(stereo((w + hiss) * gust, 0.45) + stereo(np.roll(w, 11000) * gust * 0.6, 0.55), 1.5, 1.5),
          0.5)

    # A heavy hit for titles and cuts.
    sec = 2.5
    tt = t(sec)
    boom = np.sin(2 * np.pi * np.cumsum(55 * (1 + 0.6 * np.exp(-tt / 0.05))) / SR) * env(len(tt), 0.002, 0.6)
    write("sfx_thump", fade(reverb(boom + lp_fast(noise(sec), 300) * env(len(tt), 0.001, 0.04) * 2, 2.0, 0.7, 0.3),
                            0, 0.8), 0.8)

    # Paper rustle for the torn-paper transitions.
    sec = 1.2
    tt = t(sec)
    rustle = bp_fast(noise(sec), 1500, 9000) * np.sin(np.pi * np.clip(tt / 0.9, 0, 1)) ** 2
    crinkle = np.zeros(len(tt))
    for _ in range(45):
        s = rng.integers(0, int(0.95 * SR))
        crinkle[s:s + 200] += noise(200 / SR) * env(200, 0.0003, 0.0015) * rng.uniform(0.3, 1)
    tear = bp_fast(noise(sec), 800, 4000) * env(len(tt), 0.25, 0.25) * 0.6
    write("sfx_paper", fade(rustle * 0.5 + hp_fast(crinkle, 2500) + tear, 0.02, 0.2), 0.55)


# ---------------------------------------------------------------- music

def drone(sec, notes, amp=1.0, wobble=9):
    tt = t(sec)
    x = sum(a * np.sin(2 * np.pi * midi(m) * tt) for m, a in notes)
    return x * (0.8 + 0.2 * np.sin(2 * np.pi * tt / wobble)) * amp


def make_music():
    # The army: a heavy ostinato of low brass and drums in D Phrygian, under the heat.
    sec = 22
    x = score(sec)
    x += stereo(drone(sec, [(38, 1), (45, 0.5)], 0.12) * adsr(int(sec * SR), 2, 2))
    bar = 2.4
    for b in range(int(sec / bar)):
        at = b * bar
        place(x, drum(midi(38), 1.4, 0.9), at, 0.5)
        place(x, drum(midi(38), 1.0, 0.5), at + 0.6, 0.5)
        place(x, drum(midi(43), 1.0, 0.6), at + 1.2, 0.45)
        place(x, drum(midi(38), 1.0, 0.4), at + 1.8, 0.55)
        root = [50, 51, 50, 48][b % 4]
        for f in [midi(root - 12), midi(root - 5)]:
            place(x, brass_note(f, bar * 0.95, 0.3, 0.6) * 0.5, at, 0.5)
    write("mus_army", fade(reverb(x, 2.5, 0.9, 0.35), 1.5, 2.5), 0.8)

    # The pass: near silence, then low strings rise, noble and still (D minor).
    sec = 28
    x = score(sec)
    for start, ch, length in [(3.0, chord(50, "min"), 8), (10.5, chord(46, "maj"), 8), (18, chord(48, "maj"), 9)]:
        for f in ch + [ch[0] / 2]:
            place(x, pad_note(f, length, 3.0, 3.0, 0.3) * 0.2, start, 0.5)
    for k, m in enumerate([62, 65, 69, 67, 65, 64, 62]):
        place(x, brass_note(midi(m), 2.4, 0.6, 1.0) * 0.18, 6 + k * 2.6, 0.55)
    write("mus_pass", fade(reverb(x, 3.5, 1.3, 0.45), 2.0, 3.0), 0.75)

    # Leonidas: a calm horn over a held fifth, with slow heartbeat drums.
    sec = 22
    x = score(sec)
    x += stereo(drone(sec, [(38, 1), (45, 0.6), (50, 0.3)], 0.12) * adsr(int(sec * SR), 2.5, 3))
    at = 2.0
    for m, d in [(62, 2.4), (69, 1.9), (67, 1.4), (65, 2.9), (64, 1.9), (62, 3.6)]:
        place(x, brass_note(midi(m), d + 0.8, 0.5, 1.0) * 0.32, at, 0.5)
        at += d
    for at in np.arange(1.0, sec - 2, 1.6):
        place(x, drum(midi(36), 1.0, 0.35), at, 0.5)
    write("mus_leonidas", fade(reverb(x, 3.0, 1.1, 0.4), 1.5, 3.0), 0.75)

    # Days of defence: driving drums and a low ostinato, attacks surging and pulling back.
    sec = 20
    x = score(sec)
    bpm = 132
    beat = 60 / bpm
    for k in range(int(sec / beat)):
        at = k * beat
        surge = 0.6 + 0.4 * np.sin(2 * np.pi * at / 6.0) ** 2
        place(x, drum(midi(38), 0.8, 0.8 * surge), at, 0.5)
        if k % 2:
            place(x, drum(midi(45), 0.5, 0.45 * surge, 0.6), at + beat / 2, 0.4)
        note = [38, 38, 41, 38, 43, 41, 40, 37][k % 8]
        place(x, pluck(midi(note), 0.5, 0.99, 0.6) * 0.5 * surge, at, 0.55)
    for start in [0, 5, 10, 15]:
        for f in chord(50, "min"):
            place(x, brass_note(f, 4.6, 0.4, 1.0) * 0.18, start, 0.5)
    write("mus_battle", fade(reverb(x, 2.0, 0.7, 0.3), 0.5, 2.0), 0.8)

    # Betrayal: tense pulses, a dissonant low cluster and a heartbeat.
    sec = 22
    x = score(sec)
    tt = t(sec)
    cluster = (np.sin(2 * np.pi * midi(38) * tt) + 0.7 * np.sin(2 * np.pi * midi(39) * tt)
               + 0.4 * np.sin(2 * np.pi * midi(44) * tt)) * (0.7 + 0.3 * np.sin(2 * np.pi * tt / 3.1))
    x += stereo(cluster * 0.1 * adsr(len(tt), 2.0, 2.0))
    for at in np.arange(0.8, sec - 1, 0.9):
        place(x, drum(midi(33), 0.6, 0.5), at, 0.5)
        place(x, drum(midi(33), 0.5, 0.3), at + 0.22, 0.5)
    for k, at in enumerate(np.arange(2.0, sec - 2, 2.2)):
        place(x, pluck(midi([74, 75, 74, 70][k % 4]), 1.6, 0.995, 0.5) * 0.25, at, 0.3 + 0.4 * (k % 2))
    write("mus_tense", fade(reverb(x, 2.5, 0.9, 0.4), 1.0, 2.0), 0.75)

    # The decision: everything falls away to one low note.
    sec = 26
    x = score(sec)
    for f in chord(50, "min") + [midi(38)]:
        place(x, pad_note(f, 10, 2.5, 6.0, 0.3) * 0.2, 0.0, 0.5)
    tt = t(sec)
    low = np.sin(2 * np.pi * midi(38) * tt) + 0.4 * np.sin(2 * np.pi * midi(50) * tt)
    low *= adsr(len(tt), 4.0, 4.0) * (0.85 + 0.15 * np.sin(2 * np.pi * tt / 7))
    x += stereo(low * 0.16)
    for k, m in enumerate([69, 67, 65]):
        place(x, brass_note(midi(m), 3.0, 0.8, 1.6) * 0.16, 1.0 + k * 3.0, 0.5)
    write("mus_low", fade(reverb(x, 3.5, 1.4, 0.45), 1.0, 4.0), 0.75)

    # The last stand: slow drums and rising horns that swell, then stop dead.
    sec = 18
    x = score(sec)
    for k, at in enumerate(np.arange(0.5, 13.5, 1.5)):
        place(x, timpani(midi(38), 2.0, 0.5 + k * 0.05), at, 0.5)
    for start, ch in [(0.5, chord(50, "min")), (4.0, chord(46, "maj")), (7.5, chord(48, "maj")),
                      (11.0, chord(50, "maj"))]:
        for f in ch + [ch[0] / 2]:
            place(x, brass_note(f, 3.9, 0.8, 0.8) * (0.16 + start * 0.012), start, 0.5)
            place(x, pad_note(f * 2, 3.9, 1.0, 1.0, 0.25) * 0.1, start, 0.5)
    x[int(14.6 * SR):] *= np.linspace(1, 0, len(x) - int(14.6 * SR))[:, None] ** 4
    write("mus_last", fade(reverb(x, 3.0, 1.1, 0.4), 1.0, 0.1), 0.8)

    # Tribute: soft lyre and strings in D major, respectful.
    sec = 26
    x = score(sec)
    prog = [(chord(50, "maj"), 0), (chord(55, "maj"), 6), (chord(52, "min"), 12), (chord(57, "maj"), 18)]
    for ch, start in prog:
        for f in ch + [ch[0] / 2]:
            place(x, pad_note(f, 7.0, 2.0, 2.5, 0.25) * 0.14, start + 1.0, 0.5)
        for k in range(8):
            f = ch[k % 3] * (2 if k > 3 else 1)
            place(x, pluck(f, 2.0, 0.996, 0.7) * 0.28, start + 1.0 + k * 0.7, 0.35 + 0.04 * k)
    write("mus_honor", fade(reverb(x, 3.5, 1.3, 0.45), 2.0, 3.0), 0.75)

    # The end: one long note that fades.
    sec = 10
    x = score(sec)
    for f, a in [(midi(50), 1), (midi(62), 0.5), (midi(57), 0.35)]:
        place(x, pad_note(f, 9.0, 0.8, 6.0, 0.25) * 0.25 * a, 0.0, 0.5)
    place(x, bell(midi(74), 7.0, 2.6) * 0.12, 0.05, 0.5)
    write("mus_end", fade(reverb(x, 4.0, 1.6, 0.45), 0.3, 4.0), 0.7)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    os.makedirs(os.path.dirname(DATA), exist_ok=True)
    base.rng = rng  # the shared helpers draw their noise from our seed
    data = json.load(open(DATA)) if os.path.exists(DATA) else {"durations": {}, "lines": {}}
    if "--sfx-only" not in sys.argv:
        data["lines"] = make_voices()
    if "--voices-only" not in sys.argv:
        make_sfx()
        make_music()
    data["durations"] = {f[:-4]: round(duration(os.path.join(OUT, f)), 3)
                         for f in sorted(os.listdir(OUT)) if f.endswith(".mp3")}
    with open(DATA, "w") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=1)
    print(json.dumps({k: v for k, v in data["durations"].items() if k.startswith("t")}, indent=1))
