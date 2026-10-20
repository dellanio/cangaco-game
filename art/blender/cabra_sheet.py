"""Cabra de Gibão — pré-render HP-C (D-030, AD-V2-08..10): 8 direções × estados, sobre a câmera canônica de cada perfil (iso e pianco34).

Uso (Blender 5.2 headless ou módulo bpy 5.2.2):
  blender -b --factory-startup --python repo/art/blender/cabra_sheet.py -- --out repo/art/blender/out/sheet --public repo/public/sprites
Gera, por perfil: `cabra-<perfil>.png` (atlas RGBA ≤ 2048²), `cabra-<perfil>.json` (quadros, pivô, tempos), máscaras de ID e `sheet_report.json`.

Convenções (documentadas também em 30-build/correcoes/V2-REF-C1-DELTA.md):
  • Direção = orientação do ATOR relativa à vista (não ao mundo): S = olha para a câmera, SE = olha para baixo-direita da tela,
    E = direita, NE, N = de costas, NO, O, SO (sentido: S → SE → E ... = giro da frente para a direita da tela).
  • A câmera de render é a do perfil (golden-scene/camera.json): a MESMA direção de visada; o ator é girado em torno de Y (nunca espelhado).
  • Pivô comum = ponto do chão sob o ator (origem), no mesmo pixel em todos os quadros; ppu fixo por perfil (px por unidade de tela, sem autozoom).
  • Material emissivo (sem luz, sem sombra solar), Standard view transform, fundo transparente. RGB dilatado nas bordas transparentes depois.
Só lê golden-scene/*.json e grava dentro do projeto; sem rede, sem subprocess.
"""
from __future__ import annotations

import argparse
import hashlib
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
from mathutils import Vector  # noqa: E402

import blkit as K  # noqa: E402
import cabra as C  # noqa: E402
import cabra_model as M  # noqa: E402

REPO = os.path.abspath(os.path.join(HERE, "..", ".."))
DIRS = ["S", "SE", "E", "NE", "N", "NO", "O", "SO"]

# ----------------------------------------------------------------- amostras por ação (tempo da apresentação, s)
# Fonte (axe_fighter): parado 1 · andar 8 · atacar 8 · morrer 12 quadros. Aqui o orçamento de 2048² com quadros de ~156 px fixa 21 quadros/direção.
SAMPLES = {
    "parado": dict(times=[0.0, 1.0], period=2.0, loop=True),                                  # respiração de 1 % em 2000 ms
    "andar": dict(times=[i * 0.64 / 8 for i in range(8)], period=0.64, loop=True),            # 8 quadros / 640 ms (igual à fonte)
    "atacar": dict(times=[0.0, 0.06, 0.10, 0.15, 0.22, 0.29], period=0.30, loop=False),       # guarda · antecipação 60 ms · extensão · retorno
    "morrer": dict(times=[0.0, 0.175, 0.35, 0.525, 0.70], period=0.70, loop=False),           # último quadro = cadáver assentado, retido
}

# ----------------------------------------------------------------- camada de apresentação por vista (parâmetros declarados; H01/H02)
# Aplicada ao MESMO modelo, em deformação de vértices do chapéu (rígida + abertura frontal da aba), pesada por quanto a face aponta para a câmera.
# Nada de PNG esticado, nada de tamanho total diferente por vista; o ator não muda de altura (a copa só gira em torno da nuca).
PRES = dict(
    tilt_extra=0.35,        # rad: copa+aba giram para trás em torno da nuca (frente sobe) × visibilidade frontal
    brim_cut=0.90,          # fração do comprimento frontal da aba removida (aba frontal encurta, pontas laterais ficam) × visibilidade frontal
    brim_front_lift=0.05,   # u: a borda frontal restante sobe
    hat_yaw=1.0,            # fração do ângulo da vista que a copa+aba giram de volta em Y (largura da aba constante entre S e SE)
    notch_w=1.3,             # rad: meia-largura angular do rebaixo frontal da aba
    brim_depth=0.0,         # alargamento da aba na direção frente-trás ∝ sen(ângulo da vista): aba redonda lê larga em vista oblíqua (SE)
    crown_scale=1.0,        # escala vertical da copa em torno da base (conjunto cabeça+chapéu dentro de 19–23 px)
    blade_roll=0.8,         # rad: giro da lâmina em torno do próprio eixo × sen(ângulo da vista)
    face_push=0.0,          # u: plano de pele avança para a frente (apenas cabeça, não muda altura)
)


def load_blade_comp(path=None):
    """Compensação H04b do osso `weapon` por (perfil, direção, estado, amostra), gerada por cabra_blade.py (busca numérica; parâmetros declarados em blade_comp.json)."""
    path = path or os.path.join(HERE, "blade_comp.json")
    return json.load(open(path, encoding="utf-8")) if os.path.exists(path) else {}


BLADE_COMP = load_blade_comp()


def parse():
    ap = argparse.ArgumentParser()
    ap.add_argument("--out", default=os.path.join(HERE, "out", "sheet"))
    ap.add_argument("--public", default=os.path.join(REPO, "public", "sprites"))
    ap.add_argument("--profiles", default="iso,pianco34")
    ap.add_argument("--atlas", type=int, default=2048)
    ap.add_argument("--samples", type=int, default=32)
    ap.add_argument("--src-atlas", type=int, default=1024)
    ap.add_argument("--ppu", default="", help="ex.: iso=76,pianco34=100 (px por unidade de tela); vazio = automático (maior que cabe)")
    ap.add_argument("--only-dirs", default="")
    ap.add_argument("--only-states", default="")
    ap.add_argument("--no-ids", action="store_true")
    ap.add_argument("--sweep", default="", help="JSON: lista de overrides de PRES; renderiza cada um em out/swNN")
    ap.add_argument("--preview", action="store_true", help="não empacota; só grava quadros soltos")
    ap.add_argument("--prm", default="", help="JSON com overrides de cabra_model.PRM (parâmetros de forma)")
    ap.add_argument("--pres", default="", help="JSON com overrides de PRES")
    ap.add_argument("--blade-comp", default="", help="JSON alternativo de compensação do facão (padrão: blade_comp.json; 'none' desliga)")
    ap.add_argument("--walk-amp", type=float, default=0.37)
    return ap.parse_args(K.script_args())


# ----------------------------------------------------------------- câmera do perfil
def profile_camera(name, target="desktop"):
    cam = json.load(open(os.path.join(REPO, "golden-scene", "camera.json"), encoding="utf-8"))
    return cam["targets"][target]["presets"][name]


def view_basis(preset):
    pos = np.array(preset["position"], float); tgt = np.array(preset["target"], float)
    f = tgt - pos; f /= np.linalg.norm(f)
    r = np.cross(f, [0, 1, 0]); r /= np.linalg.norm(r)
    return f, r


def dir_yaws(preset):
    """Guinada (rad, convenção do jogo: frente = (sinθ, cosθ) em (x,z)) do ator para cada uma das 8 direções relativas à vista."""
    f, r = view_basis(preset)
    c = -np.array([f[0], 0.0, f[2]]); c /= np.linalg.norm(c)           # horizontal: do alvo para a câmera
    rh = np.array([r[0], 0.0, r[2]]); rh /= np.linalg.norm(rh)         # direita da tela no chão
    yaws = {}
    for k, nm in enumerate(DIRS):
        a = math.radians(45 * k)
        fw = c * math.cos(a) + rh * math.sin(a)                         # S → SE: gira da câmera para a direita da tela
        yaws[nm] = math.atan2(fw[0], fw[2])
    return yaws, c, rh


def setup_render(res_x, res_y, samples):
    sc = bpy.context.scene
    sc.render.engine = "CYCLES"
    cy = sc.cycles
    cy.device = "CPU"; cy.samples = samples; cy.use_denoising = False
    cy.max_bounces = 0; cy.film_exposure = 1.0
    cy.filter_width = 1.5
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = res_x, res_y, 100
    sc.render.image_settings.file_format = "PNG"
    sc.render.image_settings.color_mode = "RGBA"
    sc.render.image_settings.color_depth = "8"
    sc.view_settings.view_transform = "Standard"
    sc.view_settings.look = "None"
    sc.view_settings.exposure = 0.0
    sc.view_settings.gamma = 1.0
    sc.display_settings.display_device = "sRGB"
    sc.render.dither_intensity = 0.0
    sc.render.threads_mode = "AUTO"


def make_camera(preset, W, H, ppu, pivot_xy):
    f, _ = view_basis(preset)
    cam = bpy.data.cameras.new("cam")
    cam.type = "ORTHO"
    cam.sensor_fit = "HORIZONTAL"
    cam.ortho_scale = W / ppu
    cam.clip_start, cam.clip_end = 0.1, 200.0
    ob = bpy.data.objects.new("cam", cam)
    bpy.context.scene.collection.objects.link(ob)
    d = K.g2b(f)
    ob.location = -d * 40.0
    ob.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
    px, py = pivot_xy                                                   # py contado do topo
    cam.shift_x = 0.5 - px / W
    cam.shift_y = (0.5 - (H - py) / H) * H / W
    bpy.context.scene.camera = ob
    return ob


# ----------------------------------------------------------------- materiais: albedo emissivo e ID plano
def emission_material(png):
    mat = bpy.data.materials.new("cabra_emit")
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(os.path.abspath(png), check_existing=False)
    tex.image.colorspace_settings.name = "sRGB"
    tex.interpolation = "Cubic"
    nt.links.new(tex.outputs["Color"], em.inputs["Color"])
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    em.inputs["Strength"].default_value = 1.0
    return mat


def id_material():
    mat = bpy.data.materials.new("cabra_ids")
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    at = nt.nodes.new("ShaderNodeAttribute")
    at.attribute_name = "pid"
    sc = nt.nodes.new("ShaderNodeMath"); sc.operation = "DIVIDE"; sc.inputs[1].default_value = 255.0
    cm = nt.nodes.new("ShaderNodeCombineColor")
    nt.links.new(at.outputs["Fac"], sc.inputs[0])
    for i in range(3):
        nt.links.new(sc.outputs[0], cm.inputs[i])
    nt.links.new(cm.outputs[0], em.inputs["Color"])
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    return mat


# ----------------------------------------------------------------- deformação de apresentação
def rot_x_about(pts, pv, ang):
    c_, s_ = math.cos(ang), math.sin(ang)
    Rx = np.array([[1, 0, 0], [0, c_, -s_], [0, s_, c_]])
    return (pts - pv) @ Rx.T + pv


def front_visibility(k):
    """Quanto a face do ator aponta para a câmera: 1 em S, cos 45° em SE/SO, 0 de lado em diante."""
    return float(min(1.0, max(0.0, math.cos(math.radians(45 * k)) * 1.4)))


def present(base, offs, names, k, pres):
    """Aplica a camada de apresentação à cópia dos vértices (coordenadas do jogo). Devolve nova matriz (n,3)."""
    v = base.copy()
    vis = front_visibility(k)
    if vis <= 0:
        return v
    idx = {nm: (offs[i], offs[i + 1]) for i, nm in enumerate(names)}
    pv = np.array([0.0, M.PRM["hat_y"], -0.03])
    # aba: encurta a metade frontal (z > centro) e levanta a borda restante; depois gira copa+aba
    b0, b1 = idx["brim"]
    zc = 0.045
    bv = v[b0:b1]
    sn = abs(math.sin(math.radians(45 * k)))
    bv[:, 2] = zc + (bv[:, 2] - zc) * (1 + pres["brim_depth"] * sn)
    cv = v[idx["crown"][0]:idx["crown"][1]]
    cv[:, 1] = M.PRM["hat_y"] + (cv[:, 1] - M.PRM["hat_y"]) * (1 - (1 - pres["crown_scale"]) * (1 if vis > 0 else 0))
    v[idx["crown"][0]:idx["crown"][1]] = cv
    # rebaixo frontal aberto: o arco frontal da aba (±notch_w rad em torno da frente) encolhe radialmente; as pontas laterais (U) ficam
    dx, dz = bv[:, 0], bv[:, 2] - zc
    r = np.hypot(dx, dz); th = np.arctan2(dx, dz)
    win = np.exp(-(np.abs(th) / max(1e-3, pres["notch_w"])) ** 4)
    rin = 0.20
    f = np.where(r > rin, 1 - pres["brim_cut"] * vis * win * np.clip((r - rin) / 0.12, 0, 1), 1.0)
    rn = np.where(r > rin, rin + (r - rin) * f, r)
    ratio = np.where(r > 1e-6, rn / np.maximum(r, 1e-6), 1.0)
    front = np.clip(dz, 0, None)
    bv[:, 0] = dx * ratio
    bv[:, 2] = zc + dz * ratio
    rel = np.clip(front / max(1e-6, M.PRM["hat_front"] * (1 + pres["brim_depth"] * sn)), 0, 1) * win
    bv[:, 1] += pres["brim_front_lift"] * vis * rel
    v[b0:b1] = bv
    tilt = pres["tilt_extra"] * vis
    for nm in ("crown", "brim"):
        a, b = idx[nm]
        v[a:b] = rot_x_about(v[a:b], pv, -tilt)
    # compensação de guinada do chapéu: a copa+aba giram de volta em Y (fração `hat_yaw` do ângulo da vista) para a aba larga continuar larga em vista oblíqua
    phi = ((45 * k + 180) % 360) - 180
    taper = float(min(1.0, max(0.0, 1.6 * math.cos(math.radians(phi)))))
    dyaw = -pres["hat_yaw"] * math.radians(phi) * taper
    if abs(dyaw) > 1e-6:
        cy_, sy_ = math.cos(dyaw), math.sin(dyaw)
        Ry = np.array([[cy_, 0, sy_], [0, 1, 0], [-sy_, 0, cy_]])
        pc = np.array([0.0, 0.0, 0.045])
        for nm in ("crown", "brim"):
            a, b = idx[nm]
            v[a:b] = (v[a:b] - pc) @ Ry.T + pc
    # giro da lâmina em torno do próprio eixo (mão→ponta), ∝ sen(ângulo da vista): a face larga e clara continua voltada para a câmera em vista oblíqua (H04, banda 3–5 px)
    roll = pres["blade_roll"] * math.sin(math.radians(45 * k))
    if abs(roll) > 1e-6:
        dd, _, _ = M.blade_frame(M.PRM["blade_dir"])
        grip = np.array(M.RIG["handW"]) + np.array([0, 0, 0.015])
        K_ = np.array([[0, -dd[2], dd[1]], [dd[2], 0, -dd[0]], [-dd[1], dd[0], 0]])
        Rr = np.eye(3) + math.sin(roll) * K_ + (1 - math.cos(roll)) * (K_ @ K_)
        for nm in ("blade", "handle"):
            a, b = idx[nm]
            v[a:b] = (v[a:b] - grip) @ Rr.T + grip
    if pres["face_push"]:
        a, b = idx["head"]
        hv = v[a:b]
        hv[:, 2] += pres["face_push"] * vis * np.clip((hv[:, 2] - 0.0) / 0.14, 0, 1) * np.clip((hv[:, 1] - 1.72) / 0.2, 0, 1)
        v[a:b] = hv
    return v


def set_rest_verts(obj, verts):
    obj.data.vertices.foreach_set("co", np.array([tuple(K.g2b(p)) for p in verts], dtype=np.float32).reshape(-1))
    obj.data.update()


# ----------------------------------------------------------------- render
def render_to(path):
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


def dilate_rgb(rgba, iters=6):
    """Dilata o RGB das bordas para os pixels transparentes vizinhos (alfa intacto) — sem halo no filtro linear/mips."""
    rgb = rgba[..., :3].astype(np.float32); a = rgba[..., 3]
    known = a > 0
    for _ in range(iters):
        if known.all():
            break
        acc = np.zeros_like(rgb); cnt = np.zeros(a.shape, np.float32)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (1, 1), (1, -1), (-1, 1), (-1, -1)):
            k2 = np.roll(known, (dy, dx), axis=(0, 1))
            rg = np.roll(rgb, (dy, dx), axis=(0, 1))
            acc += rg * k2[..., None]; cnt += k2
        take = (~known) & (cnt > 0)
        rgb[take] = acc[take] / cnt[take][:, None]
        known = known | take
    out = rgba.copy()
    out[..., :3] = np.clip(rgb + 0.5, 0, 255).astype(np.uint8)
    return out


def main():
    from PIL import Image
    a = parse()
    t0 = time.time()
    global BLADE_COMP
    if a.blade_comp == "none":
        BLADE_COMP = {}
    elif a.blade_comp:
        BLADE_COMP = load_blade_comp(a.blade_comp)
    pres = dict(PRES)
    if a.pres:
        pres.update(json.loads(a.pres))
    C.WALK_AMP = a.walk_amp
    os.makedirs(a.out, exist_ok=True)
    K.reset_scene()
    bpy.context.scene.render.fps = C.FPS

    # ---- modelo + atlas pintado (mesma receita do GLB; só o albedo do render muda o material)
    if a.prm:
        M.PRM.update(json.loads(a.prm))
    parts = M.build_parts()
    normals = K.weld_normals(parts)
    aos = K.vertex_ao(parts, normals)
    regions, density = K.auto_layout(parts, size=a.src_atlas, pad=8 if a.src_atlas >= 1024 else 4)
    atlas = K.Atlas(a.src_atlas, regions, pad=8 if a.src_atlas >= 1024 else 4)
    img, cover = atlas.bake(parts, normals, aos, M.make_painters())
    png = os.path.join(a.out, "cabra_atlas.png")
    K.write_png(png, img)
    obj, verts, tris, offs = K.build_blender_mesh("cabra", parts, atlas, png)
    names = [p.name for p in parts]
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
    # ID por parte (atributo de vértice) para as máscaras
    pid_groups = {"torso": 1, "pelvis": 1, "scarf": 2, "neck": 12, "head": 3, "brow": 3, "earW": 13, "earO": 13, "nose": 3, "crown": 4, "brim": 5,
                  "armW": 6, "armO": 6, "gloveW": 7, "gloveO": 7, "legW": 8, "legO": 8, "bootshaftW": 9, "bootshaftO": 9, "footW": 9, "footO": 9, "handle": 10, "blade": 11}
    pid = np.concatenate([np.full(p.n, pid_groups.get(p.name, 15), np.float32) for p in parts])
    at = obj.data.attributes.new("pid", "FLOAT", "POINT")
    at.data.foreach_set("value", pid)
    mat_albedo = emission_material(png)
    mat_ids = id_material()
    obj.data.materials.clear()
    obj.data.materials.append(mat_albedo)

    base_verts = verts.copy()
    only_dirs = [s for s in a.only_dirs.split(",") if s] or DIRS
    only_states = [s for s in a.only_states.split(",") if s] or list(SAMPLES)
    profiles = [p for p in a.profiles.split(",") if p]
    # ---- poses por amostra + chão por pose (uma vez, sem apresentação: mesma altura em todas as direções)
    clip_fn = {"parado": C.pose_idle, "andar": C.pose_walk, "atacar": C.pose_attack, "morrer": C.pose_die}
    pose_list = []          # (state, i, t, d, rr, ground)
    for st in only_states:
        for i, t in enumerate(SAMPLES[st]["times"]):
            d, rr = clip_fn[st](t)
            C.apply_pose(arm, d, rr); bpy.context.view_layer.update()
            z = C.mesh_min_z(obj)
            ground = -z
            pose_list.append((st, i, t, d, rr, ground))
    print(f"modelo e poses prontos ({time.time() - t0:.0f}s), {len(pose_list)} poses")

    MARGIN = 5
    ppu_over = {}
    for kv in [s for s in a.ppu.split(",") if s]:
        k_, v_ = kv.split("=")
        ppu_over[k_] = float(v_)
    result = {}
    CUR = {"pres": pres}

    def run_pass(ptype, pdir, dirs_, cams, tag=None):
        """cams[estado] = (W, H, ppu, pivô). Um quadro por (direção, estado, amostra)."""
        out = {}
        obj.data.materials.clear()
        obj.data.materials.append(mat_albedo if ptype == "rgb" else mat_ids)
        def set_mode():
            if ptype == "rgb":
                bpy.context.scene.view_settings.view_transform = "Standard"
                bpy.context.scene.cycles.samples = a.samples
                bpy.context.scene.cycles.filter_width = 1.5
            else:
                bpy.context.scene.view_settings.view_transform = "Raw"
                bpy.context.scene.cycles.samples = 1
                bpy.context.scene.cycles.filter_width = 0.01
        for st in only_states:
            for k, dn in enumerate(DIRS):
                if dn not in dirs_:
                    continue
                Wc, Hc, ppu_c, piv_c = cams[(dn, st)]
                for ob_ in [o for o in bpy.data.objects if o.type == "CAMERA"]:
                    bpy.data.objects.remove(ob_)
                setup_render(Wc, Hc, 1)
                set_mode()
                make_camera(CUR["preset"], Wc, Hc, ppu_c, piv_c)
                set_rest_verts(obj, present(base_verts, offs, names, k, CUR["pres"]))
                arm.rotation_euler = (0, 0, CUR["yaws"][dn])
                for (st_, i, t, d, rr, ground) in pose_list:
                    if st_ != st:
                        continue
                    comp = BLADE_COMP.get(CUR.get("prof"), {}).get(dn, {}).get(st, {}).get(str(i))
                    if comp and any(comp):
                        d = dict(d); d["weapon"] = tuple(comp)
                    C.apply_pose(arm, d, rr, (0, ground, 0)); bpy.context.view_layer.update()
                    fp = os.path.join(pdir, f"{tag or ptype}-{dn}-{st}-{i:02d}.png")
                    render_to(fp)
                    out[(dn, st, i)] = fp
        return out

    def shelf(sizes, size):
        """sizes: lista de (chave, w, h) → posições (prateleiras por altura decrescente) ou None."""
        items = sorted(sizes, key=lambda t: (-t[2], -t[1]))
        x = y = rowh = 0
        pos = {}
        for key, w, h in items:
            if x + w > size:
                x = 0; y += rowh; rowh = 0
            if y + h > size or w > size:
                return None
            pos[key] = (x, y, w, h)
            x += w; rowh = max(rowh, h)
        return pos

    def render_all(pres, outdir):
        result = {}
        CUR["pres"] = pres
        for prof in profiles:
            preset_ = profile_camera(prof)
            yaws_, cvec, rvec = dir_yaws(preset_)
            CUR["preset"], CUR["yaws"], CUR["prof"] = preset_, yaws_, prof
            pdir = os.path.join(outdir, prof)
            os.makedirs(pdir, exist_ok=True)
            native_ppu = 720.0 / preset_["verticalSpan"]
            # ---- sonda: extensão (alfa) de TODAS as amostras × direções por estado, em unidades de tela relativas ao pivô
            PR = 60.0
            probe = {(dn, st): (800, 800, PR, (400, 400)) for st in only_states for dn in only_dirs}
            pr = run_pass("ids", pdir, only_dirs, probe, tag="probe")
            ext = {(dn, st): dict(T=0.0, B=0.0, L=0.0, R=0.0) for st in only_states for dn in only_dirs}
            for (dn, st, i), fp in pr.items():
                im = np.array(Image.open(fp))
                ys, xs = np.nonzero(im[..., 3] >= 8)
                e = ext[(dn, st)]
                e["T"] = max(e["T"], (400 - ys.min()) / PR); e["B"] = max(e["B"], (ys.max() + 1 - 400) / PR)
                e["L"] = max(e["L"], (400 - xs.min()) / PR); e["R"] = max(e["R"], (xs.max() + 1 - 400) / PR)
                os.remove(fp)

            def layout(p):
                cams_, sizes = {}, []
                for st in only_states:
                  for dn in only_dirs:
                    e = ext[(dn, st)]
                    w = int(math.ceil((e["L"] + e["R"]) * p)) + 2 * MARGIN
                    h = int(math.ceil((e["T"] + e["B"]) * p)) + 2 * MARGIN
                    piv = (MARGIN + e["L"] * p, MARGIN + e["T"] * p)
                    cams_[(dn, st)] = (w, h, p, piv)
                    for i in range(len(SAMPLES[st]["times"])):
                        sizes.append(((dn, st, i), w, h))
                return cams_, shelf(sizes, a.atlas)
            if prof in ppu_over:
                p_sel = ppu_over[prof]
            else:
                p_sel = native_ppu * 1.5
                while p_sel > 10 and layout(p_sel)[1] is None:
                    p_sel = round(p_sel - 0.25, 2)
            cams, lay = layout(p_sel)
            assert lay is not None, "atlas não comporta"
            print(prof, "ppu", p_sel, "nativo", round(native_ppu, 2))
            frames = run_pass("rgb", pdir, only_dirs, cams)
            if not a.no_ids:
                run_pass("ids", pdir, only_dirs, cams)
            result[prof] = dict(ppu=p_sel, native_ppu=native_ppu, cams={f"{k[0]}/{k[1]}": dict(w=v[0], h=v[1], pivot=[round(v[3][0], 2), round(v[3][1], 2)]) for k, v in cams.items()}, layout=lay, extents={f"{k[0]}/{k[1]}": {kk: round(vv, 3) for kk, vv in v.items()} for k, v in ext.items()},
                                yaws={k: round(v, 5) for k, v in yaws_.items()}, cam_horizontal_to_camera=[round(float(x), 5) for x in cvec],
                                screen_right_horizontal=[round(float(x), 5) for x in rvec])
            if not a.preview:
                pack(a, prof, pdir, frames, result[prof], only_dirs, only_states)
        json.dump(dict(result={k: {kk: vv for kk, vv in v.items() if kk != "layout"} for k, v in result.items()}, pres=pres, tempo_s=round(time.time() - t0, 1)), open(os.path.join(outdir, "sheet_run.json"), "w"), indent=1)
        print("renders prontos", round(time.time() - t0), "s")

    if a.sweep:
        for n_, pr_ in enumerate(json.load(open(a.sweep))):
            pp = dict(PRES); pp.update(pr_)
            render_all(pp, os.path.join(a.out, f"sw{n_:02d}"))
            json.dump(pp, open(os.path.join(a.out, f"sw{n_:02d}", "pres.json"), "w"))
    else:
        render_all(pres, a.out)


def pack(a, prof, pdir, frames, info, dirs_, states):
    """Empacota os quadros num atlas RGBA (prateleiras), RGB dilatado nas bordas transparentes; JSON com retângulos, pivô por estado e tempos."""
    from PIL import Image
    atl = np.zeros((a.atlas, a.atlas, 4), np.uint8)
    fr = {}
    n = 0
    for dn in DIRS:
        if dn not in dirs_:
            continue
        for st in SAMPLES:
            if st not in states:
                continue
            lst = []
            for i, t in enumerate(SAMPLES[st]["times"]):
                x, y, w, h = info["layout"][(dn, st, i)]
                im = np.array(Image.open(frames[(dn, st, i)]).convert("RGBA"))
                assert im.shape[0] == h and im.shape[1] == w, (im.shape, w, h)
                atl[y:y + h, x:x + w] = dilate_rgb(im, 6)
                lst.append(dict(i=i, t=round(t, 4), x=x, y=y, w=w, h=h))
                n += 1
            fr.setdefault(dn, {})[st] = lst
    pngp = os.path.join(pdir, f"cabra-{prof}.png")
    Image.fromarray(atl, "RGBA").save(pngp, optimize=True)
    meta = dict(version=1, profile=prof, atlas=dict(w=a.atlas, h=a.atlas, file=f"cabra-{prof}.png", premultipliedAlpha=False),
                ppu=info["ppu"], native_ppu=info["native_ppu"], state_cells=info["cams"], extents_u=info["extents"],
                dirs=DIRS, convention="S = ator olha para a câmera; SE = baixo-direita da tela; giro de S para a direita da tela. Ator girado em Y, nunca espelhado.",
                yaws=info["yaws"], cam_horizontal_to_camera=info["cam_horizontal_to_camera"], screen_right_horizontal=info["screen_right_horizontal"],
                samples={st: dict(period=SAMPLES[st]["period"], loop=SAMPLES[st]["loop"], times=SAMPLES[st]["times"]) for st in SAMPLES},
                frames=fr, quads=n, sha256=hashlib.sha256(open(pngp, "rb").read()).hexdigest(), bytes=os.path.getsize(pngp))
    json.dump(meta, open(os.path.join(pdir, f"cabra-{prof}.json"), "w"), indent=1, ensure_ascii=False)
    print(prof, "atlas", a.atlas, "quadros", n, "bytes", meta["bytes"])


if __name__ == "__main__":
    main()
