"""The mascot's pictures for the web: python3 web.py (needs Pillow), from this folder.
Each yeti-<pose>.png is halved to web/<pose>.webp, its eyes painted over in fur:
Yeti.astro draws the eyes itself, so that they can look around and blink.
EYES is each lens's opening in the full-size picture, and is repeated in poses.ts."""
from PIL import Image, ImageDraw

EYES = {
    "confused": [(247, 298, 73, 73), (436.5, 274.5, 62.5, 69.5)],
    "point": [(226, 302.5, 72, 73.5), (431, 278.5, 64, 71.5)],
    "wave": [(191, 285.5, 70, 72.5), (401.5, 244, 69.5, 71)],
    "celebrate": [(284.5, 273, 66.5, 67), (471, 252, 61, 65)],
}
for pose, eyes in EYES.items():
    im = Image.open(f"yeti-{pose}.png").convert("RGBA")
    draw = ImageDraw.Draw(im)
    for cx, cy, rx, ry in eyes:
        draw.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill="#f3dcc0")
    im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(f"web/{pose}.webp", quality=80, method=6)
