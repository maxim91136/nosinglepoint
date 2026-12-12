"""Short vertical clip: "What if Hetzner and OVH went down?"

Built from web/public/data/network.json (run `npm run prebuild` in web/ first),
so the numbers are always the current ones. 1080x1920, 30 fps, about 32 s.

    python3 video/whatif.py [--lang en|de] [--out whatif.mp4] [--frames DIR]  # --frames: only key frames as PNG

Needs Pillow and ffmpeg. Fonts: Public Sans (Regular, Medium, SemiBold, Bold) and Source Serif 4 600 as TTF,
looked up in $FONT_DIR (default /tmp/fonts).
"""

from __future__ import annotations

import argparse
import json
import os
import random
import subprocess
from datetime import date
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "web" / "public" / "data" / "network.json"
W, H, FPS = 1080, 1920, 30

BG = (11, 12, 14)
TEXT = (236, 235, 230)
SOFT = (195, 197, 201)
MUTED = (141, 146, 154)
ORANGE = (217, 134, 47)
CYAN = (91, 140, 230)
RED = (224, 106, 92)
VIOLET = (201, 104, 214)
TRACK = (23, 26, 31)

LANG = "en"  # set from --lang

TXT = {
    "en": {
        "intro": ["What if two", "hosting companies", "went down?"],
        "intro_sub": "{a} and {b}. Real data, {date}.",
        "net_head": "Bitcoin and Tor are built to have no single point of failure.",
        "nodes": "{n} nodes*", "relays": "{n} relays",
        "net_foot": "* Bitcoin nodes with a visible hosting provider",
        "hosts_head": "But many of their computers rent servers from the same companies.",
        "btc_nodes": "{n} Bitcoin nodes", "tor_relays": "{n} Tor relays",
        "switch_head": "Switch both off.",
        "half": "half",
        "gone": "{b} Bitcoin nodes and {t} Tor relays gone at once.",
        "meaning_head": "Two companies. Two “independent” networks hit at the same time.",
        "more": ["more providers", "would take out half", "of {name} {unit}"],
        "units": {"btc": "nodes", "tor": "relays"},
        "same": "Different networks. Same companies underneath.",
        "cta": "Switch off any provider yourself, see what changed today, and follow the daily data.",
        "data": "Data: bitnodes.io, Tor Onionoo, Team Cymru · {date}",
        "thousands": ",", "pct": "−{p:.0f}%",
    },
    "de": {
        "intro": ["Was, wenn zwei", "Hosting-Firmen", "ausfallen?"],
        "intro_sub": "{a} und {b}. Echte Daten, {date}.",
        "net_head": "Bitcoin und Tor sind gebaut, damit es keinen einzelnen Ausfallpunkt gibt.",
        "nodes": "{n} Knoten*", "relays": "{n} Relays",
        "net_foot": "* Bitcoin-Knoten mit erkennbarem Hoster",
        "hosts_head": "Doch viele ihrer Rechner mieten Server bei denselben Firmen.",
        "btc_nodes": "{n} Bitcoin-Knoten", "tor_relays": "{n} Tor-Relays",
        "switch_head": "Beide ausschalten.",
        "half": "Hälfte",
        "gone": "{b} Bitcoin-Knoten und {t} Tor-Relays auf einen Schlag weg.",
        "meaning_head": "Zwei Firmen. Zwei „unabhängige“ Netze, gleichzeitig getroffen.",
        "more": ["weitere Hoster", "löschen die Hälfte", "der {name}-{unit}"],
        "units": {"btc": "Knoten", "tor": "Relays"},
        "same": "Verschiedene Netze. Darunter dieselben Firmen.",
        "cta": "Schalte selbst Hoster aus, sieh, was sich heute geändert hat, und folge den Tagesdaten.",
        "data": "Daten: bitnodes.io, Tor Onionoo, Team Cymru · {date}",
        "thousands": ".", "pct": "−{p:.0f} %",
    },
}


def T() -> dict:
    return TXT[LANG]


FONT_DIR = Path(os.environ.get("FONT_DIR", "/tmp/fonts"))  # nosec B108  -- font folder, only read; set FONT_DIR to change it
SANS = str(FONT_DIR / "PublicSans-{}.ttf")


def font(kind: str, size: int) -> ImageFont.FreeTypeFont:
    if kind == "serif":
        return ImageFont.truetype(str(FONT_DIR / "SourceSerif4-600.ttf"), size)
    return ImageFont.truetype(SANS.format(kind), size)


# ---------------------------------------------------------------- data

HOSTS = ["AS24940", "AS16276"]  # Hetzner, OVH


def nakamoto(shares: list[int]) -> int:
    total = sum(shares)
    if total <= 0:
        return 0
    acc = 0
    for k, s in enumerate(sorted(shares, reverse=True), 1):
        acc += s
        if acc > total / 2:
            return k
    return len(shares)


def load() -> dict:
    d = json.loads(DATA.read_text())
    nodes = {n["asn"]: n for n in d["nodes"]}
    out = {"date": d["snapshot_date"], "hosts": []}
    for asn in HOSTS:
        n = nodes[asn]
        name = n["providerName"] or n.get("asName") or asn
        short = name.split(" ")[0].replace(",", "")
        out["hosts"].append({"name": short, "country": n["country"], "btc": n["bitcoinCount"], "tor": n["torCount"]})
    for side, key in (("btc", "bitcoinCount"), ("tor", "torCount")):
        counts = [n[key] for n in d["nodes"] if n[key] > 0]
        left = [n[key] for n in d["nodes"] if n[key] > 0 and n["asn"] not in HOSTS]
        total, rest = sum(counts), sum(left)
        lost = total - rest
        more, gone = 0, lost
        for c in sorted(left, reverse=True):
            if gone > total / 2:
                break
            gone += c
            more += 1
        out[side] = {"total": total, "lost": lost, "share": lost / total * 100, "more": more, "before": nakamoto(counts)}
    return out


# ---------------------------------------------------------------- drawing helpers

def ease(t: float) -> float:
    t = max(0.0, min(1.0, t))
    return 1 - (1 - t) ** 3


def ramp(t: float, start: float, dur: float) -> float:
    return ease((t - start) / dur) if dur > 0 else float(t >= start)


def mix(c: tuple, a: float) -> tuple:
    return tuple(int(BG[i] + (c[i] - BG[i]) * a) for i in range(3))


def background() -> Image.Image:
    img = Image.new("RGB", (W, H), BG)
    glow = Image.new("RGB", (W, H), BG)
    g = ImageDraw.Draw(glow)
    g.ellipse((-200, 300, 1280, 1700), fill=(20, 22, 26))
    glow = glow.filter(ImageFilter.GaussianBlur(220))
    return Image.blend(img, glow, 1.0)


BACK = background()


def text_c(d: ImageDraw.ImageDraw, y: float, s: str, f, color, a: float = 1.0, x: float = W / 2) -> None:
    d.text((x, y), s, font=f, fill=mix(color, a), anchor="ma")


def wrap(s: str, f, width: int) -> list[str]:
    words, lines, line = s.split(), [], ""
    for w_ in words:
        trial = (line + " " + w_).strip()
        if f.getlength(trial) <= width:
            line = trial
        else:
            lines.append(line)
            line = w_
    if line:
        lines.append(line)
    return lines


def para(d, y: float, s: str, f, color, a: float = 1.0, width: int = 900, gap: float = 1.25) -> float:
    size = f.size
    for line in wrap(s, f, width):
        text_c(d, y, line, f, color, a)
        y += size * gap
    return y


def wordmark(d, y: float, a: float, size: int = 64, com: bool = False) -> None:
    """Brand mark (3x3 points, open centre) plus the name in Source Serif."""
    f = font("serif", size)
    name = "NoSinglePoint" + (".com" if com else "")
    mark = size * 0.82
    gap = size * 0.35
    total = mark + gap + f.getlength(name)
    x = W / 2 - total / 2
    cy = y + size * 0.5
    step = mark / 3
    r = step * 0.33
    for row in range(3):
        for col in range(3):
            px = x + step * (col + 0.5)
            py = cy - mark / 2 + step * (row + 0.5)
            if row == 1 and col == 1:
                d.ellipse((px - r * 0.8, py - r * 0.8, px + r * 0.8, py + r * 0.8), outline=mix(MUTED, a), width=max(2, int(size / 30)))
            else:
                d.ellipse((px - r, py - r, px + r, py + r), fill=mix(TEXT, a))
    d.text((x + mark + gap, cy), name, font=f, fill=mix(TEXT, a), anchor="lm")


def fmt(n: float) -> str:
    return f"{round(n):,}".replace(",", T()["thousands"])


random.seed(7)
CLUSTER = [(random.gauss(0, 1), random.gauss(0, 1), random.random()) for _ in range(140)]


def cluster(d, cx: float, cy: float, r: float, color, a: float, dim: float = 1.0) -> None:
    for gx, gy, s in CLUSTER:
        x, y = cx + gx * r * 0.42, cy + gy * r * 0.42
        if (x - cx) ** 2 + (y - cy) ** 2 > r * r:
            continue
        rad = 4 + s * 7
        d.ellipse((x - rad, y - rad, x + rad, y + rad), fill=mix(color, a * dim))


# ---------------------------------------------------------------- scenes

def scene_intro(d, t: float, D: dict) -> None:
    a = ramp(t, 0.1, 0.8)
    wordmark(d, 360, a)
    f = font("Bold", 92)
    y = 700
    for i, line in enumerate(T()["intro"]):
        text_c(d, y + i * 118, line, f, TEXT, ramp(t, 0.5 + i * 0.25, 0.7))
    text_c(d, 1180, T()["intro_sub"].format(a=D["hosts"][0]["name"], b=D["hosts"][1]["name"], date=nice_date(D["date"])), font("Regular", 40), MUTED, ramp(t, 1.6, 0.8))


def scene_networks(d, t: float, D: dict) -> None:
    a = ramp(t, 0.0, 0.6)
    para(d, 330, T()["net_head"], font("SemiBold", 64), TEXT, a, 880)
    cluster(d, 330, 1080, 260, ORANGE, ramp(t, 0.6, 1.0))
    cluster(d, 760, 1130, 190, CYAN, ramp(t, 0.9, 1.0))
    text_c(d, 1400, "Bitcoin", font("SemiBold", 46), ORANGE, ramp(t, 1.2, 0.6), x=330)
    text_c(d, 1400, "Tor", font("SemiBold", 46), CYAN, ramp(t, 1.4, 0.6), x=760)
    text_c(d, 1470, T()["nodes"].format(n=fmt(D["btc"]["total"])), font("Regular", 36), SOFT, ramp(t, 1.4, 0.6), x=330)
    text_c(d, 1470, T()["relays"].format(n=fmt(D["tor"]["total"])), font("Regular", 36), SOFT, ramp(t, 1.6, 0.6), x=760)
    text_c(d, 1700, T()["net_foot"], font("Regular", 30), MUTED, ramp(t, 2.0, 0.6))


def host_rows(d, y0: float, t: float, D: dict, appear: float, off: float = 0.0) -> None:
    """Two provider cards. `off` (0..1) crosses them out."""
    for i, h in enumerate(D["hosts"]):
        a = ramp(t, appear + i * 0.5, 0.6)
        y = y0 + i * 300
        box = (110, y, W - 110, y + 250)
        border = RED if off > 0 else (51, 55, 63)
        d.rounded_rectangle(box, 22, outline=mix(border, a), width=4, fill=mix((17, 19, 23), a))
        d.text((160, y + 40), h["name"], font=font("Bold", 64), fill=mix(TEXT, a))
        if off > 0:
            ln = font("Bold", 64).getlength(h["name"]) * ease(off)
            d.line((156, y + 78, 160 + ln, y + 78), fill=mix(RED, a), width=7)
        d.text((W - 160, y + 52), h["country"], font=font("Medium", 40), fill=mix(MUTED, a), anchor="ra")
        k = ramp(t, appear + i * 0.5 + 0.3, 1.2)
        d.text((160, y + 150), T()["btc_nodes"].format(n=fmt(h["btc"] * k)), font=font("Medium", 42), fill=mix(ORANGE, a))
        d.text((W - 160, y + 150), T()["tor_relays"].format(n=fmt(h["tor"] * k)), font=font("Medium", 42), fill=mix(CYAN, a), anchor="ra")


def scene_hosts(d, t: float, D: dict) -> None:
    para(d, 300, T()["hosts_head"], font("SemiBold", 60), TEXT, ramp(t, 0, 0.6), 880)
    host_rows(d, 720, t, D, 0.8)


def bar(d, y: float, label: str, color, total: float, lost_share: float, k: float, a: float) -> None:
    d.text((110, y), label, font=font("SemiBold", 48), fill=mix(color, a))
    pct = lost_share * k
    d.text((W - 110, y - 22), T()["pct"].format(p=pct) if pct >= 0.5 else "0%", font=font("serif", 90), fill=mix(TEXT, a), anchor="ra")
    y += 90
    d.rounded_rectangle((110, y, W - 110, y + 46), 23, fill=mix(TRACK, a))
    left = (W - 220) * (1 - pct / 100)
    d.rounded_rectangle((110, y, 110 + left, y + 46), 23, fill=mix(color, a))
    mid = 110 + (W - 220) / 2
    d.line((mid, y - 12, mid, y + 58), fill=mix(TEXT, a), width=4)
    d.text((mid, y + 70), T()["half"], font=font("Regular", 30), fill=mix(MUTED, a), anchor="ma")


def scene_switch(d, t: float, D: dict) -> None:
    para(d, 250, T()["switch_head"], font("Bold", 72), TEXT, ramp(t, 0, 0.5), 880)
    host_rows(d, 430, t, D, -5, off=ramp(t, 0.4, 0.8))
    k = ramp(t, 1.4, 2.2)
    bar(d, 1100, "Bitcoin", ORANGE, D["btc"]["total"], D["btc"]["share"], k, ramp(t, 1.0, 0.5))
    bar(d, 1400, "Tor", CYAN, D["tor"]["total"], D["tor"]["share"], k, ramp(t, 1.2, 0.5))
    text_c(
        d,
        1660,
        T()["gone"].format(b=fmt(D["btc"]["lost"] * k), t=fmt(D["tor"]["lost"] * k)),
        font("Regular", 36),
        SOFT,
        ramp(t, 2.6, 0.6),
    )


def scene_meaning(d, t: float, D: dict) -> None:
    para(d, 330, T()["meaning_head"], font("SemiBold", 62), TEXT, ramp(t, 0, 0.6), 880)
    f_big = font("serif", 160)
    f_lab = font("Medium", 40)
    for i, (side, name, color, unit) in enumerate((("btc", "Bitcoin", ORANGE, T()["units"]["btc"]), ("tor", "Tor", CYAN, T()["units"]["tor"]))):
        a = ramp(t, 0.9 + i * 0.5, 0.6)
        x = 300 if i == 0 else 780
        text_c(d, 900, str(D[side]["more"]), f_big, color, a, x=x)
        m = T()["more"]
        text_c(d, 1080, m[0], f_lab, SOFT, a, x=x)
        text_c(d, 1135, m[1], f_lab, SOFT, a, x=x)
        text_c(d, 1190, m[2].format(name=name, unit=unit), f_lab, SOFT, a, x=x)
    para(d, 1420, T()["same"], font("SemiBold", 48), TEXT, ramp(t, 2.4, 0.7), 900)


def scene_cta(d, t: float, D: dict) -> None:
    wordmark(d, 680, ramp(t, 0, 0.6), 78, com=True)
    para(d, 1000, T()["cta"], font("Regular", 46), SOFT, ramp(t, 0.6, 0.7), 860)
    text_c(d, 1600, T()["data"].format(date=nice_date(D["date"])), font("Regular", 28), MUTED, ramp(t, 1.0, 0.6))


def nice_date(iso: str) -> str:
    d = date.fromisoformat(iso)
    if LANG == "de":
        months = ["Jan.", "Feb.", "März", "Apr.", "Mai", "Juni", "Juli", "Aug.", "Sept.", "Okt.", "Nov.", "Dez."]
        return f"{d.day}. {months[d.month - 1]} {d.year}"
    return d.strftime("%b %-d, %Y")


SCENES = [
    ("intro", scene_intro, 4.0),
    ("networks", scene_networks, 5.0),
    ("hosts", scene_hosts, 5.5),
    ("switch", scene_switch, 7.5),
    ("meaning", scene_meaning, 6.0),
    ("cta", scene_cta, 4.5),
]
FADE = 0.35


def frame(fn, t: float, dur: float, D: dict, first: bool) -> Image.Image:
    img = BACK.copy()
    d = ImageDraw.Draw(img)
    fn(d, t, D)
    a = 1.0
    if not first:
        a = min(a, ramp(t, 0, FADE))
    a = min(a, 1 - ramp(t, dur - FADE, FADE)) if fn is not scene_cta else a
    if a < 1:
        img = Image.blend(BACK, img, max(0.0, a))
    return img


def render(out: Path, D: dict) -> None:
    tmp = out.parent / "_scenes"
    tmp.mkdir(parents=True, exist_ok=True)
    parts = []
    for i, (name, fn, dur) in enumerate(SCENES):
        part = tmp / f"{i:02d}-{name}.mp4"
        partial = tmp / f"{i:02d}-{name}.partial.mp4"
        p = subprocess.Popen(
            ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
             "-c:v", "libx264", "-crf", "20", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-r", str(FPS), str(partial)],
            stdin=subprocess.PIPE,
        )
        for k in range(round(dur * FPS)):
            p.stdin.write(frame(fn, k / FPS, dur, D, i == 0).tobytes())
        p.stdin.close()
        if p.wait() != 0:
            raise SystemExit(f"ffmpeg failed on {name}")
        partial.rename(part)
        parts.append(part)
    lst = tmp / "list.txt"
    lst.write_text("".join(f"file '{p.name}'\n" for p in parts))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy",
                    "-movflags", "+faststart", str(out)], check=True, cwd=tmp)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--lang", choices=["en", "de"], default="en")
    ap.add_argument("--out", default="whatif.mp4")
    ap.add_argument("--frames", help="write key frames as PNG to this folder and stop")
    args = ap.parse_args()
    global LANG
    LANG = args.lang
    D = load()
    if args.frames:
        Path(args.frames).mkdir(parents=True, exist_ok=True)
        for i, (name, fn, dur) in enumerate(SCENES):
            frame(fn, dur - FADE - 0.05, dur, D, True).save(Path(args.frames) / f"{i:02d}-{name}.png")
        print(json.dumps(D, indent=1))
        return
    render(Path(args.out).resolve(), D)


if __name__ == "__main__":
    main()
