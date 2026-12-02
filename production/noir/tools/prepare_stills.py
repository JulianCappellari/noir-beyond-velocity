"""Prepare NOIR web images from the approved production plates."""

import argparse
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageOps

ROOT = Path(__file__).resolve().parents[3]
PRODUCTION = ROOT / "production/noir"
ASSETS = ROOT / "public/assets/noir"
SOURCES = PRODUCTION / "sources"
MASTERS = PRODUCTION / "masters"
REFERENCE_SIZE = (836, 470)
RESAMPLE = Image.Resampling.LANCZOS


def read_image(path):
    with Image.open(path) as image:
        return image.convert("RGB")


def plate(name, fallback=None):
    path = SOURCES / f"{name}.png"
    if path.is_file():
        return read_image(path)
    if fallback:
        return read_image(MASTERS / f"{fallback}.png")
    raise FileNotFoundError(path)


def save_web(image, relative, width=None, quality=87):
    if width and image.width > width:
        image = image.resize((width, round(image.height * width / image.width)), RESAMPLE)
    path = ASSETS / relative
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, "WEBP", quality=quality, method=6)
    return path


def save_png(image, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, optimize=True)


def framed_mobile(image, width=864, height=1152, top=333):
    """Keep the whole vehicle at the bottom of a vertical matte."""
    shot = ImageOps.contain(image, (width, round(height * 0.68)), RESAMPLE)
    rgb = np.asarray(shot).astype(np.float32)
    tail = min(round(height * 0.17), height - top - shot.height)
    canvas = np.zeros((height, width, 3), dtype=np.uint8)
    canvas[:] = [8, 9, 11]
    feather = min(round(shot.height * 0.17), 80)
    t = np.linspace(0, 1, feather, dtype=np.float32)[:, None, None]
    rgb[:feather] = canvas[0, 0] * (1 - t) + rgb[:feather] * t
    left = (width - shot.width) // 2
    canvas[top:top + shot.height, left:left + shot.width] = np.rint(rgb).astype(np.uint8)
    # Extend the floor into the matte with a broad light falloff.
    if tail > 0:
        edge = Image.fromarray(canvas[top + shot.height - 18:top + shot.height])
        edge = edge.resize((width, tail), Image.Resampling.BICUBIC).filter(ImageFilter.GaussianBlur(10))
        a = np.linspace(1, 0, tail, dtype=np.float32)[:, None, None] ** 2
        y = top + shot.height
        canvas[y:y + tail] = np.rint(np.asarray(edge) * a + canvas[0, 0] * (1 - a)).astype(np.uint8)
    return Image.fromarray(canvas)


def macro(image, box):
    return image.crop(tuple(round(p * d) for p, d in zip(box, image.size * 2)))


def portrait(image, name, width):
    path = SOURCES / f"{name}.png"
    if path.is_file():
        return ImageOps.fit(read_image(path), (width, width * 4 // 3), RESAMPLE, centering=(0.5, 0.53))
    return framed_mobile(image, width, width * 4 // 3, round(width * 0.385))


def prepare_stills():
    hero = plate("awakening", "ref-front-three")
    poster = save_web(hero, "hero/awakening-desktop.webp", 1600, 89)
    save_web(hero, "hero/awakening-1280.webp", 1280, 86)
    save_web(hero, "hero/awakening-poster.webp", 960, 85)
    save_web(portrait(hero, "awakening-mobile", 864), "mobile/awakening.webp", quality=88)
    save_web(portrait(hero, "awakening-mobile", 432), "mobile/awakening-432.webp", quality=84)

    save_web(plate("front", "ref-front"), "hero/frontal.webp", 1440, 87)
    save_web(plate("side", "ref-side"), "exterior/profile.webp", 1440, 87)
    save_web(read_image(MASTERS / "ref-front-three.png"), "exterior/front-three.webp")
    save_web(read_image(MASTERS / "ref-rear-three.png"), "exterior/rear-three.webp")

    reference = read_image(MASTERS / "vehicle-master.png")
    save_web(reference, "engineering/vehicle-reference.webp", 1440, 87)
    for angle in ("front", "side", "rear-three"):
        save_web(read_image(MASTERS / f"ref-{angle}.png"), f"engineering/ortho-{angle}.webp")
    if (SOURCES / "rear-ortho.png").is_file():
        save_web(plate("rear-ortho"), "engineering/ortho-rear-study.webp", 1200)

    # Small crops from exact reference geometry are available for tight cutaways.
    front = read_image(MASTERS / "ref-front-three.png")
    rear = read_image(MASTERS / "ref-rear-three.png")
    save_web(macro(front, (0.317, 0.516, 0.486, 0.719)), "details/light-signature.webp", quality=93)
    save_web(macro(rear, (0.579, 0.345, 0.974, 0.709)), "details/rear-signature.webp", quality=91)
    for name in ("wheel-macro", "aero-macro", "diffuser-macro", "headlight-macro"):
        if (SOURCES / f"{name}.png").is_file():
            save_web(plate(name), f"details/{name}.webp", 1250, 88)

    if (SOURCES / "cockpit.png").is_file():
        cabin = plate("cockpit")
        save_web(cabin, "cockpit/cabin.webp", 1440, 88)
        save_web(framed_mobile(cabin), "mobile/cockpit.webp", quality=87)
        cabin_crops = {
            "wheel-controls": (0.13, 0.23, 0.63, 0.80),
            "instrumentation": (0.20, 0.24, 0.81, 0.48),
            "seat-material": (0.39, 0.43, 0.995, 0.99),
        }
        for name, bounds in cabin_crops.items():
            save_web(macro(cabin, bounds), f"cockpit/{name}.webp", 1080, 90)
        for source, name in (("cockpit-controls", "controls-macro"), ("cockpit-materials", "materials-macro")):
            if (SOURCES / f"{source}.png").is_file():
                save_web(plate(source), f"cockpit/{name}.webp", 1250, 89)

    if (SOURCES / "performance.png").is_file():
        performance = plate("performance")
        save_web(performance, "performance/night-circuit.webp", 1600, 88)
        save_web(performance, "performance/night-poster.webp", 960, 85)
        save_web(framed_mobile(performance), "mobile/performance.webp", quality=87)

    closing = plate("closing", "ref-rear-three")
    save_web(closing, "video/final-statement-poster.webp", 1280, 88)
    save_web(closing, "exterior/final-statement.webp", 1600, 88)
    save_web(portrait(closing, "closing-mobile", 864), "mobile/final-statement.webp", quality=87)
    save_web(portrait(closing, "closing-mobile", 432), "mobile/final-statement-432.webp", quality=84)
    print(f"Web stills ready at {poster.parent}")


# Polygons are measured in the 836 px reference views. Hard edges follow the
# wheel apertures and strip the canopy, air channels, lamps and carbon sill.
PAINT_PANELS = {
    "front-three": [
        [(53,266),(72,229),(100,204),(146,182),(246,182),(273,166),(247,198),(328,200),(399,184),(476,187),(505,201),(467,194),(439,209),(422,239),(410,259),(397,255),(377,258),(359,265),(306,280),(251,300),(100,301),(64,294)],
        [(291,322),(315,301),(365,288),(393,253),(413,255),(408,288),(410,349),(397,353),(334,353)],
        [(516,332),(515,271),(511,237),(490,207),(523,187),(604,182),(650,159),(698,154),(754,147),(785,157),(805,180),(808,198),(791,184),(774,183),(758,198),(746,225),(738,269),(728,290),(718,293),(730,237),(735,179),(701,186),(664,199),(620,222),(571,257)],
    ],
    "side": [
        [(38,291),(70,258),(103,235),(148,217),(207,208),(256,212),(311,206),(390,196),(446,185),(505,173),(573,170),(638,178),(693,178),(757,187),(808,211),(805,267),(797,286),(788,285),(787,248),(768,219),(743,207),(716,208),(694,219),(676,243),(671,281),(668,326),(625,327),(632,281),(639,245),(633,214),(605,214),(541,226),(483,243),(426,264),(355,286),(287,318),(268,331),(263,322),(274,298),(278,271),(266,248),(250,229),(224,220),(194,218),(168,227),(148,248),(139,276),(139,325),(116,330),(92,307),(72,297)],
        [(293,324),(341,307),(417,288),(486,271),(551,250),(585,233),(617,228),(585,255),(566,275),(553,289),(515,305),(459,315),(375,320)],
    ],
    "rear-three": [
        [(65,183),(79,175),(113,172),(161,178),(193,172),(219,154),(232,168),(279,162),(324,151),(362,136),(400,132),(440,137),(486,153),(531,160),(585,163),(640,157),(681,138),(731,135),(781,150),(805,180),(782,180),(750,176),(700,179),(641,182),(591,181),(560,180),(512,181),(485,196),(481,219),(478,249),(457,283),(449,290),(449,255),(443,217),(430,187),(410,172),(381,165),(359,180),(343,207),(337,254),(335,300),(315,305),(309,285),(313,248),(327,219),(341,178),(306,180),(264,195),(222,217),(185,244),(150,273),(121,299),(114,292),(111,247),(101,216),(88,196)],
        [(124,306),(154,290),(188,274),(226,257),(268,230),(300,213),(285,241),(276,265),(258,276),(225,289),(174,298)],
    ],
}

RIMS = {
    "front-three": [(467, 288, 43, 72), (777, 243, 27, 54)],
    "side": [(207, 281, 58, 59), (716, 275, 56, 60)],
    "rear-three": [(78, 252, 33, 59), (393, 261, 49, 78)],
}


def mask_for(angle, size, rim=False):
    oversample = 3
    width, height = size
    sx, sy = (width * oversample / REFERENCE_SIZE[0], height * oversample / REFERENCE_SIZE[1])
    image = Image.new("L", (width * oversample, height * oversample))
    draw = ImageDraw.Draw(image)
    if rim:
        for x, y, rx, ry in RIMS[angle]:
            draw.ellipse(((x - rx) * sx, (y - ry) * sy, (x + rx) * sx, (y + ry) * sy), fill=255)
    else:
        for panel in PAINT_PANELS[angle]:
            draw.polygon([(round(x * sx), round(y * sy)) for x, y in panel], fill=255)
    return image.resize(size, RESAMPLE).filter(ImageFilter.GaussianBlur(1.1))


def blend(base, target, weight):
    return base + (target - base) * weight[:, :, None]


def coated(base, paint, paint_mask):
    if paint == "obsidian":
        return base
    luma = base @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    # Preserve unlit grooves and clearcoat highlights while grading the pigment.
    surface = np.clip((luma - 12) / 31, 0, 1)
    if paint == "titanium":
        pigment = np.array([53, 58, 65], dtype=np.float32)
        weight = surface * (1 - np.clip((luma - 160) / 175, 0, 0.55))
        return blend(base, base + pigment, paint_mask * weight)
    stain = np.array([1.67, 0.60, 0.64], dtype=np.float32)
    weight = surface * (1 - np.clip((luma - 85) / 116, 0, 0.83))
    return blend(base, base * stain + np.array([14, -1, 0], dtype=np.float32), paint_mask * weight)


def alloy(base, wheel, wheel_mask):
    if wheel == "forged":
        return base
    luma = base @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    chroma = base.max(axis=2) - base.min(axis=2)
    red = (base[:, :, 0] - base[:, :, 1] > 10) & (chroma > 15)
    weight = np.clip((luma - 29) / 37, 0, 1) * (~red) * wheel_mask
    return blend(base, base * 1.60 + np.array([18, 21, 28], dtype=np.float32), weight)


def prepare_configurator():
    for angle in PAINT_PANELS:
        image = read_image(MASTERS / f"ref-{angle}.png")
        image = image.crop((0, 0, *REFERENCE_SIZE))
        paint_mask = mask_for(angle, image.size)
        rim_mask = mask_for(angle, image.size, rim=True)
        save_png(paint_mask, ASSETS / f"configurator/masks/{angle}-paint.png")
        save_png(rim_mask, ASSETS / f"configurator/masks/{angle}-rims.png")
        pixels = np.asarray(image, dtype=np.float32)
        for paint in ("obsidian", "titanium", "crimson"):
            finish = coated(pixels, paint, np.asarray(paint_mask, dtype=np.float32) / 255)
            for wheel in ("forged", "machined"):
                variant = alloy(finish, wheel, np.asarray(rim_mask, dtype=np.float32) / 255)
                color = Image.fromarray(np.clip(np.rint(variant), 0, 255).astype(np.uint8))
                save_web(color, f"configurator/{angle}/{paint}-{wheel}.webp", quality=91)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("part", nargs="?", choices=("stills", "config", "all"), default="all")
    args = parser.parse_args()
    if args.part in ("all", "stills"):
        prepare_stills()
    if args.part in ("all", "config"):
        prepare_configurator()
