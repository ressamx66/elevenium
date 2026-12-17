"""Build eight-frame walk and run sheets from the front, rear and diagonal poses."""
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw

ART = Path(__file__).resolve().parent.parent / "assets/image/kahraman"
ARM_STEPS = (1, 2, 1, 0, -1, -2, -1, 0)
BODY_BOB = (0, -1, -2, -1, 0, -1, -2, -1)
RUN_ARMS = (2, 3, 2, 0, -2, -3, -2, 0)
RUN_BOB = (0, -1, -2, -3, 0, -1, -2, -3)

# Left and right of the source image, followed by its two boots and crown.
POSES = {
    "a": (
        [(4, 61), (17, 60), (23, 69), (18, 83), (4, 84)],
        [(59, 61), (71, 58), (76, 72), (74, 84), (60, 84), (56, 76)],
        [(20, 82), (38, 83), (37, 100), (20, 100)],
        [(40, 83), (57, 82), (59, 100), (41, 100)],
        [(14, 0), (60, 0), (57, 16), (19, 16)],
    ),
    "b": (
        [(12, 65), (26, 66), (32, 75), (29, 90), (15, 94), (10, 81)],
        [(59, 58), (70, 58), (73, 73), (64, 77), (59, 69)],
        [(23, 87), (42, 86), (42, 102), (23, 102)],
        [(43, 79), (58, 77), (58, 91), (42, 92)],
        [(16, 0), (55, 0), (53, 17), (18, 17)],
    ),
    "d": (
        [(15, 65), (28, 65), (29, 76), (24, 83), (14, 81)],
        [(40, 70), (53, 69), (58, 83), (53, 94), (41, 93), (38, 83)],
        [(27, 83), (39, 83), (39, 94), (27, 94)],
        [(37, 89), (52, 90), (52, 102), (36, 102)],
        [(17, 0), (59, 0), (55, 17), (20, 17)],
    ),
    "e": (
        [(6, 63), (19, 63), (24, 74), (20, 82), (6, 82)],
        [(50, 62), (63, 62), (68, 74), (64, 84), (53, 82)],
        [(18, 81), (34, 82), (33, 99), (17, 99)],
        [(37, 82), (52, 81), (55, 99), (37, 99)],
        [(15, 0), (56, 0), (53, 16), (20, 16)],
    ),
}


def mask_for(size, polygon):
    mask = Image.new("L", size)
    ImageDraw.Draw(mask).polygon(polygon, fill=255)
    return mask


def make_sheet(source, polygons, diagonal, running=False):
    blank = Image.new("RGBA", source.size)
    masks = [mask_for(source.size, polygon) for polygon in polygons]
    remaining = Image.new("L", source.size, 255)
    for index, mask in enumerate(masks):
        # Keep the innermost pixels at each seam to join moving art to the body.
        x0, y0, x1, y1 = mask.getbbox()
        seam = y0 + (10 if index == 4 else 7 if running else 6)
        cut = mask_for(source.size, [(x0, seam), (x1, seam), (x1, y1), (x0, y1)])
        if index == 4:
            cut = ImageChops.invert(cut)
        remaining = ImageChops.subtract(remaining, ImageChops.multiply(mask, cut))
    body = Image.composite(source, blank, remaining)
    parts = [Image.composite(source, blank, mask) for mask in masks]
    boot_clearance = [source.height - 1 - part.getbbox()[3] for part in parts[2:4]]
    arm_steps, body_bob = (RUN_ARMS, RUN_BOB) if running else (ARM_STEPS, BODY_BOB)
    sheet = Image.new("RGBA", (source.width * len(arm_steps), source.height))
    for i, (step, bob) in enumerate(zip(arm_steps, body_bob)):
        phase = (i - 2) % len(ARM_STEPS)
        stride = arm_steps[phase] if diagonal else 0
        boot_step = step * 2 if running else step
        frame = blank.copy()
        frame.alpha_composite(parts[2], (-stride, min(bob + boot_step, boot_clearance[0])))
        frame.alpha_composite(parts[3], (stride, min(bob - boot_step, boot_clearance[1])))
        frame.alpha_composite(body, (0, bob))
        frame.alpha_composite(parts[0], (0, bob - step))
        frame.alpha_composite(parts[1], (0, bob + step))
        hair_drift = ARM_STEPS[(i - 3) % len(ARM_STEPS)] // 2
        frame.alpha_composite(parts[4], (hair_drift, bob))
        sheet.paste(frame, (i * source.width, 0))
    return sheet


if __name__ == "__main__":
    for pose, polygons in POSES.items():
        with Image.open(ART / f"kah01{pose}.png") as image:
            source = image.convert("RGBA")
        for action in ("walk", "run"):
            sheet = make_sheet(source, polygons, pose in ("b", "d"), running=action == "run")
            sheet.save(ART / f"kah01-{action}-{pose}.png")
