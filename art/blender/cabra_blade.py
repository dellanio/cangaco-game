"""V2-REF C2 (H04b) — compensação de apresentação do facão por vista/pose (osso `weapon`), resolvida por busca numérica.

Uso (módulo bpy 5.2.2 ou blender -b --python):
  python art/blender/cabra_blade.py -- --out art/blender/out/blade --profiles pianco34,iso --dirs S,SO
Grava `blade_comp.json`: {perfil: {direção: {estado: {amostra: [rx, ry, rz]}}}} — rotação EXTRA do osso `weapon` (Euler XYZ do jogo, rad),
que cabra_sheet.py soma à pose. Só atua nas direções frontais (S e vizinha), SE e as demais ficam intactas (compensação = 0).
O objetivo é a apresentação (comprimento útil projetado e ângulo do facão na escala do idle a 73 px); nada de PNG esticado nem de ator maior.

Métrica (proxy geométrico, conferida depois nos quadros renderizados por scripts/v2c1-measure.py):
  escala k = 73 px / altura projetada do ator inteiro no idle (por vista), mão = centróide do cabo, ponta = vértice da lâmina mais distante da mão.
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
import cabra as C  # noqa: E402
import cabra_model as M  # noqa: E402
import cabra_sheet as S  # noqa: E402
import proj  # noqa: E402

# Alvos AD H04b (comprimento útil em px a 73 px de altura de idle, ângulo acima da horizontal)
TARGETS = {
    "parado": dict(L=(26.0, 34.0), ang=(27.0, 38.0), tL=30.0, tA=32.0),
    "andar": dict(L=(26.0, 34.0), ang=(None, None), tL=30.0, tA=None),
    "atacar": dict(L=(26.0, 40.0), ang=(None, None), tL=30.0, tA=None),
}
ATTACK_MIN = {1: 26.0}      # amostra 1 = antecipação 60 ms: ≥ 24 px (alvo interno 26 para margem)
FRONT_WEIGHT = {"S": 1.0, "SO": 1.0}
LCAL = 0.87     # proxy geométrico → comprimento útil medido na máscara RGB (S 18,8/21,6 e SE 35,4/41,0 no C1)


def build():
    K.reset_scene()
    parts = M.build_parts()
    verts = np.concatenate([p.verts for p in parts])
    offs = np.cumsum([0] + [p.n for p in parts])
    tris = np.concatenate([p.tris + o for p, o in zip(parts, offs)])
    me = bpy.data.meshes.new("cabra")
    me.from_pydata([tuple(K.g2b(v)) for v in verts], [], [tuple(int(i) for i in t) for t in tris])
    me.update()
    obj = bpy.data.objects.new("cabra", me)
    bpy.context.scene.collection.objects.link(obj)
    arm = C.make_armature()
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
    return parts, obj, arm, verts, offs


class Probe:
    def __init__(self):
        self.parts, self.obj, self.arm, self.base, self.offs = build()
        self.names = [p.name for p in self.parts]
        self.idx = {nm: (self.offs[i], self.offs[i + 1]) for i, nm in enumerate(self.names)}
        self.scale = {}

    def world_game(self):
        dg = bpy.context.evaluated_depsgraph_get()
        ev = self.obj.evaluated_get(dg)
        me = ev.to_mesh()
        n = len(me.vertices)
        co = np.empty(n * 3, np.float32)
        me.vertices.foreach_get("co", co)
        ev.to_mesh_clear()
        co = co.reshape(-1, 3).astype(float)
        mw = np.array(ev.matrix_world)
        w = co @ mw[:3, :3].T + mw[:3, 3]
        return np.stack([w[:, 0], w[:, 2], -w[:, 1]], 1)       # blender → jogo

    def set_view(self, prof, k, pres):
        self.preset = S.profile_camera(prof)
        yaws, _, _ = S.dir_yaws(self.preset)
        self.r, self.u, _ = proj.basis(self.preset)
        self.k = k
        S.set_rest_verts(self.obj, S.present(self.base, self.offs, self.names, k, pres))
        self.arm.rotation_euler = (0, 0, yaws[S.DIRS[k]])

    def pose(self, fn, t, comp=(0, 0, 0)):
        d, rr = fn(t)
        d = dict(d)
        if any(comp):
            d["weapon"] = comp
        C.apply_pose(self.arm, d, rr)
        bpy.context.view_layer.update()
        P = self.world_game()
        zmin = P[:, 1].min()
        P[:, 1] -= zmin
        return P

    def screen(self, P):
        return np.stack([P @ self.r, P @ self.u], 1)

    def calib(self, prof, k, pres):
        """escala px/u derivada UMA vez do idle por vista (altura do alfa total = 73 px)."""
        self.set_view(prof, k, pres)
        P = self.pose(C.pose_idle, 0.0)
        s = self.screen(P)
        return 73.0 / (s[:, 1].max() - s[:, 1].min())

    def blade_metrics(self, P, kscale):
        s = self.screen(P) * kscale
        h0, h1 = self.idx["handle"]
        b0, b1 = self.idx["blade"]
        hand = s[h0:h1].mean(0)
        B = s[b0:b1]
        j = int(np.argmax(np.linalg.norm(B - hand, axis=1)))
        v = B[j] - hand
        L = float(np.linalg.norm(v)) * LCAL
        ang = math.degrees(math.atan2(v[1], v[0]))
        # separação da ponta à massa do corpo (vértices projetados de outras partes, proxy)
        body = np.concatenate([s[a:b] for nm, (a, b) in self.idx.items() if nm not in ("handle", "blade")])
        sep = float(np.min(np.linalg.norm(body - B[j], axis=1)))
        return L, ang, sep


def nelder(f, x0, step=0.25, iters=70):
    n = len(x0)
    sim = [np.array(x0, float)] + [np.array(x0, float) + step * np.eye(n)[i] for i in range(n)]
    fv = [f(x) for x in sim]
    for _ in range(iters):
        o = np.argsort(fv)
        sim = [sim[i] for i in o]; fv = [fv[i] for i in o]
        c = np.mean(sim[:-1], axis=0)
        xr = c + (c - sim[-1]); fr = f(xr)
        if fr < fv[0]:
            xe = c + 2 * (c - sim[-1]); fe = f(xe)
            if fe < fr:
                sim[-1], fv[-1] = xe, fe
            else:
                sim[-1], fv[-1] = xr, fr
        elif fr < fv[-2]:
            sim[-1], fv[-1] = xr, fr
        else:
            xc = c + 0.5 * (sim[-1] - c); fc = f(xc)
            if fc < fv[-1]:
                sim[-1], fv[-1] = xc, fc
            else:
                for i in range(1, n + 1):
                    sim[i] = sim[0] + 0.5 * (sim[i] - sim[0]); fv[i] = f(sim[i])
        if max(np.linalg.norm(sim[i] - sim[0]) for i in range(1, n + 1)) < 0.004:
            break
    o = int(np.argmin(fv))
    return sim[o], fv[o]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=os.path.join(HERE, "out", "blade"))
    ap.add_argument("--profiles", default="pianco34,iso")
    ap.add_argument("--dirs", default="S")
    ap.add_argument("--targets", default="", help="JSON com overrides de TARGETS")
    ap.add_argument("--report", action="store_true", help="apenas mede (sem compensação)")
    ap.add_argument("--comp", default="", help="JSON de compensações a medir (--report)")
    a = ap.parse_args(K.script_args())
    if a.targets:
        for k_, v_ in json.loads(a.targets).items():
            TARGETS[k_].update(v_)
    os.makedirs(a.out, exist_ok=True)
    pr = Probe()
    C.WALK_AMP = 0.37
    pres = dict(S.PRES)
    clip = {"parado": C.pose_idle, "andar": C.pose_walk, "atacar": C.pose_attack}
    comp_in = json.load(open(a.comp)) if a.comp else {}
    out_comp, rep = {}, {}
    for prof in [p for p in a.profiles.split(",") if p]:
        out_comp[prof] = {}; rep[prof] = {}
        for dn in [d for d in a.dirs.split(",") if d]:
            k = S.DIRS.index(dn)
            kscale = pr.calib(prof, k, pres)
            pr.set_view(prof, k, pres)
            out_comp[prof][dn] = {}; rep[prof][dn] = {"k_px_per_u": round(kscale, 3)}
            front = FRONT_WEIGHT.get(dn, 0) > 0
            x_guard = np.zeros(3)
            for st in ("parado", "andar", "atacar", "morrer"):
                out_comp[prof][dn][st] = {}; rep[prof][dn][st] = {}
                times = S.SAMPLES[st]["times"]
                for i, t in enumerate(times):
                    fn = clip.get(st)
                    if st == "morrer":
                        # continuidade com o idle no 1º quadro e retorno à pose natural no assentamento
                        x = x_guard * max(0.0, 1.0 - i / 2.0) if front else np.zeros(3)
                        P = pr.pose(C.pose_die, t, tuple(x))
                        L, ang, sep = pr.blade_metrics(P, kscale)
                        out_comp[prof][dn][st][str(i)] = [round(float(v), 4) for v in x]
                        rep[prof][dn][st][str(i)] = dict(final=dict(L=round(L, 1), ang=round(ang, 1), sep=round(sep, 1)), comp=out_comp[prof][dn][st][str(i)])
                        continue
                    tg = TARGETS[st]
                    P0 = pr.pose(fn, t)
                    base = pr.blade_metrics(P0, kscale)
                    neutral = st in ("parado", "andar") or (st == "atacar" and i in (0, 5))
                    anticip = st == "atacar" and i == 1
                    free = st == "atacar" and i in (2, 3, 4)
                    Lmin, Lmax = tg["L"]
                    if anticip:
                        Lmin = ATTACK_MIN[1]
                    amin, amax = tg["ang"]
                    xg = x_guard.copy()

                    def cost(x):
                        P = pr.pose(fn, t, tuple(x))
                        L, ang, sep = pr.blade_metrics(P, kscale)
                        c = 0.05 * float(np.sum(np.square(x)))
                        if neutral or anticip:
                            tl = tg["tL"] if neutral else Lmin + 3
                            c += ((L - tl) / 3.0) ** 2
                        if neutral:
                            c += 0.2 * float(np.sum(np.square(x - xg)))
                        if neutral and prof == "pianco34":      # ângulo neutro 25–40° é do perfil pianco34; na iso só o comprimento é alvo (a pose fica a mais natural possível)
                            if st == "andar":
                                c += ((ang - 28.0) / 12.0) ** 2
                            else:
                                c += ((ang - 32.0) / 6.0) ** 2
                        if free:
                            c += 0.5 * float(np.sum(np.square(x - xg)))
                            c += (max(0.0, 26.0 - L) / 3.0) ** 2
                        if st == "atacar" and i in (1, 2, 3, 4):
                            c += max(0.0, 7.0 - sep) ** 2 * 0.3
                        c += 4.0 * max(0.0, float(np.max(np.abs(x))) - 1.1) ** 2
                        return c
                    if a.report:
                        x = np.array(comp_in.get(prof, {}).get(dn, {}).get(st, {}).get(str(i), [0, 0, 0]), float)
                    elif not front:
                        x = np.zeros(3)
                    else:
                        best = None
                        for x0 in ([0, 0, 0], list(xg), [0.5, 0, 0], [-0.5, 0, 0], [0, 0.5, 0], [0, -0.5, 0], [0, 0, 0.5], [0, 0, -0.5]):
                            xs, fs = nelder(cost, np.array(x0, float))
                            if best is None or fs < best[1]:
                                best = (xs, fs)
                            if fs < 0.1:
                                break
                        x = best[0]
                    if st == "parado" and i == 0:
                        x_guard = np.array(x, float)
                    P = pr.pose(fn, t, tuple(x))
                    L, ang, sep = pr.blade_metrics(P, kscale)
                    out_comp[prof][dn][st][str(i)] = [round(float(v), 4) for v in x]
                    rep[prof][dn][st][str(i)] = dict(base=dict(L=round(base[0], 1), ang=round(base[1], 1), sep=round(base[2], 1)),
                                                    final=dict(L=round(L, 1), ang=round(ang, 1), sep=round(sep, 1)), comp=out_comp[prof][dn][st][str(i)])
                    print(prof, dn, st, i, "base", [round(v, 1) for v in base], "->", [round(v, 1) for v in (L, ang, sep)], np.round(x, 3), flush=True)
    json.dump(out_comp if not a.report else comp_in, open(os.path.join(a.out, "blade_comp.json"), "w"), indent=1)
    json.dump(rep, open(os.path.join(a.out, "blade_report.json"), "w"), indent=1)


if __name__ == "__main__":
    main()
