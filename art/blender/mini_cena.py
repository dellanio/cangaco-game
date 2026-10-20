"""Mini-cena V2 — cupinzeiro (massa contínua assimétrica com duas cristas) e mandacaru (tronco + 3 braços em L, costelas) em GLB próprio.

Uso: blender -b --factory-startup --python repo/art/blender/mini_cena.py -- --out repo/art/blender/out --models repo/public/models
Autoridade de forma: sprites da fonte (props/termite_mound/normal.png, vegetation/mandacaru-seca-20261008.png) + MINI-CENA-V2.md. H nominal: 0,945 u / 3,375 u.
"""
from __future__ import annotations

import argparse
import json
import math
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "lib"))

import numpy as np  # noqa: E402
import bpy  # noqa: E402

import blkit as K  # noqa: E402
from blkit import hexrgb, smoothstep  # noqa: E402
import cabra_model as M  # noqa: E402  (vnoise, mix, band, PAL)

REPO = os.path.abspath(os.path.join(HERE, "..", ".."))
EARTH, SAND, SHADOW = hexrgb("#B5763A"), hexrgb("#C9974B"), hexrgb("#8C4A25")
GREEN, DRY = hexrgb("#5E6B4F"), hexrgb("#7C8B6A")


def parse():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=os.path.join(HERE, "out"))
    ap.add_argument("--models", default=os.path.join(REPO, "public", "models"))
    ap.add_argument("--only", default="cupinzeiro,mandacaru", help="V2-REF C1: só o mandacaru muda (superfície); o cupinzeiro é ACEITO e não é regerado")
    return ap.parse_args(K.script_args())


# ------------------------------------------------------------------ cupinzeiro
def mound_height(x, z):
    """Campo de altura: massa principal afunilada + duas cristas de alturas diferentes (assimétrico). Máximo normalizado depois."""
    def g(cx, cz, sx, sz, rot, h):
        c, s = math.cos(rot), math.sin(rot)
        u = (x - cx) * c + (z - cz) * s
        v = -(x - cx) * s + (z - cz) * c
        return h * math.exp(-((u / sx) ** 2 + (v / sz) ** 2))
    base = 0.52 * max(0.0, 1.0 - (math.hypot(x * 1.05, z) / 0.55) ** 1.5)
    a = g(-0.09, 0.03, 0.12, 0.21, 0.5, 0.945)       # crista alta, ligeiramente à esquerda (como no sprite)
    b = g(0.22, -0.09, 0.10, 0.17, -0.3, 0.70)       # crista menor à direita
    c = g(0.08, 0.24, 0.14, 0.12, 0.2, 0.46)          # ombro baixo à frente
    k = 7.0                                            # máximo suave
    return math.log(math.exp(k * base) + math.exp(k * a) + math.exp(k * b) + math.exp(k * c)) / k - math.log(4) / k


def build_mound():
    N = 22
    th = -math.pi + 2 * math.pi * np.arange(N) / N
    R = 0.54 * (1 + 0.10 * np.sin(2 * th + 0.6) + 0.06 * np.sin(3 * th - 0.4))
    rhos = [1.0, 0.93, 0.84, 0.73, 0.60, 0.46, 0.32, 0.17, 0.0]
    rings = []
    rng = np.random.default_rng(11)
    jitter = (rng.random((len(rhos), N)) - 0.5) * 0.012
    for i, rho in enumerate(rhos):
        pts = []
        for j in range(N):
            x, z = rho * R[j] * math.sin(th[j]), rho * R[j] * math.cos(th[j])
            y = max(0.0, mound_height(x, z)) + (jitter[i, j] if 0 < i < len(rhos) - 1 else 0.0)
            pts.append((x, y if i > 0 else 0.0, z))
        rings.append(pts)
    rings = np.array(rings)
    part = K.loft("mound", "mound", rings)
    # H nominal 0,945 u (escala uniforme em Y e XZ → forma preservada); pivô na base
    s = 0.945 / part.verts[:, 1].max()
    part.verts *= s
    # normais para fora (superfície aberta: orienta pelo topo)
    v = part.verts; a, b, c = (v[part.tris[:, i]] for i in range(3))
    nrm = np.cross(b - a, c - a)
    if nrm[:, 1].sum() < 0:
        part.tris = part.tris[:, ::-1].copy()
    part.weights = []
    part.ao_strength = 0.9
    return part


def paint_mound(c):
    P, N = c["P"], c["N"]
    y = P[:, 1]
    h = np.clip(y / 0.945, 0, 1)
    col = np.broadcast_to(M.mix(EARTH, SHADOW, 0.30), P.shape).copy()
    # planos de subida irregulares: ruído esticado na vertical/oblíquo (não anéis horizontais)
    q = np.stack([P[:, 0] * 6.0 + P[:, 1] * 2.2, P[:, 1] * 1.4, P[:, 2] * 6.0 - P[:, 1] * 2.0], axis=1)
    streak = M.vnoise(q, 1.0, 4)
    col = M.mix(col, SAND, np.clip(0.55 * smoothstep(0.35, 1.0, h) + 0.30 * smoothstep(0.55, 0.95, streak) * smoothstep(0.1, 0.8, N[:, 1]), 0, 0.85))
    col = M.mix(col, SHADOW, 0.55 * smoothstep(0.62, 0.30, streak) * (1 - smoothstep(0.55, 1.0, h)) + 0.25 * smoothstep(0.35, -0.2, N[:, 1]))
    grain = M.vnoise(P, 40, 7) - 0.5
    col = col * (1 + 0.10 * grain)[:, None]
    col = M.mix(col, SHADOW, 0.35 * smoothstep(0.10, 0.0, h))                       # barra da base, assentada no chão
    c["ao_strength"] = 1.0
    c["grad"] = 0.95 + 0.12 * np.clip(N[:, 1], -1, 1)
    return np.clip(col, 0, 1)


# ------------------------------------------------------------------ mandacaru
def build_cactus():
    parts = []
    trunk = K.tube("trunk", "cactus", [(0, 0.0, 0), (0, 1.1, 0), (0, 2.2, 0), (0, 3.05, 0)], [(0.27, 0.27), (0.25, 0.25), (0.235, 0.235), (0.22, 0.22)],
                   n=8, per_seg=[2, 1, 2], cap_start=False, star=(4, 0.16), cap_deg=(90, 45))
    parts.append(trunk)

    def arm(name, y0, dx, ytop, z, r0, r1):
        pts = [(0, y0, z), (dx * 0.55, y0 + 0.03, z), (dx, y0 + 0.30, z), (dx, ytop - 0.16, z), (dx, ytop - 0.02, z)]
        rad = [(r0, r0), (r0 * 0.96, r0 * 0.96), (r0 * 0.9, r0 * 0.9), (r1, r1), (r1 * 0.97, r1 * 0.97)]
        return K.tube(name, "cactus", pts, rad, n=8, per_seg=[1, 1, 1, 1], cap_start=True, star=(4, 0.16), cap_deg=(90, 45))
    parts.append(arm("armL", 1.42, -0.76, 2.20, -0.05, 0.17, 0.155))
    parts.append(arm("armRH", 1.60, 0.50, 2.58, 0.06, 0.17, 0.15))
    parts.append(arm("armRL", 0.75, 0.62, 1.47, -0.08, 0.16, 0.145))
    top = max(p.verts[:, 1].max() for p in parts)
    for p in parts:
        p.verts *= 3.375 / top
        p.weights = []
        p.ao_strength = 0.8
    return parts


def paint_cactus(c):
    # M03 (V2-REF C1): 3 níveis de valor LARGOS por costela (vale/meio/crista), longitudinais; verde #5E6B4F no vale e meio, dryGreen #7C8B6A na crista; AO leve; sem brilho/espinho branco.
    P, N, E = c["P"], c["N"], c["E"]
    u = E[:, 0]
    rib = 0.5 + 0.5 * np.cos(4 * (2 * math.pi * u - math.pi))      # 1 na crista da costela, 0 no vale
    col = np.broadcast_to(GREEN * 0.92, P.shape).copy()                                    # vale: verde um degrau abaixo
    col = M.mix(col, GREEN, smoothstep(0.22, 0.40, rib))                                   # corpo da costela
    col = M.mix(col, DRY, smoothstep(0.66, 0.84, rib))                                     # crista: verde seco
    col = col * (0.97 + 0.06 * smoothstep(0.0, 3.2, P[:, 1]))[:, None]                    # levemente mais claro no alto
    dots = (rib > 0.93) & (np.sin(E[:, 1] * 220) > 0.78)
    col = M.mix(col, hexrgb("#5A3F2B"), dots * 0.40)                                       # espinhos: pontos marrons pequenos (não brancos)
    col = M.mix(col, SHADOW, 0.45 * smoothstep(0.30, 0.0, P[:, 1]))                        # terra no pé
    col = col * (1 + 0.03 * (M.vnoise(P, 14, 3) - 0.5))[:, None]
    c["ao_strength"] = 0.12
    c["grad"] = 0.99 + 0.03 * np.clip(N[:, 1], -1, 1)
    return np.clip(col, 0, 1)


def bake_and_export(name, parts, painters, size, out_dir, models_dir):
    K.reset_scene()
    normals = K.weld_normals(parts)
    aos = K.vertex_ao(parts, normals, samples=40, max_dist=0.3)
    pad = 4
    regions, dens = K.auto_layout(parts, size=size, pad=pad)
    atlas = K.Atlas(size, regions, pad=pad)
    img, cover = atlas.bake(parts, normals, aos, painters)
    png = os.path.join(out_dir, f"{name}_atlas.png")
    K.write_png(png, img)
    obj, verts, tris, offs = K.build_blender_mesh(name, parts, atlas, png)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(out_dir, f"{name}.blend"), compress=True)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    glb = os.path.join(models_dir, f"{name}.glb")
    bpy.ops.export_scene.gltf(filepath=glb, export_format="GLB", use_selection=True, export_yup=True)
    ys = verts[:, 1]
    return dict(glb=os.path.relpath(glb, REPO).replace("\\", "/"), tris=int(len(tris)), verts=int(len(verts)), atlas=size, materiais=1,
                altura=round(float(ys.max()), 3), densidade_px_u=round(dens, 1))


def main():
    a = parse()
    os.makedirs(a.out, exist_ok=True); os.makedirs(a.models, exist_ok=True)
    rep = {}
    only = a.only.split(",")
    if "cupinzeiro" in only:
        mound = build_mound()
        rep["cupinzeiro"] = bake_and_export("cupinzeiro", [mound], {"mound": paint_mound}, 256, a.out, a.models)
    if "mandacaru" in only:
        cactus = build_cactus()
        rep["mandacaru"] = bake_and_export("mandacaru", cactus, {"cactus": paint_cactus}, 256, a.out, a.models)
    json.dump(rep, open(os.path.join(a.out, "mini_cena_report.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print(json.dumps(rep, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
