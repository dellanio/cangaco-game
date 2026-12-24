"""blender -b --factory-startup -P tools/sertao/blender/prancha.py -- <saida.png> [--nivel 0] [--px 110] [--contorno] [--obra 1.0] [id ...]

Prancha de forma: os predios do kit vistos da camera do jogo (52 graus, norte para cima), em barro pintado, antes de ir para a
tela. Serve para criticar volume e silhueta; a cor final e a do jogo.
"""
import argparse
import math
import os
import sys

import bpy

sys.path.insert(0, 'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b6/tools/sertao/blender')
from malha import CAMADAS, Malha, linear  # noqa: E402
from casa import marcos  # noqa: E402
from cenario import CENARIO
from plantas import PLANTAS
PREDIOS = {k: (0.1, 0.1, v[0]) for k, v in {**CENARIO, **PLANTAS}.items()}

MEDIA = {'pedra': '#8b8779', 'taipa': '#b48a62', 'cal': '#d8c8a8', 'pedra_seca': '#8f8b7e', 'tabua': '#7b5b40', 'tronco': '#684b35', 'telha': '#a2543c',
         'palha': '#b18e58', 'metal': '#7f8a90', 'couro': '#5d4132', 'terra': '#927552', 'areia': '#bcab89', 'lama': '#675745'}


def main():
    a = argparse.ArgumentParser()
    a.add_argument('saida'); a.add_argument('ids', nargs='*')
    a.add_argument('--nivel', type=int, default=0); a.add_argument('--px', type=int, default=110)
    a.add_argument('--contorno', action='store_true'); a.add_argument('--obra', type=float, default=1.0); a.add_argument('--colunas', type=int, default=5)
    o = a.parse_args(sys.argv[sys.argv.index('--') + 1:])
    ids = o.ids or list(PREDIOS)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cena = bpy.context.scene
    mat = bpy.data.materials.new('barro')
    passo_x, passo_y = 4.4, 4.6
    for i, ident in enumerate(ids):
        largo, fundo, desenhar = PREDIOS[ident]
        m = Malha(ident, o.nivel)
        desenhar(m); m.oclusao(raios=16)
        ps, faces, cores = [], [], []
        for f in m.faces:
            if o.obra < f['obra'][0] or o.obra > f['obra'][1]: continue
            b = len(ps)
            ps += [tuple(p) for p in f['p']]
            faces.append(tuple(range(b, len(ps))))
            nome = CAMADAS[f['mat']]
            base = (1, 1, 1) if nome in ('liso', 'pano') else linear(MEDIA.get(nome, '#ff00ff'))
            if f['time'] > 0.5: base, tom = linear('#d9b27a'), f['tom']
            else: tom = f['tom']
            for ao in f['ao']: cores.append((*(min(1.0, base[k] * tom[k] * (0.35 + 0.65 * ao)) for k in range(3)), 1.0))
        malha = bpy.data.meshes.new(ident)
        malha.from_pydata(ps, [], faces)
        cor = malha.color_attributes.new('cor', 'FLOAT_COLOR', 'CORNER')
        for k, c in enumerate(cores): cor.data[k].color = c if not o.contorno else (0, 0, 0, 1)
        malha.materials.append(mat)
        ob = bpy.data.objects.new(ident, malha)
        c, l = i % o.colunas, i // o.colunas
        ob.location = (c * passo_x, -l * passo_y, 0)
        cena.collection.objects.link(ob)
        # o lote, para conferir a faixa da porta
        q = bpy.data.meshes.new(ident + '-lote')
        x, y = largo / 2, fundo / 2
        q.from_pydata([(-x, -y, -0.01), (x, -y, -0.01), (x, y, -0.01), (-x, y, -0.01)], [], [(0, 1, 2, 3)])
        cl = q.color_attributes.new('cor', 'FLOAT_COLOR', 'CORNER')
        for k in range(4): cl.data[k].color = (*linear('#a98a62' if not o.contorno else '#ffffff'), 1)
        q.materials.append(mat)
        lote = bpy.data.objects.new(ident + '-lote', q)
        lote.location = ob.location
        cena.collection.objects.link(lote)
    colunas = min(o.colunas, len(ids)); linhas = math.ceil(len(ids) / o.colunas)
    incl = math.radians(52)
    largura = colunas * passo_x
    altura = linhas * passo_y * math.sin(incl) + 1.0
    cam = bpy.data.cameras.new('c'); cam.type = 'ORTHO'; cam.ortho_scale = max(largura, altura)
    cam.clip_end = 400
    oc = bpy.data.objects.new('c', cam)
    cx, cy = (colunas - 1) * passo_x / 2, -(linhas - 1) * passo_y / 2 + 0.4
    oc.location = (cx, cy - math.cos(incl) * 120, math.sin(incl) * 120)
    oc.rotation_euler = (math.pi / 2 - incl, 0, 0)
    cena.collection.objects.link(oc)
    cena.camera = oc
    r = cena.render
    r.engine = 'BLENDER_WORKBENCH'
    r.resolution_x, r.resolution_y = round(largura * o.px), round(altura * o.px)
    r.resolution_percentage = 100
    r.image_settings.file_format = 'PNG'
    r.filepath = os.path.abspath(o.saida)
    s = cena.display.shading
    s.light = 'FLAT' if o.contorno else 'STUDIO'
    s.color_type = 'VERTEX'
    s.show_shadows = not o.contorno; s.show_cavity = not o.contorno
    s.shadow_intensity = 0.45
    s.background_type = 'WORLD'
    mundo = bpy.data.worlds.new('m'); mundo.color = linear('#81845d') if not o.contorno else (1, 1, 1); cena.world = mundo
    cena.display.light_direction = (0.0, 0.45, 0.9)
    cena.view_settings.view_transform = 'Standard'
    bpy.ops.render.render(write_still=True)
    print('PRANCHA', o.saida, len(ids))


main()
