"""Composite and encode NOIR motion plates without changing vehicle geometry."""

import argparse
from math import pi
from pathlib import Path
import subprocess

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from prepare_stills import ASSETS, PRODUCTION, RESAMPLE, framed_mobile, plate, save_png, save_web

FPS = 24
CLIPS = {
    "awakening": 5,
    "night-circuit": 4,
    "final-statement": 4,
}


def smooth(a, b, x):
    mix = np.clip((x - a) / (b - a), 0, 1)
    return mix * mix * (3 - 2 * mix)


def pixels(image):
    return np.asarray(image, dtype=np.float32) / 255


def bitmap(rgb):
    return Image.fromarray(np.rint(np.clip(rgb, 0, 1) * 255).astype(np.uint8))


def coordinates(width, height):
    return np.linspace(0, 1, width, dtype=np.float32)[None, :], np.linspace(0, 1, height, dtype=np.float32)[:, None]


def lamp_matte(image):
    width, height = image.size
    matte = Image.new("L", image.size)
    draw = ImageDraw.Draw(matte)
    for polygon in (
        [(0.146, 0.649), (0.155, 0.646), (0.171, 0.704), (0.152, 0.706)],
        [(0.394, 0.702), (0.474, 0.638), (0.486, 0.640), (0.450, 0.705), (0.408, 0.719)],
    ):
        draw.polygon([(round(x * width), round(y * height)) for x, y in polygon], fill=255)
    selection = np.asarray(matte.filter(ImageFilter.GaussianBlur(2.2)), dtype=np.float32) / 255
    luma = pixels(image).max(2)
    emitter = np.rint(255 * selection * smooth(0.38, 0.78, luma)).astype(np.uint8)
    core = Image.fromarray(emitter)
    tight = np.asarray(core.filter(ImageFilter.GaussianBlur(width * 0.005)), dtype=np.float32) / 255
    broad = np.asarray(core.filter(ImageFilter.GaussianBlur(width * 0.014)), dtype=np.float32) / 255
    return selection * smooth(0.13, 0.55, luma), tight, broad


def awakening(image):
    rgb = pixels(image)
    x, y = coordinates(*image.size)
    lamps, tight, broad = lamp_matte(image)
    line = rgb.max(2) ** np.float32(1.6)
    canopy = np.exp(-((x - 0.59) / 0.37) ** 2 - ((y - 0.47) / 0.16) ** 2)
    contour = np.exp(-((x - 0.62) / 0.36) ** 2 - ((y - 0.54) / 0.27) ** 2)
    haze = np.exp(-((x - 0.63) / 0.52) ** 2 - ((y - 0.61) / 0.39) ** 2)
    reflected = (
        np.exp(-((x - 0.44) / 0.11) ** 2 - ((y - 0.90) / 0.075) ** 2)
        + 0.55 * np.exp(-((x - 0.16) / 0.065) ** 2 - ((y - 0.88) / 0.07) ** 2)
    )

    def frame(t):
        settle = float(smooth(3.58, 4.45, t))
        if settle >= 1:
            return image
        build = float(smooth(0.0, 1.25, t))
        travel = 1.05 - 0.94 * float(smooth(0.45, 3.52, t))
        sweep = x + 0.48 * (y - 0.57) - travel
        stripe = np.exp(-(sweep / 0.095) ** 2) * contour
        trailing = smooth(-0.18, 0.14, sweep)
        full = float(smooth(2.6, 4.05, t))
        base = 0.052 + 0.12 * build + 0.29 * trailing * build + 0.23 * full
        shoulder = 0.16 * canopy + 0.76 * stripe * build
        wake = float(smooth(1.66, 1.95, t))
        pulse = 1.0 + 0.19 * np.exp(-((t - 1.98) / 0.12) ** 2)
        output = rgb * (base + shoulder)[:, :, None]
        output += (0.019 * haze * (1 - build) + 0.11 * line * canopy)[:, :, None]
        output += ((0.38 * tight + 0.64 * broad + 0.013 * reflected) * wake)[:, :, None]
        matte = lamps * (0.92 - 0.17 * full)
        output = output * (1 - matte[:, :, None]) + rgb * (matte * (0.045 + wake * pulse))[:, :, None]
        return bitmap(output * (1 - settle) + rgb * settle)

    return frame


def camera(image, zoom, cx, cy):
    width, height = image.size
    step = 1.0 / zoom
    x = np.clip(width * cx - width * step / 2, 0, width * (1 - step))
    y = np.clip(height * cy - height * step / 2, 0, height * (1 - step))
    return image.transform(image.size, Image.Transform.AFFINE, (step, 0, x, 0, step, y), Image.Resampling.BICUBIC)


def tracking(image):
    width, height = image.size
    x, y = coordinates(width, height)
    # The car, wheel openings and contact shadow stay on the original plate.
    # Only the lower foreground reflections and track markings drift.
    foreground = smooth(0.852, 0.977, y) * smooth(0, 0.12, x) * (1 - smooth(0.88, 1, x))
    blend_mask = Image.fromarray(np.rint(foreground * 255).astype(np.uint8))
    signal = np.exp(-((x - 0.09) / 0.4) ** 2 - ((y - 0.33) / 0.21) ** 2)
    colors = np.array([0.65, 0.80, 1.0], dtype=np.float32)

    def frame(t):
        drive = float(smooth(0.0, 3.74, t))
        drift = 0.003 + 0.045 * drive
        road = image.transform(
            image.size, Image.Transform.AFFINE,
            (1, drift, -width * drift * 0.4, 0, 1, 0),
            Image.Resampling.BICUBIC,
        )
        layered = Image.composite(road, image, blend_mask)
        light = 0.017 * max(np.sin(2 * pi * (t - 0.25) / 3.0), 0)
        tinted = bitmap(pixels(layered) + (light * signal)[:, :, None] * colors)
        return camera(tinted, 1.075 + 0.081 * drive, 0.510 - 0.038 * drive, 0.541 - 0.002 * drive)

    return frame


def farewell(image):
    x, y = coordinates(*image.size)
    red_pool = (
        np.exp(-((x - 0.70) / 0.25) ** 2 - ((y - 0.83) / 0.18) ** 2)
    )
    tint = np.array([0.039, 0.003, 0.009], dtype=np.float32)

    def frame(t):
        ease = float(smooth(0, 3.95, t))
        exposure = float(smooth(2.95, 4.05, t))
        rgb = pixels(image) * (1 - exposure * 0.34)
        rgb += (red_pool * exposure)[:, :, None] * tint
        return camera(bitmap(rgb), 1.086 - 0.082 * ease, 0.53 - 0.03 * ease, 0.537 - 0.037 * ease)

    return frame


class VideoEncoder:
    def __init__(self, path, size, crf):
        width, height = size
        path.parent.mkdir(parents=True, exist_ok=True)
        self.path = path
        self.temp = path.with_suffix(".partial.mp4")
        self.cmd = [
            "ffmpeg", "-hide_banner", "-loglevel", "error", "-y",
            "-f", "rawvideo", "-pixel_format", "rgb24", "-video_size", f"{width}x{height}",
            "-framerate", str(FPS), "-i", "-", "-an", "-map_metadata", "-1",
            "-vf", "scale=in_range=full:out_range=limited:out_color_matrix=bt709,format=yuv420p",
            "-c:v", "libx264", "-preset", "medium", "-crf", str(crf),
            "-threads", "4", "-g", "24", "-keyint_min", "12", "-sc_threshold", "0",
            "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709",
            "-color_trc", "iec61966-2-1", "-movflags", "+faststart", str(self.temp),
        ]
        self.proc = None

    def __enter__(self):
        self.proc = subprocess.Popen(self.cmd, stdin=subprocess.PIPE)
        return self

    def add(self, image):
        self.proc.stdin.write(image.tobytes())

    def __exit__(self, error_type, *_):
        try:
            self.proc.stdin.close()
        finally:
            code = self.proc.wait()
        if error_type is None and code == 0:
            self.temp.replace(self.path)
        else:
            self.temp.unlink(missing_ok=True)
            if error_type is None:
                raise subprocess.CalledProcessError(code, self.cmd)


def render(name):
    source, factory = {
        "awakening": ("awakening", awakening),
        "night-circuit": ("performance", tracking),
        "final-statement": ("closing", farewell),
    }[name]
    image = plate(source).resize((1440, 810), RESAMPLE)
    frame_at = factory(image)
    total = FPS * CLIPS[name]
    checkpoints = {
        "awakening": {0: "silhouette", 22: "edge", 48: "ignition", 67: "sweep", 89: "body", 119: "revealed"},
        "night-circuit": {0: "entry", 32: "apex", 63: "tracking", 95: "exit"},
        "final-statement": {0: "entry", 47: "signature", 95: "outro"},
    }[name]
    clip_path = ASSETS / f"video/{name}.mp4"
    mobile_video = ASSETS / f"video/{name}-mobile.mp4"
    with VideoEncoder(clip_path, image.size, 17) as output, VideoEncoder(mobile_video, (720, 960), 18) as mobile:
        for index in range(total):
            frame = frame_at(index / FPS)
            phone = framed_mobile(frame, 720, 960, 270)
            output.add(frame)
            mobile.add(phone)
            if index in checkpoints:
                label = checkpoints[index]
                save_png(frame, PRODUCTION / f"motion-keyframes/{name}/{index:03d}-{label}.png")
                save_web(frame, f"sequences/{name}/key-{index:03d}-{label}.webp", 1280, 86)
                if index in (0, total - 1):
                    save_web(phone, f"mobile/{name}-motion-{label}.webp", quality=86)
            if name == "awakening" and (index % 4 == 0 or index == total - 1):
                save_web(frame, f"sequences/awakening/scrub/{index:03d}.webp", 704, 80)
    print(f"{name}: {total} frames at {FPS} fps -> {clip_path.stat().st_size} / {mobile_video.stat().st_size} bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("clip", choices=tuple(CLIPS) + ("all",), nargs="?", default="all")
    args = parser.parse_args()
    for clip in CLIPS if args.clip == "all" else (args.clip,):
        render(clip)
