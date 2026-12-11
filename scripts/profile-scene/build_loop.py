#!/usr/bin/env python3
"""Turn a raw generated clip of the Sophia photo shoot into the card loop.

Usage:
  python3 scripts/profile-scene/build_loop.py SOURCE.mp4 OUT_DIR [--start 3.75] [--end 11.0]

What it does (see docs/profile-scenes.md):
  1. Trims the clip to [start, end] (drops the part where she walks in).
  2. Cross-fades the empty tail into the head so the loop closes without a jump.
  3. Extends the sky to the left and right (3.6:1 canvas, 480 px tall) so the whole
     scene survives the wide card strip and `object-fit: cover` never crops her.
  4. Writes OUT_DIR/master.mkv (lossless), OUT_DIR/poster.png and three check frames.
Encode the master with the commands in docs/profile-scenes.md.

The source frame must start with an empty backdrop (used as the sky plate) and the
moon must sit at least ~190 source px away from the right edge of the 16:9 frame.
Requires ffmpeg, numpy and opencv-python.
"""
import argparse
import subprocess
import numpy as np
import cv2

ap = argparse.ArgumentParser()
ap.add_argument("src")
ap.add_argument("out")
ap.add_argument("--start", type=float, default=3.75, help="first second kept")
ap.add_argument("--end", type=float, default=11.0, help="last second kept (empty backdrop again)")
ap.add_argument("--fade", type=int, default=8, help="cross-fade length in frames")
ap.add_argument("--poster-frame", type=int, default=26, help="loop frame used as poster")
a = ap.parse_args()

W, H = 854, 480           # source frame scaled to 480 px tall
CW = 1728                 # canvas width (3.6:1)
X0 = (CW - W) // 2        # where the source frame sits in the canvas
F = 64                    # feathered seam width
K = a.fade


def decode(args):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", *args, "-vf", f"scale={W}:{H}:flags=lanczos",
         "-pix_fmt", "bgr24", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)


# Empty sky plate: mean of the first frames, before the character appears.
P = decode(["-i", a.src, "-frames:v", "6"]).astype(np.float32).mean(0)
S = decode(["-ss", str(a.start), "-t", str(a.end - a.start), "-i", a.src])
N = len(S)

# Seamless loop: the empty tail cross-fades into the head.
loop = []
for i in range(N - K):
    if i < K:
        w = (i + 1) / (K + 1)
        loop.append(cv2.addWeighted(S[N - K + i], 1 - w, S[i], w, 0))
    else:
        loop.append(S[i])

# Wide background: reversed sky on the left, shifted sky on the right (both moonless),
# each joined to the plate through a feathered seam. Mirroring would show symmetric stars.
BG = np.zeros((H, CW, 3), np.float32)
for x in range(0, X0 + F):
    BG[:, x] = P[:, 535 - x]
for x in range(X0 + F, X0 + W):
    BG[:, x] = P[:, x - X0]
for x in range(X0, X0 + F):
    w = (x - X0) / F
    BG[:, x] = (1 - w) * P[:, 535 - x] + w * P[:, x - X0]
zone = W - F
for x in range(X0 + zone, CW):
    j = x - (X0 + zone)
    right = P[:, 20 + j]
    BG[:, x] = ((1 - j / F) * P[:, zone + j] + (j / F) * right) if x < X0 + W else right
alpha = np.ones((H, W, 1), np.float32)
alpha[:, :F, 0] = np.linspace(0, 1, F, endpoint=False)
alpha[:, zone:, 0] = 1 - np.linspace(0, 1, F, endpoint=False)


def compose(frame):
    out = BG.copy()
    out[:, X0:X0 + W] = alpha * frame.astype(np.float32) + (1 - alpha) * out[:, X0:X0 + W]
    return out.clip(0, 255).astype(np.uint8)


enc = subprocess.Popen(
    ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "bgr24", "-s", f"{CW}x{H}", "-r", "24",
     "-i", "-", "-c:v", "ffv1", f"{a.out}/master.mkv"], stdin=subprocess.PIPE)
for i, frame in enumerate(loop):
    img = compose(frame)
    enc.stdin.write(img.tobytes())
    if i == a.poster_frame:
        cv2.imwrite(f"{a.out}/poster.png", img)
    if i in (0, 30, 70):
        cv2.imwrite(f"{a.out}/check_{i:03d}.png", img)
enc.stdin.close()
enc.wait()
print(f"{len(loop)} frames, {len(loop) / 24:.2f} s; shutter second = glint second - {a.start}")
