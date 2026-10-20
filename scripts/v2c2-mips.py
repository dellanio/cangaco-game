"""C04 — mips do sheet HP-C: vazamento entre quadros vizinhos (alfa que um filtro bilinear/mip traria de fora do retângulo do quadro).
Uso: python scripts/v2c2-mips.py <public/sprites> <saida.json>
Para cada perfil e cada nível de mip (0..5): cadeia por média de caixa em RGBA premultiplicado (como a GPU), e, no anel de texels que o bilinear toca nas BORDAS de cada retângulo de quadro,
o maior alfa encontrado (deveria ser ~0: margem transparente). Também a distância mínima entre o conteúdo (alfa>=8) e a borda de cada quadro, e o nível de mip realmente usado no runtime.
"""
import json
import os
import sys

import numpy as np
from PIL import Image

D, OUT = sys.argv[1], sys.argv[2]
res = {}
for prof in ("iso", "pianco34"):
    meta = json.load(open(os.path.join(D, f"cabra-{prof}.json")))
    im = np.array(Image.open(os.path.join(D, f"cabra-{prof}.png")).convert("RGBA")).astype(np.float64) / 255.0
    rects = [f for dr in meta["frames"].values() for st in dr.values() for f in st]
    # margem do conteúdo
    margins = []
    for f in rects:
        a = im[f["y"]:f["y"] + f["h"], f["x"]:f["x"] + f["w"], 3]
        ys, xs = np.nonzero(a >= 8 / 255)
        margins.append(min(xs.min(), f["w"] - 1 - xs.max(), ys.min(), f["h"] - 1 - ys.max()))
    pm = im.copy(); pm[..., :3] *= pm[..., 3:4]
    levels = {}
    cur = pm
    for L in range(0, 6):
        if L > 0:
            h, w = cur.shape[0] // 2 * 2, cur.shape[1] // 2 * 2
            cur = cur[:h, :w].reshape(h // 2, 2, w // 2, 2, 4).mean(axis=(1, 3))
        s = 2 ** L
        worst = 0.0; n_bad = 0
        for f in rects:
            x0, y0, x1, y1 = f["x"] // s, f["y"] // s, (f["x"] + f["w"]) // s, (f["y"] + f["h"]) // s
            # anel de texels tocados pelo bilinear nas bordas do retângulo: o texel que contém a borda e o vizinho de fora
            ring = []
            for xx in (x0 - 1, x0, x1 - 1, x1):
                ring.append(cur[max(0, y0 - 1):y1 + 1, xx:xx + 1, 3]) if 0 <= xx < cur.shape[1] else None
            for yy in (y0 - 1, y0, y1 - 1, y1):
                ring.append(cur[yy:yy + 1, max(0, x0 - 1):x1 + 1, 3]) if 0 <= yy < cur.shape[0] else None
            # só os texels cuja pegada cruza a borda (o resto é interior legítimo)
            border_vals = []
            for xx in (x0 - 1, x1):
                if 0 <= xx < cur.shape[1]:
                    border_vals.append(cur[y0:y1, xx, 3])
            for yy in (y0 - 1, y1):
                if 0 <= yy < cur.shape[0]:
                    border_vals.append(cur[yy, x0:x1, 3])
            m = max((v.max() for v in border_vals if v.size), default=0.0)
            worst = max(worst, float(m)); n_bad += int(m > 2 / 255)
        levels[f"mip{L}"] = dict(maior_alfa_na_borda=round(worst, 4), maior_alfa_x255=round(worst * 255, 2), quadros_com_alfa_na_borda=n_bad, de=len(rects))
    res[prof] = dict(quadros=len(rects), margem_minima_px=int(min(margins)), margem_mediana_px=int(np.median(margins)), mips=levels)
json.dump(res, open(OUT, "w"), indent=1, ensure_ascii=False)
print(json.dumps(res, indent=1, ensure_ascii=False))
