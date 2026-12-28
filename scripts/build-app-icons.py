"""Builds every moonii app icon from the approved logo file.

Logo: assets/brand/moonii-logo.png, taken unchanged from the moonii brand deck
(Version 1, December 2026, "Three circles, one moonii"). Background: the deck's
Cream #FBF3E3 ("On cream or white"). The logo is only scaled, never redrawn,
recoloured, stretched or faded; it keeps space around it.

Run: python3 scripts/build-app-icons.py
"""
from PIL import Image

CREAM = (0xFB, 0xF3, 0xE3, 255)
logo = Image.open("assets/brand/moonii-logo.png").convert("RGBA")

def icon(path, size, share=0.72, rgb=False):
    canvas = Image.new("RGBA", (size, size), CREAM)
    w = round(size * share); h = round(w * logo.height / logo.width)
    mark = logo.resize((w, h), Image.LANCZOS)
    canvas.alpha_composite(mark, ((size - w) // 2, (size - h) // 2))
    (canvas.convert("RGB") if rgb else canvas).save(path)

for s in (48, 72, 96, 128, 144, 152, 192, 256, 384, 512):
    icon(f"public/icons/icon-{s}.png", s)
for s in (192, 512):
    icon(f"public/icons/maskable-{s}.png", s, share=0.56)  # inside Android's round safe zone
icon("public/icons/apple-touch-icon.png", 180, rgb=True)
icon("public/icons/apple-touch-icon-152.png", 152, rgb=True)
icon("public/icons/apple-touch-icon-167.png", 167, rgb=True)
icon("public/favicon-32.png", 32, share=0.9)
icon("assets/icon.png", 1024, rgb=True)
print("icons written")
