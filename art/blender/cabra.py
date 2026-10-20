"""Cabra de Gibão V2 — modelo, atlas pintado, rig e 4 ações → GLB próprio.

Uso (Blender 5.2 headless, reproduzível):
  "C:/Program Files/Blender Foundation/Blender 5.2/blender.exe" -b --factory-startup --python repo/art/blender/cabra.py -- --out repo/art/blender/out --glb repo/public/models/cabra.glb
Também roda no módulo `bpy` 5.2.2 (venv). Só lê golden-scene/*.json e grava dentro do projeto; sem rede, sem subprocess.
"""
from __future__ import annotations

import argparse
import json
import math
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
sys.path.insert(0, os.path.join(HERE, "lib"))

import numpy as np  # noqa: E402
import bpy  # noqa: E402
from mathutils import Matrix, Quaternion, Vector  # noqa: E402

import blkit as K  # noqa: E402
import cabra_model as M  # noqa: E402
import proj  # noqa: E402

REPO = os.path.abspath(os.path.join(HERE, "..", ".."))
FPS = 60


def parse():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=os.path.join(HERE, "out"))
    ap.add_argument("--glb", default=os.path.join(REPO, "public", "models", "cabra.glb"))
    ap.add_argument("--atlas", type=int, default=1024)
    ap.add_argument("--walk-amp", type=float, default=0.37, help="amplitude da coxa na marcha (rad)")
    ap.add_argument("--walk-speed", type=float, default=2.0, help="velocidade da sim em u/s (baseFootTilesPerSecond × movementScale): o ciclo de marcha é calibrado para ela")
    return ap.parse_args(K.script_args())


# ------------------------------------------------------------------ armadura
def make_armature():
    ad = bpy.data.armatures.new("cabra_rig")
    ob = bpy.data.objects.new("cabra_rig", ad)
    bpy.context.scene.collection.objects.link(ob)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode="EDIT")
    heads = {}
    for b in M.BONES:
        if b == "root":
            heads[b] = (0, 0, 0)
        elif b == "weapon":
            heads[b] = tuple(np.array(M.RIG["handW"]) + np.array([0, 0, 0.015]))
        else:
            heads[b] = M.RIG[b]
    kids = {}
    for b, p in M.PARENT.items():
        if p:
            kids.setdefault(p, []).append(b)
    for b in M.BONES:
        eb = ad.edit_bones.new(b)
        eb.head = K.g2b(heads[b])
        ks = kids.get(b, [])
        if b == "weapon":
            d, _, _ = M.blade_frame(M.PRM["blade_dir"])
            eb.tail = K.g2b(np.array(heads[b]) + d * 0.2)
        elif b == "root":
            eb.tail = K.g2b((0, 0.15, 0))
        elif ks:
            main = {"hips": "spine", "spine": "chest", "chest": "neck", "neck": "head", "shW": "elbW", "elbW": "handW", "shO": "elbO", "elbO": "handO",
                    "thW": "kneeW", "kneeW": "footW", "thO": "kneeO", "kneeO": "footO", "handW": "weapon"}.get(b, ks[0])
            eb.tail = K.g2b(heads[main])
        elif b.startswith("foot"):
            eb.tail = K.g2b(np.array(heads[b]) + np.array([0, 0, 0.18]))
        elif b == "head":
            eb.tail = K.g2b(np.array(heads[b]) + np.array([0, 0.3, 0]))
        else:
            eb.tail = K.g2b(np.array(heads[b]) + np.array([0, -0.1, 0]))
        if (eb.tail - eb.head).length < 0.02:
            eb.tail = eb.head + Vector((0, 0, 0.05))
    for b in M.BONES:
        p = M.PARENT[b]
        if p:
            ad.edit_bones[b].parent = ad.edit_bones[p]
            ad.edit_bones[b].use_connect = False
    bpy.ops.object.mode_set(mode="OBJECT")
    for pb in ob.pose.bones:
        pb.rotation_mode = "QUATERNION"
    return ob


def rest_rot(arm, name):
    return arm.data.bones[name].matrix_local.to_3x3()


def quat_xyz(x, y, z):
    qx = Quaternion((1, 0, 0), x); qy = Quaternion((0, 1, 0), y); qz = Quaternion((0, 0, 1), z)
    return qx @ qy @ qz        # R = Rx·Ry·Rz (convenção do Three.js 'XYZ')


# ------------------------------------------------------------------ poses (graus de liberdade por osso, em eixos do jogo)
def ease(x):
    x = min(1.0, max(0.0, x))
    return x * x * (3 - 2 * x)


def kf(t, keys):
    """Interpolação suave por chaves (t, v)."""
    if t <= keys[0][0]:
        return keys[0][1]
    for (t0, v0), (t1, v1) in zip(keys, keys[1:]):
        if t <= t1:
            return v0 + (v1 - v0) * ease((t - t0) / (t1 - t0))
    return keys[-1][1]


def pose_idle(t):
    s = math.sin(t / 2.0 * 2 * math.pi)
    c = math.cos(t / 2.0 * 2 * math.pi)
    d = {}
    d["spine"] = (0.012 * s, 0, 0); d["chest"] = (0.016 * s, 0.01 * c, 0); d["head"] = (-0.014 * s, 0.02 * c, 0)
    d["shW"] = (0.02 * s, 0, 0.05 + 0.012 * s); d["shO"] = (0.02 * s, 0, -0.05 - 0.012 * s)
    d["elbW"] = (-0.10, 0, 0); d["elbO"] = (-0.12, 0, 0)
    d["thW"] = (-0.03, 0, 0.02); d["thO"] = (0.02, 0, -0.02)
    d["kneeW"] = (0.05, 0, 0); d["kneeO"] = (0.06, 0, 0)
    d["hips"] = (0, 0.012 * c, 0.008 * s)
    return d, (0, 0, 0)


WALK_AMP = 0.37


def pose_walk(t, T=0.64, amp=None):
    amp = WALK_AMP if amp is None else amp
    ph = 2 * math.pi * t / T
    s, c = math.sin(ph), math.cos(ph)
    d = {}
    d["thW"] = (-amp * s, 0, 0.03); d["thO"] = (amp * s, 0, -0.03)
    sw = lambda v: max(0.0, v)
    d["kneeW"] = (0.10 + 0.85 * sw(c) ** 1.3, 0, 0); d["kneeO"] = (0.10 + 0.85 * sw(-c) ** 1.3, 0, 0)
    d["footW"] = (0.5 * (amp * s) - 0.35 * sw(c) ** 1.3, 0, 0); d["footO"] = (-0.5 * (amp * s) - 0.35 * sw(-c) ** 1.3, 0, 0)
    d["hips"] = (0.03 * math.cos(2 * ph), 0.20 * s, 0.05 * s)
    d["spine"] = (0.06, -0.16 * s, -0.03 * s); d["chest"] = (0.0, -0.12 * s, 0.0); d["head"] = (-0.05, 0.14 * s, 0)
    d["shO"] = (-0.62 * s, 0, -0.07); d["shW"] = (0.26 * s, 0, 0.16)
    d["elbO"] = (-0.30 - 0.25 * (0.5 - 0.5 * s), 0, 0); d["elbW"] = (-0.12 - 0.08 * (0.5 + 0.5 * s), 0, 0)
    return d, (0, 0, 0)


def pose_attack(t):
    """HP-C (H04/H05): antecipação e extensão ajustadas por busca (cotovelo/punho; torção do tronco mantida) para a lâmina não se esconder atrás da cabeça nem encostar nela: fração oculta 39 % → 0 % e folga da ponta ≥ 10 px a 73 px nos 4 pontos de vista (iso/pianco34 × S/SE). t em s dentro de 0,30 s: 0 guarda · 0,06 antecipação (arma atrás/acima, tronco enrola) · 0,15 maior extensão · 0,22 passagem · 0,30 retorno à guarda."""
    K_ = lambda *keys: kf(t, list(keys))
    d = {}
    d["spine"] = (K_((0, 0.0), (0.06, -0.20), (0.15, 0.30), (0.22, 0.20), (0.30, 0.04)), K_((0, 0.0), (0.06, 0.62), (0.15, -0.70), (0.22, -0.50), (0.30, -0.06)), 0)
    d["chest"] = (K_((0, 0.0), (0.06, -0.10), (0.15, 0.14), (0.22, 0.08), (0.30, 0.0)), K_((0, 0.0), (0.06, 0.30), (0.15, -0.36), (0.22, -0.25), (0.30, -0.02)), 0)
    d["head"] = (K_((0, 0.0), (0.06, 0.08), (0.15, -0.12), (0.22, -0.05), (0.30, 0.0)), K_((0, 0.0), (0.06, -0.40), (0.15, 0.48), (0.22, 0.30), (0.30, 0.0)), 0)
    d["shW"] = (K_((0, 0.0), (0.06, 0.10), (0.15, -1.30), (0.22, -1.05), (0.30, -0.10)), 0, K_((0, 0.05), (0.06, 0.80), (0.15, 0.25), (0.22, 0.20), (0.30, 0.05)))
    d["elbW"] = (K_((0, -0.10), (0.06, -0.40), (0.15, -0.60), (0.22, -0.30), (0.30, -0.10)), 0, 0)
    d["handW"] = (K_((0, 0.0), (0.06, 0.60), (0.15, 0.20), (0.22, 0.30), (0.30, 0.0)), 0, 0)
    d["shO"] = (K_((0, 0.0), (0.06, 0.30), (0.15, -0.40), (0.22, -0.30), (0.30, 0.0)), 0, K_((0, -0.05), (0.06, -0.60), (0.15, -0.90), (0.22, -0.80), (0.30, -0.05)))
    d["elbO"] = (K_((0, -0.12), (0.06, -0.50), (0.15, -0.65), (0.22, -0.55), (0.30, -0.12)), 0, 0)
    d["hips"] = (K_((0, 0), (0.06, 0.06), (0.15, 0.12), (0.22, 0.08), (0.30, 0.0)), K_((0, 0), (0.06, 0.20), (0.15, -0.34), (0.22, -0.24), (0.30, 0)), 0)
    d["thW"] = (K_((0, -0.03), (0.06, 0.05), (0.15, -0.55), (0.22, -0.40), (0.30, -0.06)), 0, 0.03)
    d["thO"] = (K_((0, 0.02), (0.06, -0.12), (0.15, 0.42), (0.22, 0.30), (0.30, 0.04)), 0, -0.03)
    d["kneeW"] = (K_((0, 0.05), (0.06, 0.34), (0.15, 0.55), (0.22, 0.42), (0.30, 0.08)), 0, 0)
    d["kneeO"] = (K_((0, 0.06), (0.06, 0.30), (0.15, 0.66), (0.22, 0.50), (0.30, 0.10)), 0, 0)
    d["footW"] = (K_((0, 0), (0.06, -0.15), (0.15, 0.1), (0.22, 0.05), (0.30, 0)), 0, 0)
    d["footO"] = (K_((0, 0), (0.06, -0.05), (0.15, -0.35), (0.22, -0.2), (0.30, 0)), 0, 0)
    return d, (0, 0, 0)


def pose_die(t, T=0.7):
    """Joelhos cedem, o tronco tomba de costas, braços abertos; no fim o corpo está deitado (eixo quadril→ombros ≤ 20° do chão), arma na mão."""
    u = t / T
    K_ = lambda *keys: kf(u, list(keys))
    d = {}
    d["thW"] = (K_((0, -0.03), (0.30, -0.50), (0.65, -0.32), (1.0, -0.12)), 0, K_((0, 0.02), (0.30, 0.1), (1.0, 0.16)))
    d["thO"] = (K_((0, 0.02), (0.30, -0.30), (0.65, -0.20), (1.0, -0.06)), 0, K_((0, -0.02), (0.30, -0.1), (1.0, -0.14)))
    d["kneeW"] = (K_((0, 0.05), (0.30, 0.95), (0.65, 0.60), (1.0, 0.28)), 0, 0)
    d["kneeO"] = (K_((0, 0.06), (0.30, 0.75), (0.65, 0.50), (1.0, 0.18)), 0, 0)
    d["footW"] = (K_((0, 0), (0.30, 0.2), (1.0, -0.15)), 0, 0)
    d["footO"] = (K_((0, 0), (0.30, 0.2), (1.0, -0.25)), 0, 0)
    d["hips"] = (K_((0, 0), (0.30, -0.10), (1.0, -0.05)), K_((0, 0), (0.5, 0.10), (1.0, 0.16)), 0)
    d["spine"] = (K_((0, 0), (0.30, -0.15), (0.65, -0.10), (1.0, -0.04)), K_((0, 0), (0.5, 0.15), (1.0, 0.22)), 0)
    d["chest"] = (K_((0, 0), (0.30, -0.12), (1.0, -0.06)), 0, 0)
    d["head"] = (K_((0, 0), (0.30, -0.10), (0.65, -0.28), (1.0, -0.22)), K_((0, 0), (1.0, -0.30)), 0)
    d["shW"] = (K_((0, 0), (0.30, -0.4), (0.65, 0.1), (1.0, 0.25)), 0, K_((0, 0.05), (0.30, 0.8), (0.65, 1.30), (1.0, 1.42)))
    d["elbW"] = (K_((0, -0.10), (0.30, -0.5), (1.0, -0.22)), 0, 0)
    d["handW"] = (K_((0, 0), (0.30, -0.4), (0.65, -0.9), (1.0, -1.2)), 0, K_((0, 0), (0.30, -0.3), (0.65, -0.5), (1.0, -0.6)))        # HP-C (H05): o punho gira e o facão assenta no chão (altura da lâmina ≤ 0,25 u), ainda na mão do ator
    d["shO"] = (K_((0, 0), (0.30, -0.3), (0.65, 0.1), (1.0, 0.25)), 0, K_((0, -0.05), (0.30, -0.7), (0.65, -1.2), (1.0, -1.38)))
    d["elbO"] = (K_((0, -0.12), (0.30, -0.3), (1.0, -0.2)), 0, 0)
    rootrot = (K_((0, 0), (0.25, -0.10), (0.55, -0.85), (1.0, -1.50)), 0, 0)
    return d, rootrot


def pose_hit(t):
    """Reação de acerto (sobreposição aditiva no jogo): tronco 6°/120 ms, sem stun nem knockback."""
    k = math.sin(min(1.0, t / 0.12) * math.pi)
    return {"spine": (-0.105 * k, 0, 0), "head": (-0.05 * k, 0, 0)}, (0, 0, 0)


CLIPS = {
    "parado": dict(fn=pose_idle, dur=2.0, step=2, loop=True),
    "andar": dict(fn=pose_walk, dur=0.64, step=2, loop=True),
    "atacar": dict(fn=pose_attack, dur=0.30, step=1, loop=False),
    "morrer": dict(fn=pose_die, dur=0.70, step=1, loop=False),
    "levar-golpe": dict(fn=pose_hit, dur=0.12, step=1, loop=False),
}


def apply_pose(arm, d, rootrot, rootloc=(0, 0, 0)):
    """Converte rotações do jogo (eixos glTF, Euler XYZ do Three) para a base local de cada osso do Blender."""
    for name in M.BONES:
        pb = arm.pose.bones[name]
        Rr = rest_rot(arm, name)
        if name == "root":
            q = quat_xyz(*rootrot)
            loc = Vector(rootloc)
        else:
            e = d.get(name, (0, 0, 0))
            q = quat_xyz(*e)
            loc = Vector((0, 0, 0))
        Qb = (K.C_G2B @ q.to_matrix() @ K.C_G2B.inverted())
        B = Rr.inverted() @ Qb @ Rr
        pb.rotation_quaternion = B.to_quaternion()
        if name == "root":
            pb.location = Rr.inverted() @ (K.C_G2B @ Vector(loc))
        else:
            pb.location = (0, 0, 0)


def mesh_min_z(obj):
    dg = bpy.context.evaluated_depsgraph_get()
    ev = obj.evaluated_get(dg)
    me = ev.to_mesh()
    z = min(v.co.z for v in me.vertices)
    ev.to_mesh_clear()
    return z


def key_clip(arm, mesh_obj, name, spec, report):
    fn, dur, step = spec["fn"], spec["dur"], spec["step"]
    act = bpy.data.actions.new(name)
    act.use_fake_user = True
    arm.animation_data_create()
    arm.animation_data.action = act
    nframes = int(round(dur * FPS))
    frames = list(range(0, nframes + 1, step))
    if frames[-1] != nframes:
        frames.append(nframes)
    if spec["loop"]:
        frames = [f for f in frames if f < nframes] + [nframes]
    samples = []
    for f in frames:
        t = f / FPS
        if spec["loop"] and f == nframes:
            t = 0.0       # fecha o laço exatamente na pose inicial
        d, rr = fn(t)
        apply_pose(arm, d, rr)
        bpy.context.view_layer.update()
        z = mesh_min_z(mesh_obj)
        ground = -z + (0.0 if name != "morrer" else 0.0)
        apply_pose(arm, d, rr, (0, ground, 0))
        bpy.context.view_layer.update()
        for b in M.BONES:
            pb = arm.pose.bones[b]
            pb.keyframe_insert("rotation_quaternion", frame=f)
            if b == "root":
                pb.keyframe_insert("location", frame=f)
        samples.append((f, d, rr, ground))
    report[name] = dict(frames=len(frames), duracao_s=dur)
    return samples


def foot_world(arm, bone):
    return arm.matrix_world @ arm.pose.bones[bone].head


def measure_walk(arm, mesh_obj, speed):
    """Escorregamento do pé de apoio: posição do pé no mundo com o root avançando `speed` u/s. Apoio = pé a ≤ 0,03 u do ponto mais baixo do ciclo."""
    T = CLIPS["andar"]["dur"]
    res = {}
    for foot in ("footW", "footO"):
        pts = []
        for i in range(0, 65):
            t = T * i / 64
            d, rr = pose_walk(t)
            apply_pose(arm, d, rr)
            bpy.context.view_layer.update()
            z = mesh_min_z(mesh_obj)
            apply_pose(arm, d, rr, (0, -z, 0))
            bpy.context.view_layer.update()
            p = foot_world(arm, foot)
            pts.append((t, p.z, -p.y + speed * t))          # (t, altura, z do pé no mundo; frente do jogo = -y do Blender)
        lo = min(q[1] for q in pts)
        sup = [q for q in pts if q[1] <= lo + 0.03]
        # apoio que atravessa o fim do ciclo: as amostras do início pertencem ao ciclo seguinte (+ speed·T)
        if any(q[0] == 0 for q in sup) and any(abs(q[0] - T) < 1e-9 for q in sup):
            sup = [(q[0], q[1], q[2] + (speed * T if q[0] < T / 2 else 0.0)) for q in sup if not (q[0] == 0)]
        zs = [q[2] for q in sup]
        res[foot] = dict(amostras_apoio=len(sup), slip_u=round(max(zs) - min(zs), 3))
    return res


def bone_game_pos(arm, name):
    p = arm.matrix_world @ arm.pose.bones[name].head
    return np.array([p.x, p.z, -p.y])            # Blender → jogo (x, y-up, z-frente)


def measure_extra(arm, mesh_obj, parts):
    """Medidas do contrato (§5): eixo quadril→ombros na queda e separação projetada dos pés na marcha (pianco34, alfa a 73 px)."""
    out = {}
    d, rr = pose_die(0.70)
    apply_pose(arm, d, rr)
    bpy.context.view_layer.update()
    apply_pose(arm, d, rr, (0, -mesh_min_z(mesh_obj), 0))
    bpy.context.view_layer.update()
    hips, sh = bone_game_pos(arm, "hips"), (bone_game_pos(arm, "shW") + bone_game_pos(arm, "shO")) / 2
    v = sh - hips
    out["morrer_700ms_eixo_quadril_ombros_graus_do_chao"] = round(math.degrees(math.asin(abs(v[1]) / np.linalg.norm(v))), 1)
    out["morrer_700ms_min_z_malha_u"] = round(float(mesh_min_z(mesh_obj)), 4)
    pre = proj.load_camera(REPO)
    allp = np.concatenate([proj.project(p.verts, pre, 0.0) for p in parts])
    k = 73.0 / float(np.ptp(allp[:, 1]))
    sep = {}
    for label, t in (("fase0", 0.0), ("fase0.5", CLIPS["andar"]["dur"] / 2)):
        d, rr = pose_walk(t)
        apply_pose(arm, d, rr)
        bpy.context.view_layer.update()
        apply_pose(arm, d, rr, (0, -mesh_min_z(mesh_obj), 0))
        bpy.context.view_layer.update()
        a, b = bone_game_pos(arm, "footW"), bone_game_pos(arm, "footO")
        pa, pb = proj.project(np.array([a, b]), pre, 0.0) * k
        sep[label] = dict(dx_px=round(float(abs(pa[0] - pb[0])), 1), dy_px=round(float(abs(pa[1] - pb[1])), 1))
    out["andar_separacao_pes_px_a_73"] = sep
    for pb_ in arm.pose.bones:
        pb_.rotation_quaternion = (1, 0, 0, 0); pb_.location = (0, 0, 0)
    return out


def main():
    global WALK_AMP
    a = parse()
    WALK_AMP = a.walk_amp
    t0 = time.time()
    os.makedirs(a.out, exist_ok=True)
    os.makedirs(os.path.dirname(a.glb), exist_ok=True)
    K.reset_scene()
    bpy.context.scene.render.fps = FPS
    parts = M.build_parts()
    normals = K.weld_normals(parts)
    aos = K.vertex_ao(parts, normals)
    regions, density = K.auto_layout(parts, size=a.atlas, pad=8 if a.atlas >= 1024 else 4)
    atlas = K.Atlas(a.atlas, regions, pad=8 if a.atlas >= 1024 else 4)
    img, cover = atlas.bake(parts, normals, aos, M.make_painters())
    png = os.path.join(a.out, "cabra_atlas.png")
    K.write_png(png, img)
    print(f"atlas {a.atlas}² densidade {density:.0f} px/u, cobertura {cover.mean():.2f} ({time.time() - t0:.0f}s)")
    obj, verts, tris, offs = K.build_blender_mesh("cabra", parts, atlas, png)
    # pesos
    arm = make_armature()
    for b in M.BONES:
        obj.vertex_groups.new(name=b)
    for p, o in zip(parts, offs):
        for i, (idx, ws) in enumerate(p.weights):
            for bi, w in zip(idx, ws):
                if w > 0:
                    obj.vertex_groups[M.BONES[bi]].add([int(o + i)], float(w), "REPLACE")
    obj.parent = arm
    mod = obj.modifiers.new("Armature", "ARMATURE")
    mod.object = arm
    # ações
    report = {}
    for name, spec in CLIPS.items():
        key_clip(arm, obj, name, spec, report)
    for pb in arm.pose.bones:
        pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
    arm.animation_data.action = bpy.data.actions["parado"]
    walk = measure_walk(arm, obj, a.walk_speed)
    bpy.context.view_layer.update()
    extra = measure_extra(arm, obj, parts)
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(a.out, "cabra.blend"), compress=True)
    # exporta
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True); arm.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=a.glb, export_format="GLB", use_selection=True, export_animations=True, export_animation_mode="ACTIONS",
        export_force_sampling=True, export_skins=True, export_yup=True,
    )
    rep = dict(tris=int(len(tris)), verts=int(len(verts)), atlas=a.atlas, densidade_px_u=round(density, 1), materiais=1, ossos=len(M.BONES),
               clips=report, walk_slip=walk, extra=extra, glb=os.path.relpath(a.glb, REPO).replace("\\", "/"), tempo_s=round(time.time() - t0, 1))
    json.dump(rep, open(os.path.join(a.out, "cabra_report.json"), "w", encoding="utf-8"), indent=1, ensure_ascii=False)
    print(json.dumps(rep, indent=1, ensure_ascii=False))


if __name__ == "__main__":
    main()
