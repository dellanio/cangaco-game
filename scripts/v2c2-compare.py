"""V2-REF C2 — comparativos de evidência (só pixels; nenhum juízo de arte).
Uso: python scripts/v2c2-compare.py <sheet-dir pianco34> <sheet-dir iso> <saida-dir> [commit-base]
 1. fonte × resultado S/SE a 73 e 48 px (alfa total normalizado, LANCZOS), solo/areia/rocha reais da fonte, tint 1 e 0,8, ampliado 3× (vizinho mais próximo);
 2. antes (C1 = commit-base) × depois (C2) do idle S a 73 px, mesma ampliação do print de veto do AD;
 3. folha de escala comum por vista: TODAS as poses na escala derivada UMA vez do idle da vista (73 px), pivô alinhado, sem autozoom.
"""
import json
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw

PC, ISO, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
BASE = sys.argv[4] if len(sys.argv) > 4 else "18272f8468f85c63b8f05f7ad2ce0c73112486c9"
REPO = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
REF = os.path.join(REPO, "..", "20-spec", "design", "sprite-reference", "axe_fighter-parado-%s-0000.png")
TER = os.path.join(REPO, "..", "10-discovery", "fonte-pianco-a6aa891", "assets", "sprites", "terrain")
BGS = {"solo": "solo-pixel/solo-padrao.png", "areia": "areia.png", "rocha": "rocha-v3.png"}
os.makedirs(OUT, exist_ok=True)


def crop(im):
    a = np.array(im.getchannel("A")) >= 128
    ys, xs = np.nonzero(a)
    return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))


def norm(im, H):
    k = H / im.height
    return im.resize((max(1, round(im.width * k)), H), Image.LANCZOS)


def tint(im, f):
    a = np.array(im).astype(float)
    a[..., :3] *= f
    return Image.fromarray(np.clip(a + 0.5, 0, 255).astype(np.uint8), "RGBA")


def bg_tile(name, size):
    t = Image.open(os.path.join(TER, BGS[name])).convert("RGBA")
    w, h = size
    out = Image.new("RGBA", (w, h))
    for y in range(0, h, t.height):
        for x in range(0, w, t.width):
            out.paste(t, (x, y))
    return out


def on_bg(im, name, pad=6):
    w, h = im.width + 2 * pad, im.height + 2 * pad
    bg = bg_tile(name, (w, h))
    bg.alpha_composite(im, (pad, pad))
    return bg


# ---------------------------------------------------------------- 1. fonte × resultado
def pair_sheet(H, path, sheet_dir):
    sc = 3
    cols = [("S", "fonte"), ("S", "HP-C C2"), ("SE", "fonte"), ("SE", "HP-C C2")]
    rows = [(b, t) for b in BGS for t in (1.0, 0.8)]
    cells = []
    for b, t in rows:
        row = []
        for d, lab in cols:
            im = Image.open(REF % d.lower()).convert("RGBA") if lab == "fonte" else Image.open(os.path.join(sheet_dir, f"rgb-{d}-parado-00.png")).convert("RGBA")
            im = tint(norm(crop(im), H), t) if lab != "fonte" else norm(crop(im), H)
            big = on_bg(im, b).convert("RGB").resize(((im.width + 12) * sc, (im.height + 12) * sc), Image.NEAREST)
            row.append(big)
        cells.append(row)
    cw = max(c.width for r in cells for c in r) + 8
    ch = max(c.height for r in cells for c in r) + 22
    out = Image.new("RGB", (cw * 4, ch * len(rows)), (40, 30, 25))
    dr = ImageDraw.Draw(out)
    for ri, ((b, t), row) in enumerate(zip(rows, cells)):
        for ci, im in enumerate(row):
            out.paste(im, (ci * cw, ri * ch + 18))
            dr.text((ci * cw + 2, ri * ch + 3), f"{cols[ci][0]} {cols[ci][1]} {H}px {b} tint{t}", fill=(237, 227, 208))
    out.save(path)


for H in (73, 48):
    pair_sheet(H, os.path.join(OUT, f"fonte-x-resultado-{H}px-3fundos-tint1-0.8-pianco34.png"), PC)
    pair_sheet(H, os.path.join(OUT, f"fonte-x-resultado-{H}px-3fundos-tint1-0.8-iso.png"), ISO)

# ---------------------------------------------------------------- 2. antes × depois (print de veto)
def base_frame(prof, d, st, i):
    meta = json.loads(subprocess.check_output(["git", "-C", REPO, "show", f"{BASE}:public/sprites/cabra-{prof}.json"]))
    png = subprocess.check_output(["git", "-C", REPO, "show", f"{BASE}:public/sprites/cabra-{prof}.png"])
    import io
    atl = Image.open(io.BytesIO(png)).convert("RGBA")
    f = meta["frames"][d][st][i]
    return atl.crop((f["x"], f["y"], f["x"] + f["w"], f["y"] + f["h"]))


for prof, sd in (("pianco34", PC), ("iso", ISO)):
    for d in ("S", "SE"):
        items = [("fonte", Image.open(REF % d.lower()).convert("RGBA")), ("C1 (veto)", base_frame(prof, d, "parado", 0)), ("C2", Image.open(os.path.join(sd, f"rgb-{d}-parado-00.png")).convert("RGBA"))]
        sc = 3
        ims = []
        for lab, im in items:
            n = norm(crop(im), 73)
            bg = Image.new("RGBA", n.size, (201, 151, 75, 255)); bg.alpha_composite(n)
            ims.append((lab, bg.convert("RGB").resize((n.width * sc, n.height * sc), Image.NEAREST)))
        W = sum(i.width for _, i in ims) + 20 * (len(ims) + 1)
        out = Image.new("RGB", (W, ims[0][1].height + 40), (40, 30, 25))
        dr = ImageDraw.Draw(out)
        x = 20
        for lab, im in ims:
            out.paste(im, (x, 24)); dr.text((x, 6), f"{lab} {d} {prof} 73px", fill=(237, 227, 208)); x += im.width + 20
        out.save(os.path.join(OUT, f"antes-depois-{d.lower()}-73px-{prof}.png"))

# ---------------------------------------------------------------- 3. folha de escala comum (derivada UMA vez do idle da vista)
LIST = [("parado", [0, 1]), ("andar", [0, 2, 4, 6]), ("atacar", [0, 1, 2, 3, 4, 5]), ("morrer", [0, 2, 4])]
for prof, sd in (("pianco34", PC), ("iso", ISO)):
    meta = json.load(open(os.path.join(sd, f"cabra-{prof}.json")))
    for d in ("S", "SE"):
        idle = np.array(Image.open(os.path.join(sd, f"rgb-{d}-parado-00.png")).convert("RGBA"))
        ys, _ = np.nonzero(idle[..., 3] >= 128)
        k = 73.0 / (ys.max() + 1 - ys.min())
        sc = 2
        frames = []
        for st, idx in LIST:
            piv = meta["state_cells"][f"{d}/{st}"]["pivot"]
            for i in idx:
                im = Image.open(os.path.join(sd, f"rgb-{d}-{st}-{i:02d}.png")).convert("RGBA")
                s = im.resize((max(1, round(im.width * k * sc)), max(1, round(im.height * k * sc))), Image.LANCZOS)
                frames.append((f"{st} {i}", s, (piv[0] * k * sc, piv[1] * k * sc)))
        L = max(p[0] for _, _, p in frames); R = max(s.width - p[0] for _, s, p in frames)
        T = max(p[1] for _, _, p in frames); B = max(s.height - p[1] for _, s, p in frames)
        cw, chh = int(L + R) + 8, int(T + B) + 8
        cols = 7
        rows = (len(frames) + cols - 1) // cols
        out = Image.new("RGB", (cols * cw, rows * (chh + 16)), (201, 151, 75))
        dr = ImageDraw.Draw(out)
        for n, (lab, s, p) in enumerate(frames):
            cx, cy = (n % cols) * cw, (n // cols) * (chh + 16)
            bg = Image.new("RGBA", (cw, chh), (201, 151, 75, 255))
            bg.alpha_composite(s, (int(4 + L - p[0]), int(4 + T - p[1])))
            out.paste(bg.convert("RGB"), (cx, cy + 16))
            dr.text((cx + 3, cy + 2), f"{d} {lab}", fill=(0, 0, 0))
        out.save(os.path.join(OUT, f"folha-escala-comum-{d.lower()}-{prof}.png"))
print("ok")
