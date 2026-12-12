"""Social preview image (1200x630) with all four networks.

Writes web/app/opengraph-image.png from the latest
snapshot and data/layout/asn-positions.json. Needs Pillow; fonts in $FONT_DIR (default /tmp/fonts).

    python3 video/og.py
"""
from __future__ import annotations
import glob, json, math, os, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
FONT_DIR = Path(os.environ.get("FONT_DIR", "/tmp/fonts"))  # nosec B108  -- font folder, only read; set FONT_DIR to change it
W, H = 1200, 630
BG, TEXT, MUTED = (11, 12, 14), (236, 233, 225), (141, 146, 154)
NETS = [  # key, colour, label, cluster centre
    ("bitcoin", (217, 134, 47), "Bitcoin", (885, 165)),
    ("tor", (91, 140, 230), "Tor", (1065, 165)),
    ("lightning", (216, 114, 159), "Lightning", (885, 385)),
    ("nostr", (42, 154, 124), "Nostr", (1065, 385)),
]

def font(name, size):
    return ImageFont.truetype(str(FONT_DIR / name), size)

snap = json.load(open(sorted(glob.glob(str(ROOT / "data/snapshots/*.json")))[-1]))
pos = {p["asn"]: p for p in json.load(open(ROOT / "data/layout/asn-positions.json"))["positions"]}

S = 3  # supersampling
img = Image.new("RGB", (W * S, H * S), BG)
d = ImageDraw.Draw(img, "RGBA")

def dot(x, y, r, col, a):
    d.ellipse([(x - r) * S, (y - r) * S, (x + r) * S, (y + r) * S], fill=col + (a,))

rnd = random.Random(7)
for key, col, _label, (cx, cy) in NETS:
    dist = snap[key].get("asn_distribution", {})
    total = sum(dist.values()) or 1
    radius = 30 + 42 * math.sqrt(min(1, total / 9000))
    for asn, n in sorted(dist.items(), key=lambda kv: -kv[1]):
        p = pos.get(asn)
        if not p:
            continue
        x = cx + p["x"] * radius + rnd.uniform(-2, 2)
        y = cy + p["z"] * radius * 0.8 + rnd.uniform(-2, 2)
        dot(x, y, 1.6 + 5.5 * math.sqrt(n / total) * 2.2, col, 205)

big = img.resize((W, H), Image.LANCZOS)
d2 = ImageDraw.Draw(big)
for _key, col, label, (cx, cy) in NETS:
    f = font("PublicSans-SemiBold.ttf", 17)
    tw = d2.textlength(label, font=f)
    d2.ellipse([cx - tw / 2 - 14, cy + 86, cx - tw / 2 - 6, cy + 94], fill=col)
    d2.text((cx - tw / 2, cy + 82), label, font=f, fill=TEXT)

d2.text((72, 74), "NoSinglePoint", font=font("SourceSerif4-600.ttf", 30), fill=TEXT)
d2.text((72, 150), "How centralized are", font=font("SourceSerif4-600.ttf", 60), fill=TEXT)
d2.text((72, 150 + 72), "the networks we call", font=font("SourceSerif4-600.ttf", 60), fill=TEXT)
d2.text((72, 150 + 144), "decentralized?", font=font("SourceSerif4-600.ttf", 60), fill=TEXT)
sub = font("PublicSans-Regular.ttf", 23)
d2.text((72, 420), "Bitcoin, Tor, Lightning and Nostr, measured", font=sub, fill=MUTED)
d2.text((72, 454), "daily by the hosting providers that run them.", font=sub, fill=MUTED)
d2.text((72, 560), "nosinglepoint.com  ·  A project by Dreier Labs", font=font("PublicSans-Medium.ttf", 20), fill=MUTED)

big.save(ROOT / "web/app" / "opengraph-image.png", optimize=True)
big.save("/tmp/og-preview.png")  # nosec B108  -- preview copy for a look, nothing reads it back
