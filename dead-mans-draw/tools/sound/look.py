#!/usr/bin/env python3
"""Draws sounds, because nobody in this workshop can hear them: waveform above, spectrogram below (pitch upwards, 40 Hz to 20 kHz, lines at 100, 300, 1k, 3k, 10k).

    python3 tools/sound/look.py out.png [--cols 4] [--seconds 2] [--w 420] [--h 250] file.mp3 file2.mp3 ...

--seconds gives every picture the same time scale. Needs numpy and Pillow; only used to look, never to build.
"""
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

RATE = 48000
args, files, opt = sys.argv[1:], [], {"cols": 4, "seconds": 0.0, "w": 420, "h": 250, "from": 0.0, "range": 78.0}
while args:
    a = args.pop(0)
    if a.startswith("--"):
        opt[a[2:]] = type(opt[a[2:]])(args.pop(0))
    else:
        files.append(a)
out, files = files[0], files[1:]
W, H, WAVE, PAD = opt["w"], opt["h"], 54, 6
font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf", 11)
# Dark blue, purple, red, orange, yellow, white.
STOPS = np.array([[8, 8, 20], [52, 16, 86], [130, 28, 98], [206, 62, 58], [246, 148, 44], [252, 232, 140], [255, 255, 255]], float)


def color(v):
    p = np.clip(v, 0, 1) * (len(STOPS) - 1)
    k = np.minimum(p.astype(int), len(STOPS) - 2)
    u = (p - k)[..., None]
    return (STOPS[k] * (1 - u) + STOPS[k + 1] * u).astype(np.uint8)


def picture(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-ss", str(opt["from"]), "-i", path, "-f", "f32le", "-ac", "1", "-ar", str(RATE), "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.float32).astype(float)
    total = len(x) / RATE
    n = int((opt["seconds"] or total) * RATE)
    x = np.pad(x, (0, max(0, n - len(x))))[:n]
    img = Image.new("RGB", (W, H), (24, 20, 26))
    draw = ImageDraw.Draw(img)
    edges = np.linspace(0, n, W + 1).astype(int)
    mid = 14 + (WAVE - 14) // 2
    for i in range(W):
        part = x[edges[i]:max(edges[i] + 1, edges[i + 1])]
        draw.line([(i, mid - part.max() * 19), (i, mid - part.min() * 19)], fill=(214, 178, 120))
    size = 2048 if n < 6 * RATE else 4096
    tall = H - WAVE
    centers = np.linspace(0, n, W).astype(int)
    padded = np.pad(x, size)
    window = np.hanning(size)
    frames = np.stack([padded[c + size // 2:c + size // 2 + size] * window for c in centers])
    power = np.abs(np.fft.rfft(frames, axis=1)) ** 2
    hz = np.geomspace(40, 20000, tall + 1)
    bins = np.clip(hz / RATE * size, 0, size / 2)
    rows = np.zeros((tall, W))
    for r in range(tall):
        lo, hi = bins[r], bins[r + 1]
        a, b = int(np.floor(lo)), int(np.ceil(hi)) + 1
        rows[tall - 1 - r] = power[:, a:b].max(axis=1)
    db = 10 * np.log10(rows + 1e-12)
    top = db.max()
    img.paste(Image.fromarray(color((db - top + opt["range"]) / opt["range"])), (0, WAVE))
    for f in (100, 300, 1000, 3000, 10000):
        y = WAVE + tall - 1 - int(np.log(f / 40) / np.log(20000 / 40) * tall)
        for i in range(0, W, 8):
            draw.point((i, y), fill=(150, 170, 190))
    span = n / RATE
    step = next(s for s in (0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50) if span / s <= 9)
    t = step
    while t < span:
        i = int(t / span * W)
        draw.line([(i, H - 5), (i, H)], fill=(230, 230, 230))
        t += step
    name = path.rsplit("/", 1)[-1].rsplit(".", 1)[0]
    draw.text((3, 1), f"{name}  {total:.2f}s  tick {step:g}s  peak {np.abs(x).max():.2f}", fill=(240, 230, 210), font=font)
    return img


cols = min(opt["cols"], len(files))
rows = (len(files) + cols - 1) // cols
sheet = Image.new("RGB", (cols * (W + PAD) + PAD, rows * (H + PAD) + PAD), (60, 52, 60))
for i, f in enumerate(files):
    sheet.paste(picture(f), (PAD + (i % cols) * (W + PAD), PAD + (i // cols) * (H + PAD)))
sheet.save(out)
print("saved", out, sheet.size)
