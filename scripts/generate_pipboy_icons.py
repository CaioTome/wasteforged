#!/usr/bin/env python3
"""Generate Pip-Boy favicon.svg, safari-pinned-tab.svg, favicon.ico, logo.png,
and all PWA / iOS / MS icons from FO4Icons/FO4MapMarkers/icon_8.svg.
"""

from __future__ import annotations

import re
from pathlib import Path
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent.parent
ICON_8_SVG = ROOT / "FO4Icons" / "FO4MapMarkers" / "icon_8.svg"
PUBLIC_DIR = ROOT / "stargazer" / "public"
ICONS_DIR = PUBLIC_DIR / "icons"

BG_HEX = "#050e07"
BG_RGB = (5, 14, 7)
PHOSPHOR_HEX = "#18ff62"
PHOSPHOR_RGB = (24, 255, 98)


def extract_gear_geometry(svg_text: str) -> tuple[str, list[tuple[float, float]], tuple[float, float, float]]:
    """Extract the exact <path d="..."> from icon_8.svg, plus polygon vertices and center hole circle."""
    m = re.search(r'<path[^>]*\sd="([^"]+)"', svg_text)
    if not m:
        raise SystemExit("Could not find <path d=...> in icon_8.svg")
    d = m.group(1).strip()

    # The path has two subpaths:
    # 1) Central circle (M x y C ... )
    # 2) Outer 8-tooth Vault gear polygon (M x y L x y ...)
    parts = [p.strip() for p in re.split(r"(?=M\s)", d) if p.strip()]
    if len(parts) < 2:
        raise SystemExit("Unexpected subpath structure in icon_8.svg")

    # Circle bounds from subpath 0
    nums0 = [float(x) for x in re.findall(r"-?\d+(?:\.\d+)?", parts[0])]
    xs0 = nums0[0::2]
    ys0 = nums0[1::2]
    cx = (min(xs0) + max(xs0)) / 2.0
    cy = (min(ys0) + max(ys0)) / 2.0
    r = (max(xs0) - min(xs0)) / 2.0

    # Outer gear vertices from subpath 1
    nums1 = [float(x) for x in re.findall(r"-?\d+(?:\.\d+)?", parts[1])]
    poly = [(nums1[i], nums1[i + 1]) for i in range(0, len(nums1) - 1, 2)]

    return d, poly, (cx, cy, r)


def render_gear_square(
    size: int,
    poly: list[tuple[float, float]],
    hole: tuple[float, float, float],
    padding_ratio: float = 0.14,
    rounded_bg: bool = False,
) -> Image.Image:
    """Render crisp 4x supersampled Vault gear icon in #18ff62 on #050e07."""
    ss = 4
    hi = size * ss
    img = Image.new("RGBA", (hi, hi), (*BG_RGB, 255) if not rounded_bg else (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)

    if rounded_bg:
        radius = int(hi * 0.18)
        draw.rounded_rectangle([(0, 0), (hi - 1, hi - 1)], radius=radius, fill=(*BG_RGB, 255))
        # Subtle phosphor rim
        border_w = max(2, int(hi * 0.02))
        draw.rounded_rectangle(
            [(border_w, border_w), (hi - 1 - border_w, hi - 1 - border_w)],
            radius=max(1, radius - border_w),
            outline=(18, 184, 71, 200),
            width=border_w,
        )

    pad = hi * padding_ratio
    scale = (hi - 2 * pad) / 128.0

    scaled_poly = [(pad + x * scale, pad + y * scale) for (x, y) in poly]
    draw.polygon(scaled_poly, fill=(*PHOSPHOR_RGB, 255))

    cx, cy, r = hole
    hcx = pad + cx * scale
    hcy = pad + cy * scale
    hr = r * scale
    draw.ellipse(
        [(hcx - hr, hcy - hr), (hcx + hr, hcy + hr)],
        fill=(*BG_RGB, 255),
    )

    return img.resize((size, size), Image.Resampling.LANCZOS)


def render_splash(
    width: int,
    height: int,
    poly: list[tuple[float, float]],
    hole: tuple[float, float, float],
) -> Image.Image:
    """Render an Apple launch splash screen with centered Vault gear."""
    canvas = Image.new("RGB", (width, height), BG_RGB)
    icon_size = int(min(width, height) * 0.28)
    gear = render_gear_square(icon_size, poly, hole, padding_ratio=0.06, rounded_bg=False)
    x = (width - icon_size) // 2
    y = (height - icon_size) // 2
    canvas.paste(gear, (x, y), gear)
    return canvas


def main() -> None:
    if not ICON_8_SVG.is_file():
        raise SystemExit(f"Missing source SVG: {ICON_8_SVG}")

    svg_text = ICON_8_SVG.read_text(encoding="utf-8")
    d_attr, poly, hole = extract_gear_geometry(svg_text)

    ICONS_DIR.mkdir(parents=True, exist_ok=True)

    # 1. favicon.svg (exact vector geometry of icon_8.svg in #18ff62 on dark rounded square)
    favicon_svg = f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160">
  <rect x="0" y="0" width="160" height="160" rx="28" fill="{BG_HEX}"/>
  <rect x="3" y="3" width="154" height="154" rx="25" fill="none" stroke="#12b847" stroke-width="3" stroke-opacity="0.75"/>
  <g transform="translate(16, 16)">
    <path fill="{PHOSPHOR_HEX}" fill-rule="evenodd" d="{d_attr}"/>
  </g>
</svg>
"""
    (ICONS_DIR / "favicon.svg").write_text(favicon_svg, encoding="utf-8")

    # 2. safari-pinned-tab.svg (monochrome black silhouette as required by Safari)
    safari_svg = f"""<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <path fill="#000000" fill-rule="evenodd" d="{d_attr}"/>
</svg>
"""
    (ICONS_DIR / "safari-pinned-tab.svg").write_text(safari_svg, encoding="utf-8")

    # 3. Raster favicons & logo
    for sz in (16, 32, 96, 128):
        img = render_gear_square(sz, poly, hole, padding_ratio=0.14, rounded_bg=True)
        img.save(ICONS_DIR / f"favicon-{sz}x{sz}.png", "PNG")

    # Multi-size favicon.ico
    ico_base = render_gear_square(256, poly, hole, padding_ratio=0.14, rounded_bg=True)
    ico_base.save(
        PUBLIC_DIR / "favicon.ico",
        format="ICO",
        sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128)],
    )

    # logo.png
    logo = render_gear_square(512, poly, hole, padding_ratio=0.12, rounded_bg=True)
    logo.save(PUBLIC_DIR / "logo.png", "PNG")

    # 4. PWA & MS & Apple icons (opaque dark background for maskable/iOS compliance)
    for sz in (128, 192, 256, 384, 512):
        img = render_gear_square(sz, poly, hole, padding_ratio=0.16, rounded_bg=False)
        img.convert("RGB").save(ICONS_DIR / f"icon-{sz}x{sz}.png", "PNG")

    for sz in (120, 152, 167, 180):
        img = render_gear_square(sz, poly, hole, padding_ratio=0.16, rounded_bg=False)
        img.convert("RGB").save(ICONS_DIR / f"apple-icon-{sz}x{sz}.png", "PNG")

    ms_img = render_gear_square(144, poly, hole, padding_ratio=0.16, rounded_bg=False)
    ms_img.convert("RGB").save(ICONS_DIR / "ms-icon-144x144.png", "PNG")

    # 5. Apple launch splash screens
    apple_launches = [
        (750, 1334),
        (828, 1792),
        (1125, 2436),
        (1170, 2532),
        (1242, 2208),
        (1242, 2688),
        (1284, 2778),
        (1536, 2048),
        (1620, 2160),
        (1668, 2224),
        (1668, 2388),
        (2048, 2732),
    ]
    for w, h in apple_launches:
        splash = render_splash(w, h, poly, hole)
        splash.save(ICONS_DIR / f"apple-launch-{w}x{h}.png", "PNG")

    print(f"Generated Pip-Boy favicon.svg, favicon.ico, logo.png, and {5 + 4 + 1 + len(apple_launches) + 4} PWA/iOS icons in {PUBLIC_DIR}")


if __name__ == "__main__":
    main()
