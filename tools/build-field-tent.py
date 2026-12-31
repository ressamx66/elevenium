"""Cut out the supplied field-tent illustration for use as a world sprite."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

root = Path(__file__).resolve().parents[1] / "assets/image/MAP"
source = Image.open(root / "t1-uretim_cadiri.png").convert("RGBA")
mask = Image.new("L", source.size)
draw = ImageDraw.Draw(mask)
# Tent canopy, posts and interior.
draw.polygon([(522,324),(620,306),(703,279),(782,239),(852,202),(878,187),
              (884,166),(903,166),(912,193),(1068,286),
              (1071,267),(1088,268),(1099,304),(1118,319),(1115,351),
              (1132,621),(1095,650),(1006,669),(941,675),(901,658),
              (844,676),(779,690),(701,690),(641,668),(566,655),
              (482,672),(407,672),(421,486),(449,451),(492,360)], fill=255)
# Tool rack, banner, barrel, crate and sack.
draw.polygon([(415,444),(450,437),(478,481),(563,494),(609,495),(643,658),
              (596,689),(480,682),(399,676)], fill=255)
draw.polygon([(688,392),(716,392),(722,434),(765,437),(769,606),
              (724,650),(726,766),(691,772),(686,627),(677,466)], fill=255)
draw.polygon([(1122,496),(1182,491),(1198,575),(1166,618),(1113,614)], fill=255)
draw.polygon([(1166,598),(1254,567),(1310,596),(1307,682),(1227,710),(1166,667)], fill=255)
draw.polygon([(564,677),(590,650),(615,647),(648,679),(662,746),(643,776),
              (586,785),(553,766)], fill=255)
# Guy ropes and pegs.
draw.line([(530,330),(271,576)], fill=255, width=7)
draw.polygon([(254,558),(277,557),(288,584),(273,602),(251,589)], fill=255)
draw.line([(1090,326),(1283,589)], fill=255, width=5)
mask = mask.filter(ImageFilter.GaussianBlur(1.2))
source.putalpha(mask)
source = source.crop(mask.getbbox())
source.thumbnail((640, 640), Image.Resampling.LANCZOS)
source.save(root / "t1-uretim_cadiri_sprite.png", optimize=True)
