"""Cut the existing east sprite and render an eight-frame OpenBone walk."""
import hashlib
import json
from pathlib import Path
import subprocess

from PIL import Image, ImageChops, ImageDraw, ImageEnhance

HERE = Path(__file__).resolve().parent
SOURCE = HERE.parent / "assets/image/kahraman/kah01c.png"
PARTS = HERE / "parts"
OUT = HERE / "output"
CLI = HERE / "node_modules/@openbone/cli/dist/bin.js"
WIDTH, HEIGHT, FPS = 72, 103, 12
ORIGIN = (36, 88)

# Shared pixels around each joint keep the limb connected during rotation.
MASKS = {
    "head": [(0, 0), (71, 0), (71, 61), (59, 71), (49, 72), (19, 71), (0, 65)],
    "torso": [(19, 67), (44, 68), (54, 66), (59, 70), (55, 79), (49, 90),
              (36, 92), (38, 81), (34, 74), (22, 77)],
    "shoulder": [(20, 69), (37, 69), (40, 74), (36, 81), (22, 81)],
    "upper_arm": [(22, 74), (35, 74), (38, 79), (36, 85), (22, 86)],
    "forearm": [(22, 80), (37, 80), (37, 89), (23, 92), (21, 87)],
    "hand": [(22, 85), (36, 85), (36, 92), (30, 95), (23, 91)],
    "thigh": [(35, 82), (49, 81), (48, 90), (44, 95), (33, 93)],
    "shin": [(35, 88), (46, 88), (46, 97), (30, 98), (30, 93)],
    "boot": [(28, 94), (46, 93), (48, 96), (48, 102), (27, 102)],
}

# Each tip overlaps its stationary root. Only the outer tip is cut from the head
# so the moving artwork does not leave a fixed copy of the silhouette behind.
HAIR_TIPS = {
    "hair_back": (
        [(0, 12), (17, 12), (23, 21), (16, 29), (0, 31)],
        [(0, 12), (13, 12), (16, 20), (11, 26), (0, 28)],
    ),
    "hair_crown": (
        [(13, 0), (32, 0), (34, 14), (20, 22), (13, 19)],
        [(13, 0), (32, 0), (32, 10), (15, 17)],
    ),
    "hair_front": (
        [(32, 0), (54, 0), (54, 13), (43, 16), (30, 14)],
        [(32, 0), (54, 0), (54, 9), (41, 11), (31, 12)],
    ),
}

# name, parent, pivot in source pixels, source part, artwork offset, darkening
LAYERS = [
    ("root", None, ORIGIN, None, (0, 0), 1),
    ("pelvis", "root", (39, 86), None, (0, 0), 1),
    ("far_thigh", "pelvis", (45, 85), "thigh", (6, -1), .82),
    ("far_shin", "far_thigh", (45, 92), "shin", (6, -1), .82),
    ("far_boot", "far_shin", (45, 96), "boot", (6, -1), .82),
    ("near_thigh", "pelvis", (38, 85), "thigh", (0, 0), 1),
    ("near_shin", "near_thigh", (38, 92), "shin", (0, 0), 1),
    ("near_boot", "near_shin", (38, 97), "boot", (0, 0), 1),
    ("torso", "pelvis", (39, 86), "torso", (0, 0), 1),
    ("far_shoulder", "torso", (48, 73), "shoulder", (23, -3), .78),
    ("far_upper_arm", "far_shoulder", (49, 76), "upper_arm", (22, -2), .78),
    ("far_forearm", "far_upper_arm", (50, 83), "forearm", (22, -2), .78),
    ("far_hand", "far_forearm", (50, 87), "hand", (22, -2), .78),
    ("near_shoulder", "torso", (29, 72), "shoulder", (0, 0), 1),
    ("near_upper_arm", "near_shoulder", (29, 76), "upper_arm", (0, 0), 1),
    ("near_forearm", "near_upper_arm", (29, 83), "forearm", (0, 0), 1),
    ("near_hand", "near_forearm", (29, 88), "hand", (0, 0), 1),
    ("head", "torso", (39, 65), "head", (0, 0), 1),
    ("hair_back", "head", (17, 24), "hair_back", (0, 0), 1),
    ("hair_crown", "head", (24, 16), "hair_crown", (0, 0), 1),
    ("hair_front", "head", (42, 13), "hair_front", (0, 0), 1),
]
DRAW_ORDER = [
    "far_thigh", "far_shin", "far_boot", "far_shoulder", "far_upper_arm",
    "far_forearm", "far_hand", "near_thigh", "near_shin", "near_boot",
    "torso", "near_shoulder", "near_upper_arm", "near_forearm", "near_hand", "head",
    "hair_back", "hair_crown", "hair_front",
]


def json_write(path, data):
    path.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")


def make_parts(source):
    def polygon_mask(polygon):
        mask = Image.new("1", source.size)
        ImageDraw.Draw(mask).polygon(polygon, fill=1)
        return mask

    masks = {name: polygon_mask(polygon) for name, polygon in MASKS.items()}
    for name, (artwork, tip) in HAIR_TIPS.items():
        masks[name] = polygon_mask(artwork)
        masks["head"] = ImageChops.logical_and(masks["head"], ImageChops.invert(polygon_mask(tip)))

    parts = {}
    for name, mask in masks.items():
        part = Image.composite(source, Image.new("RGBA", source.size), mask)
        box = part.getbbox()
        parts[name] = (part.crop(box), box)
    return parts


def make_rig(source):
    parts = make_parts(source)
    pivots = {name: pivot for name, _, pivot, *_ in LAYERS}
    bones, bindings = [], {}
    for name, parent, (x, y), part, (dx, dy), shade in LAYERS:
        px, py = pivots[parent] if parent else ORIGIN
        bone = {"name": name, "x": x - px, "y": py - y}
        if parent:
            bone["parent"] = parent
        bones.append(bone)
        if part:
            texture, (left, top, right, bottom) = parts[part]
            ImageEnhance.Brightness(texture).enhance(shade).save(PARTS / f"{name}.png")
            bindings[name] = {name: {
                "x": (left + right) / 2 + dx - x, "y": y - (top + bottom) / 2 - dy,
                "width": texture.width, "height": texture.height,
            }}

    # Two mirrored half-cycles. Low torso bob and counter-swing retain the top-down view.
    near_thigh = [24, 11, -6, -26, -27, -12, 8, 24]
    near_knee = [-5, -7, -9, -6, -4, -28, -39, -20]
    near_ankle = [-11, -2, 6, 12, 9, 19, 21, 4]
    arm = [-14, -9, 0, 9, 14, 9, 0, -9]
    angles = {
        "torso": [1, 1, 0, -1, -1, -1, 0, 1],
        "head": [-1.5, -.8, .3, 1.3, 1.5, .8, -.3, -1.3],
        # The tufts follow the head and lag the footfall by different amounts.
        "hair_back": [-4, -8, -3, 5, 4, 8, 3, -5],
        "hair_crown": [5, -3, -7, -3, -5, 3, 7, 3],
        "hair_front": [3, 5, -2, -6, -3, -5, 2, 6],
        "near_thigh": near_thigh,
        "near_shin": near_knee,
        "near_boot": near_ankle,
        "near_shoulder": [value * .16 for value in arm],
        "near_upper_arm": arm,
        "near_forearm": [2, 3, 6, 10, 11, 9, 6, 3],
        "near_hand": [1, 0, -2, -3, -2, 0, 1, 2],
    }
    for side in ("thigh", "shin", "boot", "shoulder", "upper_arm", "forearm", "hand"):
        near = angles[f"near_{side}"]
        angles[f"far_{side}"] = near[4:] + near[:4]
    timelines = {
        bone: {"rotate": [{"time": i / FPS, "angle": value} for i, value in enumerate(values + values[:1])]}
        for bone, values in angles.items()
    }
    bob = [0, 1, 2, 1, 0, 1, 2, 1, 0]
    timelines["pelvis"] = {"translate": [{"time": i / FPS, "y": value} for i, value in enumerate(bob)]}
    return {
        "skeleton": {"spine": "3.8.99", "name": "Kervanci east walk", "fps": FPS},
        "bones": bones,
        "slots": [{"name": name, "bone": name, "attachment": name} for name in DRAW_ORDER],
        "skins": {"default": bindings},
        "animations": {"walk_east": {"bones": timelines}},
    }


def openbone(*args):
    subprocess.run(["node", str(CLI), *map(str, args)], cwd=HERE, check=True)


def main():
    for folder in (PARTS, OUT):
        folder.mkdir(exist_ok=True)
    with Image.open(SOURCE) as image:
        source = image.convert("RGBA")
    if source.size != (WIDTH, HEIGHT):
        raise ValueError(f"Unexpected east sprite dimensions: {source.size}")
    rig_file = HERE / "walk-east.spine.json"
    project = HERE / "walk-east.obone"
    json_write(rig_file, make_rig(source))
    openbone("import", rig_file, "--images", PARTS, "--out", project, "--force")
    doc = json.loads(project.read_text(encoding="utf-8"))
    doc.update(width=WIDTH, height=HEIGHT, originX=ORIGIN[0], originY=ORIGIN[1], background="transparent")
    json_write(project, doc)
    openbone("validate", project)

    sheet = Image.new("RGBA", (WIDTH * 8, HEIGHT))
    frames = []
    for i in range(8):
        filename = OUT / f"walk-east-{i + 1:02d}.png"
        openbone("render", project, "--animation", "walk_east", "--time", i / FPS, "--out", filename)
        with Image.open(filename) as image:
            frame = image.convert("RGBA")
        bounds = frame.getbbox()
        if frame.size != source.size or not bounds or frame.getpixel((0, 0))[3] != 0:
            raise ValueError(f"Unexpected frame format: {filename.name}, {bounds}")
        if bounds[0] == 0 or bounds[1] == 0 or bounds[2] == WIDTH or bounds[3] == HEIGHT:
            raise ValueError(f"Artwork touches the frame boundary: {filename.name}, {bounds}")
        sheet.paste(frame, (i * WIDTH, 0))
        frames.append(frame)
    if len({frame.tobytes() for frame in frames}) != 8:
        raise ValueError("The eight animation frames must be unique")
    sheet.save(OUT / "walk-east-sheet.png")
    frames[0].save(OUT / "walk-east-preview.png", save_all=True, append_images=frames[1:],
                   duration=[83, 83, 84, 83, 83, 84, 83, 84], loop=0, disposal=1, blend=0)
    json_write(OUT / "walk-east.json", {
        "image": "walk-east-sheet.png", "direction": "east", "facing": 0, "fps": FPS, "loop": True,
        "frameWidth": WIDTH, "frameHeight": HEIGHT, "canvasDrawHeight": 48,
        "frameOrigin": [WIDTH / 2, HEIGHT / 2], "sourceSha256": hashlib.sha256(SOURCE.read_bytes()).hexdigest(),
        "frames": [{"x": i * WIDTH, "y": 0, "w": WIDTH, "h": HEIGHT} for i in range(8)],
    })


if __name__ == "__main__":
    main()
