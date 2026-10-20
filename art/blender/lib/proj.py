"""Projeção ortográfica das câmeras de golden-scene/camera.json e silhueta (alfa) para medir o personagem como o gate mede (alfa total → 73 px)."""
from __future__ import annotations

import json
import math
import os

import numpy as np


def load_camera(root: str, target="desktop", preset="pianco34"):
    cam = json.load(open(os.path.join(root, "golden-scene", "camera.json"), encoding="utf-8"))
    return cam["targets"][target]["presets"][preset]


def basis(preset):
    pos = np.array(preset["position"], float); tgt = np.array(preset["target"], float)
    f = tgt - pos; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r)
    u = np.cross(r, f)
    return r, u, f


def rot_y(p, yaw):
    c, s = math.cos(yaw), math.sin(yaw)
    R = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    return p @ R.T


def project(points, preset, yaw=0.0):
    r, u, _ = basis(preset)
    q = rot_y(np.asarray(points, float), yaw)
    return np.stack([q @ r, q @ u], axis=1)


def silhouette(verts_list, tris_list, preset, yaw, px_h=73, ss=4):
    """Máscara de alfa dos triângulos projetados, normalizada para altura total px_h. Retorna (mask, escala px/u, (x0,y0) em unidades)."""
    P = [project(v, preset, yaw) for v in verts_list]
    allp = np.concatenate(P)
    lo, hi = allp.min(axis=0), allp.max(axis=0)
    k = px_h / (hi[1] - lo[1])
    W = int(math.ceil((hi[0] - lo[0]) * k)) + 6
    H = px_h + 6
    mask = np.zeros((H * ss, W * ss), bool)
    for p2, tris in zip(P, tris_list):
        xy = (p2 - lo) * k * ss + 3 * ss
        for t in tris:
            a, b, c = xy[t[0]], xy[t[1]], xy[t[2]]
            x0, x1 = int(max(0, math.floor(min(a[0], b[0], c[0])))), int(min(mask.shape[1] - 1, math.ceil(max(a[0], b[0], c[0]))))
            y0, y1 = int(max(0, math.floor(min(a[1], b[1], c[1])))), int(min(mask.shape[0] - 1, math.ceil(max(a[1], b[1], c[1]))))
            if x1 < x0 or y1 < y0:
                continue
            den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
            if abs(den) < 1e-12:
                continue
            X, Y = np.meshgrid(np.arange(x0, x1 + 1) + 0.5, np.arange(y0, y1 + 1) + 0.5)
            l1 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / den
            l2 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / den
            m = (l1 >= 0) & (l2 >= 0) & (1 - l1 - l2 >= 0)
            mask[y0:y1 + 1, x0:x1 + 1] |= m
    cov = mask.reshape(H, ss, W, ss).mean(axis=(1, 3))
    return cov >= 0.5, k, lo


def extent(mask_or_pts):
    ys, xs = np.nonzero(mask_or_pts)
    return xs.min(), xs.max(), ys.min(), ys.max()
