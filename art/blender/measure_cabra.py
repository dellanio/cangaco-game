"""Mede a silhueta da Cabra no preset pianco34 (S e SE), alfa total normalizado a 73 px, como no contrato (C01)."""
import json, math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib"))
import cabra_model as M
import proj

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))

def metrics(parts, yaw, preset, names=None):
    sel = [p for p in parts if names is None or p.name in names]
    mask, k, lo = proj.silhouette([p.verts for p in sel], [p.tris for p in sel], preset, yaw)
    return mask, k, lo

def report(parts, out=None):
    preset = proj.load_camera(ROOT)
    res = {}
    for label, yaw in (("S", 0.0), ("SE", math.pi / 4)):
        mask, k, lo = metrics(parts, yaw, preset)
        x0, x1, y0, y1 = proj.extent(mask)
        H = y1 - y0 + 1; W = x1 - x0 + 1
        def box(names):
            sel = [p for p in parts if p.name in names]
            m, _, _ = proj.silhouette([p.verts for p in sel], [p.tris for p in sel], preset, yaw)
            return m
        # reprojeta com a MESMA escala/origem: reusa cálculo manual
        def ext(names):
            sel = [p for p in parts if p.name in names]
            pts = np.concatenate([proj.project(p.verts, preset, yaw) for p in sel])
            allp = np.concatenate([proj.project(p.verts, preset, yaw) for p in parts])
            kk = 73.0 / (allp[:, 1].max() - allp[:, 1].min())
            return (pts[:, 0].min() * kk, pts[:, 0].max() * kk, pts[:, 1].min() * kk, pts[:, 1].max() * kk)
        hat = ext(["brim"]); head = ext(["head"]); hh = ext(["head", "crown", "brim"]); sh = ext(["torso", "armW", "armO"])
        res[label] = dict(total_wh_px=(int(W), int(H)), hat_width=round(hat[1] - hat[0], 1), head_h=round(head[3] - head[2], 1), head_hat_h=round(hh[3] - hh[2], 1),
                          shoulders=round(sh[1] - sh[0], 1))
    # inclinação do facão (mão → ponta) na tela
    for label, yaw in (("S", 0.0), ("SE", math.pi / 4)):
        bl = [p for p in parts if p.name == "blade"][0]
        hand = np.array(M.RIG["handW"]) + np.array([0, 0, 0.015])
        tip = bl.verts[np.argmax(bl.verts @ np.array(M.PRM["blade_dir"]) )]
        a = proj.project(np.array([hand, tip]), preset, yaw)
        allp = np.concatenate([proj.project(p.verts, preset, yaw) for p in parts])
        kk = 73.0 / (allp[:, 1].max() - allp[:, 1].min())
        v = (a[1] - a[0]) * kk
        res[label]["blade_vec_px"] = (round(float(v[0]), 1), round(float(v[1]), 1)); res[label]["blade_deg"] = round(math.degrees(math.atan2(v[1], v[0])), 1)
    return res

def solve_blade(parts, target_s=(21.4, 11.7), target_se=(29.6, 23.7), lam=None):
    """Direção mão→ponta (jogo) cujas projeções pianco34 (alfa a 73 px) batem com os vetores-alvo S e SE do contrato (mínimos quadrados)."""
    preset = proj.load_camera(ROOT)
    allp = np.concatenate([proj.project(p.verts, preset, 0.0) for p in parts])
    k = 73.0 / (allp[:, 1].max() - allp[:, 1].min())
    r, u, _ = proj.basis(preset)
    rows, rhs = [], []
    for yaw, tgt in ((0.0, target_s), (math.pi / 4, target_se)):
        Rm = np.array([[math.cos(yaw), 0, math.sin(yaw)], [0, 1, 0], [-math.sin(yaw), 0, math.cos(yaw)]])
        rows.append(r @ Rm); rhs.append(tgt[0] / k)
        rows.append(u @ Rm); rhs.append(tgt[1] / k)
    d, *_ = np.linalg.lstsq(np.array(rows), np.array(rhs), rcond=None)
    return d, k


if __name__ == "__main__":
    parts = M.build_parts()
    tris = sum(len(p.tris) for p in parts)
    print("tris", tris, {p.name: len(p.tris) for p in parts})
    print(json.dumps(report(parts), indent=1))
    d, k = solve_blade(parts)
    print("k px/u", round(k, 2), "blade d (mão→ponta)", np.round(d, 3), "len", round(float(np.linalg.norm(d)), 3))
