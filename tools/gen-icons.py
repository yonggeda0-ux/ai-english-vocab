"""Generate PWA icons for ai-english-vocab (gold rounded square + horse emoji)."""
import sys
from PIL import Image, ImageDraw, ImageFont

sys.stdout.reconfigure(encoding='utf-8')

GOLD = (212, 160, 23, 255)
WHITE = (255, 255, 255, 255)
HORSE = "\U0001F434"  # horse emoji

FONT_CANDIDATES = [
    "C:/Windows/Fonts/seguiemj.ttf",   # Segoe UI Emoji (full color via COLR)
    "C:/Windows/Fonts/segoeui.ttf",
]

def load_font(size):
    for p in FONT_CANDIDATES:
        try:
            return ImageFont.truetype(p, size)
        except Exception:
            continue
    return ImageFont.load_default()

def make_icon(path, size, radius_ratio=0.1667):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = int(size * radius_ratio)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=r, fill=GOLD)
    font_size = int(size * 0.625)
    font = load_font(font_size)
    # Draw emoji centered; anchor='mm' needs font support.
    try:
        d.text((size / 2, size / 2), HORSE, font=font, fill=WHITE, anchor="mm")
    except Exception:
        bbox = d.textbbox((0, 0), HORSE, font=font)
        w = bbox[2] - bbox[0]
        h = bbox[3] - bbox[1]
        d.text(((size - w) / 2 - bbox[0], (size - h) / 2 - bbox[1]), HORSE, font=font, fill=WHITE)
    img.save(path, "PNG")
    print("OK", path, size)

BASE = "C:/Users/cheng/Documents/ai-english-vocab"
make_icon(f"{BASE}/icons/icon-192.png", 192)
make_icon(f"{BASE}/icons/icon-512.png", 512)
# Apple touch icon: no alpha, no rounded corners (iOS masks it itself)
img = Image.new("RGBA", (180, 180), (0, 0, 0, 0))
d = ImageDraw.Draw(img)
d.rectangle([0, 0, 179, 179], fill=GOLD)
font = load_font(int(180 * 0.625))
try:
    d.text((90, 90), HORSE, font=font, fill=WHITE, anchor="mm")
except Exception:
    pass
img.convert("RGB").save(f"{BASE}/icons/apple-touch-icon.png", "PNG")
print("OK apple-touch-icon 180")
