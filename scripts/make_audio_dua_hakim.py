"""Narration, dialogue, sound effects and music for the DuaHakim video
("Dua Hakim, Satu Kebijaksanaan").

Voices: Microsoft Edge TTS, Indonesian neural voices (id-ID-GadisNeural for the narrator,
id-ID-ArdiNeural for every man). Each man gets his own pitch, formant shift and room, so the
four of them sound like different people. Needs network access to speech.platform.bing.com.
Sound effects and music are synthesised with numpy/scipy; they need nothing else but ffmpeg.

Usage (from the project root):
  python3 scripts/make_audio_dua_hakim.py --voices   # TTS -> public/dua-hakim/*.mp3, src/DuaHakim/audio-data.json
  node scripts/export_dua_hakim_timeline.ts          # timeline.json + subtitles (.srt) from the scene plan
  python3 scripts/make_audio_dua_hakim.py --sfx --music   # effects, and a score fitted to timeline.json
"""
import asyncio
import json
import os
import re
import subprocess
import sys
import wave

import numpy as np
from scipy import signal

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
OUT = os.path.join(ROOT, "public", "dua-hakim")
DATA = os.path.join(ROOT, "src", "DuaHakim", "audio-data.json")
TIMELINE = os.path.join(OUT, "timeline.json")
SR = 44100
rng = np.random.default_rng(21)

GADIS = "id-ID-GadisNeural"
ARDI = "id-ID-ArdiNeural"

# who: (voice, rate, pitch, formant factor, colour chain)
# The formant factor resamples the voice (asetrate) and restores its tempo, so the throat
# sounds bigger (<1) or smaller (>1) without changing timing.
CHARACTERS = {
    # Storyteller: warm and close, pitched a little low.
    "narator": (GADIS, "-8%", "-14Hz", 0.95,
                "highpass=f=60,equalizer=f=200:t=q:w=1:g=3,equalizer=f=3500:t=q:w=1.5:g=1,"
                "acompressor=threshold=-22dB:ratio=3:attack=5:release=150:makeup=2"),
    # Nabi Dawud: king and judge, very deep, slow and full.
    "dawud": (ARDI, "-14%", "-10Hz", 0.85,
              "highpass=f=50,equalizer=f=130:t=q:w=1:g=5,equalizer=f=2600:t=q:w=1:g=-2,"
              "acompressor=threshold=-21dB:ratio=3:attack=8:release=200:makeup=2"),
    # Sulaiman: young, calm and clear.
    "sulaiman": (ARDI, "-7%", "+1Hz", 1.0,
                 "highpass=f=90,equalizer=f=2800:t=q:w=1:g=2,"
                 "acompressor=threshold=-22dB:ratio=2.5:attack=6:release=150:makeup=2"),
    # Pak Hamid: an old farmer. Thin, nasal and a little shaky, nothing like the king.
    "hamid": (ARDI, "-2%", "+6Hz", 0.98,
              "vibrato=f=5.5:d=0.06,highpass=f=190,lowpass=f=5200,equalizer=f=1400:t=q:w=1:g=5,"
              "equalizer=f=250:t=q:w=1:g=-4,"
              "acompressor=threshold=-20dB:ratio=3.5:attack=4:release=120:makeup=2"),
    # Pak Yusuf: the shepherd, younger and lighter.
    "yusuf": (ARDI, "-3%", "+3Hz", 1.07,
              "highpass=f=110,equalizer=f=1800:t=q:w=1:g=2,"
              "acompressor=threshold=-22dB:ratio=3:attack=5:release=120:makeup=2"),
}

# Words the voices should say the Arabic way (text on screen keeps the usual spelling).
SAY_AS = [("Allah", "Alloh")]

# Rooms: a hint of space so voices belong to the scene.
ROOMS = {
    "dekat": "aecho=0.9:0.3:24|41:0.08|0.05",  # narrator
    "luar": "aecho=0.9:0.25:30:0.05",  # outdoors, in the garden
    "balairung": "aecho=0.85:0.5:60|110|190:0.18|0.12|0.07",  # stone audience hall
}

# id, who, room, [(text, pause after in s, rate override or None, text for TTS or None), ...]
LINES = [
    ("n00_judul", "narator", "dekat", [("Dua Hakim, Satu Kebijaksanaan.", 0, "-14%", None)]),
    # 1. Garden in the morning
    ("n01_kebun", "narator", "dekat", [
        ("Di sebuah negeri, ada kebun yang dulu rimbun dan berbuah lebat.", 0, None, None)]),
    ("n02_rusak", "narator", "dekat", [
        ("Suatu pagi, pemiliknya, Pak Hamid, datang dan mendapati kebunnya porak-poranda.", 0, None, None)]),
    ("d01_hamid", "hamid", "luar", [
        ("Siapa yang melakukan ini?", 0.55, "-2%", None),
        ("Semua tanamanku hancur dalam semalam...", 0, "-12%", None)]),
    # 2. The complaint at the palace
    ("n03_istana", "narator", "dekat", [
        ("Pak Hamid pun mengadu kepada Nabi Dawud.", 0.5, None, None),
        ("Tak lama kemudian, Pak Yusuf, sang gembala, datang bersama kambingnya.", 0, None, None)]),
    ("d02_yusuf", "yusuf", "balairung", [
        ("Wahai Nabi, semalam kambing-kambingku lepas dari kandangnya.", 0.4, None, None),
        ("Aku tidak tahu bahwa mereka masuk ke kebun Pak Hamid.", 0.5, None, None),
        ("Aku mohon maaf.", 0, "-10%", None)]),
    ("d03_dawud", "dawud", "balairung", [
        ("Kerusakan itu nyata, dan keadilan harus ditegakkan.", 0.55, None, None),
        ("Pak Hamid berhak mendapat ganti rugi atas kebunnya.", 0, None, None)]),
    # 3. Dawud's ruling
    ("d04_dawud", "dawud", "balairung", [
        ("Nilai kerusakan kebun itu setara dengan kambing-kambing milik Pak Yusuf.", 0.55, None, None),
        ("Maka kambing-kambing itu harus diserahkan kepada Pak Hamid sebagai ganti rugi.", 0, None, None)]),
    ("d05_hamid", "hamid", "balairung", [
        ("Baiklah, Nabi.", 0.6, "-10%", None),
        ("Keadilan memang harus begitu.", 0, "-8%", None)]),
    ("n04_sulaiman", "narator", "dekat", [
        ("Keputusan itu tampak adil, tetapi tidak semua orang merasa lega.", 0.55, None, None),
        ("Di sudut ruangan, Sulaiman memperhatikan dengan saksama.", 0, None, None)]),
    # 4. Sulaiman speaks
    ("d06_sulaiman", "sulaiman", "balairung", [
        ("Ayahanda, izinkan aku menyampaikan pendapat.", 0.6, None, None),
        ("Kambing itu memang bisa menjadi ganti rugi, tetapi bukankah pemilik kebun akan kehilangan "
         "hasil kebunnya sampai tanamannya pulih?", 0.55, None, None),
        ("Dan Pak Yusuf kehilangan seluruh kambingnya, padahal ia tidak sengaja.", 0, None, None)]),
    ("d07_sulaiman", "sulaiman", "balairung", [
        ("Bagaimana kalau kambing-kambing itu diserahkan sementara kepada Pak Hamid?", 0.6, None, None),
        ("Ia boleh mengambil susu dan anak-anaknya untuk menggantikan hasil kebunnya.", 0.55, None, None),
        ("Sementara itu, Pak Yusuf merawat kebun sampai pulih seperti semula.", 0.55, None, None),
        ("Setelah itu, kambing-kambing dikembalikan kepada pemiliknya.", 0, None, None)]),
    ("n05_hikmah", "narator", "dekat", [
        ("Dawud merenungkan usul putranya.", 0.55, None, None),
        ("Dalam ayat Al-Qur'an, Allah memuji pemahaman Sulaiman dan menegaskan bahwa keduanya "
         "dianugerahi hikmah dan ilmu.", 0, None,
         "Dalam ayat Al-Quran, Allah memuji pemahaman Sulaiman dan menegaskan bahwa keduanya "
         "dianugerahi hikmah dan ilmu.")]),
    # 5. The shared decision
    ("d08_dawud", "dawud", "balairung", [
        ("Putraku benar.", 0.6, None, None),
        ("Keputusan ini lebih baik bagi kalian berdua.", 0.65, None, None),
        ("Pak Hamid, kambing ini kini menjadi milikmu untuk sementara.", 0.4, None, None),
        ("Ambillah manfaatnya dengan baik.", 0.65, None, None),
        ("Pak Yusuf, perbaikilah kebun itu dengan sepenuh hati.", 0, None, None)]),
    ("d09_hamid", "hamid", "balairung", [
        ("Terima kasih, Nabi.", 0.45, "-8%", None),
        ("Aku tak menyangka akan ada jalan yang sebaik ini.", 0, None, None)]),
    ("d10_yusuf", "yusuf", "balairung", [
        ("Aku akan memperbaiki setiap batangnya, Nabi.", 0, "-6%", None)]),
    # 6. The garden recovers
    ("n06_waktu", "narator", "dekat", [
        ("Waktu berjalan.", 0.6, "-12%", None),
        ("Kebun itu pun pulih.", 0, "-10%", None)]),
    ("n07_kembali", "narator", "dekat", [
        ("Ketika semuanya kembali seperti semula, kambing-kambing dikembalikan kepada pemiliknya.", 0, None,
         None)]),
    ("n08_pelajaran", "narator", "dekat", [
        ("Pelajaran dari kisah ini sederhana:", 0.5, "-10%", None),
        ("keadilan tidak selalu berarti hukuman yang paling berat.", 0.7, None, None),
        ("Kadang, keadilan yang bijak adalah yang memulihkan kedua belah pihak.", 0, "-10%", None)]),
    # 7. Closing
    ("n09_penutup", "narator", "dekat", [
        ("Dan Allah lebih mengetahui kebenaran di balik setiap perkara.", 0, "-14%", None)]),
]

# Lines whose speaker's mouth (or, for the prophets, glow) follows the voice.
ENVELOPE_FOR = {"hamid", "yusuf", "dawud", "sulaiman"}
TARGET_RMS_DB = -19.0
MAX_CHUNK = 64  # characters per subtitle chunk before a long sentence is split at a comma


# ---------------------------------------------------------------- voices

async def tts(voice, rate, pitch, text, path):
    import edge_tts

    proxy = os.environ.get("HTTPS_PROXY") or os.environ.get("https_proxy")
    c = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary="WordBoundary", proxy=proxy)
    audio = bytearray()
    words = []
    async for ch in c.stream():
        if ch["type"] == "audio":
            audio += ch["data"]
        elif ch["type"] == "WordBoundary":
            words.append((ch["offset"] / 1e7, (ch["offset"] + ch["duration"]) / 1e7, ch["text"]))
    with open(path, "wb") as fh:
        fh.write(audio)
    return words


def decode(path, af=None):
    cmd = ["ffmpeg", "-v", "error", "-i", path]
    if af:
        cmd += ["-af", af]
    cmd += ["-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
    out = subprocess.run(cmd, capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype=np.float32).astype(np.float64)


def write_wav(path, x, channels=1):
    x = np.clip(x, -1, 1)
    with wave.open(path, "wb") as w:
        w.setnchannels(channels)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((x * 32767).astype("<i2").tobytes())


def to_mp3(name, x, channels=1, bitrate="192k"):
    wav = os.path.join(OUT, f"_{name}.wav")
    write_wav(wav, x, channels)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", wav, "-ac", "2", "-b:a", bitrate,
                    os.path.join(OUT, f"{name}.mp3")], check=True)
    os.remove(wav)


def lead_trail(x, thresh_db=-45):
    idx = np.where(np.abs(x) > 10 ** (thresh_db / 20))[0]
    if len(idx) == 0:
        return 0, len(x)
    pad = int(0.03 * SR)
    return max(0, idx[0] - pad), min(len(x), idx[-1] + pad)


def normalise(x):
    frame = int(0.03 * SR)
    n = len(x) // frame
    rms = np.sqrt(np.mean(x[: n * frame].reshape(n, frame) ** 2, axis=1) + 1e-12)
    voiced = rms[rms > np.max(rms) * 0.1]
    level = np.sqrt(np.mean(voiced ** 2)) if len(voiced) else 1e-3
    x = x * (10 ** (TARGET_RMS_DB / 20) / level)
    return np.tanh(x * 1.1) / np.tanh(1.1) * 0.95 if np.max(np.abs(x)) > 0.9 else x


def envelope(x, fps=30):
    """Openness per video frame, 0..1 (mouth for the men, glow for the prophets)."""
    hop = SR // fps
    n = len(x) // hop + 1
    xs = np.pad(x, (0, n * hop - len(x)))
    rms = np.sqrt(np.mean(xs.reshape(n, hop) ** 2, axis=1))
    ref = np.percentile(rms[rms > 0], 90) if np.any(rms > 0) else 1
    e = np.clip(rms / (ref + 1e-9), 0, 1)
    e = np.convolve(e, [0.25, 0.5, 0.25], mode="same")
    e[e < 0.12] = 0
    return [round(float(v), 2) for v in e]


def split_chunks(text):
    """Split a long sentence at commas/colons into subtitle-sized chunks: [(start_char, end_char)]."""
    if len(text) <= MAX_CHUNK:
        return [(0, len(text))]
    cuts = [m.end() for m in re.finditer(r"[,:;?]\s", text)]
    chunks, start = [], 0
    for i, c in enumerate(cuts):
        nxt = cuts[i + 1] if i + 1 < len(cuts) else len(text)
        # Cut here if the chunk so far is long enough, or the next piece would overflow.
        if c - start >= 22 and (nxt - start > MAX_CHUNK or len(text) - c <= MAX_CHUNK):
            chunks.append((start, c))
            start = c
    chunks.append((start, len(text)))
    return chunks


def word_times(text, words):
    """Character position -> time, by finding each spoken word in the text in order."""
    pos, marks = 0, []
    low = text.lower()
    for t0, _t1, w in words:
        i = low.find(w.lower(), pos)
        if i < 0:
            continue
        marks.append((i, t0))
        pos = i + len(w)
    return marks


def make_voices():
    data = {}
    tmp = os.path.join(OUT, "_tts.mp3")
    for lid, who, room, sentences in LINES:
        voice, rate, pitch, formant, chain = CHARACTERS[who]
        parts, segs, cursor = [], [], 0.0
        for si, (text, pause, seg_rate, say) in enumerate(sentences):
            say = say or text
            for word, spoken in SAY_AS:
                say = re.sub(rf"\b{word}\b", spoken, say)
            words = asyncio.run(tts(voice, seg_rate or rate, pitch, say, tmp))
            x = decode(tmp)
            a, b = lead_trail(x)
            x = x[a:b]
            shift = a / SR
            marks = word_times(say, words)
            length = len(x) / SR
            disp_chunks = split_chunks(text)
            say_chunks = split_chunks(say) if len(split_chunks(say)) == len(disp_chunks) else disp_chunks
            for ci, ((ds, de), (ss, _se)) in enumerate(zip(disp_chunks, say_chunks)):
                t0 = 0.0
                if ci > 0:
                    later = [t for c, t in marks if c >= ss]
                    t0 = (later[0] - shift) if later else length * ss / max(1, len(say))
                segs.append({"s": si, "text": text[ds:de].strip(), "t0": round(cursor + max(0, t0), 3)})
            parts.append(x)
            cursor += length
            if pause:
                parts.append(np.zeros(int(pause * SR)))
                cursor += pause
        os.remove(tmp)
        dry = np.concatenate(parts)
        # End times: each chunk lasts until the next one starts (or the line ends).
        for i, s in enumerate(segs):
            s["t1"] = round(segs[i + 1]["t0"] if i + 1 < len(segs) else cursor, 3)
        af = chain + "," + ROOMS[room]
        if formant != 1.0:
            af = f"asetrate={int(SR * formant)},aresample={SR},atempo={1 / formant:.5f}," + af
        dry_tail = np.concatenate([dry, np.zeros(int(0.6 * SR))])
        wav = os.path.join(OUT, "_dry.wav")
        write_wav(wav, dry_tail)
        wet = normalise(decode(wav, af))
        os.remove(wav)
        _a, b = lead_trail(wet, -55)
        wet = wet[:b]
        to_mp3(lid, wet)
        entry = {"who": who, "dur": round(len(wet) / SR, 3), "speech": round(cursor, 3), "segs": segs}
        if who in ENVELOPE_FOR:
            entry["env"] = envelope(dry)
        data[lid] = entry
        print(f"{lid:15s} {who:9s} {entry['dur']:6.2f}s  {len(segs)} subtitle chunks")
    return data


# ---------------------------------------------------------------- synthesis helpers

def t(sec):
    return np.arange(int(sec * SR)) / SR


def noise(sec):
    return rng.standard_normal(int(sec * SR))


def bp(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], btype="band", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def lp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype="low", fs=SR, output="sos"), x)


def hp(x, f, order=2):
    return signal.sosfilt(signal.butter(order, f, btype="high", fs=SR, output="sos"), x)


def env(n, attack, tau):
    tt = np.arange(n) / SR
    return np.clip(tt / max(attack, 1e-4), 0, 1) * np.exp(-np.maximum(tt - attack, 0) / tau)


def fade(x, fin=0.05, fout=0.3):
    n = len(x)
    e = np.ones(n)
    i, o = int(fin * SR), int(fout * SR)
    if i:
        e[:i] = np.linspace(0, 1, i) ** 2
    if o:
        e[-o:] = np.linspace(1, 0, o) ** 2
    return x * (e if x.ndim == 1 else e[:, None])


def stereo(x, pan=0.5):
    return np.stack([x * np.sqrt(1 - pan), x * np.sqrt(pan)], 1)


def put(buf, x, at):
    s = int(at * SR)
    if s >= len(buf):
        return
    e = min(len(buf), s + len(x))
    buf[s:e] += x[: e - s]


def save(name, x, peak=0.9):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = np.stack([x, x], 1)
    m = np.max(np.abs(x)) or 1
    to_mp3(name, (x / m * peak).reshape(-1), channels=2)


def loopable(x, xf=1.0):
    """Crossfade the tail into the head so the clip loops without a click."""
    n = int(xf * SR)
    head, tail = x[:n], x[-n:]
    ramp = np.linspace(0, 1, n)
    if x.ndim == 2:
        ramp = ramp[:, None]
    out = x[:-n].copy()
    out[:n] = head * ramp + tail * (1 - ramp)
    return out


def pluck(freq, sec, damp=0.996, bright=0.5):
    """Karplus-Strong string, a little damped like an oud."""
    n = int(sec * SR)
    p = max(2, int(round(SR / freq)))
    buf = lp(rng.uniform(-1, 1, p * 4), 1500 + 5000 * bright)[-p:]
    out = np.empty(n)
    i = 0
    while i < n:
        k = min(p, n - i)
        out[i:i + k] = buf[:k]
        nb = damp * 0.5 * (buf + np.roll(buf, -1))
        buf = nb
        i += k
    body = bp(out, 90, 5000)
    return body * env(n, 0.002, sec * 0.45)


def ney(freq, sec, vib=5.2):
    """Breathy end-blown flute: sine with gentle harmonics, vibrato and air."""
    tt = t(sec)
    vibrato = 1 + 0.006 * np.sin(2 * np.pi * vib * tt) * np.clip(tt / 0.6, 0, 1)
    ph = 2 * np.pi * np.cumsum(freq * vibrato) / SR
    tone = np.sin(ph) + 0.18 * np.sin(2 * ph) + 0.07 * np.sin(3 * ph)
    air = bp(noise(sec), freq * 0.8, min(freq * 6, 15000)) * 0.12
    a = np.clip(tt / 0.25, 0, 1) ** 1.5
    r = np.clip((sec - tt) / 0.5, 0, 1)
    return (tone + air) * a * r


def pad(freqs, sec, bright=900):
    tt = t(sec)
    x = np.zeros(len(tt))
    for f in freqs:
        for det in (-0.0025, 0.0025):
            ph = 2 * np.pi * f * (1 + det) * tt + rng.uniform(0, 6)
            x += signal.sawtooth(ph) * 0.5 + np.sin(ph)
    return lp(x, bright) / (len(freqs) * 2)


def drum(sec=0.6, low=True):
    n = int(sec * SR)
    tt = t(sec)
    if low:
        f = 70 + 40 * np.exp(-tt / 0.03)
        return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.003, 0.18) + bp(noise(sec), 200, 900) * env(n,
                                                                                                               0.001,
                                                                                                               0.02) * 0.3
    return bp(noise(sec), 900, 6000) * env(n, 0.001, 0.05) * 0.6


# ---------------------------------------------------------------- sound effects

def bleat(f0=420, sec=0.95, quaver=13.0):
    """A goat's 'mbeee': nasal buzz with a fast quaver, through vowel formants."""
    tt = t(sec)
    contour = f0 * (1 + 0.10 * np.sin(np.pi * tt / sec) - 0.22 * (tt / sec) ** 2)
    q = np.sin(2 * np.pi * quaver * tt)
    f = contour * (1 + 0.05 * q)
    ph = 2 * np.pi * np.cumsum(f) / SR
    src = signal.sawtooth(ph, 0.15) + 0.3 * noise(sec)[: len(ph)] * 0.15
    y = np.zeros(len(src))
    for fc, bw, g in [(750, 160, 1.0), (1650, 220, 0.8), (2700, 300, 0.45), (3700, 400, 0.2)]:
        y += bp(src, fc - bw, fc + bw) * g
    nasal_m = lp(src, 450) * np.exp(-tt / 0.06)  # the "m" at the start
    amp = (0.6 + 0.4 * (0.5 + 0.5 * q)) * np.clip(tt / 0.05, 0, 1) * np.clip((sec - tt) / 0.25, 0, 1)
    return (y * np.clip((tt - 0.05) / 0.06, 0, 1) + nasal_m * 0.8) * amp


def chirp(f0, f1, sec):
    tt = t(sec)
    f = f0 + (f1 - f0) * (tt / sec) ** 0.7
    ph = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(ph) + 0.25 * np.sin(2 * ph)) * np.sin(np.pi * tt / sec) ** 1.5


def make_sfx():
    # Morning birds, 16 s loop: little songs from a few birds at different distances.
    sec = 17
    x = np.zeros((int(sec * SR), 2))
    for bird in range(5):
        base = rng.uniform(2600, 4600)
        pan = rng.uniform(0.15, 0.85)
        gain = rng.uniform(0.25, 0.7)
        tpos = rng.uniform(0, 3)
        while tpos < sec - 2:
            song = np.zeros(int(1.2 * SR))
            for k in range(rng.integers(2, 6)):
                c = chirp(base * rng.uniform(0.85, 1.15), base * rng.uniform(0.7, 1.4), rng.uniform(0.05, 0.13))
                put(song, c, k * rng.uniform(0.09, 0.16))
            put_st = stereo(song * gain, pan)
            s = int(tpos * SR)
            e = min(len(x), s + len(put_st))
            x[s:e] += put_st[: e - s]
            tpos += rng.uniform(2.0, 5.5)
    breeze = np.stack([lp(noise(sec), 500), lp(noise(sec), 500)], 1) * 0.05
    save("sfx_burung", loopable(x + breeze, 1.0), 0.6)

    # Soft breeze for the sunset, 12 s loop.
    sec = 13
    tt = t(sec)
    w = np.stack([bp(noise(sec), 150, 900), bp(noise(sec), 150, 900)], 1)
    w *= (0.6 + 0.4 * np.sin(2 * np.pi * tt / 6.5) ** 2)[:, None]
    save("sfx_angin", loopable(w, 1.0), 0.35)

    # Stone hall room tone with distant life, 12 s loop.
    sec = 13
    room = np.stack([lp(noise(sec), 260), lp(noise(sec), 260)], 1) * 0.5
    save("sfx_balairung", loopable(room, 1.0), 0.18)

    # Paper rustle for transitions: crackly grains swept through a filter.
    sec = 0.9
    n = int(sec * SR)
    grains = np.zeros(n)
    for _ in range(260):
        s = int(rng.beta(2, 3) * (n - 800))
        grains[s:s + 600] += noise(600 / SR) * env(600, 0.0005, 0.003) * rng.uniform(0.2, 1)
    sweep = bp(noise(sec), 1200, 7000) * np.sin(np.pi * np.arange(n) / n) ** 2 * 0.35
    save("sfx_kertas", fade(hp(grains, 1500) + sweep, 0.01, 0.15), 0.55)

    # Paper pop for cards that appear.
    sec = 0.35
    n = int(sec * SR)
    pop = bp(noise(sec), 500, 3500) * env(n, 0.002, 0.03) + np.sin(2 * np.pi * 180 * t(sec)) * env(n, 0.002, 0.05)
    save("sfx_pop", pop, 0.5)

    # Goats.
    save("sfx_kambing1", bleat(430, 0.95, 13.0), 0.7)
    save("sfx_kambing2", bleat(560, 0.75, 15.0), 0.6)
    save("sfx_kambing3", bleat(360, 1.1, 11.5), 0.7)

    # Watering can: water stream with droplets, 4 s.
    sec = 4
    n = int(sec * SR)
    stream = bp(noise(sec), 1500, 9000) * 0.35
    drops = np.zeros(n)
    for _ in range(90):
        s = rng.integers(0, n - 3000)
        f = rng.uniform(900, 2200)
        d = np.sin(2 * np.pi * np.cumsum(np.linspace(f, f * 1.6, 2000)) / SR) * env(2000, 0.001, 0.01)
        drops[s:s + 2000] += d * rng.uniform(0.1, 0.4)
    save("sfx_air", fade(stream + drops, 0.2, 0.6), 0.45)

    # Hopeful shimmer for Sulaiman's idea: soft rising bells.
    x = np.zeros(int(3.0 * SR))
    for k, f in enumerate([587.33, 739.99, 880.0, 1174.66]):
        tt = t(2.4)
        b = sum(a * np.sin(2 * np.pi * f * m * tt) for m, a in [(1, 1), (2.76, 0.3), (5.4, 0.12)])
        put(x, b * env(len(tt), 0.004, 0.8) * (0.8 - k * 0.1), k * 0.16)
    save("sfx_ide", fade(x, 0, 0.6), 0.55)

    # Closing chime under the verse.
    tt = t(5)
    ch = sum(g * sum(a * np.sin(2 * np.pi * f * m * tt) for m, a in [(1, 1), (2.76, 0.25), (5.4, 0.1)])
             for f, g in [(293.66, 1.0), (440.0, 0.7), (587.33, 0.5)])
    save("sfx_lonceng", fade(ch * env(len(tt), 0.01, 1.8), 0, 1.0), 0.5)


# ---------------------------------------------------------------- music

def hz(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


# Each mood: root (MIDI), scale steps, pluck tempo (s per note, 0 = none), ney phrases?, drum?
MOODS = {
    "pagi": (62, [0, 2, 3, 5, 7, 9, 10], 0.42, False, False),  # D dorian, airy morning
    "sedih": (62, [0, 1, 3, 5, 7, 8, 10], 0.0, True, False),  # D phrygian, the ruined garden
    "istana": (62, [0, 1, 4, 5, 7, 8, 10], 0.6, False, True),  # D hijaz, the court
    "renung": (62, [0, 1, 4, 5, 7, 8, 10], 0.0, True, False),  # hijaz, slow, a decision weighs
    "harapan": (67, [0, 2, 4, 5, 7, 9, 11], 0.48, True, False),  # G major, Sulaiman's idea
    "pulih": (62, [0, 2, 4, 5, 7, 9, 11], 0.36, True, True),  # D major, the garden grows back
    "senja": (62, [0, 2, 4, 5, 7, 9, 11], 0.0, True, False),  # D major, slow, sunset
}

# Which mood plays from which timeline mark (scene id or scene:mark), in order.
CUES = [("judul", "pagi"), ("kebun", "pagi"), ("kebun:rusak", "sedih"), ("istana", "istana"),
        ("putusan", "istana"), ("putusan:ragu", "renung"), ("sulaiman", "renung"),
        ("sulaiman:usul", "harapan"), ("keputusan", "harapan"), ("pulih", "pulih"), ("penutup", "senja")]


def section(mood, sec, seed):
    r = np.random.default_rng(seed)
    root, steps, beat, has_ney, has_drum = MOODS[mood]
    n = int(sec * SR)
    out = np.zeros((n, 2))
    # Drone: root and fifth, an octave and a half down.
    drone = pad([hz(root - 24), hz(root - 17), hz(root - 12)], sec, 700)
    drone *= 0.55 + 0.1 * np.sin(2 * np.pi * t(sec) / 9)
    out += stereo(drone * 0.5, 0.5)
    scale = [hz(root + s) for s in steps] + [hz(root + 12 + s) for s in steps[:4]]
    if beat:
        pattern = [0, 2, 4, 7, 4, 2, 1, 3, 5, 3, 0, 4, 6, 4, 2, 0]
        i, tp = 0, 0.3
        while tp < sec - 1.5:
            idx = pattern[i % len(pattern)] + (r.integers(-1, 2) if r.random() < 0.15 else 0)
            idx = int(np.clip(idx, 0, len(scale) - 1))
            p = pluck(scale[idx], 2.2, 0.994, 0.4) * (0.32 if i % 4 == 0 else 0.22)
            put_st = stereo(p, 0.5 + 0.28 * np.sin(i * 0.7))
            s = int(tp * SR)
            e = min(n, s + len(put_st))
            out[s:e] += put_st[: e - s]
            i += 1
            tp += beat * (2 if i % 8 == 0 else 1)
    if has_ney:
        tp = 1.5
        k = 0
        while tp < sec - 4:
            phrase_len = r.integers(2, 4)
            idx = r.integers(2, 6)
            for _ in range(phrase_len):
                dur = r.uniform(1.3, 2.4)
                note = ney(scale[int(idx)] , dur + 0.4) * 0.16
                put_st = stereo(note, 0.42)
                s = int(tp * SR)
                if s >= n:
                    break
                e = min(n, s + len(put_st))
                out[s:e] += put_st[: e - s]
                tp += dur
                idx = np.clip(idx + r.choice([-1, -1, 1, 2, -2]), 0, len(scale) - 1)
            tp += r.uniform(3.0, 5.5)
            k += 1
    if has_drum:
        bt = 0.62 if mood == "istana" else 0.36 * 2
        tp = 0.0
        j = 0
        while tp < sec - 0.5:
            hit = drum(0.6, low=(j % 4 in (0, 3))) * (0.22 if j % 4 == 0 else 0.12)
            put(out[:, 0], hit, tp)
            put(out[:, 1], hit, tp)
            j += 1
            tp += bt
    return out


def make_music():
    tl = json.load(open(TIMELINE))
    total = tl["duration"]
    marks = tl["marks"]
    n = int(total * SR)
    mus = np.zeros((n, 2))
    starts = []
    for key, mood in CUES:
        if key in marks:
            starts.append((marks[key], mood))
    starts.sort()
    xf = 3.0
    for i, (st, mood) in enumerate(starts):
        en = starts[i + 1][0] if i + 1 < len(starts) else total
        if i + 1 < len(starts) and starts[i + 1][1] == mood:
            continue  # same mood continues; it is rendered with the earlier section
        # merge with earlier sections of the same mood
        j = i
        while j > 0 and starts[j - 1][1] == mood:
            j -= 1
        st = starts[j][0]
        a = max(0.0, st - xf / 2)
        b = min(total, en + xf / 2)
        sec = b - a
        sct = section(mood, sec, 100 + i)
        sct = fade(sct, xf if a > 0 else 2.0, xf if b < total else 4.0)
        s = int(a * SR)
        mus[s:s + len(sct)] += sct[: n - s]
    # Duck under speech: -9 dB while a voice speaks, recover in the gaps.
    duck = np.ones(n)
    for ln in tl["lines"]:
        a, b = int(ln["start"] * SR), int((ln["start"] + ln["dur"]) * SR)
        duck[a:b] = 0.36
    k = int(0.35 * SR)
    duck = np.convolve(duck, np.ones(k) / k, mode="same")
    mus *= duck[:, None]
    mus = fade(mus, 1.0, 4.0)
    peak = np.max(np.abs(mus)) or 1
    to_mp3("musik", (mus / peak * 0.85).reshape(-1), channels=2, bitrate="160k")
    print(f"musik: {total:.1f}s, {len(starts)} cues")


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    args = sys.argv[1:] or ["--voices", "--sfx"]
    if "--voices" in args:
        voice_data = make_voices()
        os.makedirs(os.path.dirname(DATA), exist_ok=True)
        with open(DATA, "w") as fh:
            json.dump(voice_data, fh, separators=(",", ":"), ensure_ascii=False)
        print("total speech:", round(sum(v["dur"] for v in voice_data.values()), 1), "s")
    if "--sfx" in args:
        make_sfx()
    if "--music" in args:
        make_music()
