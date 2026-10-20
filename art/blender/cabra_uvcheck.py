"""C04 (CORRECAO-V2-REF-01 §5): albedo sem luz × render final com a MESMA oclusão/culling, por máscara de superfície VISÍVEL.
Uso: python art/blender/cabra_uvcheck.py -- --out <pasta> [--ppu 100]
Renderiza S e SE (pianco34), pose parada, a apresentação padrão (PRES): passe RGB (o mesmo material do sheet), passe de IDs de parte e passes u/v (codificação hi/lo em 8 bits).
Depois amostra o atlas pintado (PNG do albedo) no (u,v) de cada pixel visível e compara Y' (0,2126R+0,7152G+0,0722B, bytes sRGB) com o render: mediana de |Y'final − Y'albedo| por região
(pele da face, gibão, lâmina, chapéu, calça). Bordas (cobertura parcial) saem por erosão de 1 px. Também grava painéis RGB | máscara colorida | albedo amostrado.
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
from PIL import Image  # noqa: E402

import blkit as K  # noqa: E402
import cabra as C  # noqa: E402
import cabra_model as M  # noqa: E402
import cabra_sheet as S  # noqa: E402

ap = argparse.ArgumentParser()
ap.add_argument("--out", required=True)
ap.add_argument("--ppu", type=float, default=100.0)
a = ap.parse_args(K.script_args())
os.makedirs(a.out, exist_ok=True)

K.reset_scene()
parts = M.build_parts()
normals = K.weld_normals(parts)
aos = K.vertex_ao(parts, normals)
regions, density = K.auto_layout(parts, size=1024, pad=8)
atlas = K.Atlas(1024, regions, pad=8)
img, cover = atlas.bake(parts, normals, aos, M.make_painters())
png = os.path.join(a.out, "cabra_atlas.png")
K.write_png(png, img)
obj, verts, tris, offs = K.build_blender_mesh("cabra", parts, atlas, png)
arm = C.make_armature()
for b in M.BONES:
    obj.vertex_groups.new(name=b)
for p, o in zip(parts, offs):
    for i, (idx, ws) in enumerate(p.weights):
        for bi, w in zip(idx, ws):
            if w > 0:
                obj.vertex_groups[M.BONES[bi]].add([int(o + i)], float(w), "REPLACE")
obj.parent = arm
mod = obj.modifiers.new("Armature", "ARMATURE"); mod.object = arm
names = [p.name for p in parts]
pid_groups = {"torso": 1, "pelvis": 1, "scarf": 2, "neck": 12, "head": 3, "brow": 3, "earW": 13, "earO": 13, "nose": 3, "crown": 4, "brim": 5,
              "armW": 6, "armO": 6, "gloveW": 7, "gloveO": 7, "legW": 8, "legO": 8, "bootshaftW": 9, "bootshaftO": 9, "footW": 9, "footO": 9, "handle": 10, "blade": 11}
pid = np.concatenate([np.full(p.n, pid_groups.get(p.name, 15), np.float32) for p in parts])
at = obj.data.attributes.new("pid", "FLOAT", "POINT"); at.data.foreach_set("value", pid)
mat_albedo, mat_ids = S.emission_material(png), S.id_material()


def uv_material(which):
    mat = bpy.data.materials.new("uv" + which)
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial"); em = nt.nodes.new("ShaderNodeEmission")
    uv = nt.nodes.new("ShaderNodeUVMap"); uv.uv_map = "UVMap"
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    mul = nt.nodes.new("ShaderNodeMath"); mul.operation = "MULTIPLY"; mul.inputs[1].default_value = 255.0
    fl = nt.nodes.new("ShaderNodeMath"); fl.operation = "FLOOR"
    dv = nt.nodes.new("ShaderNodeMath"); dv.operation = "DIVIDE"; dv.inputs[1].default_value = 255.0
    fr = nt.nodes.new("ShaderNodeMath"); fr.operation = "FRACT"
    cm = nt.nodes.new("ShaderNodeCombineColor")
    nt.links.new(uv.outputs["UV"], sep.inputs["Vector"])
    nt.links.new(sep.outputs["X" if which == "u" else "Y"], mul.inputs[0])
    nt.links.new(mul.outputs[0], fl.inputs[0]); nt.links.new(fl.outputs[0], dv.inputs[0]); nt.links.new(mul.outputs[0], fr.inputs[0])
    nt.links.new(dv.outputs[0], cm.inputs[0]); nt.links.new(fr.outputs[0], cm.inputs[1])
    nt.links.new(cm.outputs[0], em.inputs["Color"]); nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    return mat


mat_u, mat_v = uv_material("u"), uv_material("v")
base_verts = verts.copy()
pres = dict(S.PRES)
preset = S.profile_camera("pianco34")
yaws, _, _ = S.dir_yaws(preset)
W = H = 400
d, rr = C.pose_idle(0.0)
C.apply_pose(arm, d, rr); bpy.context.view_layer.update()
ground = -C.mesh_min_z(obj)
atl = np.array(Image.open(png).convert("RGB")).astype(float)
AH, AW = atl.shape[:2]
Y = lambda c: 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]
report = {}
COL = {1: (150, 90, 40), 2: (110, 30, 60), 3: (240, 200, 60), 4: (60, 120, 200), 5: (30, 60, 140), 6: (180, 70, 70), 7: (120, 120, 120), 8: (60, 160, 90), 9: (40, 40, 40), 10: (200, 120, 20), 11: (255, 255, 255), 12: (255, 120, 120), 13: (240, 240, 120)}
S.setup_render(W, H, 1)
for ob in [o for o in bpy.data.objects if o.type == "CAMERA"]:
    bpy.data.objects.remove(ob)
S.make_camera(preset, W, H, a.ppu, (W / 2, H * 0.78))
for k, dn in ((0, "S"), (1, "SE")):
    S.set_rest_verts(obj, S.present(base_verts, offs, names, k, pres))
    arm.rotation_euler = (0, 0, yaws[dn])
    C.apply_pose(arm, d, rr, (0, ground, 0)); bpy.context.view_layer.update()
    shots = {}
    for tag, mat, vt, smp, fw in (("rgb", mat_albedo, "Standard", 32, 1.5), ("ids", mat_ids, "Raw", 1, 0.01), ("u", mat_u, "Raw", 1, 0.01), ("v", mat_v, "Raw", 1, 0.01)):
        obj.data.materials.clear(); obj.data.materials.append(mat)
        S.setup_render(W, H, smp)
        bpy.context.scene.view_settings.view_transform = vt
        bpy.context.scene.cycles.filter_width = fw
        fp = os.path.join(a.out, f"uvc-{dn}-{tag}.png")
        S.render_to(fp)
        shots[tag] = np.array(Image.open(fp).convert("RGBA"))
    ids = shots["ids"][..., 0]
    cov = shots["ids"][..., 3] >= 255
    # erosão de 1 px: só pixels internos (sem mistura de bordas/AA)
    er = cov.copy()
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
        er &= np.roll(cov, (dy, dx), axis=(0, 1))
    u = (shots["u"][..., 0].astype(float) + shots["u"][..., 1] / 255.0) / 255.0
    v = (shots["v"][..., 0].astype(float) + shots["v"][..., 1] / 255.0) / 255.0
    px = np.clip(u * AW - 0.5, 0, AW - 1.001); py = np.clip((1 - v) * AH - 0.5, 0, AH - 1.001)
    x0, y0 = np.floor(px).astype(int), np.floor(py).astype(int)
    fx, fy = (px - x0)[..., None], (py - y0)[..., None]
    samp = (atl[y0, x0] * (1 - fx) * (1 - fy) + atl[y0, x0 + 1] * fx * (1 - fy) + atl[y0 + 1, x0] * (1 - fx) * fy + atl[y0 + 1, x0 + 1] * fx * fy)
    fin = shots["rgb"][..., :3].astype(float)
    dY = np.abs(Y(fin) - Y(samp))
    reg = {"pele_da_face": (ids == 3), "gibao": (ids == 1), "lamina": (ids == 11), "chapeu": (ids == 4) | (ids == 5), "calca": (ids == 8), "luvas": (ids == 7)}
    rep = {}
    for nm, m in reg.items():
        mm = m & er
        if mm.sum() >= 5:
            rep[nm] = dict(pixels=int(mm.sum()), mediana_absY=round(float(np.median(dY[mm])), 2), p95_absY=round(float(np.percentile(dY[mm], 95)), 2),
                           Y_final_mediana=round(float(np.median(Y(fin)[mm])), 1), Y_albedo_mediana=round(float(np.median(Y(samp)[mm])), 1))
    report[dn] = rep
    # painel: RGB final | máscara colorida (mesma oclusão) | albedo amostrado pelo (u,v) visível
    ys, xs = np.nonzero(cov)
    box = (xs.min() - 6, ys.min() - 6, xs.max() + 7, ys.max() + 7)
    mk = np.zeros((H, W, 3), np.uint8) + 40
    for i_, c_ in COL.items():
        mk[(ids == i_) & cov] = c_
    sm = np.clip(samp, 0, 255).astype(np.uint8); sm[~cov] = 40
    rgbv = fin.astype(np.uint8); rgbv[~cov] = 40
    tiles = [Image.fromarray(t).crop(box) for t in (rgbv, mk, sm)]
    sc = 4
    pan = Image.new("RGB", (sum(t.width for t in tiles) * sc + 20, tiles[0].height * sc), (40, 40, 40))
    x = 0
    for t in tiles:
        pan.paste(t.resize((t.width * sc, t.height * sc), Image.NEAREST), (x, 0)); x += t.width * sc + 10
    pan.save(os.path.join(a.out, f"c04-mascaras-albedo-final-{dn}.png"))
json.dump(dict(metodo="amostra do atlas no (u,v) visível × render emissivo (Cycles, Standard), mesma pose/câmera/oclusão; bordas erodidas 1 px; Y' em bytes sRGB", resultado=report), open(os.path.join(a.out, "c04-albedo-x-final.json"), "w"), indent=1, ensure_ascii=False)
print(json.dumps(report, indent=1, ensure_ascii=False))
