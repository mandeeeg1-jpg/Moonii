"""Builds every moonii app icon from the approved logo.

Copied exactly from the "Blush" app-icon mockup in the logo document
(moonii-logo.html, section 04): background #f5e8ee; three interlocking outline
circles in #1a1015, viewBox 84, centres (42,28), (30,50), (54,50), radius 18,
stroke 2.8, the 84-box at 56/90 of the icon. No colour version of the logo
exists in the project ("Black & White - Colour follows"), so none is used.
(The in-app mark, components/BrandMark.tsx, follows the moonii-v6 top bar.)

Run: python3 scripts/build-app-icons.py   (needs: pip install cairocffi)
"""
import cairocffi as cairo

BG, INK = (0xF5, 0xE8, 0xEE), (0x1A, 0x10, 0x15)
VIEW, R, STROKE, CIRCLES = 84, 18, 2.8, [(42, 28), (30, 50), (54, 50)]

def icon(path, size, mark=0.622, transparent=False):
    # mark = share of the icon taken by the 84x84 logo box (0.622 = 56/90, as in the mockup)
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, size, size)
    c = cairo.Context(surf)
    if not transparent:
        c.set_source_rgb(*[v / 255 for v in BG]); c.paint()
    box = size * mark
    c.translate((size - box) / 2, (size - box) / 2)
    c.scale(box / VIEW, box / VIEW)
    c.set_source_rgb(*[v / 255 for v in INK]); c.set_line_width(STROKE)
    for cx, cy in CIRCLES:
        c.new_sub_path(); c.arc(cx, cy, R, 0, 6.283185307179586); c.stroke()
    surf.write_to_png(path)

for s in (48, 72, 96, 128, 144, 152, 192, 256, 384, 512):
    icon(f"public/icons/icon-{s}.png", s)
for s in (192, 512):
    icon(f"public/icons/maskable-{s}.png", s, mark=0.5)  # inside Android's round safe zone
icon("public/icons/apple-touch-icon.png", 180)
icon("public/icons/apple-touch-icon-152.png", 152)
icon("public/icons/apple-touch-icon-167.png", 167)
icon("public/favicon-32.png", 32, mark=0.9)
icon("assets/icon.png", 1024)
print("icons written")
