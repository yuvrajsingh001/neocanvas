#!/usr/bin/env python3
"""Build neoCanvas bootanimation.zip — light theme, brand mark + wordmark."""

from __future__ import annotations

import shutil
import zipfile
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

W, H = 1280, 800
FPS = 30

# mobile/lib/theme.ts lightColors
BG = (240, 236, 227)  # #F0ECE3
GOLD = (196, 162, 101)  # #C4A265
TRACK = (230, 225, 214)  # ~elevated
INK = (11, 11, 9)  # #0B0B09

BAR_W = 320
BAR_H = 5
BAR_X = (W - BAR_W) // 2
BAR_Y = H // 2 + 120
SEG_W = 96

LOOP_FRAMES = 12

ROOT = Path(__file__).resolve().parent.parent
FONT_DIR = ROOT / "frame-android" / "app" / "src" / "main" / "res" / "font"
OUT_DIR = ROOT / "assets" / "boot"
OUT_ZIP = OUT_DIR / "bootanimation.zip"
BRAND_CANDIDATES = (
    ROOT / "assets" / "brand" / "neocanvas-app-icon.png",
    Path(r"C:\Users\yuvi1\.cursor\projects\c-Users-yuvi1-Desktop-Frame-App\assets\neocanvas-app-icon.png"),
    ROOT / "mobile" / "assets" / "icon.png",
)


def load_wordmark_font() -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    wordmark = FONT_DIR / "borel_regular.ttf"
    if wordmark.exists():
        return ImageFont.truetype(str(wordmark), 72)
    for path in (r"C:\Windows\Fonts\segoeui.ttf", r"C:\Windows\Fonts\arial.ttf"):
        if Path(path).exists():
            return ImageFont.truetype(path, 64)
    return ImageFont.load_default()


def load_brand_mark() -> Image.Image | None:
    for path in BRAND_CANDIDATES:
        if path.exists():
            return Image.open(path).convert("RGBA")
    return None


def make_frame(font: ImageFont.ImageFont, mark: Image.Image | None, phase: float) -> Image.Image:
    img = Image.new("RGB", (W, H), BG)
    draw = ImageDraw.Draw(img)

    cy = H // 2 - 40
    if mark is not None:
        size = 168
        m = mark.resize((size, size), Image.Resampling.LANCZOS)
        mx = (W - size) // 2
        my = cy - size // 2 - 36
        img.paste(m, (mx, my), m)
        title_y = my + size + 18
    else:
        title_y = cy - 40

    title = "neoCanvas"
    bbox = draw.textbbox((0, 0), title, font=font)
    tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
    tx = (W - tw) // 2
    draw.text((tx, title_y), title, font=font, fill=GOLD)

    draw.rounded_rectangle(
        [BAR_X, BAR_Y, BAR_X + BAR_W, BAR_Y + BAR_H],
        radius=3,
        fill=TRACK,
    )
    travel = BAR_W + SEG_W
    x0 = BAR_X - SEG_W + int(phase * travel)
    x1 = x0 + SEG_W
    cx0 = max(BAR_X, x0)
    cx1 = min(BAR_X + BAR_W, x1)
    if cx1 > cx0:
        draw.rounded_rectangle(
            [cx0, BAR_Y, cx1, BAR_Y + BAR_H],
            radius=3,
            fill=GOLD,
        )
    return img


def main() -> None:
    work = OUT_DIR / "_build"
    if work.exists():
        shutil.rmtree(work)
    part0 = work / "part0"
    part0.mkdir(parents=True)

    font = load_wordmark_font()
    mark = load_brand_mark()
    for i in range(LOOP_FRAMES):
        make_frame(font, mark, i / LOOP_FRAMES).save(part0 / f"{i:05d}.png", optimize=True)

    desc = work / "desc.txt"
    desc.write_text(f"{W} {H} {FPS}\np 0 0 part0\n", encoding="ascii")

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    if OUT_ZIP.exists():
        OUT_ZIP.unlink()
    with zipfile.ZipFile(OUT_ZIP, "w", compression=zipfile.ZIP_STORED) as zf:
        zf.write(desc, "desc.txt")
        for png in sorted(part0.glob("*.png")):
            zf.write(png, f"part0/{png.name}")

    shutil.rmtree(work)
    print(f"Wrote {OUT_ZIP} ({OUT_ZIP.stat().st_size:,} bytes; loop={LOOP_FRAMES} frames)")


if __name__ == "__main__":
    main()
