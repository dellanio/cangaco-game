"""blkit — kit comum dos scripts Blender do PIANCÓ (HP-B, D-030).

Roda no Blender 5.2 headless do host (`blender.exe -b --factory-startup --python art/blender/<x>.py -- --out ...`)
e também no módulo `bpy` 5.2.2 (mesma versão) instalado num venv. Só lê/grava dentro do projeto; sem rede, sem subprocess.

Convenção: toda a geometria é autorada em coordenadas do jogo/glTF (X direita da cena, Y para cima, Z frente) e convertida UMA vez
para o Blender (x, -z, y) ao criar a malha; o exportador glTF devolve para Y-up.
"""
from __future__ import annotations

import math
import os
import struct
import sys
import zlib
from dataclasses import dataclass, field

import numpy as np

import bpy  # noqa: E402
from mathutils import Matrix, Quaternion, Vector  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402


# ---------------------------------------------------------------- utilitários
def script_args() -> list[str]:
    argv = sys.argv
    return argv[argv.index("--") + 1:] if "--" in argv else argv[1:]


def hexrgb(h: str) -> np.ndarray:
    h = h.lstrip("#")
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=np.float32) / 255.0


def smoothstep(a, b, x):
    t = np.clip((np.asarray(x, dtype=np.float32) - a) / (b - a), 0.0, 1.0)
    return t * t * (3 - 2 * t)


def lerp(a, b, t):
    return a + (b - a) * t


def reset_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def g2b(p) -> Vector:
    """glTF/jogo (x, y, z) → Blender (x, -z, y)."""
    return Vector((p[0], -p[2], p[1]))


C_G2B = Matrix(((1, 0, 0), (0, 0, -1), (0, 1, 0)))  # det +1 (rotação)


# ---------------------------------------------------------------- peças
@dataclass
class Part:
    name: str
    mat: str                      # chave do pintor
    verts: np.ndarray             # (n,3) coords do jogo
    tris: np.ndarray              # (m,3)
    uv: np.ndarray                # (n,2) em [0,1] local da ilha
    ex: np.ndarray                # (n,2) extras (u,v da malha) para pintores
    region: str = ""              # nome da ilha no atlas
    weights: list = field(default_factory=list)   # [(bone_idx(4), w(4))] por vértice
    ao_strength: float = 0.6
    density: float = 1.0          # peso de texels/u desta ilha
    dims: tuple = (1.0, 1.0)      # (perímetro médio, comprimento) em u, para o layout

    @property
    def n(self) -> int:
        return len(self.verts)


def _cleanup(verts, tris, uv, ex):
    """Remove triângulos de área ~0 (polos) e confere orientação externa da malha fechada (volume assinado ≥ 0)."""
    a, b, c = (verts[tris[:, i]] for i in range(3))
    area = np.linalg.norm(np.cross(b - a, c - a), axis=1) * 0.5
    keep = area > 1e-9
    return tris[keep]


def loft(name, mat, rings, closed=True, flip=False, ex_v=None) -> Part:
    """rings: (M, N, 3). Costura em θ=±π (verts duplicados): u = j/N, v = i/(M-1). Anéis percorridos θ=-π..π a partir do verso."""
    rings = np.asarray(rings, dtype=np.float64)
    M, N, _ = rings.shape
    cols = N + 1 if closed else N
    verts = np.zeros((M, cols, 3))
    verts[:, :N] = rings
    if closed:
        verts[:, N] = rings[:, 0]
    uv = np.zeros((M, cols, 2))
    for i in range(M):
        for j in range(cols):
            uv[i, j] = (j / (cols - 1), i / (M - 1))
    tris = []
    for i in range(M - 1):
        for j in range(cols - 1):
            a, b = i * cols + j, i * cols + j + 1
            c, d = (i + 1) * cols + j, (i + 1) * cols + j + 1
            tris += [(a, c, b), (b, c, d)] if not flip else [(a, b, c), (b, d, c)]
    tris = np.array(tris, dtype=np.int64)
    V = verts.reshape(-1, 3)
    tris = _cleanup(V, tris, None, None)
    G = verts  # (M, cols, 3)
    per = float(np.mean(np.linalg.norm(np.diff(G, axis=1), axis=2).sum(axis=1)))
    ln = float(np.mean(np.linalg.norm(np.diff(G, axis=0), axis=2).sum(axis=0)))
    part = Part(name, mat, V, tris, uv.reshape(-1, 2), uv.reshape(-1, 2).copy())
    part.dims = (max(per, 0.05), max(ln, 0.05))
    return part


def ring_pts(cx, cy, cz, rx, rz, n, tilt=None):
    """Anel elíptico no plano XZ (θ=0 na frente +Z, cresce para +X); parte do verso (θ=-π) para a costura ficar atrás."""
    th = -math.pi + 2 * math.pi * np.arange(n) / n
    pts = np.stack([cx + rx * np.sin(th), np.full(n, cy), cz + rz * np.cos(th)], axis=1)
    return pts


def revolve_profile(prof, n):
    """prof: [(y, rx, rz, cx, cz), ...] → rings (M, n, 3)."""
    out = []
    for p in prof:
        y, rx, rz = p[0], p[1], p[2]
        cx = p[3] if len(p) > 3 else 0.0
        cz = p[4] if len(p) > 4 else 0.0
        out.append(ring_pts(cx, y, cz, max(rx, 1e-5), max(rz, 1e-5), n))
    return np.array(out)


def _frames(path):
    """Tangentes com miter e quadro de transporte paralelo ao longo de uma polilinha."""
    path = np.asarray(path, dtype=np.float64)
    k = len(path)
    t = np.zeros((k, 3))
    for i in range(k):
        a = path[i] - path[max(i - 1, 0)]
        b = path[min(i + 1, k - 1)] - path[i]
        v = (a / (np.linalg.norm(a) + 1e-12) if i > 0 else 0) + (b / (np.linalg.norm(b) + 1e-12) if i < k - 1 else 0)
        t[i] = v / (np.linalg.norm(v) + 1e-12)
    ref = np.array([0.0, 0.0, 1.0])
    if abs(np.dot(ref, t[0])) > 0.9:
        ref = np.array([1.0, 0.0, 0.0])
    side = np.cross(t[0], ref); side /= np.linalg.norm(side)
    nrm = np.cross(side, t[0])
    S, Nn = [side], [nrm]
    for i in range(1, k):
        s = S[-1] - np.dot(S[-1], t[i]) * t[i]
        s /= np.linalg.norm(s) + 1e-12
        S.append(s); Nn.append(np.cross(s, t[i]))
    return t, np.array(S), np.array(Nn)


def subdivide_path(pts, radii, per_seg):
    """Insere anéis entre os pontos da polilinha (per_seg por trecho) interpolando raios (rx, rz)."""
    P, R = [], []
    for i in range(len(pts) - 1):
        for s in range(per_seg[i] if isinstance(per_seg, (list, tuple)) else per_seg):
            t = s / (per_seg[i] if isinstance(per_seg, (list, tuple)) else per_seg)
            P.append(np.array(pts[i]) * (1 - t) + np.array(pts[i + 1]) * t)
            R.append(np.array(radii[i]) * (1 - t) + np.array(radii[i + 1]) * t)
    P.append(np.array(pts[-1])); R.append(np.array(radii[-1]))
    return np.array(P), np.array(R)


def tube(name, mat, pts, radii, n=12, per_seg=3, cap_end=True, cap_start=True, front=None, star=None, cap_deg=(90, 60, 30)):
    """Tubo elíptico ao longo de uma polilinha. radii[i] = (rx, rz) no quadro (side, normal) — `front` fixa o vetor 'frente' do quadro
    (a costura fica atrás). `star` = (nlobos, amplitude) transforma a seção em costelas (cacto)."""
    P, R = subdivide_path(pts, radii, per_seg)
    t, S, Nn = _frames(P)
    if front is not None:  # alinha o quadro com a frente desejada (projeção perpendicular à tangente)
        f = np.asarray(front, dtype=np.float64)
        for i in range(len(P)):
            v = f - np.dot(f, t[i]) * t[i]
            v /= np.linalg.norm(v) + 1e-12
            Nn[i] = v
            S[i] = np.cross(t[i], v)
    th = -math.pi + 2 * math.pi * np.arange(n) / n
    rings = []

    def ring_at(c, rx, rz, Sv, Nv):
        k = (1.0 + star[1] * np.cos(star[0] * th)) if star else 1.0
        return c[None, :] + (rx * np.sin(th) * k)[:, None] * Sv[None, :] + (rz * np.cos(th) * k)[:, None] * Nv[None, :]
    if cap_start:   # cúpula: afasta o centro e encolhe o raio até um polo (sem furo); do polo para dentro
        rx0, rz0 = R[0]
        for deg in cap_deg:
            phi = math.radians(deg)
            c = P[0] - t[0] * max(rx0, rz0) * math.sin(phi) * 0.8
            sc = math.cos(phi)
            rings.append(ring_at(c, max(rx0 * sc, 1e-5), max(rz0 * sc, 1e-5), S[0], Nn[0]))
    for i in range(len(P)):
        rx, rz = R[i]
        rings.append(ring_at(P[i], rx, rz, S[i], Nn[i]))
    if cap_end:
        rx1, rz1 = R[-1]
        for deg in cap_deg[::-1]:
            phi = math.radians(deg)
            c = P[-1] + t[-1] * max(rx1, rz1) * math.sin(phi) * 0.8
            sc = math.cos(phi)
            rings.append(ring_at(c, max(rx1 * sc, 1e-5), max(rz1 * sc, 1e-5), S[-1], Nn[-1]))
    return loft(name, mat, np.array(rings))


def finish_orientation(part: Part) -> Part:
    """Garante normais externas em malhas fechadas (volume assinado positivo); inverte a ordem dos triângulos se necessário."""
    v = part.verts
    a, b, c = (v[part.tris[:, i]] for i in range(3))
    vol = np.einsum("ij,ij->i", a, np.cross(b, c)).sum() / 6.0
    if vol < 0:
        part.tris = part.tris[:, ::-1].copy()
    return part


# ---------------------------------------------------------------- normais e AO
def weld_normals(parts: list[Part]):
    """Normais por vértice com solda de posição (as costuras de UV não criam descontinuidade)."""
    allv = np.concatenate([p.verts for p in parts])
    offs = np.cumsum([0] + [p.n for p in parts])
    nr = np.zeros_like(allv)
    for p, o in zip(parts, offs):
        v = p.verts
        a, b, c = (v[p.tris[:, i]] for i in range(3))
        fn = np.cross(b - a, c - a)
        for i in range(3):
            np.add.at(nr, p.tris[:, i] + o, fn)
    key = np.round(allv * 1e4).astype(np.int64)
    uniq, inv = np.unique(key, axis=0, return_inverse=True)
    inv = inv.reshape(-1)
    acc = np.zeros((len(uniq), 3))
    np.add.at(acc, inv, nr)
    nr = acc[inv]
    nr /= np.linalg.norm(nr, axis=1, keepdims=True) + 1e-12
    return [nr[o:o + p.n] for p, o in zip(parts, offs)]


def bvh_of(parts: list[Part]) -> BVHTree:
    verts, tris, base = [], [], 0
    for p in parts:
        verts += [Vector(v) for v in p.verts]
        tris += [(int(t[0]) + base, int(t[1]) + base, int(t[2]) + base) for t in p.tris]
        base += p.n
    return BVHTree.FromPolygons(verts, tris, epsilon=1e-6)


def vertex_ao(parts: list[Part], normals, samples=40, max_dist=0.32, seed=7) -> list[np.ndarray]:
    """AO por vértice (1 = aberto). Hemisfério cosseno estratificado; distância máxima curta → encontros e frestas, não sombra solar."""
    tree = bvh_of(parts)
    rng = np.random.default_rng(seed)
    u = (np.arange(samples) + rng.random(samples)) / samples
    phi = rng.random(samples) * 2 * math.pi
    r = np.sqrt(u)
    local = np.stack([r * np.cos(phi), r * np.sin(phi), np.sqrt(1 - u)], axis=1)
    out = []
    for p, nr in zip(parts, normals):
        ao = np.ones(p.n)
        for i in range(p.n):
            n = Vector(nr[i])
            ref = Vector((0, 1, 0)) if abs(n.y) < 0.9 else Vector((1, 0, 0))
            tx = n.cross(ref).normalized(); ty = n.cross(tx)
            org = Vector(p.verts[i]) + n * 0.006
            occ = 0.0
            for l in local:
                d = tx * l[0] + ty * l[1] + n * l[2]
                hit = tree.ray_cast(org, d, max_dist)
                if hit[0] is not None:
                    occ += 1.0 - hit[3] / max_dist
            ao[i] = 1.0 - occ / samples
        out.append(ao)
    return out


# ---------------------------------------------------------------- atlas
class Atlas:
    """Atlas pintado: ilhas retangulares (px) por região; as peças carregam UV local [0,1]². Rasteriza posição/normal/AO/extras no espaço UV
    (supersample 2×), dilata o padding, chama os pintores por material e reduz."""

    def __init__(self, size: int, regions: dict[str, tuple[int, int, int, int]], pad: int, ss: int = 2):
        self.size, self.regions, self.pad, self.ss = size, regions, pad, ss
        self.W = size * ss

    def to_atlas_uv(self, part: Part) -> np.ndarray:
        x, y, w, h = self.regions[part.region]
        p = self.pad
        u = (x + p + part.uv[:, 0] * (w - 2 * p)) / self.size
        v = 1.0 - (y + p + part.uv[:, 1] * (h - 2 * p)) / self.size
        return np.stack([u, v], axis=1)

    def bake(self, parts, normals, aos, painters: dict, extra_fill=None):
        W = self.W
        pos = np.zeros((W, W, 3), np.float32); nrm = np.zeros((W, W, 3), np.float32)
        aom = np.ones((W, W), np.float32); ex = np.zeros((W, W, 2), np.float32)
        pid = np.full((W, W), -1, np.int16)
        names = sorted({p.mat for p in parts}); name_id = {n: i for i, n in enumerate(names)}
        for p, nr, ao in zip(parts, normals, aos):
            uv = self.to_atlas_uv(p)
            px = np.stack([uv[:, 0] * W, (1.0 - uv[:, 1]) * W], axis=1)  # y de imagem (topo = 0)
            for t in p.tris:
                a, b, c = px[t[0]], px[t[1]], px[t[2]]
                x0, x1 = int(max(0, math.floor(min(a[0], b[0], c[0]) - 1))), int(min(W - 1, math.ceil(max(a[0], b[0], c[0]) + 1)))
                y0, y1 = int(max(0, math.floor(min(a[1], b[1], c[1]) - 1))), int(min(W - 1, math.ceil(max(a[1], b[1], c[1]) + 1)))
                if x1 < x0 or y1 < y0:
                    continue
                den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1])
                if abs(den) < 1e-9:
                    continue
                xs = np.arange(x0, x1 + 1) + 0.5; ys = np.arange(y0, y1 + 1) + 0.5
                X, Y = np.meshgrid(xs, ys)
                l1 = ((b[1] - c[1]) * (X - c[0]) + (c[0] - b[0]) * (Y - c[1])) / den
                l2 = ((c[1] - a[1]) * (X - c[0]) + (a[0] - c[0]) * (Y - c[1])) / den
                l3 = 1 - l1 - l2
                e = -0.02
                m = (l1 >= e) & (l2 >= e) & (l3 >= e)
                if not m.any():
                    continue
                L1, L2, L3 = l1[m], l2[m], l3[m]
                iy, ix = np.nonzero(m)
                iy = iy + y0; ix = ix + x0
                pos[iy, ix] = (L1[:, None] * p.verts[t[0]] + L2[:, None] * p.verts[t[1]] + L3[:, None] * p.verts[t[2]])
                nn = (L1[:, None] * nr[t[0]] + L2[:, None] * nr[t[1]] + L3[:, None] * nr[t[2]])
                nrm[iy, ix] = nn / (np.linalg.norm(nn, axis=1, keepdims=True) + 1e-12)
                aom[iy, ix] = L1 * ao[t[0]] + L2 * ao[t[1]] + L3 * ao[t[2]]
                ex[iy, ix] = (L1[:, None] * p.ex[t[0]] + L2[:, None] * p.ex[t[1]] + L3[:, None] * p.ex[t[2]])
                pid[iy, ix] = name_id[p.mat]
        # dilatação do padding (propaga atributos de vizinhos cobertos)
        for _ in range(self.pad * self.ss + 2):
            empty = pid < 0
            if not empty.any():
                break
            for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
                src_pid = np.roll(pid, (dy, dx), axis=(0, 1))
                take = empty & (src_pid >= 0)
                if take.any():
                    for arr in (pos, nrm, ex):
                        arr[take] = np.roll(arr, (dy, dx), axis=(0, 1))[take]
                    aom[take] = np.roll(aom, (dy, dx), axis=(0, 1))[take]
                    pid[take] = src_pid[take]
                    empty = pid < 0
        img = np.zeros((W, W, 3), np.float32)
        img[:] = (0.5, 0.35, 0.25)
        for nme, k in name_id.items():
            m = pid == k
            if not m.any():
                continue
            ctx = dict(P=pos[m], N=nrm[m], AO=aom[m], E=ex[m])
            col = painters[nme](ctx)
            strength = ctx.get("ao_strength", 0.6)
            mult = np.clip(1.0 - strength * (1.0 - ctx["AO"]), 0.74, 1.0)
            grad = ctx.get("grad", 1.0)
            img[m] = np.clip(col * (mult * grad)[:, None], 0, 1)
        # reduz ss×
        s = self.ss
        small = img.reshape(self.size, s, self.size, s, 3).mean(axis=(1, 3))
        cover = (pid >= 0).reshape(self.size, s, self.size, s).mean(axis=(1, 3))
        return small, cover


def write_png(path: str, rgb: np.ndarray, alpha: np.ndarray | None = None) -> None:
    """PNG 8 bits sRGB sem dependências (zlib). rgb: (H,W,3) floats 0..1."""
    h, w, _ = rgb.shape
    data = (np.clip(rgb, 0, 1) * 255 + 0.5).astype(np.uint8)
    if alpha is not None:
        data = np.concatenate([data, (np.clip(alpha, 0, 1) * 255 + 0.5).astype(np.uint8)[..., None]], axis=2)
        ct = 6
    else:
        ct = 2
    raw = b"".join(b"\x00" + data[y].tobytes() for y in range(h))

    def chunk(tag, body):
        c = struct.pack(">I", len(body)) + tag + body
        return c + struct.pack(">I", zlib.crc32(tag + body) & 0xFFFFFFFF)

    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, ct, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "wb") as f:
        f.write(png)


# ---------------------------------------------------------------- malha no Blender
def build_blender_mesh(name: str, parts: list[Part], atlas: Atlas, png_path: str, bone_names: list[str] | None = None):
    verts = np.concatenate([p.verts for p in parts])
    offs = np.cumsum([0] + [p.n for p in parts])
    tris = np.concatenate([p.tris + o for p, o in zip(parts, offs)])
    uv = np.concatenate([atlas.to_atlas_uv(p) for p in parts])
    me = bpy.data.meshes.new(name)
    bverts = [tuple(g2b(v)) for v in verts]
    me.from_pydata(bverts, [], [tuple(int(i) for i in t) for t in tris])
    me.update()
    uvl = me.uv_layers.new(name="UVMap")
    loops_v = np.array([l.vertex_index for l in me.loops])
    uvl.data.foreach_set("uv", uv[loops_v].reshape(-1).astype(np.float32))
    me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    obj = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(obj)
    # material único com o atlas (Principled → base color; o jogo troca por material sem luz)
    mat = bpy.data.materials.new(name + "_atlas")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(os.path.abspath(png_path), check_existing=False)
    tex.image.colorspace_settings.name = "sRGB"
    tex.interpolation = "Linear"
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 1.0
    try:
        bsdf.inputs["Specular IOR Level"].default_value = 0.0
    except KeyError:
        pass
    me.materials.append(mat)
    return obj, verts, tris, offs


def auto_layout(parts: list[Part], size=1024, pad=8, gap=2):
    """Empacota uma ilha por peça (prateleiras). Densidade D (px/u) por bisseção; cada peça multiplica por `density`. Retorna regiões e D."""
    def pack(D):
        items = []
        for p in parts:
            w = int(math.ceil(p.dims[0] * D * p.density)) + 2 * pad
            h = int(math.ceil(p.dims[1] * D * p.density)) + 2 * pad
            items.append((p.name, w, h))
        items.sort(key=lambda t: -t[2])
        x = y = rowh = 0
        out = {}
        for n, w, h in items:
            w = min(w, size)
            if x + w > size:
                x = 0; y += rowh + gap; rowh = 0
            if y + h > size:
                return None
            out[n] = (x, y, w, h)
            x += w + gap; rowh = max(rowh, h)
        return out
    lo, hi = 50.0, 1500.0
    best = pack(lo)
    assert best, "atlas não comporta nem a densidade mínima"
    for _ in range(18):
        mid = (lo + hi) / 2
        r = pack(mid)
        if r:
            lo, best = mid, r
        else:
            hi = mid
    for p in parts:
        p.region = p.name
    return best, lo
