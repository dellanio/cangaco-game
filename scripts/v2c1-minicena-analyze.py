"""M03/M04/C04 da mini-cena: atlas RGB (textura REAL do GLB) × render final com a MESMA oclusão (passes u/v/id de scripts/v2c1-minicena.mjs).
Uso: python scripts/v2c1-minicena-analyze.py <pasta mini-cena> <desktop|mobile>. Grava <alvo>-m03-analise.json e painéis (final | máscara visível | albedo amostrado)."""
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw

D, tag = sys.argv[1], sys.argv[2]
Y = lambda c: 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]
hexrgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
SRC = os.environ.get("FINAL", f"{D}/{tag}-final.png")   # FINAL=<tag>-canvas.png para o canvas puro
fin = np.array(Image.open(SRC).convert("RGB")).astype(float)
U = np.array(Image.open(f"{D}/{tag}-uv-u.png").convert("RGB")).astype(float)
V = np.array(Image.open(f"{D}/{tag}-uv-v.png").convert("RGB")).astype(float)
H, W = fin.shape[:2]
if U.shape[:2] != fin.shape[:2]:       # dpr: o passe é do canvas; o screenshot é do viewport
    sx = U.shape[1] / W
    fin = np.array(Image.open(SRC).convert("RGB").resize((U.shape[1], U.shape[0]), Image.NEAREST)).astype(float)
ids = np.rint(U[..., 2]).astype(int)
Hh, Ww = fin.shape[:2]
res = {"alvo": tag, "metodo": "u,v e id por pixel (override de material, mesma câmera/oclusão) → amostra bilinear do atlas REAL do GLB → compara com o RGB final; bordas erodidas 1 px", "props": {}}
names = {1: "termite_mound", 2: "mandacaru"}
PAL = {"termite_mound": dict(earth="#B5763A", earthShadow="#8C4A25", sand="#C9974B"), "mandacaru": dict(green="#5E6B4F", dryGreen="#7C8B6A")}
for pid, nm in names.items():
    cov = ids == pid
    er = cov.copy()
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
        er &= np.roll(cov, (dy, dx), axis=(0, 1))
    if er.sum() < 20:
        res["props"][nm] = {"pixels": int(cov.sum()), "nota": "poucos pixels visíveis"}
        continue
    at = np.array(Image.open(f"{D}/atlas-{nm}.png").convert("RGB")).astype(float)
    AH, AW = at.shape[:2]
    u = (U[..., 0] + U[..., 1] / 255.0) / 255.0
    v = (V[..., 0] + V[..., 1] / 255.0) / 255.0
    px = np.clip(u * AW - 0.5, 0, AW - 1.001); py = np.clip(v * AH - 0.5, 0, AH - 1.001)       # glTF: v para baixo (flipY=false)
    x0, y0 = np.floor(px).astype(int), np.floor(py).astype(int)
    fx, fy = (px - x0)[..., None], (py - y0)[..., None]
    samp = at[y0, x0] * (1 - fx) * (1 - fy) + at[y0, x0 + 1] * fx * (1 - fy) + at[y0 + 1, x0] * (1 - fx) * fy + at[y0 + 1, x0 + 1] * fx * fy
    dY = np.abs(Y(fin) - Y(samp))
    m = er
    ys, xs = np.nonzero(m)
    info = dict(pixels_visiveis=int(cov.sum()), pixels_internos=int(m.sum()), bbox=[int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())],
                mediana_absY=round(float(np.median(dY[m])), 2), p95_absY=round(float(np.percentile(dY[m], 95)), 2),
                RGB_final_mediana=[round(float(x), 1) for x in np.median(fin[m], axis=0)], RGB_albedo_mediana=[round(float(x), 1) for x in np.median(samp[m], axis=0)])
    # regiões por valor do albedo (faixas): tercis de Y' do albedo amostrado
    ya = Y(samp)[m]
    q = np.quantile(ya, [0, 1 / 3, 2 / 3, 1])
    reg = {}
    for i, nme in enumerate(("mais_escura", "media", "mais_clara")):
        sel = (Y(samp) >= q[i]) & (Y(samp) <= q[i + 1]) & m
        reg[nme] = dict(pixels=int(sel.sum()), RGB_albedo=[round(float(x), 1) for x in np.median(samp[sel], axis=0)], RGB_final=[round(float(x), 1) for x in np.median(fin[sel], axis=0)], mediana_absY=round(float(np.median(dY[sel])), 2))
    info["regioes_por_valor"] = reg
    info["paleta_alvo"] = PAL[nm]
    # distância do RGB mediano final aos hex-alvo
    info["distancia_mediana_final_aos_alvos"] = {k: round(float(np.linalg.norm(np.median(fin[m], axis=0) - hexrgb(h))), 1) for k, h in PAL[nm].items()}
    res["props"][nm] = info
    # painel
    x0_, y0_, x1_, y1_ = [max(0, info["bbox"][0] - 8), max(0, info["bbox"][1] - 8), min(Ww, info["bbox"][2] + 9), min(Hh, info["bbox"][3] + 9)]
    mk = np.zeros((Hh, Ww, 3), np.uint8) + 40
    mk[cov] = (240, 200, 60) if pid == 1 else (90, 200, 120)
    mk[~m & cov] = (255, 255, 255)
    sm = np.clip(samp, 0, 255).astype(np.uint8); sm[~cov] = 40
    fv = fin.astype(np.uint8)
    tiles = [Image.fromarray(t[y0_:y1_, x0_:x1_]) for t in (fv, mk, sm)]
    sc = 3 if tag == "desktop" else 4
    pan = Image.new("RGB", (sum(t.width for t in tiles) * sc + 20, tiles[0].height * sc + 18), (40, 40, 40))
    dr = ImageDraw.Draw(pan)
    x = 0
    for t, lab in zip(tiles, ("RGB final (jogo)", "máscara visível (mesma oclusão)", "albedo do atlas no (u,v) visível")):
        pan.paste(t.resize((t.width * sc, t.height * sc), Image.NEAREST), (x, 18)); dr.text((x + 3, 3), f"{nm} {tag}: {lab}", fill=(237, 227, 208)); x += t.width * sc + 10
    pan.save(f"{D}/{tag}-m03-{nm}-painel.png")
# M04: o topo cortado do primeiro mandacaru
tp = json.load(open(f"{D}/{tag}-topo-mandacaru.json")) if os.path.exists(f"{D}/{tag}-topo-mandacaru.json") else None
mn = res["props"].get("mandacaru", {})
if tp and "bbox" in mn:
    top_px = tp["topo"]["y"] if isinstance(tp["topo"], dict) else None
    res["M04_topo_cortado"] = dict(topo_projetado_y_px=top_px, base_projetada=tp["base"], canvas=tp["canvas"], hud_dom=tp["hudTopo"],
                                   bbox_visivel_do_cacto=mn["bbox"], toca_borda_superior_do_canvas=bool(mn["bbox"][1] <= 0),
                                   px_acima_do_canvas=(round(-top_px, 1) if top_px is not None and top_px < 0 else 0))
    # quadro inteiro anotado
    full = Image.fromarray(fin.astype(np.uint8)); dr = ImageDraw.Draw(full)
    b = mn["bbox"]; dr.rectangle([b[0] - 2, b[1] - 2, b[2] + 2, b[3] + 2], outline=(255, 40, 40), width=2)
    if top_px is not None:
        dr.text((max(4, b[0] + 6), 6), f"topo do cacto projetado y={top_px:.0f}px (canvas começa em 0): corte por FRUSTUM, herança D-024", fill=(255, 255, 255))
    full.save(f"{D}/{tag}-m04-quadro-inteiro-anotado.png")
json.dump(res, open(f"{D}/{tag}-m03-analise{os.environ.get('SUF', '')}.json", "w"), indent=1, ensure_ascii=False)
print(json.dumps(res, indent=1, ensure_ascii=False)[:3500])
