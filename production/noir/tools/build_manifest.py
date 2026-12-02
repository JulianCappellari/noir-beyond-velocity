"""Measure, validate and index all public NOIR assets."""

from collections import Counter
from fractions import Fraction
import hashlib
import json
from pathlib import Path
import re
import subprocess
import xml.etree.ElementTree as ET

import numpy as np
from PIL import Image

from prepare_stills import ASSETS, REFERENCE_SIZE, ROOT

DOCS = ROOT / "docs/production"
PREFIX = "/assets/noir/"
MIME = {".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".mp4": "video/mp4"}
FPS = 24
CONFIG = {
    "angles": ["front-three", "side", "rear-three"],
    "paints": ["obsidian", "titanium", "crimson"],
    "wheels": ["forged", "machined"],
    "defaults": {"angle": "front-three", "paint": "obsidian", "wheel": "forged"},
    "urlPattern": PREFIX + "configurator/{angle}/{paint}-{wheel}.webp",
    "maskPattern": PREFIX + "configurator/masks/{angle}-{channel}.png",
    "maskChannels": ["paint", "rims"],
}

CHAPTERS = {
    "awakening": {
        "poster": "hero/awakening-poster.webp",
        "desktop": "hero/awakening-desktop.webp",
        "mobile": "mobile/awakening.webp",
        "mobileSmall": "mobile/awakening-432.webp",
        "video": "video/awakening.mp4",
        "mobileVideo": "video/awakening-mobile.mp4",
        "motionPoster": "sequences/awakening/key-119-revealed.webp",
        "mobileMotionPoster": "mobile/awakening-motion-revealed.webp",
        "front": "hero/frontal.webp",
    },
    "sculpted-by-speed": {
        "primary": "exterior/profile.webp",
        "gallery": [
            "details/headlight-macro.webp", "details/aero-macro.webp",
            "details/wheel-macro.webp", "details/diffuser-macro.webp",
        ],
    },
    "unleash-performance": {
        "desktop": "performance/night-circuit.webp",
        "mobile": "mobile/performance.webp",
        "poster": "performance/night-poster.webp",
        "video": "video/night-circuit.mp4",
        "mobileVideo": "video/night-circuit-mobile.mp4",
        "motionPoster": "sequences/night-circuit/key-000-entry.webp",
        "mobileMotionPoster": "mobile/night-circuit-motion-entry.webp",
    },
    "the-cockpit": {
        "desktop": "cockpit/cabin.webp",
        "mobile": "mobile/cockpit.webp",
        "gallery": [
            "cockpit/controls-macro.webp", "cockpit/instrumentation.webp",
            "cockpit/materials-macro.webp", "cockpit/seat-material.webp",
        ],
    },
    "engineered-to-perfection": {
        "primary": "engineering/technical-profile.svg",
        "gallery": [
            "engineering/aero-flow.svg", "engineering/architecture-study.svg",
            "engineering/ortho-front.webp", "engineering/ortho-side.webp",
            "engineering/ortho-rear-study.webp", "engineering/ortho-rear-three.webp",
        ],
    },
    "configure-your-noir": {
        "primary": "configurator/front-three/obsidian-forged.webp",
    },
    "the-final-statement": {
        "desktop": "exterior/final-statement.webp",
        "mobile": "mobile/final-statement.webp",
        "mobileSmall": "mobile/final-statement-432.webp",
        "poster": "video/final-statement-poster.webp",
        "video": "video/final-statement.mp4",
        "mobileVideo": "video/final-statement-mobile.mp4",
        "motionPoster": "sequences/final-statement/key-000-entry.webp",
        "mobileMotionPoster": "mobile/final-statement-motion-entry.webp",
    },
}

SOURCE_MAP = {
    "hero/awakening": "sources/awakening.png",
    "hero/frontal": "sources/front.png",
    "exterior/profile": "sources/side.png",
    "exterior/front-three": "masters/ref-front-three.png",
    "exterior/rear-three": "masters/ref-rear-three.png",
    "details/light-signature": "masters/ref-front-three.png",
    "details/rear-signature": "masters/ref-rear-three.png",
    "engineering/ortho-rear-study": "sources/rear-ortho.png",
    "engineering/vehicle-reference": "masters/vehicle-master.png",
    "cockpit/controls-macro": "sources/cockpit-controls.png",
    "cockpit/materials-macro": "sources/cockpit-materials.png",
    "mobile/final-statement": "sources/closing-mobile.png",
    "mobile/awakening": "sources/awakening-mobile.png",
}


def web_paths(value):
    if isinstance(value, str):
        yield value
    elif isinstance(value, dict):
        for nested in value.values():
            yield from web_paths(nested)
    elif isinstance(value, list):
        yield from value


def origin(relative):
    stem = relative.rsplit(".", 1)[0]
    for pattern, source in SOURCE_MAP.items():
        if stem == pattern or (stem.startswith(pattern + "-") and "-motion-" not in stem):
            return source
    if relative.endswith(".svg"):
        return "tools/prepare_graphics.py"
    if relative.startswith("configurator/"):
        match = re.search(r"front-three|rear-three|side", relative)
        return f"masters/ref-{match[0]}.png + tools/prepare_stills.py"
    if relative.startswith("textures/"):
        return f"materials/{Path(stem).name}.png"
    if relative.startswith("details/"):
        return f"sources/{Path(stem).name}.png"
    if relative.startswith("engineering/ortho-"):
        return f"masters/ref-{Path(stem).name.removeprefix('ortho-')}.png"
    if "cockpit" in stem:
        return "sources/cockpit.png"
    clip = "closing" if "final-statement" in stem else (
        "performance" if "performance" in stem or "night-" in stem else "awakening"
    )
    animated = relative.endswith(".mp4") or relative.startswith("sequences/") or "-motion-" in relative
    recipe = " + tools/render_motion.py" if animated else ""
    return f"sources/{clip}.png{recipe}"


def ffprobe(path):
    result = subprocess.run(
        ["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", str(path)],
        check=True, capture_output=True, text=True,
    )
    data = json.loads(result.stdout)
    if len(data["streams"]) != 1:
        raise ValueError(f"{path.name} must contain exactly one silent video stream")
    stream = data["streams"][0]
    fps = Fraction(stream["avg_frame_rate"])
    if stream["codec_name"] != "h264" or stream["pix_fmt"] != "yuv420p" or fps != FPS:
        raise ValueError(f"Unexpected video properties in {path.name}")
    frames = int(stream["nb_frames"])
    duration = float(data["format"]["duration"])
    if duration != frames / fps:
        raise ValueError(f"Unexpected duration in {path.name}: {duration}")
    return {
        "width": stream["width"], "height": stream["height"],
        "codec": "h264", "pixelFormat": "yuv420p", "fps": int(fps),
        "frames": frames, "durationSeconds": duration, "audio": False,
    }


def metrics(path):
    if path.suffix == ".mp4":
        return ffprobe(path)
    if path.suffix == ".svg":
        root = ET.parse(path).getroot()
        if root.tag != "{http://www.w3.org/2000/svg}svg":
            raise ValueError(f"{path.name} is not an SVG")
        _, _, width, height = map(int, root.attrib["viewBox"].split())
        return {"width": width, "height": height}
    with Image.open(path) as image:
        image.load()
        return {
            "width": image.width, "height": image.height,
            "mode": image.mode, "alpha": image.mode in ("RGBA", "LA"),
        }


def validate_configurator():
    for angle in CONFIG["angles"]:
        expected_shape = (REFERENCE_SIZE[1], REFERENCE_SIZE[0], 3)

        def image(paint, wheel):
            with Image.open(ASSETS / f"configurator/{angle}/{paint}-{wheel}.webp") as variant:
                pixels = np.asarray(variant, dtype=np.int16)
            if pixels.shape != expected_shape:
                raise ValueError(f"Incorrect configurator dimensions in {angle}/{paint}-{wheel}")
            return pixels

        base = image("obsidian", "forged")
        mask_file = ASSETS / f"configurator/masks/{angle}-paint.png"
        mask = np.asarray(Image.open(mask_file))
        inside = mask > 220
        outside = mask == 0
        for paint in CONFIG["paints"][1:]:
            diff = np.abs(image(paint, "forged") - base).mean(axis=2)
            if diff[inside].mean() < 8 or diff[outside].mean() > 2:
                raise ValueError(f"Paint changes either invisible or leaking for {angle}/{paint}")
        rim_mask = np.asarray(Image.open(ASSETS / f"configurator/masks/{angle}-rims.png")) > 245
        for paint in CONFIG["paints"]:
            image(paint, "machined")
        changed = np.abs(image("obsidian", "machined") - base).mean(axis=2)
        if (changed[rim_mask] > 12).mean() < 0.12:
            raise ValueError(f"Machined rims are too subtle for {angle}")


def manifest():
    index = {}
    for path in sorted(ASSETS.rglob("*")):
        if not path.is_file() or path.suffix == ".json":
            continue
        relative = path.relative_to(ASSETS).as_posix()
        if path.suffix not in MIME or ".partial." in relative:
            raise ValueError(f"Unexpected public file: {relative}")
        with path.open("rb") as source:
            digest = hashlib.file_digest(source, "sha256").hexdigest()
        index[relative] = {
            "url": PREFIX + relative,
            "status": "FINAL",
            "mime": MIME[path.suffix],
            "bytes": path.stat().st_size,
            "sha256": digest,
            **metrics(path),
            "productionSource": origin(relative),
        }
        for source in index[relative]["productionSource"].split(" + "):
            if not (ROOT / "production/noir" / source).is_file():
                raise FileNotFoundError(f"{relative} references missing production source {source}")
    for path in web_paths(CHAPTERS):
        if path not in index:
            raise FileNotFoundError(path)
    validate_configurator()
    scrub = []
    for key in sorted(index):
        if "/scrub/" in key:
            frame = int(Path(key).stem)
            scrub.append({"frame": frame, "timeSeconds": frame / FPS, "url": index[key]["url"]})
    if [item["frame"] for item in scrub] != list(range(0, 120, 4)) + [119]:
        raise ValueError("Unexpected scrub frame order")
    data = {
        "version": 1,
        "name": "NOIR NØ1",
        "baseUrl": PREFIX,
        "chapters": CHAPTERS,
        "configurator": CONFIG,
        "awakeningScrub": scrub,
        "assets": index,
    }
    (ASSETS / "media.json").write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return data


def report(data):
    index = data["assets"]
    count = Counter(row["mime"] for row in index.values())
    size = sum(row["bytes"] for row in index.values())
    header = f"""# Manifiesto de NOIR NØ1

{len(index)} medios FINAL, {size:,} bytes combinados, sin incluir el índice JSON. {count['image/webp']} WebP, {count['image/png']} máscaras PNG, {count['image/svg+xml']} SVG y {count['video/mp4']} MP4.

Cada ruta de la tabla se sirve debajo de `/assets/noir/`. [Índice JSON](../../public/assets/noir/media.json) incluye dimensiones, peso exacto, SHA-256, FPS, duración, matriz del configurador y orden de secuencia. En SVG las dimensiones son el `viewBox`. Las referencias de origen parten de `production/noir/`.

| Recurso | Estado | Dimensiones | Bytes | Duración | Original / receta |
|---|---|---:|---:|---:|---|
"""
    lines = []
    for path, row in index.items():
        length = f"{row['durationSeconds']:g} s" if "durationSeconds" in row else "—"
        lines.append(
            f"| [`{path}`](../../public/assets/noir/{path}) | {row['status']} | "
            f"{row['width']} × {row['height']} | {row['bytes']:,} | {length} | `{row['productionSource']}` |"
        )
    footer = """

## Procedencia y derechos

Las placas PNG de campaña y las referencias del vehículo se produjeron con ImageGen integrado a partir de diseño original de NOIR y anclas del mismo lote. Los SVG, máscaras, acabados, texturas y composiciones de movimiento se produjeron en el espacio local. Se incluyeron cero imágenes de stock, modelos importados, logotipos de terceros, tipografías embebidas o pistas de audio. Los resultados generados quedan sujetos a las condiciones del servicio y a los derechos que correspondan al titular del proyecto. No se asignó una licencia abierta ni se realizó validación jurídica de marca.

Los PNG de los fotogramas clave se guardan en `production/noir/motion-keyframes/`. El montaje puede reconstruirse desde las placas PNG de producción y los scripts en `production/noir/tools/`. Las variantes comparables del configurador se reconstruyen de las vistas maestras y sus máscaras.
"""
    (DOCS / "ASSET_MANIFEST.md").write_text(header.replace("\\`", "`") + "\n".join(lines) + footer.replace("\\`", "`"), encoding="utf-8")
    print(f"{len(index)} checked media, {size} bytes; all chapter routes, scrub order and configurator checked")


if __name__ == "__main__":
    report(manifest())
