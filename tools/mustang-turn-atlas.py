"""Build the Mustang turn atlas from the supplied GIFs (Pillow, NumPy, OpenCV)."""
from pathlib import Path
from PIL import Image
import cv2
import numpy as np

root = Path(__file__).resolve().parents[1] / "assets/image/hayvan/horse_mustang_ozel"
atlas = Image.new("RGBA", (1152, 448))
clips = [(3, [5, 9, 12, 14, 16, 18, 20, 22]), (2, [28, 32, 36, 40]),
         (3, [38, 40, 42, 44]), (1, [12, 14, 15, 16, 17, 18, 20, 22, 37, 39, 40, 41, 42, 43, 44, 46])]
for row, (number, frames) in enumerate(clips):
    with Image.open(root / f"Mustang_donus{number}.gif") as source:
        for j, frame in enumerate(frames):
            source.seek(frame)
            rgb = np.array(source.convert("RGB"))
            low, high = rgb.min(2), rgb.max(2)
            bg = (low > 210).astype("uint8")
            cv2.floodFill(bg, None, (0, 0), 2)
            mask = (bg != 2).astype("uint8")
            mask[(low > 220) & ((high.astype(int) - low) < 20)] = 0
            _, labels, stats, _ = cv2.connectedComponentsWithStats(mask)
            k = 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])
            shape = (labels == k).astype("uint8")
            x, y, w, h = stats[k, :4]
            # Suppress the pale background fringe along the silhouette.
            edge = cv2.distanceTransform(shape, cv2.DIST_L2, 3)
            neutral = np.clip(1 - (high.astype(float) - low) / 35, 0, 1)
            pale = np.clip((low.astype(float) - 145) / 85, 0, 1)
            alpha = (255 * shape * (1 - neutral * pale * np.clip(2.5 - edge, 0, 1))).astype("uint8")
            horse = Image.fromarray(np.dstack([rgb, alpha])).crop((x, y, x+w, y+h))
            horse = horse.resize((round(w * 73 / h), 73), Image.Resampling.LANCZOS)
            i = [0, 8, 12, 16][row] + j
            atlas.paste(horse, (144*(i % 8) + (144-horse.width)//2, 112*(i//8)+23))
atlas.save(root / "donus.webp", lossless=True, method=6)
