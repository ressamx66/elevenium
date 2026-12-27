"""Prepare eight-direction spear throw strips from the supplied 4 x 2 sheets."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageChops

ROOT = Path(__file__).resolve().parents[1] / "assets/image/kahraman/kah-x2/mizrak_atis"
OUTPUT = ROOT / "frames"
OUTPUT.mkdir(exist_ok=True)
XS = [0, 444, 887, 1331, 1774]
YS = [0, 444, 887]

for source in ROOT.glob("mizrak_at_*.png"):
    sheet = Image.open(source).convert("RGBA")
    strip = Image.new("RGBA", (444 * 8, 444))
    for index in range(8):
        col, row = index % 4, index // 4
        frame = sheet.crop((XS[col], YS[row], XS[col + 1], YS[row + 1]))
        if index in (5, 6):
            # The detached flying spear belongs to the projectile renderer.
            alpha = frame.getchannel("A")
            mask = alpha.point(lambda value: 255 if value > 25 else 0)
            candidates = [(x, y) for y in range(100, 270, 4)
                          for x in range(150, 300, 4) if mask.getpixel((x, y))]
            if candidates:
                seed = min(candidates, key=lambda p: (p[0]-222)**2 + (p[1]-180)**2)
                ImageDraw.floodfill(mask, seed, 128)
                body = mask.point(lambda value: 255 if value == 128 else 0)
                body = body.filter(ImageFilter.MaxFilter(5))
                frame.putalpha(ImageChops.multiply(alpha, body))
        strip.paste(frame, (index * 444, 0))
    strip.save(OUTPUT / source.name, optimize=True)
