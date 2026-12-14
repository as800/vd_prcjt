"""Paper grain overlay for the Prometheus videos (public/textures/paper-grain.jpg).

A light, warm sheet with mottling, fine grain and a few fibres. It is laid over every
frame with mix-blend-mode: multiply, so white leaves the picture unchanged.
Usage: python3 scripts/make_paper_texture.py
"""
import os

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W, H = 1080, 1920
rng = np.random.default_rng(3)
out = os.path.join(os.path.dirname(__file__), "..", "public", "textures", "paper-grain.jpg")
os.makedirs(os.path.dirname(out), exist_ok=True)


def smooth_noise(scale):
    small = rng.standard_normal((H // scale + 2, W // scale + 2))
    img = Image.fromarray(((small - small.min()) / np.ptp(small) * 255).astype(np.uint8))
    img = img.resize((W + 2 * scale, H + 2 * scale), Image.BICUBIC).crop((scale, scale, W + scale, H + scale))
    return np.asarray(img, dtype=np.float64) / 255 - 0.5


mottle = smooth_noise(90) * 0.6 + smooth_noise(30) * 0.4
grain = rng.standard_normal((H, W))
v = 1.0 - 0.07 * (mottle + 0.5) - 0.035 * np.clip(grain, -2, 2) / 2

fibres = Image.new("L", (W, H), 0)
d = ImageDraw.Draw(fibres)
for _ in range(900):
    x, y = rng.uniform(0, W), rng.uniform(0, H)
    a = rng.uniform(0, np.pi)
    length = rng.uniform(8, 38)
    pts = []
    for k in range(5):
        s = length * k / 4
        pts.append((x + np.cos(a) * s + rng.normal(0, 1.2), y + np.sin(a) * s + rng.normal(0, 1.2)))
    d.line(pts, fill=int(rng.uniform(40, 110)), width=1)
fibres = np.asarray(fibres.filter(ImageFilter.GaussianBlur(0.6)), dtype=np.float64) / 255
v -= fibres * 0.09

rgb = np.stack([v * 1.0, v * 0.975, v * 0.93], -1)
Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).save(out, quality=88)
print(out)
