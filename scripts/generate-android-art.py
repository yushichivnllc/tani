#!/usr/bin/env python3
"""Generate T-ANIME Android launcher icons and splash screens (PILO palette).

Brand tokens (from README.md § Thiết kế UX/UI — PILO):
  ink   #171716
  lime  #c6f432
  paper #FAFAF7
No third-party logos or licensed fonts are used; the mark is pure geometry.
"""
from pathlib import Path
from PIL import Image, ImageDraw

INK = (23, 23, 22, 255)
LIME = (198, 244, 50, 255)
PAPER = (250, 250, 247, 255)

RES = Path("android/app/src/main/res")


def monogram(size: int, bg=INK, pad_ratio=0.16, transparent_bg=False):
    """Draw a geometric 'TA' play-monogram at `size` x `size` (supersampled)."""
    ss = 4
    s = size * ss
    canvas = Image.new("RGBA", (s, s), (0, 0, 0, 0) if transparent_bg else bg)
    d = ImageDraw.Draw(canvas)
    pad = int(s * pad_ratio)
    # 'T' crossbar + stem (lime)
    d.rounded_rectangle([pad, pad, s - pad, pad + int(s * 0.11)], radius=int(s * 0.02), fill=LIME)
    d.rounded_rectangle(
        [s // 2 - int(s * 0.055), pad, s // 2 + int(s * 0.055), int(s * 0.52)],
        radius=int(s * 0.02), fill=LIME,
    )
    # 'A' two diagonal legs + crossbar (paper) forming a play arrow feel
    y_top = int(s * 0.44)
    y_bot = s - pad
    lw = int(s * 0.085)
    d.line([(int(s * 0.26), y_bot), (s // 2, y_top)], fill=PAPER, width=lw)
    d.line([(s // 2, y_top), (int(s * 0.74), y_bot)], fill=PAPER, width=lw)
    d.rounded_rectangle(
        [int(s * 0.35), int(s * 0.70), int(s * 0.65), int(s * 0.70) + lw],
        radius=int(lw / 2), fill=LIME,
    )
    return canvas.resize((size, size), Image.Resampling.LANCZOS)


def circle_mask(img: Image.Image) -> Image.Image:
    size = img.size[0]
    mask = Image.new("L", (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).ellipse((0, 0, size * 4 - 1, size * 4 - 1), fill=255)
    mask = mask.resize((size, size), Image.Resampling.LANCZOS)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(img, (0, 0), mask)
    return out


DENSITIES = {
    "mdpi": (48, 108),
    "hdpi": (72, 162),
    "xhdpi": (96, 216),
    "xxhdpi": (144, 324),
    "xxxhdpi": (192, 432),
}

for density, (icon_s, fg_s) in DENSITIES.items():
    folder = RES / f"mipmap-{density}"
    folder.mkdir(parents=True, exist_ok=True)
    base = monogram(icon_s, bg=INK)
    base.convert("RGB").save(folder / "ic_launcher.png", optimize=True)
    circle_mask(base).save(folder / "ic_launcher_round.png", optimize=True)
    # Adaptive icon foreground: transparent background, mark inside safe zone
    fg = monogram(fg_s, transparent_bg=True, pad_ratio=0.26)
    fg.save(folder / "ic_launcher_foreground.png", optimize=True)

# Splash: black canvas, centered lime/paper monogram + lime tension bar
SPLASH_SIZES = {
    "drawable": (480, 800),
    "drawable-port-mdpi": (320, 480),
    "drawable-port-hdpi": (480, 800),
    "drawable-port-xhdpi": (720, 1280),
    "drawable-port-xxhdpi": (1080, 1920),
    "drawable-port-xxxhdpi": (1440, 2560),
    "drawable-land-mdpi": (480, 320),
    "drawable-land-hdpi": (800, 480),
    "drawable-land-xhdpi": (1280, 720),
    "drawable-land-xxhdpi": (1920, 1080),
    "drawable-land-xxxhdpi": (2560, 1440),
}
for folder_name, (w, h) in SPLASH_SIZES.items():
    folder = RES / folder_name
    folder.mkdir(parents=True, exist_ok=True)
    img = Image.new("RGB", (w, h), INK[:3])
    mark_s = int(min(w, h) * 0.28)
    mark = monogram(mark_s, bg=INK).convert("RGB")
    img.paste(mark, ((w - mark_s) // 2, (h - mark_s) // 2 - int(h * 0.03)))
    d = ImageDraw.Draw(img)
    bar_w = int(min(w, h) * 0.16)
    bar_h = max(4, int(min(w, h) * 0.012))
    bx = (w - bar_w) // 2
    by = (h + mark_s) // 2 + int(h * 0.01)
    d.rounded_rectangle([bx, by, bx + bar_w, by + bar_h], radius=bar_h // 2, fill=LIME[:3])
    img.save(folder / "splash.png", optimize=True)

print("Generated branded launcher icons and splash screens.")
