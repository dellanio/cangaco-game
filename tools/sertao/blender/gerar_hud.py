"""K-ARTE-KIT-DO-GIBAO — as pecas da HUD de gibao de couro: modelos 3D de verdade, desenhados de cima com fundo transparente.

  blender -b -P tools/sertao/blender/gerar_hud.py -- <pasta de saida> [peca ...]

Medidas em pixels da tela; o desenho sai com o dobro. A luz vem so de cima (o norte da tela), sem lado, como no resto do jogo.
`CORTES` diz quanto de cada peca nao estica (cima, direita, baixo, esquerda): vai para cortes.json, e a folha de estilo usa os mesmos numeros.
"""
import json
import math
import os
import random
import sys

import bpy
from mathutils import Vector

DOBRO = 2
U = 0.01  # um pixel da tela, em unidades do Blender
COURO, COURO_CLARO, COURO_ESCURO, TERRACOTA, FERRUGEM = '#50290f', '#7d3f1c', '#40200c', '#a3430f', '#84251b'
MADEIRA, LATAO, FERRO, PAPEL, LINHA = '#5e3216', '#a47a48', '#6d6a66', '#eadcbd', '#a87a45'


def linear(h):
    c = [int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1,)


ALTURA = [100]  # a altura da peca que se desenha, em pixels: a luz do couro vai por ela


# ------------------------------------------------------------------ materiais
def material(nome, cor, aspero=0.6, metal=0.0, grao=(), brilho=0.0, mancha=0.18, escala_mancha=1.6, estica=None, fundo=0.0, espelho=0.5, luz=0.0, gasto=0.0):
    """`grao`: (tipo, escala, forca) do relevo fino; `mancha`: quanto a cor varia; `fundo`: quanto escurece onde a luz nao chega (sujeira, vinco)."""
    m = bpy.data.materials.new(nome)
    m.use_nodes = True
    n, liga = m.node_tree.nodes, m.node_tree.links
    p = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    p.inputs['Roughness'].default_value, p.inputs['Metallic'].default_value = aspero, metal
    onde = n.new('ShaderNodeNewGeometry').outputs['Position']
    if estica is not None:
        v = n.new('ShaderNodeVectorMath'); v.operation = 'MULTIPLY'; v.inputs[1].default_value = estica
        liga.new(onde, v.inputs[0]); onde = v.outputs[0]
    ruido = n.new('ShaderNodeTexNoise'); ruido.inputs['Scale'].default_value = escala_mancha; ruido.inputs['Detail'].default_value = 5
    liga.new(onde, ruido.inputs['Vector'])
    rampa = n.new('ShaderNodeValToRGB')
    base = linear(cor)
    for i, k in ((0, 1 - mancha), (1, 1 + mancha)):
        rampa.color_ramp.elements[i].color = tuple(min(1, c * k) for c in base[:3]) + (1,)
        rampa.color_ramp.elements[i].position = (0.3, 0.7)[i]
    liga.new(ruido.outputs[0], rampa.inputs[0]); cor_final = rampa.outputs[0]
    if fundo > 0:
        ao = n.new('ShaderNodeAmbientOcclusion'); ao.inputs['Distance'].default_value = 0.09; ao.samples = 8
        suja = n.new('ShaderNodeValToRGB'); suja.color_ramp.elements[0].color, suja.color_ramp.elements[1].color = (1 - fundo, 1 - fundo, 1 - fundo, 1), (1, 1, 1, 1); suja.color_ramp.elements[0].position, suja.color_ramp.elements[1].position = .35, .95
        vezes = n.new('ShaderNodeMix'); vezes.data_type, vezes.blend_type = 'RGBA', 'MULTIPLY'; vezes.inputs[0].default_value = 1
        liga.new(ao.outputs['AO'], suja.inputs[0]); liga.new(cor_final, vezes.inputs[6]); liga.new(suja.outputs[0], vezes.inputs[7]); cor_final = vezes.outputs[2]
    def vezes_cinza(fator, cor):
        v = n.new('ShaderNodeMix'); v.data_type, v.blend_type = 'RGBA', 'MULTIPLY'; v.inputs[0].default_value = 1; liga.new(cor, v.inputs[6]); liga.new(fator, v.inputs[7]); return v.outputs[2]
    if luz > 0:  # mais claro em cima, mais escuro embaixo: na altura da peca, e por isso a peca nunca se repete na vertical
        lugar = n.new('ShaderNodeSeparateXYZ'); liga.new(n.new('ShaderNodeNewGeometry').outputs['Position'], lugar.inputs[0])
        faixa = n.new('ShaderNodeMapRange'); faixa.inputs[1].default_value, faixa.inputs[2].default_value = -ALTURA[0] / 2 * U, ALTURA[0] / 2 * U; faixa.inputs[3].default_value, faixa.inputs[4].default_value = 1 - luz, 1 + luz; liga.new(lugar.outputs[1], faixa.inputs[0])
        cor_final = vezes_cinza(faixa.outputs[0], cor_final)
    if gasto > 0:  # riscos e pontos claros miudos
        g = n.new('ShaderNodeTexNoise'); g.inputs['Scale'].default_value, g.inputs['Detail'].default_value, g.inputs['Roughness'].default_value = 17, 8, .72; liga.new(onde, g.inputs['Vector'])
        c = n.new('ShaderNodeMapRange'); c.inputs[1].default_value, c.inputs[2].default_value, c.inputs[3].default_value, c.inputs[4].default_value = .38, .68, 1 - gasto, 1 + gasto; liga.new(g.outputs[0], c.inputs[0]); cor_final = vezes_cinza(c.outputs[0], cor_final)
    liga.new(cor_final, p.inputs['Base Color']); p.inputs['Specular IOR Level'].default_value = espelho
    antes = None
    for tipo, escala, forca in grao:
        t = n.new('ShaderNodeTexVoronoi' if tipo == 'poro' else 'ShaderNodeTexNoise'); t.inputs['Scale'].default_value = escala
        liga.new(onde, t.inputs['Vector'])
        b = n.new('ShaderNodeBump'); b.inputs['Strength'].default_value = forca; b.inputs['Distance'].default_value = 0.02
        liga.new(t.outputs[0], b.inputs['Height'])
        if antes is not None: liga.new(antes.outputs[0], b.inputs['Normal'])
        antes = b
    if antes is not None: liga.new(antes.outputs[0], p.inputs['Normal'])
    if brilho > 0:
        p.inputs['Emission Color'].default_value = base; p.inputs['Emission Strength'].default_value = brilho
    return m


def materiais():
    couro = (('poro', 58, 0.11), ('ruido', 7, 0.10)); pele = dict(fundo=.55, espelho=.16, mancha=.025, escala_mancha=2.4, luz=.46, gasto=.22)  # couro que estica nao pode ter mancha: a emenda aparece
    return {
        'couro': material('couro', COURO, 0.62, grao=couro, **pele), 'claro': material('claro', COURO_CLARO, 0.58, grao=couro, **pele),
        'escuro': material('escuro', COURO_ESCURO, 0.66, grao=couro, **pele), 'terracota': material('terracota', TERRACOTA, 0.5, grao=couro, **pele),
        'aceso': material('aceso', '#a3440f', 0.5, grao=couro, **pele), 'placa': material('placa', '#6a3015', 0.55, grao=couro, **pele), 'gravado': material('gravado', '#8a4a24', 0.5, grao=couro, **pele), 'sulco': material('sulco', '#2a1308', 0.8), 'ferrugem': material('ferrugem', FERRUGEM, 0.5, grao=couro, **pele),
        'madeira': material('madeira', MADEIRA, 0.55, grao=(('ruido', 7, 0.35),), mancha=0.25, escala_mancha=5, estica=(0.12, 1, 1), fundo=.5, espelho=.2),
        'madeira_v': material('madeira_v', MADEIRA, 0.55, grao=(('ruido', 7, 0.35),), mancha=0.25, escala_mancha=5, estica=(1, 0.12, 1), fundo=.5, espelho=.2),
        'latao': material('latao', LATAO, 0.42, 0.8, grao=(('ruido', 16, 0.2),), mancha=0.32, escala_mancha=5, fundo=.8, gasto=.25),
        'bronze': material('bronze', '#7d5630', 0.5, 0.45, grao=(('ruido', 14, 0.15),), mancha=0.25, escala_mancha=5, fundo=.8),
        'ouro': material('ouro', '#dba75a', 0.42, 0.55, grao=(('ruido', 20, .3),), mancha=0.18, escala_mancha=7, fundo=.6, luz=.5, gasto=.28, brilho=.05), 'barro': material('barro', '#b9572c', 0.6, mancha=.2, fundo=.6), 'pedra': material('pedra', '#a8a49c', 0.85, grao=(('ruido', 9, .4),), mancha=.2, fundo=.6),
        'carvao': material('carvao', '#3c3a3d', 0.45, grao=(('ruido', 12, .5),), mancha=.4, fundo=.5), 'brasa': material('brasa', '#e8622a', 0.6, brilho=.7), 'aco': material('aco', '#d5d9dc', 0.28, .75, mancha=.12, fundo=.5), 'tabua': material('tabua', '#c98a4b', 0.65, grao=(('ruido', 6, .4),), mancha=.28, escala_mancha=6, estica=(.15, 1, 1), fundo=.5),
        'pepita': material('pepita', '#f3bf3c', 0.3, .6, grao=(('ruido', 8, .3),), mancha=.2, fundo=.5, brilho=.06),
        'ferro': material('ferro', FERRO, 0.5, 0.8, grao=(('ruido', 12, 0.35),), mancha=0.35, escala_mancha=4, fundo=.6),
        'papel': material('papel', PAPEL, 0.95, grao=(('ruido', 5, 0.12), ('ruido', 40, 0.06)), mancha=0.07, escala_mancha=2.2),
        'linha': material('linha', LINHA, 0.8, mancha=0.1), 'fundo': material('fundo', '#1a0f09', 0.9),
        'fio': material('fio', '#f08a2c', 0.4, brilho=1.3), 'tinta': material('tinta', '#9a7a4c', 1.0),
        'verde': material('verde', '#6f8f35', 0.45, grao=(('poro', 40, 0.15),), brilho=0.12), 'ambar': material('ambar', '#dd9a2c', 0.45, grao=(('poro', 40, 0.15),), brilho=0.12),
        'vermelho': material('vermelho', '#b83a26', 0.45, grao=(('poro', 40, 0.15),), brilho=0.12),
    }


# ------------------------------------------------------------------ contornos (em pixels, centro na origem, y para cima)
def redondo(w, h, r, passos=8, dx=0, dy=0):
    pts = []
    for cx, cy, a0 in ((w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180), (w / 2 - r, -h / 2 + r, 270)):
        pts += [(cx + r * math.cos(math.radians(a0 + 90 * i / passos)) + dx, cy + r * math.sin(math.radians(a0 + 90 * i / passos)) + dy) for i in range(passos + 1)]
    return pts


def chanfrado(w, h, c): return [(w / 2 - c, h / 2), (-w / 2 + c, h / 2), (-w / 2, h / 2 - c), (-w / 2, -h / 2 + c), (-w / 2 + c, -h / 2), (w / 2 - c, -h / 2), (w / 2, -h / 2 + c), (w / 2, h / 2 - c)]
def circulo(r, n=96, dx=0, dy=0): return [(r * math.cos(math.tau * i / n) + dx, r * math.sin(math.tau * i / n) + dy) for i in range(n)]


def rasgado(w, h, a, passo, semente):
    """Papel de borda gasta."""
    s = random.Random(semente); pts = []
    def lado(x0, y0, x1, y1):
        n = max(2, round(math.hypot(x1 - x0, y1 - y0) / passo))
        for i in range(n):
            k = i / n; pts.append((x0 + (x1 - x0) * k + (s.random() - .5) * a, y0 + (y1 - y0) * k + (s.random() - .5) * a))
    lado(w / 2, h / 2, -w / 2, h / 2); lado(-w / 2, h / 2, -w / 2, -h / 2); lado(-w / 2, -h / 2, w / 2, -h / 2); lado(w / 2, -h / 2, w / 2, h / 2)
    return pts


# ------------------------------------------------------------------ corpos
class Peca:
    def __init__(self, mats): self.m = mats

    def chapa(self, fora, z, alto, mat, chanfro=2, furos=()):
        """Um contorno cheio, com furos, de `z` a `z + alto`, de borda chanfrada."""
        c = bpy.data.curves.new('c', 'CURVE'); c.dimensions, c.fill_mode = '2D', 'BOTH'
        chanfro = min(chanfro, alto / 2)
        c.extrude, c.bevel_depth, c.bevel_resolution, c.offset = (alto / 2 - chanfro) * U, chanfro * U, 3, -chanfro * U
        for pts in (fora, *furos):
            s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = True
            for p, (x, y) in zip(s.points, pts): p.co = (x * U, y * U, 0, 1)
        o = bpy.data.objects.new('c', c); o.location.z = (z + alto / 2) * U; o.data.materials.append(self.m[mat]); bpy.context.collection.objects.link(o)
        return o

    def fios(self, linhas, z, grosso, mat, fechado=False, afina=False):
        """Cordoes redondos por uma ou mais linhas de pontos."""
        c = bpy.data.curves.new('f', 'CURVE'); c.dimensions, c.bevel_depth, c.bevel_resolution, c.use_fill_caps = '3D', grosso * U, 3, True
        for pts in linhas:
            s = c.splines.new('POLY'); s.points.add(len(pts) - 1); s.use_cyclic_u = fechado
            for i, (p, (x, y)) in enumerate(zip(s.points, pts)):
                p.co = (x * U, y * U, z * U, 1)
                if afina: p.radius = 1 - 0.62 * i / max(1, len(pts) - 1)
        o = bpy.data.objects.new('f', c); o.data.materials.append(self.m[mat]); bpy.context.collection.objects.link(o)
        return o

    def costura(self, contorno, z, ponto=5, vao=3.2, grosso=0.62, mat='linha', fechado=True):
        """Pontos de linha ao longo do contorno, todos do mesmo tamanho."""
        pts = [Vector(p) for p in contorno] + ([Vector(contorno[0])] if fechado else [])
        anda = [0.0]
        for a, b in zip(pts, pts[1:]): anda.append(anda[-1] + (b - a).length)
        n = max(1, round(anda[-1] / (ponto + vao))); passo = anda[-1] / n
        def em(s):
            i = next((k for k in range(len(anda) - 1) if anda[k + 1] >= s), len(anda) - 2); t = (s - anda[i]) / max(1e-6, anda[i + 1] - anda[i])
            return tuple(pts[i].lerp(pts[i + 1], min(1, t)))
        self.fios([[em(k * passo + passo * f) for f in (0.1, 0.35, 0.65)] for k in range(n)], z, grosso, mat)

    def rebite(self, x, y, z, r=3.2, mat='latao'):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=20, ring_count=10, radius=r * U, location=(x * U, y * U, z * U)); o = bpy.context.object
        o.scale.z = 0.6; bpy.ops.object.shade_smooth(); o.data.materials.append(self.m[mat])

    def cantoneiras(self, w, h, t, z, mat='latao', rebites=1, folga=0):
        """As quatro chapas de canto, com o recorte curvo por dentro."""
        for sx in (1, -1):
            for sy in (1, -1):
                x, y = w / 2 + folga, h / 2 + folga
                pts = [(x - 3, y), (x - t, y), (x - t, y - t * .2), (x - t * .74, y - t * .3), (x - t * .52, y - t * .36), (x - t * .4, y - t * .44), (x - t * .36, y - t * .52), (x - t * .3, y - t * .74), (x - t * .2, y - t), (x, y - t), (x, y - 3)]
                pts = [(px * sx, py * sy) for px, py in pts]
                self.chapa(pts if sx * sy > 0 else pts[::-1], z, 4.5, mat, 1.4)
                r = max(1.5, t * .085)
                if rebites: self.rebite(sx * (x - t * .2), sy * (y - t * .2), z + 4.6, r, mat)
                if rebites > 1:
                    self.rebite(sx * (x - t * .8), sy * (y - t * .11), z + 4.6, r * .7, mat); self.rebite(sx * (x - t * .11), sy * (y - t * .8), z + 4.6, r * .7, mat)

    def voluta(self, x, y, r, z, grosso=2.2, mat='latao', giro=0.0, volta=1.35, sx=1, cauda=1.6):
        """Um caracol de talha com a cauda que abre."""
        pts = []
        for i in range(40):
            k = i / 39; a = giro + volta * math.tau * k; d = r * (1 - k * .86)
            pts.append((x + sx * d * math.cos(a), y + d * math.sin(a)))
        dx, dy = math.cos(giro - math.pi / 2), math.sin(giro - math.pi / 2)
        inicio = pts[0]; rabo = [(inicio[0] + sx * dx * r * cauda * k + sx * math.cos(giro) * r * .5 * k * k, inicio[1] + dy * r * cauda * k + math.sin(giro) * r * .5 * k * k) for k in (1, .75, .5, .25)]
        self.fios([rabo + pts], z, grosso, mat, afina=True); self.rebite(*pts[-1], z, grosso * .9, mat)

    def folha(self, x, y, comprido, giro, z, mat='gravado', gorda=.26):
        """Uma folha entalhada, com o sulco no meio."""
        c, s = math.cos(giro), math.sin(giro); lado = [(k / 10, gorda * math.sin(math.pi * (k / 10) ** .8)) for k in range(11)]
        pts = [(u, v) for u, v in lado] + [(u, -v) for u, v in lado[-2:0:-1]]
        self.chapa([(x + comprido * (u * c - v * s), y + comprido * (u * s + v * c)) for u, v in pts][::-1], z, 3.4, mat, 1.5)
        self.fios([[(x + comprido * u * c, y + comprido * u * s) for u in (.08, .5, .9)]], z + 3.4, .55, 'sulco', afina=True)

    def mandacaru(self, x, y, alto, z, mat='gravado'):
        """O mandacaru entalhado: tronco e dois bracos, com as quinas marcadas."""
        g = alto * .085; e = alto * .2
        bracos = [[(x, y - alto * .5), (x, y + alto * .5)], [(x, y - alto * .16), (x - e * .7, y - alto * .13), (x - e, y - alto * .02), (x - e, y + alto * .22)], [(x, y - alto * .04), (x + e * .7, y - alto * .01), (x + e, y + alto * .1), (x + e, y + alto * .34)]]
        for i, b in enumerate(bracos): self.fios([b], z, g if i == 0 else g * .78, mat)
        for i, b in enumerate(bracos):
            for d in (-.42, .42): self.fios([[(px + d * (g if i == 0 else g * .78), py) for px, py in (b if i == 0 else b[2:])]], z + g * .82, .5, 'sulco')

    def florao(self, x, y, r, z, sx=1, sy=1, mat='gravado'):
        """Canto entalhado: dois caracois e tres folhas que abrem do canto."""
        self.voluta(x, y - sy * r * .95, r * .42, z, r * .10, mat, giro=.5 * sy, sx=sx, cauda=1.3); self.voluta(x - sx * r * .95, y, r * .42, z, r * .10, mat, giro=2.2 * sy, sx=sx, cauda=1.2)
        for a, k in ((225, 1.15), (196, .85), (254, .85)):
            g = math.radians(a); self.folha(x + sx * r * .1, y + sy * r * .1, r * k, math.atan2(math.sin(g) * sy, math.cos(g) * sx), z, mat)

    def ramo(self, x, y, comprido, z, mat='latao', sx=1, sy=1, grosso=1.6):
        """O arabesco deitado: a haste em onda com caracois dos dois lados."""
        haste = [(x + sx * comprido * k / 16, y + sy * math.sin(k / 16 * math.pi * 2) * comprido * .06) for k in range(17)]
        self.fios([haste], z, grosso, mat, afina=True)
        for k, r, s in ((.16, .13, 1), (.4, .11, -1), (.62, .09, 1)):
            self.voluta(x + sx * comprido * (k + .1), y + sy * s * comprido * r * .95, comprido * r, z, grosso * .85, mat, giro=math.pi * (1.1 if s * sy > 0 else .9), sx=-sx, cauda=.5)

    def sol(self, x, y, r, z, mat='latao', fundo='terracota', raios=16, aro=True):
        self.chapa(circulo(r, 72, x, y), z, 4, fundo, 1.2)
        if aro: self.chapa(circulo(r, 72, x, y), z, 7, mat, 1.8, [circulo(r * .86, 72, x, y)[::-1]])
        for i in range(raios):
            a = math.tau * i / raios; grande = .78 if i % 2 == 0 else .64; d = .115
            pts = [(x + r * q * math.cos(a + e), y + r * q * math.sin(a + e)) for q, e in ((.4, -d), (.56, -d * .7), (grande, 0), (.56, d * .7), (.4, d))]
            self.chapa(pts, z + 3, 3.4, mat, 1.1)
        bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=16, radius=r * .34 * U, location=(x * U, y * U, (z + 3) * U)); o = bpy.context.object
        o.scale.z = .42; bpy.ops.object.shade_smooth(); o.data.materials.append(self.m[mat])

    def moldura_de_couro(self, w, h, larga, z=0, alto=12, mat='couro', r=9, costura=True):
        self.chapa(redondo(w, h, r), z, alto, mat, 4, [redondo(w - 2 * larga, h - 2 * larga, max(2, r - 4))[::-1]])
        if costura: self.costura(redondo(w - larga * .62, h - larga * .62, max(2, r - 2)), z + alto)


# ------------------------------------------------------------------ o catalogo: nome -> (largura, altura, corte, quem faz)
CATALOGO = {}


def peca(nome, w, h, corte=None):
    def guarda(f): CATALOGO[nome] = (w, h, corte, f); return f
    return guarda


@peca('janela', 480, 340, (58, 108, 58, 108))
def janela(p, w, h):
    w, h = w - 8, h - 8
    p.chapa(redondo(w, h, 10), 0, 8, 'fundo', 2)
    p.moldura_de_couro(w, h, 26, 0, 17, 'couro', 11)
    p.chapa(redondo(w - 46, h - 46, 5), 0, 15, 'madeira', 3, [redondo(w - 62, h - 62, 3)[::-1]])
    p.chapa(rasgado(w - 60, h - 60, 3.4, 9, 4), 8, 3, 'papel', 1)
    p.fios([redondo(w - 84, h - 84, 2)], 11, .5, 'tinta', fechado=True)
    for sx in (1, -1):
        for sy in (1, -1): p.ramo(sx * (w / 2 - 50), sy * (h / 2 - 12.5), 46, 17, 'claro', -sx, sy, 1.3)
    p.cantoneiras(w, h, 46, 16, rebites=3, folga=2); p.cantoneiras(w - 44, h - 44, 24, 14)


@peca('caixa', 240, 120, (24, 24, 24, 24))
def caixa(p, w, h):
    w, h = w - 6, h - 6
    p.chapa(redondo(w, h, 11), 0, 13, 'couro', 4);
    p.moldura_de_couro(w, h, 6, 0, 16, 'couro', 11, costura=False)
    p.costura(redondo(w - 19, h - 19, 7), 13)
    for sx in (1, -1):
        for sy in (1, -1): p.rebite(sx * (w / 2 - 8.5), sy * (h / 2 - 8.5), 13, 3)


@peca('mesa', 320, 180, (42, 42, 42, 42))
def mesa(p, w, h):
    w, h = w - 8, h - 8
    p.chapa(redondo(w, h, 9), 0, 12, 'couro', 4); p.moldura_de_couro(w, h, 12, 0, 16, 'couro', 9, costura=False); p.costura(redondo(w - 13, h - 13, 6), 16)
    p.cantoneiras(w, h, 34, 15, rebites=3, folga=2)


@peca('faixa', 240, 60, (18, 26, 18, 26))
def faixa(p, w, h):
    w, h = w - 6, h - 6
    p.moldura_de_couro(w, h, 9, 0, 13, 'couro', 6, costura=False); p.chapa(rasgado(w - 14, h - 14, 2.2, 8, 9), 3, 4, 'papel', 1); p.cantoneiras(w, h, 17, 12)


@peca('tira', 240, 48, (14, 20, 14, 20))
def tira(p, w, h):
    p.chapa(rasgado(w - 8, h - 10, 3.2, 7, 12), 0, 4, 'papel', 1.4); p.fios([redondo(w - 20, h - 22, 2)], 4, .4, 'tinta', fechado=True)
    for sx in (1, -1):
        for sy in (1, -1): p.rebite(sx * (w / 2 - 10), sy * (h / 2 - 11), 4, 2.1)


@peca('folha', 300, 150, (26, 30, 26, 30))
def folha(p, w, h):
    """O papel do objetivo, que pende da placa: aberto em cima, com cantoneira so embaixo."""
    p.chapa(rasgado(w - 18, h - 8, 3, 8, 5), 3, 4, 'papel', 1.3)
    for sx in (1, -1):
        p.chapa(redondo(9, h - 4, 3, dx=sx * (w / 2 - 6)), 0, 11, 'couro', 3)
        pts = [(sx * (w / 2 - 1), -h / 2 + 1), (sx * (w / 2 - 1), -h / 2 + 24), (sx * (w / 2 - 9), -h / 2 + 18), (sx * (w / 2 - 17), -h / 2 + 10), (sx * (w / 2 - 25), -h / 2 + 1)]; p.chapa(pts if sx > 0 else pts[::-1], 10, 4, 'latao', 1.4); p.rebite(sx * (w / 2 - 7), -h / 2 + 7, 14, 2.2)
    p.chapa(redondo(w - 4, 9, 3, dy=-h / 2 + 6), 0, 11, 'couro', 3)


@peca('titulo', 300, 84, (26, 60, 26, 60))
def titulo(p, w, h):
    w, h = w - 6, h - 6
    p.chapa(redondo(w, h, 9), 0, 13, 'couro', 4); p.moldura_de_couro(w, h, 8, 0, 17, 'couro', 9, costura=False); p.costura(redondo(w - 23, h - 23, 5), 13)
    for sy in (1, -1): p.florao(w / 2 - 15, sy * (h / 2 - 15), 15, 13, 1, sy)


@peca('recursos', 620, 76, (20, 92, 22, 92))
def recursos(p, w, h):
    corpo, alto = w - 128, h - 10
    for sx in (1, -1):
        x = sx * corpo / 2; y = alto / 2
        asa = [(x - sx * 4, y), (x + sx * 58, y), (x + sx * 47, y - 7), (x + sx * 34, y - 10), (x + sx * 24, y - 20), (x + sx * 13, y - 26), (x + sx * 8, y - 42), (x - sx * 4, y - 50)]
        p.chapa(asa if sx < 0 else asa[::-1], 0, 8, 'madeira', 3)
        p.voluta(x + sx * 15, y - 17, 8.5, 9, 1.9, giro=.4, sx=sx, cauda=.8); p.voluta(x + sx * 34, y - 9, 5.5, 9, 1.5, giro=.4, sx=sx, cauda=.8); p.voluta(x + sx * 7, y - 36, 5.5, 9, 1.5, giro=.4, sx=sx, cauda=.6)
        p.fios([[(x, y - 1.5), (x + sx * 56, y - 1.5)]], 9, 1.7, 'latao', afina=True)
    p.chapa(redondo(corpo, alto, 6), 0, 14, 'couro', 4); p.moldura_de_couro(corpo, alto, 8, 0, 18, 'madeira', 6, costura=False)
    p.cantoneiras(corpo, alto, 22, 17, rebites=2, folga=1)


def aba(p, w, h, mat, viva):
    y0 = -h / 2 + 3; topo = h / 2 - 4; m = w / 2 - 16
    corpo = [(m - 8, topo), (-m + 8, topo), (-m, topo - 3), (-m, y0 + 14), (-m - 5, y0 + 6), (-w / 2 + 3, y0 + 4), (-w / 2 + 3, y0), (w / 2 - 3, y0), (w / 2 - 3, y0 + 4), (m + 5, y0 + 6), (m, y0 + 14), (m, topo - 3)]
    p.chapa(corpo, 0, 13 if viva else 9, mat, 3.4); p.fios([[(-w / 2 + 4, y0 + 3), (w / 2 - 4, y0 + 3)]], 13, 2.4, 'madeira')
    dentro = [(m - 13, topo - 5), (-m + 13, topo - 5), (-m + 5, topo - 8), (-m + 5, y0 + 9), (m - 5, y0 + 9), (m - 5, topo - 8)]
    p.fios([dentro], 13 if viva else 9, .8, 'claro' if viva else 'escuro', fechado=True)
    if viva: p.fios([[(-m + 3, y0 + 9), (-m + 3, topo - 3), (m - 3, topo - 3), (m - 3, y0 + 9)]], 13, .9, 'fio')


@peca('aba', 170, 46, (16, 38, 14, 38))
def aba_parada(p, w, h): aba(p, w, h, 'couro', False)


@peca('aba-viva', 170, 46, (16, 38, 14, 38))
def aba_viva(p, w, h): aba(p, w, h, 'aceso', True)


def cartao(p, w, h, vivo):
    w, h = w - 8, h - 8
    p.chapa(redondo(w, h, 7), 0, 6, 'fundo', 2); p.chapa(redondo(w, h, 7), 0, 13, 'claro' if vivo else 'bronze', 3.4, [redondo(w - 17, h - 17, 3)[::-1]])
    a, b, c = (w - 15) / 2, (h - 15) / 2, 11
    arco = lambda sx, sy, raio, de: [(sx * a + raio * math.cos(math.radians(de - 15 * k)), sy * b + raio * math.sin(math.radians(de - 15 * k))) for k in range(7)]
    cantos = ((1, 1, 270), (-1, 1, 360), (-1, -1, 90), (1, -1, 180))
    p.chapa([q for sx, sy, de in cantos for q in arco(sx, sy, c, de)], 5, 3, 'papel', 1)
    for sx, sy, de in cantos: p.chapa([(sx * a, sy * b)] + arco(sx, sy, c - 1, de)[::-1], 4, 5, 'claro' if vivo else 'bronze', 1); p.fios([arco(sx, sy, c, de)], 8.6, 1.1, 'latao'); p.rebite(sx * (a - 3), sy * (b - 3), 9, 2.4, 'latao')
    if vivo: p.fios([redondo(w - 5, h - 5, 6)], 13, 1.7, 'fio', fechado=True)


@peca('cartao', 150, 180, (25, 25, 25, 25))
def cartao_normal(p, w, h): cartao(p, w, h, False)


@peca('cartao-vivo', 150, 180, (25, 25, 25, 25))
def cartao_vivo(p, w, h): cartao(p, w, h, True)


@peca('aro', 300, 300)
def aro(p, w, h):
    r = 141
    p.chapa(redondo(w - 12, h - 12, 9), 0, 8, 'couro', 3, [circulo(r - 9, 128)[::-1]])
    p.moldura_de_couro(w - 12, h - 12, 7, 0, 12, 'madeira', 9, costura=False)
    p.chapa(circulo(r, 128), 4, 15, 'couro', 4, [circulo(r - 24, 128)[::-1]])
    for q in (r - 1, r - 23): p.chapa(circulo(q, 128), 4, 18, 'latao', 1.6, [circulo(q - 3.6, 128)[::-1]])
    p.fios([circulo(r - 12, 128)], 18.4, 1.0, 'escuro', fechado=True)
    for i in range(16):
        if i % 4: a = math.tau * i / 16; p.rebite((r - 12) * math.cos(a), (r - 12) * math.sin(a), 19, 2.6)
    for i in range(4):
        a = math.tau * i / 4 + math.pi / 2; c, s = math.cos(a), math.sin(a)
        pts = [(q * c - e * s, q * s + e * c) for q, e in ((r + 6, 0), (r - 10, 8), (r - 34, 0), (r - 10, -8))]
        p.chapa(pts, 18, 8, 'latao', 3.6)
    for sx in (1, -1):
        for sy in (1, -1):
            x, y = sx * 121, sy * 121
            if (sx, sy) == (-1, 1): p.sol(x - 1, y + 1, 16, 8, fundo='couro')
            else: p.rebite(x, y, 8, 5.5); p.voluta(x - sx * 19, y + sy * 8, 7.5, 9, 1.8, 'claro', giro=.5 * sy, sx=sx, cauda=1.1); p.voluta(x + sx * 8, y - sy * 19, 7.5, 9, 1.8, 'claro', giro=2.0 * sy, sx=sx, cauda=1.1)


@peca('medalhao', 100, 100)
def medalhao(p, w, h):
    r = 46
    p.chapa(circulo(r, 96), 0, 13, 'couro', 4, [circulo(r - 14, 96)[::-1]])
    for q, g in ((r + 1, 3.6), (r - 12, 3)): p.chapa(circulo(q, 96), 0, 16, 'latao', 1.5, [circulo(q - g, 96)[::-1]])
    for i in range(28):
        a = math.tau * i / 28; p.fios([[((r - 9) * math.cos(a), (r - 9) * math.sin(a)), ((r - 5) * math.cos(a + .09), (r - 5) * math.sin(a + .09))]], 13, 1.1, 'claro')
    for i in range(4): a = math.tau * i / 4 + math.pi / 2; p.rebite((r - 5) * math.cos(a), (r - 5) * math.sin(a), 15, 4)


def botao(p, w, h, miolo, borda='couro', canto='latao', papel=False, liso=False):
    w, h = w - 8, h - 8
    if liso:
        p.chapa(redondo(w, h, 9), 0, 13, 'couro', 4.5, [redondo(w - 11, h - 11, 5)[::-1]]); p.chapa(redondo(w - 9, h - 9, 6), 0, 9, miolo, 2.5)
        return
    p.moldura_de_couro(w, h, 9, 0, 14, borda, 6, costura=False); p.chapa(redondo(w - 12, h - 12, 3), 0, 6, 'fundo', 1)
    if papel: p.chapa(rasgado(w - 15, h - 15, 1.8, 8, 3), 5, 3.4, 'papel', 1); p.fios([redondo(w - 27, h - 27, 2)], 8.6, .45, 'tinta', fechado=True)
    else: p.chapa(redondo(w - 15, h - 15, 6), 4, 9, miolo, 4)
    p.cantoneiras(w, h, 17, 13, canto, folga=1)


@peca('botao-terracota', 220, 60, (22, 24, 22, 24))
def b1(p, w, h): botao(p, w, h, 'terracota')
@peca('botao-pergaminho', 220, 60, (22, 24, 22, 24))
def b2(p, w, h): botao(p, w, h, 'papel', papel=True)
@peca('botao-escuro', 220, 60, (22, 24, 22, 24))
def b3(p, w, h): botao(p, w, h, 'escuro', liso=True)
@peca('botao-ferrugem', 220, 60, (22, 24, 22, 24))
def b4(p, w, h): botao(p, w, h, 'ferrugem', 'ferro', 'ferro')
def grande(p, w, h, miolo):
    w, h = w - 8, h - 8; t_ = 30
    p.chapa(redondo(w, h, 6), 0, 6, 'fundo', 1); p.moldura_de_couro(w, h, 14, 0, 15, 'couro', 7, costura=False); p.costura(redondo(w - 14, h - 14, 3), 14.6, 4.6, 3, .75)
    a, b, c = (w - 26) / 2, (h - 26) / 2, 8
    arco = lambda sx, sy, de, k=1.0: [(sx * a * 1.0 + c * k * math.cos(math.radians(de - 15 * q)), sy * b + c * k * math.sin(math.radians(de - 15 * q))) for q in range(7)]
    cantos = ((1, 1, 270), (-1, 1, 360), (-1, -1, 90), (1, -1, 180)); contorno = [q for sx, sy, de in cantos for q in arco(sx, sy, de)]
    if miolo == 'papel':
        p.chapa(rasgado(w - 25, h - 25, 2.2, 8, 3), 4, 4, 'papel', 1.2); p.fios([[(x * .965, y * .84) for x, y in contorno]], 8, .5, 'tinta', fechado=True)
        for sx in (1, -1):
            for sy in (1, -1): p.voluta(sx * (a - 15), sy * (b - 10), 5, 8, .7, 'tinta', giro=.5 * sy, sx=sx, cauda=1.6); p.voluta(sx * (a - 27), sy * (b - 8), 3.4, 8, .55, 'tinta', giro=2.2 * sy, sx=sx, cauda=1.4)
    else:
        p.chapa(contorno, 3, 9, miolo, 3.4); p.fios([[(x * .972, y * .86) for x, y in contorno]], 12, .8, 'sulco' if miolo == 'escuro' else 'claro', fechado=True)
    p.cantoneiras(w, h, t_, 14, rebites=2, folga=2)
    for sx in (1, -1):
        for sy in (1, -1): p.fios([[(sx * (w / 2 - t_ + 3), sy * (h / 2 - 3)), (sx * (w / 2 - 14), sy * (h / 2 - 9)), (sx * (w / 2 - 9), sy * (h / 2 - 14)), (sx * (w / 2 - 3), sy * (h / 2 - t_ + 3))]], 18.6, .6, 'sulco')


@peca('grande-terracota', 320, 84, (36, 44, 36, 44))
def g1(p, w, h): grande(p, w, h, 'aceso')
@peca('grande-pergaminho', 320, 84, (36, 44, 36, 44))
def g2(p, w, h): grande(p, w, h, 'papel')
@peca('grande-escuro', 320, 84, (36, 44, 36, 44))
def g3(p, w, h):
    w, h = w - 8, h - 8
    p.chapa(redondo(w, h, 9), 0, 13, 'escuro', 4.5); p.costura(redondo(w - 16, h - 16, 5), 13, 4.6, 3, .7); p.fios([redondo(w - 34, h - 32, 5)], 12.9, .8, 'sulco', fechado=True)
    for sx in (1, -1):
        for sy in (1, -1): p.rebite(sx * (w / 2 - 11), sy * (h / 2 - 11), 13, 3.4)


@peca('quadro-escuro', 80, 80, (20, 20, 20, 20))
def q1(p, w, h): botao(p, w, h, 'escuro', liso=True)
@peca('quadro-vivo', 80, 80, (20, 20, 20, 20))
def q2(p, w, h): botao(p, w, h, 'aceso', liso=True); p.fios([redondo(w - 18, h - 18, 6)], 9.5, 1.3, 'fio', fechado=True)
@peca('quadro-pergaminho', 80, 80, (20, 20, 20, 20))
def q3(p, w, h): botao(p, w, h, 'papel', papel=True)


@peca('redondo', 64, 64)
def botao_redondo(p, w, h):
    p.chapa(circulo(28), 0, 12, 'escuro', 4)
    for q in (30, 21): p.chapa(circulo(q), 0, 15, 'latao', 1.4, [circulo(q - 2.6)[::-1]])
    for i in range(4): a = math.tau * i / 4 + math.pi / 2; p.rebite(25.6 * math.cos(a), 25.6 * math.sin(a), 13, 2.4)


@peca('barra-sol', 320, 60)
def barra_sol(p, w, h):
    cy, alto, larga = -6, 32, w - 10
    fora = [(x, y + cy) for x, y in chanfrado(larga, alto, 13)]; dentro = [(x, y + cy) for x, y in chanfrado(larga - 52, alto - 18, 6)]
    p.chapa(dentro, 0, 3, 'fundo', 1); p.chapa(fora, 0, 13, 'madeira', 4, [dentro[::-1]]); p.fios([dentro], 12, 1.2, 'latao', fechado=True)
    p.sol(0, cy + alto / 2 + 3, 15, 10)
    for sx in (1, -1): p.voluta(sx * 24, cy + alto / 2 + 5, 6.5, 12, 1.6, giro=.5, sx=sx, cauda=1.5); p.voluta(sx * 43, cy + alto / 2 + 4, 4.5, 12, 1.3, giro=.5, sx=sx, cauda=1.3)
    for sx in (1, -1):
        q = [(sx * (larga / 2 + 1), cy), (sx * (larga / 2 - 13), cy + alto / 2 + 1), (sx * (larga / 2 - 30), cy + alto / 2 + 1), (sx * (larga / 2 - 25), cy), (sx * (larga / 2 - 30), cy - alto / 2 - 1), (sx * (larga / 2 - 13), cy - alto / 2 - 1)]
        p.chapa(q if sx > 0 else q[::-1], 11, 5, 'latao', 1.6); p.rebite(sx * (larga / 2 - 14), cy, 16, 3.4)


@peca('barra-couro', 200, 30, (10, 22, 10, 22))
def barra_couro(p, w, h):
    w, h = w - 6, h - 6
    p.chapa(redondo(w - 26, h - 12, 5), 0, 3, 'fundo', 1); p.chapa(redondo(w, h, 7), 0, 11, 'couro', 3, [redondo(w - 30, h - 11, 5)[::-1]])
    for sx in (1, -1): p.chapa(redondo(11, h + 2, 3, dx=sx * (w / 2 - 6)), 9, 5, 'latao', 1.6); p.rebite(sx * (w / 2 - 6), 0, 14, 2.6)


def enchimento(p, w, h, mat): p.chapa(redondo(w - 2, h - 2, 4), 0, 9, mat, 4)
@peca('cheio-verde', 80, 20, (6, 6, 6, 6))
def c1(p, w, h): enchimento(p, w, h, 'verde')
@peca('cheio-ambar', 80, 20, (6, 6, 6, 6))
def c2(p, w, h): enchimento(p, w, h, 'ambar')
@peca('cheio-vermelho', 80, 20, (6, 6, 6, 6))
def c3(p, w, h): enchimento(p, w, h, 'vermelho')


@peca('trilho', 260, 30, (10, 26, 10, 26))
def trilho(p, w, h):
    w, h = w - 6, h - 8
    p.chapa(redondo(w - 6, h - 4, 6), 0, 10, 'couro', 3); p.chapa(redondo(w - 40, 6, 2.8), 9, 2, 'fundo', .6); p.fios([redondo(w - 38, 8, 3.8)], 10, .9, 'latao', fechado=True)
    for sx in (1, -1): p.chapa([(sx * (w / 2), 0), (sx * (w / 2 - 8), h / 2), (sx * (w / 2 - 17), h / 2), (sx * (w / 2 - 14), 0), (sx * (w / 2 - 17), -h / 2), (sx * (w / 2 - 8), -h / 2)][::sx], 9, 4, 'latao', 1.4)


@peca('pino', 30, 30)
def pino(p, w, h): p.chapa(circulo(13), 0, 9, 'latao', 3); p.chapa(circulo(9), 8, 4, 'latao', 1.8)


def caixinha(p, w, h):
    p.chapa(redondo(w - 6, h - 6, 4), 0, 10, 'couro', 3, [redondo(w - 15, h - 15, 2)[::-1]]); p.chapa(redondo(w - 13, h - 13, 2), 0, 5, 'fundo', 1); p.cantoneiras(w - 6, h - 6, 10, 9)
@peca('marcar', 34, 34)
def marcar(p, w, h): caixinha(p, w, h)
@peca('marcado', 34, 34)
def marcado(p, w, h):
    caixinha(p, w, h); p.chapa([(13.5, 13), (9.5, 15), (-3, -2.5), (-8, 3.5), (-12, 0), (-3.4, -10.5)], 12, 6, 'latao', 1.8)


def chave(p, w, h, ligada):
    p.chapa(redondo(w - 4, h - 4, (h - 4) / 2), 0, 11, 'couro', 3.4, [redondo(w - 14, h - 14, (h - 14) / 2)[::-1]]); p.chapa(redondo(w - 12, h - 12, (h - 12) / 2), 0, 4, 'ambar' if ligada else 'fundo', 1)
    x = (w / 2 - h / 2) * (1 if ligada else -1); p.chapa(circulo(h / 2 - 5, 64, x), 4, 11, 'latao', 3)
@peca('chave', 62, 34)
def chave_desligada(p, w, h): chave(p, w, h, False)
@peca('chave-ligada', 62, 34)
def chave_ligada(p, w, h): chave(p, w, h, True)


@peca('lista', 240, 46, (16, 44, 16, 22))
def lista(p, w, h):
    w2, h2 = w - 8, h - 8
    p.chapa(redondo(w2, h2, 4), 0, 9, 'madeira', 2); p.moldura_de_couro(w2, h2, 7, 0, 14, 'couro', 5, costura=False); p.costura(redondo(w2 - 21, h2 - 21, 2), 9, 5, 4, .7); p.cantoneiras(w2, h2, 14, 13, folga=1)
    x = w / 2 - 25; p.chapa([(x + 7, 4.5), (x - 7, 4.5), (x, -5.5)], 9, 5, 'latao', 1.8)


@peca('divisor-sol', 480, 64)
def divisor_sol(p, w, h):
    p.fios([[(-w / 2 + 26, 0), (w / 2 - 26, 0)]], 4, 2.6, 'madeira')
    for sx in (1, -1):
        p.fios([[(sx * (w / 2 - 8), 0), (sx * (w / 2 - 34), 0)]], 6, 3.2, 'latao', afina=False); p.voluta(sx * (w / 2 - 24), 7, 5, 6, 1.4, giro=.2, sx=sx, cauda=1); p.voluta(sx * (w / 2 - 24), -7, 5, 6, 1.4, giro=-.2, sx=sx, cauda=.2)
        p.fios([[(sx * (28 + 110 * k / 20), 3 + 15 * math.sin(math.pi * (1 - k / 20)) * (1 - k / 20) ** .5) for k in range(21)]], 5, 2.8, 'madeira', afina=True)
        p.voluta(sx * 52, 12, 8, 7, 1.7, giro=.6, sx=sx, cauda=.8); p.voluta(sx * 92, 8, 6, 7, 1.4, giro=.6, sx=sx, cauda=.8)
    p.sol(0, 0, 29, 6)


@peca('divisor', 400, 20)
def divisor(p, w, h):
    p.fios([[(-w / 2 + 8, 0), (w / 2 - 8, 0)]], 4, 1.8, 'latao'); p.rebite(0, 0, 6, 5.5)
    for sx in (1, -1):
        p.rebite(sx * (w / 2 - 8), 0, 5, 3.2)
        for d, r in ((22, 5.5), (40, 4.4), (56, 3.2)): p.voluta(sx * d, 0, r, 6, 1.2, giro=.8, sx=sx, cauda=.7)


@peca('cantoneira', 56, 56)
def cantoneira(p, w, h):
    p.chapa([(-25, 25), (-25, -22), (-19, -25), (-17, -12), (-13, -2), (-6, 3), (2, 13), (12, 17), (25, 19), (22, 25)], 0, 5, 'latao', 1.6)
    p.voluta(-9, 9, 8, 6, 1.6, giro=2.2, cauda=.6); p.rebite(-19, 19, 6, 2.8)


@peca('contador', 34, 34)
def contador(p, w, h): p.chapa(redondo(w - 5, h - 5, 6), 0, 8, 'ferrugem', 3); p.fios([redondo(w - 12, h - 12, 4)], 8, .7, 'latao', fechado=True)


@peca('selo', 76, 76)
def selo(p, w, h):
    p.chapa([((34 + 2 * math.cos(12 * math.tau * i / 120)) * math.cos(math.tau * i / 120), (34 + 2 * math.cos(12 * math.tau * i / 120)) * math.sin(math.tau * i / 120)) for i in range(120)], 0, 11, 'terracota', 4)
    p.fios([circulo(27, 72)], 11, 1.2, 'claro', fechado=True); p.sol(0, 0, 24, 8, 'claro', aro=False)


@peca('cursor', 40, 40)
def cursor(p, w, h):
    p.fios([[(1, -1), (13, -14)]], 6, 4, 'couro'); p.fios([[(4.5 + k * 3, -1.5 - k * 3.3), (0.5 + k * 3, -5 - k * 3.3)] for k in range(3)], 10, 1, 'linha')
    p.chapa([(-18, 18), (-9.5, -9), (-3, -3.4), (4, 3.6), (9.5, 10)], 4, 8, 'latao', 3)


@peca('seta', 40, 40)
def seta(p, w, h):
    v = lambda e: [(7 + e * .3, 16 + e), (-1 + e * .2, 16 + e), (-14 - e, 0), (-1 + e * .2, -16 - e), (7 + e * .3, -16 - e), (7 + e * .3, -9), (0, 0), (7 + e * .3, 9)]
    p.chapa(v(1.6), 0, 9, 'couro', 3); p.chapa([(x * .82 - .4, y * .82) for x, y in v(0)], 8, 6, 'latao', 2.2); p.rebite(3, 11, 14, 1.6); p.rebite(3, -11, 14, 1.6)


# ------------------------------------------------------------------ os recursos da barra: um modelo pequeno por recurso
def solido(p, forma, x, y, z, escala, giro, mat, chanfro=0.0, semente=0):
    """Um corpo solto, em pixels: 'cubo', 'bola' ou 'rolo'; `semente` amassa a bola em pedra."""
    if forma == 'cubo': bpy.ops.mesh.primitive_cube_add(size=1)
    elif forma == 'rolo': bpy.ops.mesh.primitive_cylinder_add(vertices=36, radius=.5, depth=1)
    else: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2 if semente else 4, radius=.5)
    o = bpy.context.object; s = random.Random(semente)
    if semente:
        for v in o.data.vertices: v.co *= 1 + (s.random() - .5) * .34
    o.scale = [e * U for e in escala]; o.rotation_euler = [math.radians(g) for g in giro]; o.location = (x * U, y * U, z * U)
    if chanfro: m = o.modifiers.new('b', 'BEVEL'); m.width, m.segments = chanfro * U, 3
    if forma != 'cubo' and not semente: bpy.ops.object.shade_smooth()
    o.data.materials.append(p.m[mat]); return o


@peca('recurso-tabua', 44, 44)
def r_tabua(p, w, h):
    for i, (y, g) in enumerate(((-8, 26), (0, 26), (8, 26))): solido(p, 'cubo', (i - 1) * -3, y - 1, 8 + i * 5, (38, 9, 6), (18, 0, g), 'tabua', 1)


@peca('recurso-pedra', 44, 44)
def r_pedra(p, w, h):
    for i, (x, y, t_) in enumerate(((-9, -6, 23), (10, -7, 21), (1, 8, 24))): solido(p, 'bola', x, y, 10 + i * 3, (t_, t_ * .9, t_ * .8), (20, 10 * i, 40 * i), 'pedra', semente=3 + i)


@peca('recurso-carvao', 44, 44)
def r_carvao(p, w, h):
    solido(p, 'bola', 0, -4, 7, (26, 18, 10), (0, 0, 0), 'brasa')
    for i, (x, y, t_) in enumerate(((-10, -6, 20), (10, -5, 19), (0, 7, 22), (1, -10, 14))): solido(p, 'bola', x, y, 11 + i * 2, (t_, t_ * .85, t_ * .8), (15 * i, 30, 50 * i), 'carvao', semente=11 + i)


@peca('recurso-ouro', 44, 44)
def r_ouro(p, w, h):
    for i, (x, y, t_) in enumerate(((-10, -7, 19), (9, -8, 19), (0, 6, 21), (-1, -5, 13))): solido(p, 'bola', x, y, 10 + i * 3, (t_, t_ * .9, t_ * .8), (15 * i, 40, 70 * i), 'pepita', semente=21 + i)


@peca('recurso-ferro', 44, 44)
def r_ferro(p, w, h):
    for i, (x, y) in enumerate(((-6, -8), (8, -4), (0, 7))): solido(p, 'cubo', x, y, 8 + i * 6, (28, 11, 9), (24, 0, 24), 'aco', 2)


@peca('recurso-comida', 44, 44)
def r_comida(p, w, h):
    solido(p, 'bola', 0, -5, 12, (32, 28, 26), (0, 0, 0), 'barro'); solido(p, 'rolo', 0, 7, 16, (20, 20, 10), (-62, 0, 0), 'barro', 1); solido(p, 'rolo', 0, 12, 19, (25, 25, 4), (-62, 0, 0), 'barro', 1); solido(p, 'rolo', 0, 13.4, 21, (18, 18, 4), (-62, 0, 0), 'fundo')
    p.fios([[(-15.5 + i * 3.1, -4 - 3 * math.sin(i / 10 * math.pi)) for i in range(11)]], 25, .9, 'papel')


@peca('recurso-armas', 44, 44)
def r_armas(p, w, h):
    for sx in (1, -1):
        g = lambda pts: [((x * .72 - y * .69) * sx, x * .69 + y * .72) for x, y in pts]
        lamina = g([(-7, -3), (14, -3.6), (20, -2), (24, 3.5), (12, 4), (-7, 2.4)]); z = 8 if sx > 0 else 13
        p.chapa(lamina if sx > 0 else lamina[::-1], z, 4, 'aco', 1.4); cabo = g([(-21, -2.6), (-8, -2.6), (-8, 2.6), (-21, 3.2)]); p.chapa(cabo if sx > 0 else cabo[::-1], z - 1, 6, 'claro', 2); guarda = g([(-9.5, -5), (-6.5, -5), (-6.5, 5), (-9.5, 5)]); p.chapa(guarda if sx > 0 else guarda[::-1], z, 6, 'latao', 1.4)


@peca('recurso-armaduras', 44, 44)
def r_armaduras(p, w, h):
    meio = [(3, 17), (8, 19), (14, 15), (17, 6), (13, 3), (14, -17), (2, -19)]
    for sx in (1, -1):
        corpo = [(x * sx, y) for x, y in meio]; p.chapa(corpo[::-1] if sx > 0 else corpo, 4, 8, 'claro', 2.4); p.fios([[(sx * 3.6, 13), (sx * 3.6, -16)]], 12.4, .8, 'linha'); p.rebite(sx * 9, 9, 12, 2); p.fios([[(sx * 5, -8), (sx * 12, -7)]], 12.3, .9, 'escuro')
    for y in (8, 1, -6): p.fios([[(-3.5, y), (3.5, y - 2)]], 13, 1, 'papel')


@peca('placa', 520, 330)
def placa(p, w, h):
    """O letreiro do menu: a placa de couro entalhado sob o chapeu, com o nome em ouro velho."""
    y1, y0, x1, q = 78, -84, 238, 16
    lobo = [(x1 - q, y0), (112, y0 - 1), (96, y0 - 5), (82, y0 - 15), (68, y0 - 32), (50, y0 - 46), (26, y0 - 55), (0, y0 - 58)]
    meia = [(0, y1), (x1 - q, y1), (x1 - q * .3, y1 - q * .3), (x1, y1 - q), (x1, y0 + q), (x1 - q * .3, y0 + q * .3)] + lobo
    base = [(-x, y) for x, y in meia[1:-1]] + [(x, y) for x, y in meia[::-1]]
    centro = -8
    for sx in (1, -1):  # talha de madeira que sai por tras da placa, em cima e embaixo
        for x, y, r_, g, s in ((150, 94, 17, .5, 1), (196, 89, 11, .5, 1), (150, -102, 17, -.5, -1), (196, -95, 11, -.5, -1)):
            p.voluta(sx * x, y, r_, 4, r_ * .30, 'madeira', giro=g, sx=sx, cauda=1.7 * s)
        p.folha(sx * 122, 88, 34, math.radians(24 if sx > 0 else 156), 3, 'madeira'); p.folha(sx * 120, -96, 32, math.radians(-26 if sx > 0 else 206), 3, 'madeira')
    p.chapa(base, 6, 16, 'couro', 6); p.chapa([(x * .958, centro + (y - centro) * .925) for x, y in base], 18, 6, 'placa', 2.6); p.fios([[(x * .958, centro + (y - centro) * .925) for x, y in base]], 21.5, 1.1, 'sulco', fechado=True); p.costura([(x * .925, centro + (y - centro) * .865) for x, y in base], 24, 7, 4.6, 1.15)
    p.cantoneiras(2 * x1, y1 - y0, 46, 22, rebites=0, folga=2)
    for sx in (1, -1):
        for y in (y1 - 9, y0 + 9): p.rebite(sx * (x1 - 9), y, 26, 6.5)
        p.mandacaru(sx * 190, -6, 88, 23); p.folha(sx * 178, -50, 24, math.radians(20 if sx > 0 else 160), 23); p.folha(sx * 202, -50, 20, math.radians(150 if sx > 0 else 30), 23)
        p.voluta(sx * 172, 48, 8, 24, 1.5, 'gravado', giro=.5, sx=sx, cauda=1.8); p.voluta(sx * 192, 52, 5, 24, 1.2, 'gravado', giro=2.2, sx=sx, cauda=1.4)
        p.folha(0, -118, 34, math.radians(90 - sx * 38), 23); p.folha(sx * 6, -121, 24, math.radians(90 - sx * 66), 25)
    p.folha(0, -120, 44, math.radians(90), 24, gorda=.2)
    # o chapeu: a aba dobrada, a fita com rebites por baixo e as estrelas
    p.chapa([(-86 + 172 * k / 30, 74 + 28 * math.sin(math.pi * k / 30)) for k in range(31)][::-1] + [(-86 + 172 * k / 30, 52) for k in range(31)], 20, 5, 'sulco', 1)  # a sombra por dentro da copa
    fita = [(-78 + 156 * k / 30, 60 - 11 * math.sin(math.pi * k / 30)) for k in range(31)]; p.fios([fita], 27, 8, 'couro')
    for k in range(5): p.rebite(-52 + 26 * k, 60 - 11 * math.sin(math.pi * (26 + 26 * k) / 156), 35, 2.6)
    aba_do_chapeu = [(-112 + 224 * k / 40, 50 + 32 * math.sin(math.pi * k / 40)) for k in range(41)] + [(112 - 224 * k / 40, 66 + 86 * math.sin(math.pi * k / 40) ** .6) for k in range(41)]
    p.chapa(aba_do_chapeu, 28, 18, 'claro', 7); p.costura([(x * .92, 92 + (y - 92) * .86) for x, y in aba_do_chapeu[41:]], 46, 6.4, 4.2, 1.05, fechado=False); p.costura([(x * .9, y + 7) for x, y in aba_do_chapeu[2:39]], 45.6, 6.4, 4.2, 1.05, fechado=False)
    p.sol(0, 124, 21, 43, fundo='couro')
    for sx in (1, -1):
        p.chapa([(sx * 58 + (17 if i % 2 == 0 else 9.5) * math.sin(math.tau * i / 16), 112 + (17 if i % 2 == 0 else 9.5) * math.cos(math.tau * i / 16)) for i in range(16)], 44, 5, 'latao', 2); p.chapa(circulo(6, 32, sx * 58, 112), 48, 3, 'sulco', .8); p.rebite(sx * 58, 112, 50, 3)
    letra(p, 'PIANCÓ', 0, -4, 98, 7, 24); letra(p, 'FERRO E MANDACARU', 0, -57, 29, 3.4, 24)


def letra(p, texto, x, y, corpo, alto, z):
    f = bpy.data.curves.new('t', 'FONT'); f.body, f.size, f.align_x, f.align_y = texto, corpo * U, 'CENTER', 'CENTER'
    if FONTE: f.font = bpy.data.fonts.load(FONTE, check_existing=True)
    f.extrude, f.bevel_depth, f.bevel_resolution, f.space_character = alto / 2 * U, alto * .32 * U, 3, 1.04
    o = bpy.data.objects.new('t', f); o.location = (x * U, y * U, (z + alto / 2) * U); o.data.materials.append(p.m['ouro']); bpy.context.collection.objects.link(o)


# ------------------------------------------------------------------ a mesa de luz
def cena(w, h):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene; r = s.render; ALTURA[0] = h
    r.engine = 'CYCLES'; s.cycles.samples, s.cycles.use_denoising, s.cycles.seed, s.cycles.max_bounces = int(os.environ.get('HUD_AMOSTRAS', 48)), True, 7, 5
    r.film_transparent, r.resolution_x, r.resolution_y, r.resolution_percentage = True, w * DOBRO, h * DOBRO, 100
    s.view_settings.view_transform, s.view_settings.look = 'Standard', 'None'
    r.image_settings.file_format, r.image_settings.color_mode, r.image_settings.quality = 'WEBP', 'RGBA', 92
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); cam.data.type, cam.data.ortho_scale = 'ORTHO', max(w, h) * U; cam.location.z = 8
    s.collection.objects.link(cam); s.camera = cam
    luz = bpy.data.lights.new('sol', 'SUN'); luz.energy, luz.angle, luz.color = 2.75, .22, (1, .95, .87)
    o = bpy.data.objects.new('sol', luz); o.rotation_euler = (math.radians(-47), 0, 0); s.collection.objects.link(o)
    # o ceu que o latao reflete: claro no norte, escuro no sul, igual dos dois lados
    mundo = bpy.data.worlds.new('ceu'); s.world = mundo; mundo.use_nodes = True; n, liga = mundo.node_tree.nodes, mundo.node_tree.links
    g = n.new('ShaderNodeTexGradient'); mapa = n.new('ShaderNodeMapping'); mapa.inputs['Rotation'].default_value = (0, 0, math.radians(-90)); mapa.inputs['Location'].default_value = (.5, 0, 0); mapa.inputs['Scale'].default_value = (.5, .5, .5)
    liga.new(n.new('ShaderNodeTexCoord').outputs['Generated'], mapa.inputs[0]); liga.new(mapa.outputs[0], g.inputs[0])
    rampa = n.new('ShaderNodeValToRGB'); e = rampa.color_ramp.elements; e[0].color, e[1].color = (.05, .03, .02, 1), (1.0, .88, .70, 1); e[0].position, e[1].position = .25, .8
    liga.new(g.outputs[0], rampa.inputs[0]); fundo = next(x for x in n if x.type == 'BACKGROUND'); liga.new(rampa.outputs[0], fundo.inputs[0]); fundo.inputs[1].default_value = .85
    return s


FONTE = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fontes', 'pt-serif-700.ttf')  # licenca OFL


def main():
    args = sys.argv[sys.argv.index('--') + 1:]; pasta = os.path.abspath(args[0]); so = args[1:]
    os.makedirs(pasta, exist_ok=True)
    for nome, (w, h, _corte, faz) in CATALOGO.items():
        if so and nome not in so: continue
        s = cena(w, h); faz(Peca(materiais()), w, h); s.render.filepath = os.path.join(pasta, f'{nome}.webp'); bpy.ops.render.render(write_still=True)
    LUZ = {}

    def cor(nome):
        """A cor do meio da peca pronta, em sRGB de 0 a 255: o teste confere o tom do couro por ela."""
        if not os.path.exists(os.path.join(pasta, f'{nome}.webp')): return None
        im = bpy.data.images.load(os.path.join(pasta, f'{nome}.webp')); L, A = im.size; px = im.pixels[:]
        meio = lambda a, b: [sum(px[(y * L + x) * 4 + k] for y in range(int(A * a), int(A * b), 2) for x in range(L * 2 // 5, L * 3 // 5, 2)) for k in range(3)]
        LUZ[nome] = [round(sum(meio(.62, .74)), 1), round(sum(meio(.26, .38)), 1)]
        soma = [sum(px[(y * L + x) * 4 + k] for y in range(A * 2 // 5, A * 3 // 5, 2) for x in range(L * 2 // 5, L * 3 // 5, 2)) for k in range(4)]
        return [round(255 * v / soma[3]) for v in soma[:3]] if soma[3] > 0 else None
    cortes = {n: {'largura': w, 'altura': h, **({} if c is None else {'corte': list(c), 'cor': cor(n), 'luz': LUZ.get(n)})} for n, (w, h, c, _f) in CATALOGO.items()}
    with open(os.path.join(pasta, 'cortes.json'), 'w', encoding='utf8', newline='\n') as f: f.write(json.dumps(cortes, indent=1) + '\n')


main()
