"""Extract the eight illustrated feathers from the supplied sprite sheet.

Requires Pillow, NumPy and OpenCV. Run from the repository root.
"""
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

root = Path("assets/image/kaynak/kus_tuyler")
source = Image.open(root / "8 tier kus tuyu.png").convert("RGB")
names = ["bildircin", "col-toygari", "keklik", "karga", "leylek",
         "sariasma", "kizil-sahin", "yalicapkini"]
# Coordinates are relative to each 163-pixel column of the supplied sheet.
outline = np.array([(35,229),(43,207),(42,195),(49,193),(48,180),
    (56,182),(59,166),(70,150),(83,130),(99,111),(114,99),(128,89),
    (138,88),(143,95),(140,112),(133,131),(122,151),(106,170),
    (89,187),(69,199),(54,212),(40,228)], dtype=np.int32)
for i, name in enumerate(names):
    x = round(i * source.width / 8)
    tile = np.asarray(source.crop((x, 82, min(x + 160, source.width), 231)))
    bgr = cv2.cvtColor(tile, cv2.COLOR_RGB2BGR)
    polygon = outline.copy()
    polygon[:, 1] -= 82
    shape = np.zeros(tile.shape[:2], np.uint8)
    cv2.fillPoly(shape, [polygon], 255)
    mask = np.full(shape.shape, cv2.GC_BGD, np.uint8)
    mask[cv2.dilate(shape, np.ones((7, 7), np.uint8)) > 0] = cv2.GC_PR_BGD
    mask[shape > 0] = cv2.GC_PR_FGD
    # Seed the central rachis, which is shared by all eight drawings.
    cv2.line(mask, (49, 119), (129, 20), cv2.GC_FGD, 2)
    bg, fg = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.setRNGSeed(42)
    cv2.grabCut(bgr, mask, None, bg, fg, 5, cv2.GC_INIT_WITH_MASK)
    alpha = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
    components, labels, stats, _ = cv2.connectedComponentsWithStats(alpha)
    if components > 1:
        alpha = np.where(labels == 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA]), 255, 0).astype(np.uint8)
    rgba = np.dstack((tile, alpha))
    image = Image.fromarray(rgba, "RGBA")
    image = image.crop(image.getbbox())
    image.save(root / ("T" + str(i + 1) + "-" + name + ".png"), optimize=True)
