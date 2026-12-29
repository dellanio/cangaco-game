"""K-ARTE-CAPA-EM-3D — a capa do menu: a vila no fim da tarde, montada com os modelos do proprio jogo (predios, plantas e gente) e desenhada em 3D.

  blender -b -P tools/sertao/blender/gerar_capa.py -- <saida.png> [largura] [amostras]

A camera desce ao morro onde tres cabras olham a vila. O sol esta baixo, a oeste e ao fundo; a esquerda do quadro fica calma para o menu.
O acabamento (raios, veu da esquerda e JPEG) e de `tools/sertao/capa.py`.
"""
import math
import os
import random
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector, noise

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, AQUI)
from acervo_de_predios import PREDIOS  # noqa: E402
from casa import marcos  # noqa: E402
from gente import montar  # noqa: E402
from malha import CAMADAS, Malha, linear  # noqa: E402
from plantas import PLANTAS  # noqa: E402
import poses  # noqa: E402

TEXTURAS = os.path.normpath(os.path.join(AQUI, '..', '..', '..', 'public', 'sertao-novo', 'texturas'))
LADO = 512
PLANAS = {'pano', 'liso', 'metal', 'couro'}
NEVOA, NEVOA_LONGE = (.86, .47, .20, 1), 210.0
SOL = Vector((-.62, .74, .27)).normalized()  # para onde o sol esta
sorte = random.Random(26)


def camadas_do_atlas(arquivo, cor):
    im = bpy.data.images.load(os.path.join(TEXTURAS, arquivo))
    if not cor: im.colorspace_settings.name = 'Non-Color'
    px = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(px)
    return px.reshape(im.size[1], im.size[0], 4)


def materiais():
    cor, relevo = camadas_do_atlas('materia-cor.webp', True), camadas_do_atlas('materia-relevo.webp', False)
    feitos = {}
    for i, nome in enumerate(CAMADAS):
        base = cor.shape[0] - (i + 1) * LADO
        def imagem(px, tipo):
            im = bpy.data.images.new(f'{nome}-{tipo}', LADO, LADO, alpha=True, float_buffer=False)
            im.colorspace_settings.name = 'sRGB' if tipo == 'cor' else 'Non-Color'
            im.pixels.foreach_set(px.ravel()); im.update()
            return im
        c, r = cor[base:base + LADO].copy(), relevo[base:base + LADO].copy()
        if nome == 'ramo': c[..., 3] = np.clip((r[..., 1] - .4) * 5, 0, 1)
        m = bpy.data.materials.new(nome); m.use_nodes = True; n, liga = m.node_tree.nodes, m.node_tree.links
        p = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
        tex = n.new('ShaderNodeTexImage'); tex.image = imagem(c, 'cor')
        tom = n.new('ShaderNodeVertexColor'); tom.layer_name = 'tom'
        vezes = n.new('ShaderNodeMix'); vezes.data_type, vezes.blend_type = 'RGBA', 'MULTIPLY'; vezes.inputs[0].default_value = 1
        liga.new(tex.outputs[0], vezes.inputs[6]); liga.new(tom.outputs[0], vezes.inputs[7])
        bando = n.new('ShaderNodeMix'); bando.data_type = 'RGBA'; liga.new(tom.outputs[1], bando.inputs[0]); liga.new(vezes.outputs[2], bando.inputs[6]); bando.inputs[7].default_value = (*linear('#a8231c'), 1)
        liga.new(bando.outputs[2], p.inputs['Base Color'])
        p.inputs['Roughness'].default_value = .45 if nome == 'metal' else .85
        p.inputs['Metallic'].default_value = .6 if nome == 'metal' else 0
        if nome == 'pano': liga.new(bando.outputs[2], p.inputs['Emission Color']); p.inputs['Emission Strength'].default_value = .10  # o pano deixa a luz passar
        if nome not in PLANAS and nome != 'ramo':
            b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value, b.inputs['Distance'].default_value = .5, .03
            cinza = n.new('ShaderNodeRGBToBW'); liga.new(tex.outputs[0], cinza.inputs[0]); liga.new(cinza.outputs[0], b.inputs['Height']); liga.new(b.outputs[0], p.inputs['Normal'])
        if nome == 'ramo': p.inputs['Transmission Weight'].default_value = 0; liga.new(tex.outputs[1], p.inputs['Alpha'])
        com_nevoa(m)
        feitos[nome] = m
    return feitos


def com_nevoa(m):
    """O ar da tarde: o que esta longe vai para a cor do ceu baixo."""
    n, liga = m.node_tree.nodes, m.node_tree.links
    saida = next(x for x in n if x.type == 'OUTPUT_MATERIAL'); antes = saida.inputs[0].links[0].from_socket
    d = n.new('ShaderNodeCameraData'); conta = n.new('ShaderNodeMath'); conta.operation = 'MULTIPLY'; conta.inputs[1].default_value = -1 / NEVOA_LONGE
    e = n.new('ShaderNodeMath'); e.operation = 'EXPONENT'; um = n.new('ShaderNodeMath'); um.operation = 'SUBTRACT'; um.inputs[0].default_value = 1
    raio = n.new('ShaderNodeLightPath'); so = n.new('ShaderNodeMath'); so.operation = 'MULTIPLY'
    liga.new(d.outputs['View Distance'], conta.inputs[0]); liga.new(conta.outputs[0], e.inputs[0]); liga.new(e.outputs[0], um.inputs[1]); liga.new(um.outputs[0], so.inputs[0]); liga.new(raio.outputs['Is Camera Ray'], so.inputs[1])
    ar = n.new('ShaderNodeEmission'); ar.inputs[0].default_value = NEVOA; ar.inputs[1].default_value = 1
    mistura = n.new('ShaderNodeMixShader'); alvo = so.outputs[0]
    alfa = next((x for x in n if x.type == 'BSDF_PRINCIPLED'), None)
    if alfa is not None and alfa.inputs['Alpha'].links:  # o recorte da folha continua furado no ar
        corta = n.new('ShaderNodeMath'); corta.operation = 'MULTIPLY'; liga.new(alvo, corta.inputs[0]); liga.new(alfa.inputs['Alpha'].links[0].from_socket, corta.inputs[1]); alvo = corta.outputs[0]
    liga.new(alvo, mistura.inputs[0]); liga.new(antes, mistura.inputs[1]); liga.new(ar.outputs[0], mistura.inputs[2]); liga.new(mistura.outputs[0], saida.inputs[0])


def em_malha(nome, faces, mats, mover=None):
    """As faces do jogo viram uma malha do Blender, com o tom e a oclusao por vertice."""
    ps, fs, uvs, tons, ns, quais = [], [], [], [], [], []
    for f in faces:
        b = len(ps); pontos = [p if mover is None else mover(p, o) for p, o in zip(f['p'], f.get('ossos', f['p']))]
        ps += [tuple(p) for p in pontos]; fs.append(tuple(range(b, len(ps)))); uvs += [tuple(u) for u in f['uv']]; quais.append(f['mat'])
        # o corpo da gente troca de cor por marca, na tela: aqui vale o tom de fabrica
        for i in range(len(pontos)):
            ao = f['ao'][i] if 'ao' in f else 1
            tons.append((*(min(4, k * (.45 + .55 * ao)) for k in f['tom']), f['time'])); ns.append(tuple(f['n'][i]))
    me = bpy.data.meshes.new(nome); me.from_pydata(ps, [], fs)
    uv = me.uv_layers.new(name='uv'); uv.data.foreach_set('uv', [x for u in uvs for x in u])
    cor = me.color_attributes.new('tom', 'FLOAT_COLOR', 'CORNER'); cor.data.foreach_set('color', [x for t in tons for x in t])
    usados = sorted(set(quais))
    for u in usados: me.materials.append(mats[CAMADAS[u]])
    me.polygons.foreach_set('material_index', [usados.index(q) for q in quais])
    if mover is None and len(me.loops) == len(ns): me.shade_smooth(); me.normals_split_custom_set(ns)
    return me


def por(me, x, y, z=0.0, giro=0.0, escala=1.0):
    o = bpy.data.objects.new(me.name, me); o.location = (x, y, z); o.rotation_euler.z = giro; o.scale = (escala,) * 3; bpy.context.collection.objects.link(o)
    return o


def predio(ident, mats):
    largo, fundo, desenhar = PREDIOS[ident]; m = Malha(ident, 0); desenhar(m); marcos(m, largo, fundo); m.entortar(); m.oclusao(raios=20)
    return em_malha(ident, [f for f in m.faces if f['obra'][0] <= 1 <= f['obra'][1]], mats)


def planta(ident, mats):
    m = Malha(ident, 0); PLANTAS[ident][0](m); m.oclusao(raios=12, alcance=.5)
    return em_malha(ident, m.faces, mats)


def pessoa(ident, postura, mats):
    m, _r = montar(ident, 0)
    matrizes = [a @ Matrix.Translation(-p) for a, p in zip(poses.ossos_da_pose(postura), poses.PIVO)]
    for f in m.faces: f['parte'] = 0; f['obra'] = (0, 9.0)
    m.oclusao(raios=20, alcance=.22)
    return em_malha(ident, m.faces, mats, lambda p, o: (matrizes[o[0]] @ p) * o[2] + (matrizes[o[1]] @ p) * (1 - o[2]))


# ------------------------------------------------------------------ o lugar (x = leste, y = norte; a vila em volta da origem)
LAGO = (17.0, 15.0, 8.5, 3.4)
MORRO = (5.4, -27.6)
RUAS = [((-15, 0), (17, 0)), ((-5, 9), (-5, -10)), ((3, 6), (3, -13)), ((-12, 6), (6, 6)), ((3, -11), (6, -18)), ((-9, -6), (10, -6))]


def degrau(a, b, x): k = min(1, max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k)


def altura(x, y):
    d = math.hypot(x, y * .9); solto = degrau(15, 34, d)
    h = noise.fractal(Vector((x * .045, y * .045, 3)), 1, 2, 5) * 2.0 * solto + noise.fractal(Vector((x * .3, y * .3, 7)), 1, 2, 3) * .07
    lago = math.hypot((x - LAGO[0]) / LAGO[2], (y - LAGO[1]) / LAGO[3]); h = h * degrau(1, 1.7, lago) - .55 * (1 - degrau(.8, 1.15, lago))
    m = math.hypot((x - MORRO[0]) / 9.5, (y - MORRO[1]) / 6.5)
    if m < 1: h += 6.6 * (1 - degrau(.38, 1, m)) * (1 + .12 * noise.noise(Vector((x * .5, y * .5, 1))))
    return h


def distancia_da_rua(x, y):
    p, menor = Vector((x, y)), 99
    for a, b in RUAS:
        a, b = Vector(a), Vector(b); d = b - a; t = min(1, max(0, (p - a).dot(d) / d.length_squared)); menor = min(menor, (p - a - d * t).length)
    return menor + .35 * noise.noise(Vector((x * .8, y * .8, 0)))


def chao(mats):
    """Malha fina perto e larga longe, com os tres chaos do jogo misturados por ruido."""
    def eixo(perto, longe, n, m): return [-longe + (longe - perto) * i / m for i in range(m)] + [-perto + 2 * perto * i / n for i in range(n)] + [perto + (longe - perto) * i / m for i in range(m + 1)]
    xs, ys = eixo(36, 420, 270, 60), eixo(36, 420, 270, 60)
    ps = [(x, y, altura(x, y)) for y in ys for x in xs]; L = len(xs)
    me = bpy.data.meshes.new('chao'); me.from_pydata(ps, [], [(j * L + i, j * L + i + 1, (j + 1) * L + i + 1, (j + 1) * L + i) for j in range(len(ys) - 1) for i in range(L - 1)]); me.shade_smooth()
    cor = me.color_attributes.new('mistura', 'FLOAT_COLOR', 'POINT')
    dados = []
    for x, y, _z in ps:
        mato = degrau(-.1, .42, noise.fractal(Vector((x * .09, y * .09, 11)), 1, 2, 5)) * (.45 + .55 * degrau(12, 26, math.hypot(x, y)))
        if math.hypot((x - MORRO[0]) / 9.5, (y - MORRO[1]) / 6.5) < 1: mato *= .35
        lago = math.hypot((x - LAGO[0]) / LAGO[2], (y - LAGO[1]) / LAGO[3])
        dados += [1 - degrau(.45, 1.15, distancia_da_rua(x, y)), max(mato, .9 * (1 - degrau(1.1, 1.8, lago))), 1 - degrau(.95, 1.25, lago), 1]
    cor.data.foreach_set('color', dados)
    m = bpy.data.materials.new('chao'); m.use_nodes = True; n, liga = m.node_tree.nodes, m.node_tree.links; p = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    onde = n.new('ShaderNodeNewGeometry').outputs['Position']; peso = n.new('ShaderNodeVertexColor'); peso.layer_name = 'mistura'; parte = n.new('ShaderNodeSeparateColor'); liga.new(peso.outputs[0], parte.inputs[0])
    def textura(nome, repete):
        esc = n.new('ShaderNodeVectorMath'); esc.operation = 'SCALE'; esc.inputs[3].default_value = 1 / repete; liga.new(onde, esc.inputs[0])
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images[f'{nome}-cor']; liga.new(esc.outputs[0], t.inputs[0]); return t.outputs[0]
    def misturar(a, b, k):
        x = n.new('ShaderNodeMix'); x.data_type = 'RGBA'; liga.new(k, x.inputs[0]); liga.new(a, x.inputs[6]); liga.new(b, x.inputs[7]); return x.outputs[2]
    tudo = misturar(textura('terra', 3.1), textura('capim', 2.6), parte.outputs[1]); tudo = misturar(tudo, textura('estrada', 2.3), parte.outputs[0]); tudo = misturar(tudo, textura('lama', 2.5), parte.outputs[2])
    largo = n.new('ShaderNodeTexNoise'); largo.inputs['Scale'].default_value = .16; largo.inputs['Detail'].default_value = 6; liga.new(onde, largo.inputs['Vector'])
    rampa = n.new('ShaderNodeValToRGB'); rampa.color_ramp.elements[0].color, rampa.color_ramp.elements[1].color = (.62, .40, .27, 1), (1.25, 1.0, .78, 1); rampa.color_ramp.elements[0].position, rampa.color_ramp.elements[1].position = .3, .7
    liga.new(largo.outputs[0], rampa.inputs[0]); quente = n.new('ShaderNodeMix'); quente.data_type, quente.blend_type = 'RGBA', 'MULTIPLY'; quente.inputs[0].default_value = 1; liga.new(tudo, quente.inputs[6]); liga.new(rampa.outputs[0], quente.inputs[7])
    liga.new(quente.outputs[2], p.inputs['Base Color']); p.inputs['Roughness'].default_value = .95
    b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value, b.inputs['Distance'].default_value = .7, .06; cinza = n.new('ShaderNodeRGBToBW'); liga.new(tudo, cinza.inputs[0]); liga.new(cinza.outputs[0], b.inputs['Height']); liga.new(b.outputs[0], p.inputs['Normal'])
    com_nevoa(m); me.materials.append(m); por(me, 0, 0)
    # a agua do acude
    agua = bpy.data.materials.new('agua'); agua.use_nodes = True; q = next(x for x in agua.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); q.inputs['Base Color'].default_value = (.03, .05, .05, 1); q.inputs['Roughness'].default_value = .06
    o = agua.node_tree.nodes.new('ShaderNodeTexNoise'); o.inputs['Scale'].default_value = 5; bo = agua.node_tree.nodes.new('ShaderNodeBump'); bo.inputs['Strength'].default_value = .05; agua.node_tree.links.new(o.outputs[0], bo.inputs['Height']); agua.node_tree.links.new(bo.outputs[0], q.inputs['Normal']); com_nevoa(agua)
    a = bpy.data.meshes.new('agua'); a.from_pydata([(LAGO[0] + 1.2 * LAGO[2] * math.cos(math.tau * i / 64), LAGO[1] + 1.2 * LAGO[3] * math.sin(math.tau * i / 64), -.2) for i in range(64)], [], [tuple(range(64))]); a.materials.append(agua); por(a, 0, 0)


def chapada(cx, cy, largo, fundo, alto, semente):
    """Uma serra de topo chato, com a escarpa de pedra."""
    aneis = [(1.5, 0), (1.3, .16), (1.13, .40), (1.03, .62), (1.0, .66), (.965, .93), (.93, 1), (.5, 1.02), (0.01, 1.03)]; N = 220; ps = []
    for r, h in aneis:
        for i in range(N):
            a = math.tau * i / N; c, s = math.cos(a), math.sin(a)
            k = 1 + .22 * noise.fractal(Vector((c * 2 + semente, s * 2, 0)), 1, 2, 5) + (.035 * noise.noise(Vector((c * 22, s * 22, semente))) if .6 < h < 1 else 0)
            ps.append((cx + largo * r * k * c, cy + fundo * r * k * s, alto * (h + (.05 * noise.noise(Vector((c * 6, s * 6, semente))) if h > .5 else 0)) - .5))
    fs = [(j * N + i, j * N + (i + 1) % N, (j + 1) * N + (i + 1) % N, (j + 1) * N + i) for j in range(len(aneis) - 1) for i in range(N)]
    me = bpy.data.meshes.new('chapada'); me.from_pydata(ps, [], fs); me.shade_smooth()
    if 'serra' not in bpy.data.materials:
        m = bpy.data.materials.new('serra'); m.use_nodes = True; n, liga = m.node_tree.nodes, m.node_tree.links; p = next(x for x in n if x.type == 'BSDF_PRINCIPLED'); g = n.new('ShaderNodeNewGeometry'); sep = n.new('ShaderNodeSeparateXYZ'); liga.new(g.outputs['Normal'], sep.inputs[0])
        r = n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (.36, .15, .07, 1), (.12, .11, .045, 1); r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = .35, .72; liga.new(sep.outputs[2], r.inputs[0])
        t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = .5; t.inputs['Detail'].default_value = 8; liga.new(g.outputs['Position'], t.inputs['Vector']); b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = 1; b.inputs['Distance'].default_value = 1.2; liga.new(t.outputs[0], b.inputs['Height']); liga.new(b.outputs[0], p.inputs['Normal'])
        liga.new(r.outputs[0], p.inputs['Base Color']); p.inputs['Roughness'].default_value = 1; com_nevoa(m)
    me.materials.append(bpy.data.materials['serra']); por(me, 0, 0)


VILA = [  # (casa, x, y): a frente de cada uma para o sul, como no jogo
    ('storehouse', -2.2, 1.9), ('schoolhouse', 6.3, 2.0), ('marketplace', -9.2, 2.1), ('inn', 11.4, 2.2), ('church', 16.5, 3.4), ('bakery', -8.2, 7.8), ('town_hall', .2, 8.4), ('tannery', 7.6, 8.0),
    ('barracks', 16.8, -3.6), ('farm', -8.4, -2.3), ('mill', -1.6, -3.0), ('weapons_workshop', 6.6, -2.4), ('stables', 7.4, -8.2), ('woodcutters', -9.8, -8.6), ('butchers', -1.2, -8.8), ('quarry', -15.2, -4.2), ('swine_farm', -15.4, 5.4),
    ('fishermans', 9.6, 12.8), ('woodcutters', -3.2, 13.6), ('watchtower', 12.2, -9.6), ('sawmill', -16.2, .6)]


def main():
    args = sys.argv[sys.argv.index('--') + 1:]; saida, largura, amostras = os.path.abspath(args[0]), int(args[1]) if len(args) > 1 else 2560, int(args[2]) if len(args) > 2 else 96
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; mats = materiais(); chao(mats)
    for c in ((-120, 260, 80, 30, 20, 1), (30, 330, 120, 34, 17, 5), (150, 210, 72, 34, 33, 9), (-260, 300, 90, 34, 27, 13)): chapada(*c)
    casas = {}
    for ident, x, y in VILA:
        if ident not in casas: casas[ident] = predio(ident, mats)
        por(casas[ident], x, y, altura(x, y) - .01)
    nomes = ('juazeiro', 'umbuzeiro', 'arvore-seca', 'mandacaru', 'xique-xique', 'facheiro', 'macambira', 'capim', 'pedras', 'lajedo', 'milho-maduro'); mato = {k: planta(k, mats) for k in nomes}
    for i in range(5):
        for j in range(3): por(mato['milho-maduro'], -7.2 + i, -5.2 + j * .8 - .2, 0)
    def livre(x, y, folga):
        if math.hypot((x - LAGO[0]) / LAGO[2], (y - LAGO[1]) / LAGO[3]) < 1.18: return False
        if distancia_da_rua(x, y) < .9 + folga * .3: return False
        return all(abs(x - cx) > PREDIOS[k][0] / 2 + folga or abs(y - cy) > PREDIOS[k][1] / 2 + folga for k, cx, cy in VILA)
    def espalhar(quantas, escolha, dentro, fora, tamanho, folga=.5):
        feitas = 0
        while feitas < quantas:
            a, d = sorte.random() * math.tau, dentro + (fora - dentro) * math.sqrt(sorte.random()); x, y = d * math.cos(a), d * math.sin(a)
            if y < -25 or (y < -17 and sorte.random() < .8) or not livre(x, y, folga): feitas += .02; continue
            por(mato[sorte.choice(escolha)], x, y, altura(x, y) - .02, sorte.random() * math.tau, sorte.uniform(*tamanho)); feitas += 1
    espalhar(1500, ('juazeiro', 'umbuzeiro', 'juazeiro', 'arvore-seca', 'facheiro'), 26, 170, (.9, 1.6)); espalhar(90, ('juazeiro', 'umbuzeiro', 'arvore-seca', 'mandacaru', 'xique-xique'), 9, 30, (.8, 1.25)); espalhar(2600, ('capim', 'capim', 'macambira', 'pedras'), 4, 40, (.7, 1.3), .1)
    # o primeiro plano: os tres cabras no alto e o mato em volta deles
    cano, lamina = poses.pose(poses.CANO, giro=(0, 0, 0)), poses.pose(poses.LAMINA, maoD=(-.2, -.04, .44), giro=(0, 0, 0))
    for ident, postura, x, y, giro in (('crossbowman', cano, 2.7, -26.8, 196), ('bowman', poses.BODOQUE, 3.9, -25.6, 176), ('militia', lamina, 4.75, -27.3, 160)): por(pessoa(ident, postura, mats), x, y, altura(x, y) + .01, math.radians(giro), 1.5)
    for k, x, y, t in (('mandacaru', 7.4, -25.6, 1.15), ('xique-xique', 6.9, -27.7, .8), ('macambira', 2.1, -26.6, .9), ('macambira', 6.3, -26.0, 1.0), ('arvore-seca', 8.9, -23.6, 1.2), ('mandacaru', -1.9, -25.2, 1.0), ('lajedo', 2.4, -28.4, .9), ('pedras', 4.3, -28.3, .9), ('capim', 3.9, -27.9, 1.1), ('capim', 5.0, -26.3, 1.1), ('capim', 2.7, -25.9, 1.1), ('capim', 6.2, -28.2, 1.2), ('capim', .9, -26.7, 1.2), ('macambira', -.6, -26.8, 1.0)): por(mato[k], x, y, altura(x, y) - .02, sorte.random() * 6, t)
    # a camera, o sol e o ceu
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); s.collection.objects.link(cam); s.camera = cam; cam.data.lens, cam.data.clip_end = 28, 900
    cam.location = (1.4, -36, 12.2); cam.rotation_euler = (Vector((-4.6, 0, 4.4)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
    luz = bpy.data.lights.new('sol', 'SUN'); luz.energy, luz.angle, luz.color = 5.2, .02, (1, .66, .36); o = bpy.data.objects.new('sol', luz); o.rotation_euler = SOL.to_track_quat('Z', 'Y').to_euler(); s.collection.objects.link(o)
    # a claridade que volta do chao e do ceu atras de quem olha: sem ela, tudo de costas para o sol fica preto
    volta = bpy.data.lights.new('volta', 'SUN'); volta.energy, volta.angle, volta.color = 1.15, 1.2, (1, .82, .66); o = bpy.data.objects.new('volta', volta); o.rotation_euler = Vector((-.25, -.8, .6)).to_track_quat('Z', 'Y').to_euler(); s.collection.objects.link(o)
    mundo = bpy.data.worlds.new('ceu'); s.world = mundo; mundo.use_nodes = True; n, liga = mundo.node_tree.nodes, mundo.node_tree.links; fundo = next(x for x in n if x.type == 'BACKGROUND')
    direcao = n.new('ShaderNodeTexCoord').outputs['Generated']; sep = n.new('ShaderNodeSeparateXYZ'); liga.new(direcao, sep.inputs[0])
    r = n.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position, e[0].color = 0, NEVOA; e[1].position, e[1].color = .55, (.26, .30, .36, 1); meio = e.new(.13); meio.color = (.78, .56, .36, 1); alto = e.new(.28); alto.color = (.50, .44, .40, 1); liga.new(sep.outputs[2], r.inputs[0])
    ponto = n.new('ShaderNodeVectorMath'); ponto.operation = 'DOT_PRODUCT'; ponto.inputs[1].default_value = Vector((-.27, .95, .13)).normalized(); liga.new(direcao, ponto.inputs[0])
    halo = n.new('ShaderNodeValToRGB'); h = halo.color_ramp.elements; h[0].position, h[0].color = .80, (0, 0, 0, 1); h[1].position, h[1].color = 1, (.95, .62, .28, 1); k = h.new(.94); k.color = (.22, .13, .05, 1); liga.new(ponto.outputs[1], halo.inputs[0])
    estica = n.new('ShaderNodeVectorMath'); estica.operation = 'MULTIPLY'; estica.inputs[1].default_value = (2.2, 2.2, 13); liga.new(direcao, estica.inputs[0]); nuvem = n.new('ShaderNodeTexNoise'); nuvem.inputs['Scale'].default_value = 1.5; nuvem.inputs['Detail'].default_value = 7; liga.new(estica.outputs[0], nuvem.inputs['Vector'])
    corte = n.new('ShaderNodeValToRGB'); corte.color_ramp.elements[0].position, corte.color_ramp.elements[1].position = .50, .74; liga.new(nuvem.outputs[0], corte.inputs[0])
    comum = n.new('ShaderNodeMix'); comum.data_type = 'RGBA'; liga.new(corte.outputs[0], comum.inputs[0]); liga.new(r.outputs[0], comum.inputs[6]); comum.inputs[7].default_value = (.95, .60, .36, 1)
    soma = n.new('ShaderNodeMix'); soma.data_type, soma.blend_type = 'RGBA', 'ADD'; soma.inputs[0].default_value = 1; liga.new(comum.outputs[2], soma.inputs[6]); liga.new(halo.outputs[0], soma.inputs[7]); liga.new(soma.outputs[2], fundo.inputs[0]); fundo.inputs[1].default_value = .8
    v = s.render; v.engine = 'CYCLES'; s.cycles.samples, s.cycles.use_denoising, s.cycles.seed, s.cycles.max_bounces, s.cycles.transparent_max_bounces = amostras, True, 26, 4, 24
    v.resolution_x, v.resolution_y, v.resolution_percentage = largura, round(largura * 9 / 16), 100; s.view_settings.view_transform, s.view_settings.look = 'AgX', 'AgX - Punchy'; s.view_settings.exposure = .35
    v.image_settings.file_format = 'PNG'; v.filepath = saida; bpy.ops.render.render(write_still=True)


main()
