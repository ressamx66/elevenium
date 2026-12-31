"""Build transparent inventory icons from the supplied arrow-part artwork."""
from pathlib import Path
from collections import deque
from PIL import Image
import numpy as np

ROOT = Path(__file__).resolve().parents[1] / "assets/image/silah/oks"
SOURCE = ROOT / "ok_kisimlar"
OUTPUT = ROOT / "parcalar"
OUTPUT.mkdir(exist_ok=True)


def cut_background(path):
    image = Image.open(path).convert("RGB")
    rgb = np.asarray(image).copy()
    # Remove only light pixels connected to the outside. Preserve bright metal
    # and other enclosed highlights.
    light = rgb.min(axis=2) >= 220
    h, w = light.shape
    seen = np.zeros((h, w), dtype=bool)
    queue = deque()
    for y in range(h):
        for x in (0, w - 1):
            if light[y, x] and not seen[y, x]:
                seen[y, x] = True
                queue.append((y, x))
    for x in range(w):
        for y in (0, h - 1):
            if light[y, x] and not seen[y, x]:
                seen[y, x] = True
                queue.append((y, x))
    while queue:
        y, x = queue.popleft()
        for ny, nx in ((y-1, x), (y+1, x), (y, x-1), (y, x+1)):
            if 0 <= ny < h and 0 <= nx < w and light[ny, nx] and not seen[ny, nx]:
                seen[ny, nx] = True
                queue.append((ny, nx))
    alpha = np.where(seen, 0, 255).astype("uint8")
    result = Image.fromarray(np.dstack((rgb, alpha)), "RGBA")
    return result.crop(result.getbbox())


for tier in range(1, 9):
    parts = []
    for number, name in ((1, "temren"), (2, "saft"), (3, "tuy")):
        filename = f"t{tier}-{number}.jpg"
        if tier == 5 and number == 3:
            filename = "t5-6.jpg"
        part = cut_background(SOURCE / filename)
        part.save(OUTPUT / f"t{tier}-{name}.png")
        parts.append(part)
    # Inventory thumbnail uses the three supplied illustrations.
    pieces = []
    for part, width in ((parts[2], 56), (parts[1], 128), (parts[0], 54)):
        height = max(1, round(part.height * width / part.width))
        pieces.append(part.resize((width, height), Image.Resampling.LANCZOS))
    canvas = Image.new("RGBA", (226, max(p.height for p in pieces) + 8))
    x = 0
    for part in pieces:
        canvas.alpha_composite(part, (x, (canvas.height - part.height) // 2))
        x += part.width - 4
    canvas.save(OUTPUT / f"t{tier}-endam.png")
