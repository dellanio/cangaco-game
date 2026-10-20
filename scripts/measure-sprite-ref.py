"""Perfil de largura (alfa>=128, altura normalizada a 73 px) dos sprites originais S/SE, para comparar com measure-3d.json.
Uso: <python com Pillow> scripts/measure-sprite-ref.py [saida.json]   (lê ../20-spec/design/sprite-reference/)"""
import json, sys
from pathlib import Path
from PIL import Image

ref = Path(__file__).resolve().parents[2] / "20-spec/design/sprite-reference"
out = {}
for u in ("axe_fighter", "rebel"):
    for d in ("s", "se"):
        im = Image.open(ref / f"{u}-parado-{d}-0000.png").convert("RGBA")
        W, H0 = im.size
        px = im.load()
        rows = []
        for y in range(H0):
            xs = [x for x in range(W) if px[x, y][3] >= 128]
            rows.append((y, min(xs), max(xs)) if xs else None)
        r = [x for x in rows if x]
        y0, y1 = r[0][0], r[-1][0]
        k = 73 / (y1 - y0 + 1)
        prof = [0] * 37
        for y, a, b in r:
            i = round((y - y0) * k / 2)
            if i < 37:
                prof[i] = max(prof[i], round((b - a + 1) * k))
        out.setdefault(u, {})[d] = {"alphaHeightPx": y1 - y0 + 1, "normScale": round(k, 4), "widthProfilePx73Every2": prof, "maxWidthPx73": max(prof)}
Path(sys.argv[1] if len(sys.argv) > 1 else "measure-ref.json").write_text(json.dumps(out, indent=1))
print(json.dumps({u: {d: v["maxWidthPx73"] for d, v in s.items()} for u, s in out.items()}))
