"""Bilal's call: phrases of the adzan, spoken by an Arabic voice and then sung with the WORLD vocoder.

Only letters that may be drawn out are held (the long a of "Allaahu" and of "as-salaah"). "Akbar" stays short:
stretched to "akbaar" it would be another word. A recording of a real muadzin can take the place of all this:
see adzan() below.
"""
import os

import numpy as np

from popup_audio import CACHE, ROOT, SR, N, decode, filt, tts

VOICE = "ar-JO-TaimNeural"
FRAME = 0.005

ALLAHU_AKBAR = "اللهُ أَكْبَرْ."
HAYYA = "حَيَّ عَلَى الصَّلَاهْ."

# Sounds of each phrase as spoken by VOICE at -30 %: name -> (start, end, voiced), in seconds.
SOUNDS = {
    ALLAHU_AKBAR: {
        "a": (0.055, 0.115, 1), "ll": (0.125, 0.275, 1), "aa": (0.325, 0.395, 1), "h": (0.42, 0.55, 1),
        "u": (0.57, 0.635, 1), "'a": (0.70, 0.79, 1), "k": (0.80, 0.955, 0), "b": (0.96, 1.01, 1),
        "a2": (1.03, 1.15, 1), "r": (1.16, 1.25, 1)},
    HAYYA: {
        "H": (0.03, 0.135, 0), "a": (0.15, 0.205, 1), "yy": (0.22, 0.38, 1), "a2": (0.40, 0.45, 1),
        "'a": (0.46, 0.60, 1), "l": (0.61, 0.68, 1), "as": (0.70, 0.90, 1), "ss": (0.95, 1.145, 0),
        "a3": (1.155, 1.24, 1), "l2": (1.25, 1.34, 1), "aa": (1.40, 1.48, 1), "h": (1.50, 1.62, 1)},
}


def sing(phrase, score, tonic, vel=1.0):
    """score: (sound, seconds, [(semitones above the tonic, share of the time), ...], vibrato 0..1)."""
    import pyworld as pw
    x, _ = tts(phrase, VOICE, "-30%", "+0Hz")
    f0, tm = pw.harvest(x, SR, f0_floor=65, f0_ceil=320, frame_period=FRAME * 1000)
    f0 = pw.stonemask(x, f0, tm, SR)
    sp, ap = pw.cheaptrick(x, f0, tm, SR), pw.d4c(x, f0, tm, SR)
    good = np.where(f0 > 0)[0]
    snd = SOUNDS[phrase]
    src, pitch, on, vib = [], [], [], []
    note = score[0][2][0][0] if score[0][2] else 0
    for name, sec, notes, wob in score:
        a, b, voiced = snd[name]
        n = max(2, round(sec / FRAME))
        u = np.linspace(0, 1, n)
        # A held sound drifts back and forth over its steady part, so it never freezes.
        if sec > (b - a) * 2.2:
            mid, half = (a + b) / 2, (b - a) / 2
            path = mid + half * 0.9 * np.sin(2 * np.pi * 0.83 * u * sec - 0.5 * np.pi * 0) * np.minimum(1, u * sec / 0.3)
            k = np.clip(u * sec / 0.08, 0, 1)
            path = (1 - k) * (a + u * sec) + k * path
        else:
            path = a + u * (b - a)
        src.append(path)
        p = np.empty(n)
        i = 0
        for j, (st, share) in enumerate(notes or [(note, 1)]):
            m = n - i if j == len(notes or [0]) - 1 else round(n * share)
            p[i:i + m] = st
            i += m
            note = st
        pitch.append(p)
        on.append(np.full(n, voiced, float))
        w = np.clip((u * sec - 0.35) / 0.5, 0, 1) * wob
        vib.append(w)
    src, pitch, on, vib = map(np.concatenate, (src, pitch, on, vib))
    T = np.arange(len(src)) * FRAME
    # Glide between notes instead of stepping.
    g = np.hanning(int(0.13 / FRAME) | 1)
    pad = len(g) // 2
    pitch = np.convolve(np.pad(pitch, pad, mode="edge"), g / g.sum(), "valid")
    r = np.random.default_rng(4)
    wander = lambda m, k: np.convolve(r.standard_normal(len(T) + m - 1), np.hanning(m) / np.sqrt(m * 0.375), "valid")[: len(T)] * k
    drift = wander(81, 0.09) + wander(5, 0.03)
    pitch = pitch + 0.42 * vib * np.sin(2 * np.pi * 5.2 * T + 0.6 * np.sin(2 * np.pi * 0.7 * T)) + drift
    q = src / FRAME
    i0 = np.clip(np.floor(q).astype(int), 0, len(sp) - 2)
    w = (q - i0)[:, None]
    # Cross-fade the frames at the joins of two sounds.
    def frames(z, log):
        z = np.log(z + 1e-16) if log else z
        y = z[i0] * (1 - w) + z[i0 + 1] * w
        k = np.hanning(9)[1:-1]
        k /= k.sum()
        y = np.apply_along_axis(lambda c: np.convolve(np.pad(c, 3, mode="edge"), k, "valid"), 0, y)
        return np.exp(y) if log else y
    near = good[np.abs(good[None, :] - q[:, None]).argmin(1)]
    S = frames(sp, True)
    A = np.where(on[:, None] > 0.5, ap[near], frames(ap, False))
    F = np.where(on > 0.5, N(tonic) * 2 ** (pitch / 12), 0.0)
    # A raised voice is brighter than a speaking one.
    fr = np.linspace(0, SR / 2, S.shape[1])
    S *= 10 ** ((3.5 * np.exp(-((np.log2(np.maximum(fr, 50) / 2700)) ** 2) / 0.6)) / 10)[None, :]
    y = pw.synthesize(F, S.copy(order="C"), np.clip(A, 1e-4, 1 - 1e-4).copy(order="C"), SR, FRAME * 1000)
    # Give every sound its own weight, then let the breath swell and sink over the long notes.
    n = len(y)
    want, have, pos = np.zeros(n), np.zeros(n), 0
    for name, sec, _, wob in score:
        m = max(2, round(sec / FRAME)) * int(FRAME * SR + 0.5)
        seg = slice(pos, min(n, pos + m))
        u = np.linspace(0, 1, max(1, seg.stop - pos))
        lvl = LEVEL.get(name.rstrip("23"), 0.8)
        if sec > 1:
            lvl = lvl * (0.62 + 0.50 * np.sin(np.pi * u ** 0.75) ** 0.8)
        want[seg] = lvl
        have[seg] = np.sqrt(np.mean(y[seg] ** 2) + 1e-9)
        pos += m
    loose = np.array([name in ("k", "ss", "H", "h") for name, *_ in score])
    gain = want / np.maximum(have, 1e-6)
    gain[have < 1e-5] = 0
    if loose.any():
        # Breath and stops keep their natural strength beside the vowels.
        pos, ref = 0, np.median(gain[gain > 0])
        for (name, sec, *_), l in zip(score, loose):
            m = max(2, round(sec / FRAME)) * int(FRAME * SR + 0.5)
            if l:
                gain[pos:pos + m] = np.minimum(gain[pos:pos + m], ref * 1.2)
            pos += m
    w = np.hanning(int(0.05 * SR))
    gain = np.convolve(np.pad(gain, len(w) // 2, mode="edge"), w / w.sum(), "same")[len(w) // 2:][:n]
    y = y * gain
    s = np.arange(n) / SR
    if phrase == ALLAHU_AKBAR:
        # The hamza of "akbar" is a stop of the breath; sung straight through it turns into "Allahu wakbar".
        cut = sum(max(2, round(sec / FRAME)) * FRAME for sec in [x[1] for x in score][: [x[0] for x in score].index("'a")])
        y *= np.interp(s, [cut - 0.060, cut - 0.040, cut + 0.010, cut + 0.018], [1, 0.015, 0.015, 1])
    y *= np.minimum(1, s / 0.05) * np.minimum(1, (s[-1] - s) / 0.30) ** 1.1
    y = filt(y, "high", 90)
    return y / np.max(np.abs(y)) * 0.6 * vel


# Loudness of the sounds beside the held vowel.
LEVEL = {"a": 0.62, "ll": 0.62, "aa": 1.0, "h": 0.35, "u": 0.72, "'a": 0.85, "k": 0.40, "b": 0.60, "r": 0.55, "H": 0.25,
         "yy": 0.65, "l": 0.65, "as": 0.8, "ss": 0.30}

# Hijaz: 0 1 4 5 7 8 10 above the tonic.
RISE = [("a", .20, [(0, 1)], 0), ("ll", .24, [(0, 1)], 0), ("aa", 1.12, [(0, .52), (1, .14), (0, .34)], .5),
        ("h", .13, [], 0), ("u", .30, [(0, 1)], 0), ("'a", .26, [(1, 1)], 0), ("k", .16, [], 0), ("b", .09, [(1, 1)], 0),
        ("a2", .38, [(0, 1)], 0), ("r", .30, [(0, 1)], 0)]
ARCH = [("a", .20, [(0, 1)], 0), ("ll", .26, [(4, 1)], 0),
        ("aa", 2.70, [(4, .12), (5, .12), (7, .48), (8, .07), (7, .07), (5, .07), (4, .07)], .9),
        ("h", .13, [], 0), ("u", .34, [(4, 1)], 0), ("'a", .26, [(5, 1)], 0), ("k", .16, [], 0), ("b", .09, [(4, 1)], 0),
        ("a2", .38, [(1, .5), (0, .5)], 0), ("r", .36, [(0, 1)], 0)]
PRAYER = [("H", .12, [], 0), ("a", .20, [(4, 1)], 0), ("yy", .30, [(5, 1)], 0), ("a2", .22, [(7, 1)], 0),
          ("'a", .26, [(7, 1)], 0), ("l", .12, [(7, 1)], 0), ("as", .24, [(8, 1)], 0), ("ss", .24, [], 0),
          ("a3", .26, [(7, 1)], 0), ("l2", .14, [(7, 1)], 0),
          ("aa", 2.6, [(7, .40), (8, .07), (7, .07), (5, .12), (4, .14), (1, .07), (0, .13)], .9),
          ("h", .30, [(0, 1)], 0)]


def adzan(which, pick=None):
    """Mono samples and [(start, end)] of the phrases. public/bilal/<which>.wav or .mp3, if present, is used as it is.
    pick: the phrases to call, by number; all of them by default."""
    for ext in ("wav", "mp3"):
        own = os.path.join(ROOT, "public", "bilal", f"{which}.{ext}")
        if os.path.exists(own):
            x = decode(own)
            return x, [(0.0, len(x) / SR)]
    parts = {
        "adzan-madinah": [(ALLAHU_AKBAR, RISE, 0.45), (ALLAHU_AKBAR, ARCH, 0.95), (HAYYA, PRAYER, 0.0)],
        "adzan-kabah": [(ALLAHU_AKBAR, RISE, 0.5), (ALLAHU_AKBAR, ARCH, 0.0)],
    }[which]
    parts = [parts[i] for i in pick or range(len(parts))]
    parts[-1] = (*parts[-1][:2], 0.0)
    out, spans, pos = [], [], 0
    for ph, score, rest in parts:
        y = sing(ph, score, "E3")
        spans.append((pos / SR, (pos + len(y)) / SR))
        out += [y, np.zeros(int(rest * SR))]
        pos += len(y) + int(rest * SR)
    return np.concatenate(out), spans


if __name__ == "__main__":
    os.makedirs(CACHE, exist_ok=True)
    import soundfile
    for w in ("adzan-madinah", "adzan-kabah"):
        y, sp = adzan(w)
        soundfile.write(os.path.join(ROOT, "out", w + ".wav"), y, SR)
        print(w, round(len(y) / SR, 2), [(round(a, 2), round(b, 2)) for a, b in sp])
