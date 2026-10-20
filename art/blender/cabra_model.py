"""Cabra de Gibão (axe_fighter) — geometria por lofts, pesos e pintura do atlas. Coordenadas do jogo (Y-up, frente +Z), H nominal 2,25 u.
Contrato: 20-spec/arte/V2/CONTRATO-CABRA-V2.md. Todo número ajustável está em PRM."""
from __future__ import annotations

import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "lib"))
import blkit as K  # noqa: E402
from blkit import Part, hexrgb, smoothstep  # noqa: E402

# ----------------------------------------------------------------- paleta (golden-scene/materials.json)
PAL = {k: hexrgb(v) for k, v in dict(
    cabraSkin="#B88C66", cabraBrown="#9F5A2B", leatherMid="#98613F", leather="#6D3525", leatherLight="#B88C66", leatherShadow="#371A2B",
    wine="#50242B", scarf="#62292C", cabraHat="#6D3525", cabraTrousers="#6D3525", cabraTrousersShadow="#50242B",
    metalLight="#D9CFBE", metalEdge="#E7DDCB", bladeBack="#986F52", wood="#5A3F2B", woodLight="#A4683B", player="#D64B3F",
).items()}

# ----------------------------------------------------------------- rig (juntas do jogo; characters.ts CABRA_RIG)
RIG = dict(
    hips=(0, 0.88, 0), spine=(0, 1.02, 0), chest=(0, 1.22, 0), neck=(0, 1.63, 0.04), head=(0, 1.70, 0.06),
    shW=(0.31, 1.50, 0.02), elbW=(0.38, 1.24, 0.05), handW=(0.35, 1.00, 0.20),
    shO=(-0.31, 1.50, 0.02), elbO=(-0.38, 1.21, 0.04), handO=(-0.34, 0.98, 0.16),
    thW=(0.15, 0.88, 0), kneeW=(0.17, 0.46, 0.02), footW=(0.18, 0.09, 0.04),
    thO=(-0.15, 0.88, 0), kneeO=(-0.17, 0.46, -0.02), footO=(-0.18, 0.09, -0.02),
)
BONES = ["root", "hips", "spine", "chest", "neck", "head", "shW", "elbW", "handW", "shO", "elbO", "handO",
         "thW", "kneeW", "footW", "thO", "kneeO", "footO", "weapon"]
PARENT = dict(root=None, hips="root", spine="hips", chest="spine", neck="chest", head="neck", shW="chest", elbW="shW", handW="elbW",
              shO="chest", elbO="shO", handO="elbO", thW="hips", kneeW="thW", footW="kneeW", thO="hips", kneeO="thO", footO="kneeO", weapon="handW")
BI = {n: i for i, n in enumerate(BONES)}

# ----------------------------------------------------------------- parâmetros de forma (calibráveis contra o contrato)
PRM = dict(
    hat_a=0.391, hat_front=0.17, hat_back=0.18, hat_lift=0.10, hat_y=1.96, hat_droop=0.035, hat_frontup=0.05, hat_thick=0.03, hat_curl=0.025,
    hat_tilt=0.30, crown_r=0.19, crown_top=2.24, head_sx=0.9, head_sy=0.899, head_sz=0.7,
    blade_len=1.05, blade_w=1.10,
    blade_dir=(0.41, 0.8702, 0.2733),   # eixo mÃ£oâ†’ponta (jogo): resolvido contra os vetores-alvo S/SE do contrato (measure_cabra.py)
)


def V(*a):
    return np.array(a, float)


def weights_from(fn, verts):
    """fn(pos)→{bone: w}; normaliza e mantém os 4 maiores."""
    out = []
    for p in verts:
        d = fn(p)
        items = sorted(((BI[k], float(w)) for k, w in d.items() if w > 1e-4), key=lambda t: -t[1])[:4]
        s = sum(w for _, w in items) or 1.0
        idx = [i for i, _ in items] + [0] * (4 - len(items))
        ws = [w / s for _, w in items] + [0.0] * (4 - len(items))
        out.append((idx, ws))
    return out


def blend(y, hi_bone, lo_bone, center, half):
    """Peso entre dois ossos ao longo de Y (hi acima, lo abaixo) com transição suave em torno de `center`."""
    t = float(smoothstep(center - half, center + half, y))  # 0 abaixo → 1 acima
    return {hi_bone: t, lo_bone: 1 - t}


def blade_frame(d):
    d = np.asarray(d, float); d = d / np.linalg.norm(d)
    t0 = V(0, 0, 1)
    t = t0 - np.dot(t0, d) * d
    t /= np.linalg.norm(t)
    w = np.cross(t, d)            # largura da lâmina (no plano de corte)
    if w[0] < 0:                  # fio do lado de fora/baixo (+X), dorso do lado do corpo
        w = -w
    return d, w, t


def build_parts(prm=PRM) -> list[Part]:
    P: list[Part] = []
    R = RIG

    # ---- tronco (gibão de couro)
    torso_prof = [(0.80, 0.262, 0.190), (0.88, 0.246, 0.176), (1.02, 0.224, 0.160), (1.22, 0.262, 0.185), (1.40, 0.292, 0.200),
                  (1.50, 0.300, 0.195), (1.56, 0.262, 0.165), (1.605, 0.180, 0.115), (1.625, 0.030, 0.030)]
    torso = K.loft("torso", "jerkin", K.revolve_profile(torso_prof, 18))
    torso.density = 1.1
    torso.weights = weights_from(lambda p: _torso_w(p[1]), torso.verts)
    P.append(torso)
    # pélvis (tecido) sob o gibão, para fechar o oco da barra
    pelvis = K.loft("pelvis", "pants", K.revolve_profile([(0.64, 0.02, 0.02), (0.70, 0.19, 0.13), (0.80, 0.245, 0.175), (0.92, 0.245, 0.175), (0.98, 0.19, 0.14)], 10))
    pelvis.density = 0.45
    pelvis.weights = weights_from(lambda p: {"hips": 1.0}, pelvis.verts)
    P.append(pelvis)

    # ---- lenço (colar escuro) + nó
    scarf = K.loft("scarf", "scarf", K.revolve_profile([(1.50, 0.318, 0.215), (1.56, 0.280, 0.195), (1.62, 0.205, 0.158), (1.69, 0.128, 0.118)], 16))
    scarf.density = 0.9
    scarf.weights = weights_from(lambda p: {"chest": 1.0}, scarf.verts)
    P.append(scarf)

    # ---- pescoço e cabeça
    neck = K.tube("neck", "skin", [V(0, 1.50, 0.03), V(0, 1.62, 0.045), V(0, 1.72, 0.06)], [(0.088, 0.088), (0.086, 0.086), (0.090, 0.090)], n=10, per_seg=1, cap_start=False, cap_end=False)
    neck.density = 0.5
    neck.weights = weights_from(lambda p: blend(p[1], "head", "neck", 1.68, 0.05), neck.verts)
    P.append(neck)
    head_prof = [(1.665, 0.070, 0.070, 0, 0.045), (1.695, 0.108, 0.098, 0, 0.060), (1.74, 0.150, 0.126, 0, 0.070), (1.80, 0.172, 0.140, 0, 0.070),
                 (1.88, 0.180, 0.146, 0, 0.066), (1.95, 0.168, 0.140, 0, 0.060), (2.01, 0.128, 0.112, 0, 0.056), (2.050, 0.064, 0.064, 0, 0.054), (2.064, 0.0001, 0.0001, 0, 0.054)]
    head_prof = [(1.70 + (y - 1.70) * prm["head_sy"], rx * prm["head_sx"], rz * prm["head_sz"], cx, cz) for (y, rx, rz, cx, cz) in head_prof]
    head = K.loft("head", "skin", K.revolve_profile(head_prof, 16))
    head.density = 1.5
    head.ao_strength = 0.55
    head.weights = weights_from(lambda p: {"head": 1.0}, head.verts)
    P.append(head)
    brow = K.tube("brow", "skin", [V(-0.128, 1.935, 0.150), V(-0.07, 1.955, 0.188), V(0.07, 1.955, 0.188), V(0.128, 1.935, 0.150)],
                  [(0.026, 0.024)] * 4, n=6, per_seg=1, front=(0, 0.3, 1))
    brow.density = 0.7; brow.ao_strength = 0.3
    brow.weights = weights_from(lambda p: {"head": 1.0}, brow.verts)
    P.append(brow)
    for sg in (-1, 1):
        ear = K.loft("ear" + ("W" if sg > 0 else "O"), "skin", K.revolve_profile([(1.805, 0.0001, 0.0001, sg * 0.172, 0.035), (1.835, 0.016, 0.026, sg * 0.172, 0.035), (1.87, 0.020, 0.032, sg * 0.174, 0.034),
                                                                              (1.905, 0.014, 0.026, sg * 0.172, 0.035), (1.925, 0.0001, 0.0001, sg * 0.170, 0.035)], 6))
        ear.density = 0.4; ear.ao_strength = 0.3
        ear.weights = weights_from(lambda p: {"head": 1.0}, ear.verts)
        P.append(ear)
    nose = K.loft("nose", "skin", K.revolve_profile([(1.795, 0.0001, 0.0001, 0, 0.215), (1.83, 0.020, 0.024, 0, 0.222), (1.87, 0.029, 0.036, 0, 0.222), (1.905, 0.018, 0.018, 0, 0.205), (1.92, 0.0001, 0.0001, 0, 0.195)], 6))
    nose.density = 0.5; nose.ao_strength = 0.3
    nose.weights = weights_from(lambda p: {"head": 1.0}, nose.verts)
    P.append(nose)

    # ---- chapéu: copa afunilada + aba em U (frente aberta)
    cr, ct = prm["crown_r"], prm["crown_top"]
    hy = prm["hat_y"]
    crown_prof = [(hy - 0.005, cr * 0.99, cr * 0.95, 0, 0.045), (hy + 0.04, cr, cr * 0.96, 0, 0.045), (hy + 0.11, cr * 0.97, cr * 0.93, 0, 0.045), (hy + 0.17, cr * 0.84, cr * 0.80, 0, 0.045),
                  (ct - 0.045, cr * 0.64, cr * 0.60, 0, 0.045), (ct - 0.012, cr * 0.38, cr * 0.36, 0, 0.045), (ct, 0.0001, 0.0001, 0, 0.045)]
    crown_rings = K.revolve_profile(crown_prof, 16)
    # vinco frontal (copa 'beliscada'): afunda a frente da copa e dá a forma de chapéu de couro, não de cúpula
    thc = -math.pi + 2 * math.pi * np.arange(16) / 16
    for mi, pr in enumerate(crown_prof):
        dent = 0.055 * float(smoothstep(hy + 0.07, ct - 0.02, pr[0])) * np.exp(-(thc / 0.55) ** 2)
        crown_rings[mi, :, 2] -= dent * (np.cos(thc) > 0)
    crown = K.loft("crown", "hat", crown_rings)
    crown.density = 1.1
    crown.weights = weights_from(lambda p: {"head": 1.0}, crown.verts)
    P.append(crown)
    brim = _brim(prm)
    P.append(brim)
    # chapéu empurrado para trás: inclina copa+aba (frente sobe) em torno da nuca, para a face aparecer sob a aba na câmera de cima
    tl = prm["hat_tilt"]
    if abs(tl) > 1e-6:
        pv = np.array([0.0, prm["hat_y"], -0.03])
        c_, s_ = math.cos(-tl), math.sin(-tl)
        Rx = np.array([[1, 0, 0], [0, c_, -s_], [0, s_, c_]])
        for pt in (crown, brim):
            pt.verts = (pt.verts - pv) @ Rx.T + pv

    # ---- braços (um tubo por braço: ombro → cotovelo → pulso) e mãos
    for k, sgn in (("W", 1), ("O", -1)):
        sh, el, hd = V(*R["sh" + k]), V(*R["elb" + k]), V(*R["hand" + k])
        wrist = el + (hd - el) * 0.90
        pts = [sh, el, wrist]
        rad = [(0.108, 0.104), (0.088, 0.086), (0.068, 0.066)]
        arm = K.tube("arm" + k, "arm" + k, pts, rad, n=10, per_seg=[3, 3], front=(0, 0, 1))
        arm.density = 0.9
        arm.weights = weights_from(lambda p, k=k: _arm_w(p, k), arm.verts)
        P.append(arm)
        # punho fechado: no lado da arma o eixo é o do cabo (a mão envolve a empunhadura); no outro, um punho solto
        if k == "W":
            dd, _, _ = blade_frame(prm["blade_dir"])
            fp = [hd - dd * 0.060, hd + dd * 0.070]
            fr = [(0.078, 0.070), (0.084, 0.076)]
        else:
            fp = [hd + V(0, 0.065, -0.005), hd - V(0, 0.065, -0.010)]
            fr = [(0.068, 0.064), (0.070, 0.066)]
        fist = K.tube("glove" + k, "glove", fp, fr, n=8, per_seg=1, front=(0, 0, 1), cap_deg=(90, 45))
        fist.density = 0.55
        fist.weights = weights_from(lambda p, k=k: {"hand" + k: 1.0}, fist.verts)
        P.append(fist)

    # ---- pernas (calça) e botas
    for k, sgn in (("W", 1), ("O", -1)):
        th, kn, ft = V(*R["th" + k]), V(*R["knee" + k]), V(*R["foot" + k])
        ank = V(ft[0], 0.20, ft[2] + 0.01)
        mid1, mid2 = (th + kn) / 2 + V(0.005, 0, 0), kn + (ank - kn) * 0.38
        leg = K.tube("leg" + k, "pants" + k, [th, mid1, kn, mid2, ank], [(0.134, 0.128), (0.122, 0.116), (0.102, 0.098), (0.104, 0.100), (0.078, 0.076)],
                     n=10, per_seg=[2, 2, 2, 1], front=(0, 0, 1))
        leg.density = 0.8
        leg.weights = weights_from(lambda p, k=k: _leg_w(p, k), leg.verts)
        P.append(leg)
        P += _boot(k, ft)

    # ---- facão: cabo + lâmina (osso `weapon`, filho de handW)
    P += _weapon(prm)
    for p in P:
        K.finish_orientation(p)
    return P


def _torso_w(y):
    wh = 1.0 - float(smoothstep(0.86, 1.00, y))
    wc = float(smoothstep(1.12, 1.30, y))
    return {"hips": wh, "chest": wc, "spine": max(0.0, 1.0 - wh - wc)}


def _arm_w(p, k):
    sh, el, hd = V(*RIG["sh" + k]), V(*RIG["elb" + k]), V(*RIG["hand" + k])
    # coordenada ao longo do eixo (projeção em ombro→cotovelo→mão)
    s1 = np.dot(p - sh, el - sh) / np.dot(el - sh, el - sh)       # 0 no ombro, 1 no cotovelo
    s2 = np.dot(p - el, hd - el) / np.dot(hd - el, hd - el)       # 0 no cotovelo, 1 na mão
    if s1 < 0.82:
        return {"sh" + k: 1.0} if s1 < 0.55 else {"sh" + k: 1 - float(smoothstep(0.55, 1.0, s1)) * 0.5, "elb" + k: float(smoothstep(0.55, 1.0, s1)) * 0.5}
    t = float(smoothstep(-0.25, 0.20, s2))
    w = {"sh" + k: 1 - t, "elb" + k: t}
    h = float(smoothstep(0.82, 1.0, s2))
    if h > 0:
        w = {"sh" + k: (1 - t) * (1 - h), "elb" + k: t * (1 - h), "hand" + k: h}
    return w


def _leg_w(p, k):
    kn_y, hip_y = RIG["knee" + k][1], RIG["th" + k][1]
    y = p[1]
    a = float(smoothstep(kn_y - 0.11, kn_y + 0.11, y))            # 1 = coxa, 0 = canela
    b = float(smoothstep(0.17, 0.30, y))                           # 0 = pé, 1 = canela
    return {"th" + k: a, "knee" + k: (1 - a) * b, "foot" + k: (1 - a) * (1 - b)}


def _brim(prm) -> Part:
    a, bf, bb, lift, y0, droop, th = prm["hat_a"], prm["hat_front"], prm["hat_back"], prm["hat_lift"], prm["hat_y"], prm["hat_droop"], prm["hat_thick"]
    zc = 0.045
    n = 26
    rin = 0.19 / a
    stations = [rin, rin + (1 - rin) * 0.30, rin + (1 - rin) * 0.62, rin + (1 - rin) * 0.88, 1.0]
    thetas = -math.pi + 2 * math.pi * np.arange(n) / n

    def surf(rho, dy, curl=0.0):
        pts = []
        for t in thetas:
            x = rho * a * math.sin(t)
            zext = bf if math.cos(t) > 0 else bb
            z = zc + rho * zext * math.cos(t)
            xn = x / a
            lf = lift * (max(0.0, (abs(xn) - 0.22) / 0.78) ** 1.7) * float(smoothstep(0.1, 1.0, rho))
            dr = (-prm["hat_frontup"] if z > zc else droop) * ((z - zc) / (bf if z > zc else bb)) ** 2 * rho ** 2
            pts.append((x, y0 + dy + lf - dr + curl, z))
        return pts
    c = prm["hat_curl"]
    rings = [surf(r, 0.0, c if i == len(stations) - 1 else c * 0.25 * (i == len(stations) - 2)) for i, r in enumerate(stations)] + [surf(r, -th) for r in reversed(stations)]
    part = K.loft("brim", "brim", np.array(rings))
    part.density = 1.3
    part.weights = weights_from(lambda p: {"head": 1.0}, part.verts)
    return part


def _boot(k, ft) -> list[Part]:
    x = ft[0]
    shaft = K.tube("bootshaft" + k, "boot", [V(x, 0.335, ft[2] + 0.005), V(x, 0.23, ft[2] + 0.012), V(x, 0.13, ft[2] + 0.02)],
                   [(0.098, 0.096), (0.092, 0.092), (0.088, 0.090)], n=10, per_seg=1, cap_start=False, cap_end=False)
    # pé: seções superelípticas (sola plana) em planos XY ao longo de Z; polos no calcanhar e na ponta
    st = [(-0.128, 1e-4, 1e-4, 0.060), (-0.112, 0.048, 0.046, 0.058), (-0.080, 0.074, 0.074, 0.074), (0.00, 0.088, 0.086, 0.086), (0.10, 0.090, 0.072, 0.074),
          (0.20, 0.088, 0.054, 0.056), (0.275, 0.077, 0.042, 0.046), (0.318, 0.052, 0.032, 0.042), (0.338, 1e-4, 1e-4, 0.044)]   # (z, rx, ry, cy)
    n = 10
    th = -math.pi + 2 * math.pi * np.arange(n) / n    # θ=0 topo; costura na sola
    e = 3.0
    sx = np.sign(np.sin(th)) * np.abs(np.sin(th)) ** (2 / e)
    sy = np.sign(np.cos(th)) * np.abs(np.cos(th)) ** (2 / e)
    rings = []
    for z, rx, ry, cy in st:
        rings.append(np.stack([x + rx * sx, cy + ry * sy, np.full(n, ft[2] + z)], axis=1))
    foot = K.loft("foot" + k, "boot", np.array(rings))
    foot.density = 0.75
    shaft.density = 0.7
    shaft.weights = weights_from(lambda p: {"foot" + k: 1.0} if p[1] < 0.2 else {"foot" + k: 0.55, "knee" + k: 0.45}, shaft.verts)
    foot.weights = weights_from(lambda p: {"foot" + k: 1.0}, foot.verts)
    return [shaft, foot]


def _weapon(prm) -> list[Part]:
    d, w, t = blade_frame(prm["blade_dir"])
    grip = V(*RIG["handW"]) + V(0, 0, 0.015)
    L = prm["blade_len"]; s0 = 0.17
    # cabo
    handle = K.tube("handle", "handle", [grip - d * 0.135, grip - d * 0.10, grip - d * 0.03, grip + d * 0.10, grip + d * 0.19],
                    [(0.040, 0.040), (0.034, 0.034), (0.035, 0.035), (0.036, 0.036), (0.038, 0.034)], n=6, per_seg=1, cap_deg=(90, 45))
    handle.density = 0.5
    # lâmina: seções (spine+, k1+, k2+, k3+, edge, k3-, k2-, k1-, spine-)
    q = [0.0, 0.14, 0.50, 0.80, 1.0]
    hth = np.array([0.024, 0.025, 0.021, 0.0135, 0.002]) * prm["blade_w"] ** 0
    rows = []
    M = 16
    for i in range(M + 1):
        tt = i / M
        s = s0 + L * tt
        cs = 0.050 + 0.034 * float(smoothstep(0.0, 0.30, tt))
        ce = -(0.040 + 0.062 * float(smoothstep(0.0, 0.55, tt)) + 0.030 * float(smoothstep(0.55, 0.92, tt)))
        # ponta cortada: o dorso cai em diagonal até a ponta
        cut = float(smoothstep(0.80, 1.0, tt))
        cs = cs * (1 - cut) + (-0.030) * cut
        ce = ce * (1 - float(smoothstep(0.93, 1.0, tt))) + (-0.030) * float(smoothstep(0.93, 1.0, tt))
        cs *= prm["blade_w"]; ce *= prm["blade_w"]
        cols = [cs + (ce - cs) * qq for qq in q]
        scale_t = 1.0 - float(smoothstep(0.95, 1.0, tt)) * 0.9
        ring = []
        for kk in range(5):
            ring.append(grip + d * s + w * cols[kk] + t * (hth[kk] * scale_t))
        for kk in (3, 2, 1, 0):
            ring.append(grip + d * s + w * cols[kk] - t * (hth[kk] * scale_t))
        rows.append(ring)
    blade = K.loft("blade", "blade", np.array(rows))
    blade.density = 1.5
    blade.ao_strength = 0.12
    # u (dorso→fio→dorso) = j/9 com 9 pontos + costura
    for pt in (handle, blade):
        pt.weights = weights_from(lambda p: {"weapon": 1.0}, pt.verts)
    return [handle, blade]


# ----------------------------------------------------------------- pintura
def vnoise(p, freq, seed=0):
    """Ruído de valor 3D barato (hash trilinear) em [0,1]."""
    q = p * freq + seed * 17.13
    i = np.floor(q); f = q - i
    f = f * f * (3 - 2 * f)

    def h(ix, iy, iz):
        v = np.sin(ix * 127.1 + iy * 311.7 + iz * 74.7) * 43758.5453
        return v - np.floor(v)
    out = 0
    for dx in (0, 1):
        for dy in (0, 1):
            for dz in (0, 1):
                wgt = (f[:, 0] if dx else 1 - f[:, 0]) * (f[:, 1] if dy else 1 - f[:, 1]) * (f[:, 2] if dz else 1 - f[:, 2])
                out = out + wgt * h(i[:, 0] + dx, i[:, 1] + dy, i[:, 2] + dz)
    return out


def mix(a, b, t):
    t = np.asarray(t, np.float32)
    if t.ndim == 1:
        t = t[:, None]
    return a * (1 - t) + b * t


def band(x, lo, hi, soft=0.004):
    return smoothstep(lo - soft, lo + soft, x) * (1 - smoothstep(hi - soft, hi + soft, x))


def make_painters():
    def paint_skin(c):
        P, N = c["P"], c["N"]
        x, y, z = P[:, 0], P[:, 1], P[:, 2]
        base = np.broadcast_to(mix(PAL["cabraSkin"], PAL["leatherMid"], 0.12), P.shape).copy()
        neck = smoothstep(1.78, 1.62, y)
        side = smoothstep(0.55, 1.0, np.abs(N[:, 0]))
        col = mix(base, PAL["leatherMid"], 0.38 * neck + 0.14 * side)
        col = mix(col, PAL["cabraSkin"] * 0.94, 0.25 * (vnoise(P, 6, 1)))
        # sombra sob a aba e sob a sobrancelha (oclusão estrutural pintada, não olhos desenhados): faixa marrom na testa/olhos e sombra sob o queixo
        front = smoothstep(0.0, 0.5, N[:, 2])
        col = mix(col, PAL["leather"], band(y, 1.935, 1.995, 0.012) * front * 0.38)
        col = mix(col, PAL["leather"], band(y, 1.80, 1.86, 0.015) * front * (1 - smoothstep(0.02, 0.07, np.abs(x))) * 0.0)
        col = mix(col, PAL["leather"], smoothstep(1.74, 1.69, y) * 0.45)
        # planos de luz: ponte do nariz e maçãs (leve), para o rosto ler no tamanho nativo
        col = mix(col, PAL["leatherLight"] * 1.04, band(np.abs(x), 0.0, 0.030, 0.012) * band(y, 1.80, 1.93, 0.02) * front * 0.40)
        col = mix(col, PAL["leatherLight"], band(np.abs(np.abs(x) - 0.095), 0.0, 0.035, 0.015) * band(y, 1.78, 1.86, 0.02) * front * 0.22)
        # janela frontal de pele: plano largo e simples (contrato §3), sem AO nem sombra de aba pintada por cima
        fw = band(np.abs(x), 0.0, 0.15, 0.03) * band(y, 1.72, 1.94, 0.02) * smoothstep(-0.15, 0.25, N[:, 2])
        col = mix(col, PAL["cabraSkin"], fw * 0.95)
        c["AO"] = np.where(fw > 0.35, 1.0, c["AO"])
        c["ao_strength"] = 0.5
        c["grad"] = 1.0 + 0.03 * np.clip(N[:, 1], -1, 1)
        return col

    def paint_jerkin(c):
        P, N = c["P"], c["N"]
        x, y, z = P[:, 0], P[:, 1], P[:, 2]
        front = smoothstep(-0.05, 0.35, N[:, 2])
        side = smoothstep(0.40, 0.92, np.abs(N[:, 0]))
        base = np.broadcast_to(mix(PAL["cabraBrown"], PAL["leather"], 0.28), P.shape).copy()
        col = mix(base, PAL["leatherMid"] * 0.80, 0.85 * side)
        col = mix(col, PAL["leatherMid"] * 0.86, (1 - front) * (1 - side) * 0.55)       # costas
        # abertura frontal em V (camisa/forro escuro entre os painéis)
        vopen = band(np.abs(x), 0.0, 0.062 - 0.036 * smoothstep(1.50, 1.12, y), 0.006) * band(y, 1.10, 1.57, 0.01) * smoothstep(0.1, 0.5, N[:, 2])
        col = mix(col, PAL["leatherShadow"] * 1.1, vopen * 0.95)
        patches = vnoise(P, 4.5, 3) - 0.5
        col = col * (1 + 0.16 * patches)[:, None]
        col = col * (1 + 0.05 * (vnoise(P, 28, 5) - 0.5))[:, None]
        # painéis frontais (dois), um pouco mais claros, com costura escura e borda gasta seletiva
        for sx in (-1, 1):
            px = sx * 0.118
            inside = band(np.abs(x - px), 0.0, 0.058, 0.004) * band(y, 1.08, 1.45, 0.006) * smoothstep(0.1, 0.4, N[:, 2])
            col = mix(col, mix(PAL["cabraBrown"], PAL["leatherLight"], 0.55), inside * 0.97)
            edge = band(np.abs(np.abs(x - px) - 0.054), 0.0, 0.006, 0.002) * band(y, 1.075, 1.455, 0.004) * smoothstep(0.1, 0.4, N[:, 2])
            col = mix(col, PAL["leatherShadow"], edge * 0.85)
            wear = band(np.abs(np.abs(x - px) - 0.061), 0.0, 0.0045, 0.0015) * band(y, 1.07, 1.46, 0.004) * smoothstep(0.1, 0.4, N[:, 2]) * (vnoise(P, 9, 8) > 0.5)
            col = mix(col, PAL["leatherLight"], wear * 0.65)
        # abertura central do gibão
        col = mix(col, PAL["leatherShadow"], band(np.abs(x), 0.0, 0.009, 0.003) * band(y, 1.02, 1.56, 0.01) * smoothstep(0.2, 0.5, N[:, 2]) * 0.75)
        # cinta (vinho) e barra clara
        belt = band(y, 0.965, 1.055, 0.006)
        col = mix(col, mix(PAL["wine"], PAL["leatherShadow"], 0.35), belt * 0.97)
        col = mix(col, PAL["leatherLight"], (band(np.abs(y - 0.975), 0.0, 0.0045, 0.002) + band(np.abs(y - 1.045), 0.0, 0.0045, 0.002)) * 0.55)
        col = mix(col, PAL["leatherShadow"], (band(y, 0.955, 0.972, 0.004) + band(y, 1.048, 1.062, 0.004)) * 0.5)
        col = mix(col, PAL["leatherShadow"], band(np.abs(y - 0.835), 0.0, 0.007, 0.003) * 0.55)
        col = mix(col, PAL["leatherLight"], band(np.abs(y - 0.822), 0.0, 0.006, 0.003) * 0.35 * (vnoise(P, 12, 6) > 0.45))
        # costura de ombro / linha do braço
        col = mix(col, PAL["leatherShadow"], band(np.abs(y - 1.455), 0.0, 0.006, 0.002) * (1 - front) * 0.35)
        back = smoothstep(0.1, 0.5, -N[:, 2])
        col = mix(col, PAL["leatherShadow"], band(np.abs(x), 0.0, 0.009, 0.003) * band(y, 0.84, 1.50, 0.01) * back * 0.7)      # costura central das costas
        col = mix(col, PAL["leatherShadow"], band(np.abs(y - 1.36), 0.0, 0.008, 0.003) * back * 0.6)                           # canga
        col = mix(col, PAL["leatherLight"], band(np.abs(y - 1.375), 0.0, 0.006, 0.003) * back * 0.35 * (vnoise(P, 10, 7) > 0.45))
        col = mix(col, PAL["leatherShadow"], band(y, 1.50, 1.58, 0.01) * 0.35)                                                  # gola
        c["ao_strength"] = 0.65
        c["grad"] = 0.92 + 0.16 * smoothstep(0.8, 1.55, y) + 0.08 * np.clip(N[:, 1], 0, 1)
        return np.clip(col, 0, 1)

    def paint_pants(c):
        P, N = c["P"], c["N"]
        x, y = P[:, 0], P[:, 1]
        base = np.broadcast_to(mix(PAL["cabraTrousersShadow"], PAL["leatherShadow"], 0.25), P.shape).copy()
        inner = smoothstep(0.1, 0.8, -np.sign(x) * N[:, 0])
        col = mix(base, PAL["leatherShadow"], 0.55 * inner)
        fold = 0.5 + 0.5 * np.sin(np.arctan2(N[:, 0], N[:, 2]) * 2.0 + y * 7.0)
        col = col * (1 + 0.07 * (fold - 0.5))[:, None]
        col = mix(col, PAL["cabraTrousers"], 0.30 * smoothstep(0.1, 0.9, N[:, 2]) * smoothstep(0.30, 0.8, y))
        col = col * (1 + 0.04 * (vnoise(P, 18, 11) - 0.5))[:, None]
        kn = band(np.abs(y - 0.46), 0.0, 0.075, 0.02) * smoothstep(0.0, 0.7, N[:, 2])
        col = mix(col, PAL["cabraTrousers"] * 1.1, kn * 0.55)                                                            # remendo/joelho mais claro
        col = mix(col, PAL["cabraTrousersShadow"], band(np.abs(y - 0.40), 0.0, 0.008, 0.003) * 0.5)
        col = mix(col, PAL["leatherLight"] * 0.8, band(np.abs(y - 0.53), 0.0, 0.006, 0.003) * 0.25 * (vnoise(P, 11, 5) > 0.5))
        c["grad"] = 0.92 + 0.12 * smoothstep(0.2, 0.9, y) + 0.06 * np.clip(N[:, 1], 0, 1)
        return np.clip(col, 0, 1)

    def arm_t(P, k):
        sh, el, hd = V(*RIG["sh" + k]), V(*RIG["elb" + k]), V(*RIG["hand" + k])
        s1 = (P - sh) @ (el - sh) / np.dot(el - sh, el - sh)
        s2 = (P - el) @ (hd - el) / np.dot(hd - el, hd - el)
        return np.where(s1 < 1.0, 0.5 * s1, 0.5 + 0.5 * s2)

    def paint_arm(k):
        def f(c):
            P, N = c["P"], c["N"]
            t = arm_t(P, k)
            col = np.broadcast_to(mix(PAL["leather"], PAL["wine"], 0.35), P.shape).copy()
            col = mix(col, PAL["leatherMid"] * 0.85, smoothstep(0.47, 0.53, t) * 0.95)                # antebraço: couro médio
            col = col * (1 + 0.14 * (vnoise(P, 5, 21) - 0.5))[:, None]
            col = mix(col, PAL["leatherShadow"], band(np.abs(t - 0.5), 0.0, 0.012, 0.004) * 0.55)     # costura do cotovelo
            col = mix(col, PAL["leatherLight"], band(np.abs(t - 0.5), 0.016, 0.026, 0.004) * 0.30 * (vnoise(P, 12, 2) > 0.4))
            col = mix(col, PAL["wine"], smoothstep(0.86, 0.90, t) * 0.95)                              # punho
            col = mix(col, PAL["leatherShadow"], band(np.abs(t - 0.86), 0.0, 0.010, 0.004) * 0.6)
            col = mix(col, PAL["leatherLight"] * 0.9, band(np.abs(t - 0.835), 0.0, 0.010, 0.004) * 0.40 * (vnoise(P, 14, 4) > 0.45))
            if k == "W":     # faixa de facção (D-009)
                fb = band(t, 0.18, 0.29, 0.008)
                col = mix(col, PAL["player"], fb * 0.9)
                col = mix(col, PAL["leatherShadow"], (band(np.abs(t - 0.18), 0, 0.007, 0.003) + band(np.abs(t - 0.29), 0, 0.007, 0.003)) * 0.55)
            c["grad"] = 0.94 + 0.12 * np.clip(N[:, 1], -1, 1) * 0.6 + 0.04
            return np.clip(col, 0, 1)
        return f

    def paint_glove(c):
        P, N = c["P"], c["N"]
        col = np.broadcast_to(PAL["leather"] * 1.12, P.shape).copy()
        col = mix(col, PAL["leatherMid"], smoothstep(0.1, 0.8, N[:, 1]) * 0.65)            # plano superior (nós dos dedos)
        col = mix(col, PAL["leatherLight"], band(np.abs(P[:, 1] - 1.03), 0.0, 0.0, 0.0) * 0)
        col = col * (1 + 0.08 * (vnoise(P, 22, 6) - 0.5))[:, None]
        col = mix(col, PAL["leatherShadow"], smoothstep(-0.2, -0.8, N[:, 1]) * 0.5)
        c["grad"] = 0.96 + 0.08 * np.clip(N[:, 1], -1, 1)
        return np.clip(col, 0, 1)

    def paint_boot(c):
        P, N = c["P"], c["N"]
        y, z = P[:, 1], P[:, 2]
        zl = z - 0.04            # z relativo ao pé
        col = np.broadcast_to(mix(PAL["leatherShadow"], PAL["wine"], 0.50), P.shape).copy()
        col = mix(col, PAL["leatherMid"] * 0.85, 0.50 * smoothstep(0.14, 0.26, zl) * smoothstep(-0.3, 0.4, N[:, 1] + N[:, 2] * 0.6))      # biqueira
        col = mix(col, PAL["scarf"] * 1.1, band(y, 0.285, 0.345, 0.008) * 0.9)                                                          # boca do cano
        col = mix(col, PAL["leatherShadow"], band(np.abs(y - 0.283), 0.0, 0.008, 0.003) * 0.6)
        col = mix(col, PAL["leatherMid"] * 0.8, band(y, 0.03, 0.052, 0.006) * smoothstep(-0.9, 0.2, N[:, 1]) * 0.6 * (y < 0.2))        # vira da sola
        col = mix(col, PAL["leatherShadow"], smoothstep(-0.25, -0.75, N[:, 1]) * 0.9)                                                    # sola
        col = mix(col, PAL["leatherShadow"], smoothstep(-0.05, -0.12, zl) * 0.55 * (y < 0.14))                                           # salto
        col = col * (1 + 0.07 * (vnoise(P, 16, 9) - 0.5))[:, None]
        c["grad"] = 0.96 + 0.10 * np.clip(N[:, 1], -1, 1)
        return np.clip(col, 0, 1)

    def paint_scarf(c):
        P, N = c["P"], c["N"]
        ang = np.arctan2(P[:, 0], P[:, 2])
        fold = 0.5 + 0.5 * np.sin(ang * 3.0 + P[:, 1] * 9.0)
        col = np.broadcast_to(PAL["wine"], P.shape).copy()
        col = mix(col, PAL["scarf"], 0.55 * fold)
        col = mix(col, PAL["leatherShadow"], 0.4 * smoothstep(0.5, 0.0, fold))
        c["grad"] = 0.95 + 0.07 * np.clip(N[:, 1], 0, 1)
        return np.clip(col, 0, 1)

    def paint_hat(c):
        P, N = c["P"], c["N"]
        y = P[:, 1]
        col = np.broadcast_to(mix(PAL["cabraHat"], PAL["leatherShadow"], 0.22), P.shape).copy()
        col = mix(col, PAL["leatherMid"] * 1.05, 0.55 * smoothstep(PRM["crown_top"] - 0.16, PRM["crown_top"], y) * smoothstep(-0.2, 0.9, N[:, 1]))     # topo da copa
        hy = PRM["hat_y"]
        col = mix(col, PAL["leatherShadow"], band(y, hy - 0.005, hy + 0.065, 0.008) * 0.9)                                          # faixa
        col = mix(col, PAL["leatherLight"], band(np.abs(y - (hy + 0.072)), 0.0, 0.007, 0.003) * 0.55)
        col = mix(col, PAL["leatherMid"], band(y, PRM["crown_top"] - 0.03, PRM["crown_top"] - 0.01, 0.006) * 0.4)                                           # borda superior
        col = col * (1 + 0.12 * (vnoise(P, 6, 31) - 0.5))[:, None]
        c["grad"] = 0.95 + 0.07 * np.clip(N[:, 1], -1, 1)
        return np.clip(col, 0, 1)

    def paint_brim(c):
        P, N, E = c["P"], c["N"], c["E"]
        x, y = P[:, 0], P[:, 1]
        top = N[:, 1] >= 0
        base = np.broadcast_to(PAL["cabraHat"], P.shape).copy()
        # topo: luz nas pontas levantadas e na borda externa; baixo: couro escuro (sob a aba)
        tip = smoothstep(0.25, 0.43, np.abs(x)) * smoothstep(PRM["hat_y"] + 0.02, PRM["hat_y"] + 0.11, y)
        rho = np.sqrt((x / PRM["hat_a"]) ** 2 + (np.clip(P[:, 2] - 0.045, -9, 9) / np.where(P[:, 2] > 0.045, PRM["hat_front"], PRM["hat_back"])) ** 2)
        rim = smoothstep(0.90, 0.985, rho)
        col = mix(mix(base, PAL["leatherMid"], 0.30), PAL["leatherMid"] * 1.08, 0.62 * tip)
        col = mix(col, PAL["leatherMid"] * 1.02, 0.45 * rim * top)
        col = mix(col, PAL["leatherShadow"], 0.55 * (~top) + 0.0)
        col = mix(col, PAL["leatherShadow"], 0.45 * rim * (~top))
        col = col * (1 + 0.12 * (vnoise(P, 7, 41) - 0.5))[:, None]
        c["ao_strength"] = 0.5
        c["grad"] = 0.95 + 0.06 * np.clip(N[:, 1], -1, 1)
        return np.clip(col, 0, 1)

    def paint_handle(c):
        E = c["E"]; P = c["P"]
        u = E[:, 0]
        col = np.broadcast_to(PAL["wood"], P.shape).copy()
        col = mix(col, PAL["woodLight"], band(u, 0.22, 0.46, 0.04) * 0.85)
        col = col * (1 + 0.08 * (vnoise(P, 30, 12) - 0.5))[:, None]
        c["ao_strength"] = 0.3
        return np.clip(col, 0, 1)

    def paint_blade(c):
        P, N, E = c["P"], c["N"], c["E"]
        u, v = E[:, 0], E[:, 1]
        d = np.abs(2 * u - 1)                      # 0 no meio (fio) … 1 no dorso
        # índices do anel: 0 dorso, 1/8…, 4/8 fio; u = k/8 → distância ao dorso em 0..1: dd = 1-d
        dd = 1 - d
        face = np.broadcast_to(PAL["metalLight"], P.shape).copy()
        col = mix(face, PAL["bladeBack"], smoothstep(0.30, 0.10, dd) * 0.95)        # dorso
        col = mix(col, PAL["metalEdge"], smoothstep(0.62, 0.82, dd) * 0.95)         # fio
        col = mix(col, PAL["metalLight"] * 0.93, 0.35 * smoothstep(0.30, 0.55, dd) * (vnoise(P, 10, 2)))
        # linha de bisel (golpe de luz fino) e ponta
        col = mix(col, PAL["metalEdge"], band(np.abs(dd - 0.50), 0.0, 0.025, 0.01) * 0.45)
        col = mix(col, PAL["bladeBack"], smoothstep(0.90, 1.0, v) * 0.15)
        # base da lâmina junto ao cabo: mancha escura de uso
        col = mix(col, PAL["bladeBack"], smoothstep(0.12, 0.0, v) * 0.55)
        c["ao_strength"] = 0.12
        c["grad"] = 1.0
        return np.clip(col, 0, 1)

    return dict(skin=paint_skin, jerkin=paint_jerkin, pants=paint_pants, pantsW=paint_pants, pantsO=paint_pants, armW=paint_arm("W"), armO=paint_arm("O"),
                glove=paint_glove, boot=paint_boot, scarf=paint_scarf, hat=paint_hat, brim=paint_brim, handle=paint_handle, blade=paint_blade)
