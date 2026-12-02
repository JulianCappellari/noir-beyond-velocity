"""Build contact sheets using web assets and decoded video frames."""

import argparse
import json
from pathlib import Path
import subprocess
import tempfile

from PIL import Image, ImageDraw, ImageFont, ImageOps

from prepare_stills import ASSETS, PRODUCTION

REVIEW = PRODUCTION / "review"
FONT = Path("C:/Windows/Fonts")
LEDGER = ASSETS / "media.json"

CAMPAIGN = (
    ("01 / AWAKENING", [
        ("Revelado", "hero/awakening-desktop.webp"), ("Frontal", "hero/frontal.webp"),
        ("Vertical", "mobile/awakening.webp"), ("Silueta", "sequences/awakening/key-000-silhouette.webp"),
    ]),
    ("02 / SCULPTED BY SPEED", [
        ("Perfil", "exterior/profile.webp"), ("Faro", "details/headlight-macro.webp"),
        ("Toma", "details/aero-macro.webp"), ("Freno", "details/wheel-macro.webp"),
        ("Difusor", "details/diffuser-macro.webp"),
    ]),
    ("03 / PERFORMANCE", [
        ("Seguimiento", "performance/night-circuit.webp"),
        ("Ápice", "sequences/night-circuit/key-032-apex.webp"),
        ("Vertical", "mobile/performance.webp"),
    ]),
    ("04 / COCKPIT", [
        ("Cabina", "cockpit/cabin.webp"), ("Mandos", "cockpit/controls-macro.webp"),
        ("Instrumentación", "cockpit/instrumentation.webp"), ("Textil y titanio", "cockpit/materials-macro.webp"),
    ]),
    ("05 / ENGINEERING", [
        ("Cotas", "technical-profile.png"), ("Flujo", "aero-flow.png"),
        ("Despiece conceptual", "architecture-study.png"), ("Ortográficas", "engineering/vehicle-reference.webp"),
    ]),
    ("06 / CONFIGURE", [
        ("Obsidian / forjado", "configurator/front-three/obsidian-forged.webp"),
        ("Titanium / mecanizado", "configurator/front-three/titanium-machined.webp"),
        ("Crimson / forjado", "configurator/front-three/crimson-forged.webp"),
        ("Titanium de perfil", "configurator/side/titanium-forged.webp"),
        ("Crimson trasero", "configurator/rear-three/crimson-forged.webp"),
    ]),
    ("07 / FINAL STATEMENT", [
        ("Cierre", "exterior/final-statement.webp"), ("Vertical", "mobile/final-statement.webp"),
        ("Firma", "sequences/final-statement/key-047-signature.webp"),
    ]),
)


def font(size):
    path = FONT / "arial.ttf"
    return ImageFont.truetype(str(path), size) if path.is_file() else ImageFont.load_default(size)


def card(back, image, x, y, label, width=332, height=186):
    image = ImageOps.contain(image.convert("RGB"), (width, height), Image.Resampling.LANCZOS)
    back.paste(image, (x + (width - image.width) // 2, y + (height - image.height) // 2))
    ImageDraw.Draw(back).text((x, y + height + 8), label, font=font(17), fill="#b8c1cb")


def render_svg_previews(chrome):
    with tempfile.TemporaryDirectory(prefix="noir-offline-svg-") as profile:
        for name, height in (("technical-profile", 690), ("aero-flow", 690), ("architecture-study", 740)):
            source = ASSETS / f"engineering/{name}.svg"
            target = REVIEW / f"{name}.png"
            subprocess.run(
                [chrome, "--headless=new", "--no-sandbox", "--disable-gpu", "--no-first-run",
                 "--disable-background-networking", "--disable-extensions", "--hide-scrollbars",
                 f"--user-data-dir={profile}", f"--window-size=1200,{height}",
                 f"--screenshot={target}", source.as_uri()],
                capture_output=True, check=True, timeout=20,
            )
            with Image.open(target) as image:
                if image.size != (1200, height) or image.convert("L").getextrema()[1] < 170:
                    raise ValueError(f"Unexpected screenshot for {name}")


def campaign_sheet():
    sheet = Image.new("RGB", (1760, 135 + len(CAMPAIGN) * 249), "#101318")
    draw = ImageDraw.Draw(sheet)
    draw.text((26, 19), "NOIR  NØ1", font=font(46), fill="#f4f5f6")
    draw.text((31, 76), "BEYOND VELOCITY / HOJA DE CONTACTO", font=font(15), fill="#c7d1d9")
    draw.line((28, 104, 1732, 104), fill="#9b3549", width=2)
    for row, (title, images) in enumerate(CAMPAIGN):
        y = 117 + row * 249
        draw.text((29, y), title, font=font(19), fill="#e2e8ec")
        for col, (label, rel) in enumerate(images):
            source = REVIEW / rel if rel.endswith(".png") else ASSETS / rel
            with Image.open(source) as image:
                card(sheet, image, 28 + col * 345, y + 32, label)
    sheet.save(REVIEW / "CONTACT_SHEET.jpg", "JPEG", quality=92, optimize=True)


def config_sheet(data):
    sheet = Image.new("RGB", (1600, 582), "#101318")
    draw = ImageDraw.Draw(sheet)
    draw.text((23, 12), "CONFIGURADOR / TRES ÁNGULOS Y SEIS ACABADOS", fill="#eef1f4", font=font(22))
    for row, angle in enumerate(data["angles"]):
        combinations = [(paint, wheel) for paint in data["paints"] for wheel in data["wheels"]]
        for col, (paint, wheel) in enumerate(combinations):
            path = ASSETS / f"configurator/{angle}/{paint}-{wheel}.webp"
            with Image.open(path) as image:
                card(sheet, image, 23 + col * 260, 50 + row * 171, f"{angle} / {paint} / {wheel}", 244, 137)
    sheet.save(REVIEW / "config-review.jpg", "JPEG", quality=94, optimize=True)


def decode(path, frame_count, size):
    frames = (0, frame_count // 2, frame_count - 1)
    select = "+".join(f"eq(n\\,{index})" for index in frames)
    result = subprocess.run(
        ["ffmpeg", "-hide_banner", "-loglevel", "error", "-xerror", "-i", str(path), "-an",
         "-vf", f"select={select},scale={size[0]}:{size[1]}:flags=lanczos",
         "-fps_mode", "passthrough", "-pix_fmt", "rgb24", "-f", "rawvideo", "-threads", "1", "-"],
        check=True, capture_output=True,
    )
    stride = size[0] * size[1] * 3
    if len(result.stdout) != 3 * stride:
        raise ValueError(f"Decode failed for {path.name}: {len(result.stdout)} bytes")
    return [
        (frame, Image.frombytes("RGB", size, result.stdout[i * stride:(i + 1) * stride]))
        for i, frame in enumerate(frames)
    ]


def motion_sheet(data):
    sheet = Image.new("RGB", (1600, 816), "#101318")
    draw = ImageDraw.Draw(sheet)
    draw.text((23, 12), "MOVIMIENTO / MP4 DECODIFICADO", font=font(23), fill="#eef1f4")
    for row, clip in enumerate(("awakening", "night-circuit", "final-statement")):
        y = 51 + row * 250
        draw.text((23, y), clip.upper(), font=font(17), fill="#e2e8ec")
        for suffix, size in (("", (336, 189)), ("-mobile", (127, 169))):
            key = f"video/{clip}{suffix}.mp4"
            frames = decode(ASSETS / key, data[key]["frames"], size)
            for index, (frame, image) in enumerate(frames):
                x = (1113 + index * 152) if suffix else (23 + index * 358)
                label = f"{frame / 24:.2f} s / {'MOV' if suffix else 'HOR'}"
                card(sheet, image, x, y + 23, label, *size)
    sheet.save(REVIEW / "motion-review.jpg", "JPEG", quality=94, optimize=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chrome", default="C:/Program Files/Google/Chrome/Application/chrome.exe")
    args = parser.parse_args()
    REVIEW.mkdir(parents=True, exist_ok=True)
    with LEDGER.open(encoding="utf-8") as file:
        data = json.load(file)
    render_svg_previews(args.chrome)
    campaign_sheet()
    config_sheet(data["configurator"])
    motion_sheet(data["assets"])
    print("Reviewed inputs: 3 SVG screenshots, 18 variants and 6 fully decoded videos")
