"""Mede no RENDER (RGB) da Cabra no pianco34 (S e SE): alfa total → 73 px (e 48 px), janela de pele contínua e banda clara da lâmina. Pillow + numpy.
Uso: python scripts/v2-measure-sprite3d.py <v2-ref/frames> <saida.json>.  Cores-alvo: pele #B88C66, metal #D9CFBE (golden-scene/materials.json). Não dá nota: só números."""
import json
import sys

import numpy as np
from PIL import Image

F, OUT = sys.argv[1], sys.argv[2]
SKIN, METAL = np.array([0xB8, 0x8C, 0x66]), np.array([0xD9, 0xCF, 0xBE])


def norm(path, H):
    im = Image.open(path).convert("RGBA")
    a = np.array(im.getchannel("A")) >= 128
    ys, xs = np.nonzero(a)
    im = im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
    k = H / im.height
    out = im.resize((max(1, round(im.width * k)), H), Image.LANCZOS)
    arr = np.array(out)
    return arr[..., :3].astype(float), arr[..., 3] >= 128


def near(rgb, ref, thr):
    return np.linalg.norm(rgb - ref, axis=2) <= thr


def max_rect(mask, min_h):
    """Maior largura de um retângulo todo verdadeiro com altura ≥ min_h (método do histograma por linha)."""
    h, w = mask.shape
    best = (0, 0)
    for top in range(h):
        for hh in range(min_h, min(h - top, 8) + 1):
            col = mask[top:top + hh].all(axis=0)
            run = m = 0
            for v in col:
                run = run + 1 if v else 0
                m = max(m, run)
            if m > best[0]:
                best = (m, hh)
    return best


res = {}
for d in ("s", "se"):
    p = f"{F}/lab-p34-{d}.png"
    for H in (73, 48):
        rgb, a = norm(p, H)
        sk = near(rgb, SKIN, 40) & a
        # região da cabeça: terço superior do ator (face fica abaixo da aba)
        top = sk[: int(H * 0.45)]
        w, h = max_rect(top, 3)
        # banda clara da lâmina: maior corrida horizontal de metal numa linha dentro do ator (exclui o resto: metal só existe na lâmina)
        mt = near(rgb, METAL, 30) & a
        runs = []
        for y in range(H):
            run = m = 0
            for v in mt[y]:
                run = run + 1 if v else 0
                m = max(m, run)
            runs.append(m)
        res[f"{d.upper()}@{H}px"] = dict(janela_pele_wxh=[int(w), int(h)], banda_lamina_max_px=int(max(runs)), banda_lamina_mediana_linhas_com_metal=float(np.median([r for r in runs if r > 0] or [0])),
                                         largura_alfa=int(a.any(axis=0).sum()), altura_alfa=int(a.any(axis=1).sum()))
json.dump(res, open(OUT, "w"), indent=1)
print(json.dumps(res, indent=1))
