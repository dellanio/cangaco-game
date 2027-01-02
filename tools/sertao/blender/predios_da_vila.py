"""A vila em si: a igreja, o acude, a torre, o casarao, a bodega, a feira, quem se contrata, o quartel e os bichos."""
import math

from mathutils import Matrix, Vector

from casa import (ESCURO, alicerce, andaime, bandeira, barril, caixote, cerca, empena, entulho, esqueleto, faixa_do_bando, fumaca, liso, palha_quatro_aguas, parede,
                  pote, saco, telhado_duas_aguas, telhado_quatro_aguas, telhado_uma_agua, toras)
from malha import linear
from oficio import bloco, corda, degraus, lados, mesa, penedo, tacho, toldo
from predios import casa, predio

OCRE = (1.02, 0.80, 0.50)
CAL_AZUL = '#6f8f9c'


def pilar(m, x, y, z0, z1, a=0.07, mat='cal', tom=(1.0,) * 3):
    m.caixa(x - a, x + a, y - a, y + a, z0, z1, mat, tom=tom, chanfro=0.012 if m.nivel == 0 else 0)
    if m.nivel == 0:
        m.caixa(x - a - 0.025, x + a + 0.025, y - a - 0.025, y + a + 0.025, z1 - 0.07, z1, mat, tom=tuple(k * 1.08 for k in tom))
        m.caixa(x - a - 0.02, x + a + 0.02, y - a - 0.02, y + a + 0.02, z0, z0 + 0.07, mat, tom=tuple(k * 0.85 for k in tom))


def cruz(m, x, y, z, h, mat='tabua', tom=(0.7,) * 3, grosso=0.03):
    if m.nivel == 2:
        m.vara((x, y, z), (x, y, z + h), grosso * 1.3, mat=mat, lados=3, tom=tom, pontas=False)
        m.vara((x - h * 0.32, y, z + h * 0.62), (x + h * 0.32, y, z + h * 0.62), grosso * 1.3, mat=mat, lados=3, tom=tom, pontas=False)
        return
    m.caixa(x - grosso, x + grosso, y - grosso * 0.7, y + grosso * 0.7, z, z + h, mat, tom=tom)
    m.caixa(x - h * 0.32, x + h * 0.32, y - grosso * 0.7, y + grosso * 0.7, z + h * 0.58, z + h * 0.58 + grosso * 2, mat, tom=tom)


@predio('church', 3, 3)
def igreja(m):
    """Capela caiada de frontao recortado, nave comprida e o campanario de um lado so, com o sino a vista."""
    m.alto = 1.55
    x0, x1, y0, y1, z0, z1 = -0.62, 0.98, -0.72, 1.3, 0.16, 1.42
    alicerce(m, x0, x1, y0, y1, z0)
    t = casa(m, x0, x1, y0, y1, z0, z1, 'cal', tom=(1.06, 1.05, 1.02), sul=[(0.56, 1.04, 0.0, 0.92, 'porta-azul')],
             leste=[(0.45, 0.72, 0.5, 0.98, 'janela-azul'), (1.25, 1.52, 0.5, 0.98, 'janela-azul')])
    xm = (x0 + x1) / 2
    empena(m, (x1, y1), (x0, y1), z1, 2.02, 'cal', tom=t)
    telhado_duas_aguas(m, x0, x1, y0 + 0.08, y1, z1, 2.02, 'telha', beiral=0.13, oitao=0.02, eixo='y', tom=1.0)
    # o frontao passa por cima do telhado e desce em degraus
    perfil = [(-0.92, 0.0), (0.92, 0.0), (0.92, 0.22), (0.66, 0.30), (0.52, 0.58), (0.24, 0.72), (0.0, 0.92), (-0.24, 0.72), (-0.52, 0.58), (-0.66, 0.30), (-0.92, 0.22)]
    if m.nivel == 2: perfil = [(-0.92, 0.0), (0.92, 0.0), (0.92, 0.22), (0.0, 0.92), (-0.92, 0.22)]
    with m.fase('parede'):
        f = y0 - 0.03
        p = [(xm + u, v) for u, v in perfil]
        m.face([(x, f, z1 + z) for x, z in p], 'cal', tom=(1.1, 1.09, 1.06), ini=0.70)
        if m.nivel < 2: m.face([(x, f + 0.13, z1 + z) for x, z in reversed(p)], 'cal', tom=(0.9,) * 3, ini=0.70)
        for (xa, za), (xb, zb) in zip(p[2:], p[3:] + p[:1]):
            m.face([(xa, f, z1 + za), (xa, f + 0.13, z1 + za), (xb, f + 0.13, z1 + zb), (xb, f, z1 + zb)], 'cal', tom=(1.12, 1.1, 1.05), ini=0.70)
    with m.fase('acabamento'):
        azul = liso(CAL_AZUL)
        m.caixa(xm - 0.94, xm + 0.94, y0 - 0.075, y0 - 0.03, z1 - 0.03, z1 + 0.05, 'liso', tom=azul)
        if m.nivel < 2:
            for x in (x0 + 0.02, x1 - 0.02): m.caixa(x - 0.07, x + 0.07, y0 - 0.06, y0, z0, z1 - 0.03, 'liso', tom=azul)
            # a rosacea
            n = lados(m, 12, 6, 4)
            c = Vector((xm, y0 - 0.045, z1 + 0.38))
            for r, cor, dy in ((0.15, azul, 0.0), (0.10, ESCURO, -0.006)):
                pts = [c + Vector((r * math.cos(2 * math.pi * i / n), dy, r * math.sin(2 * math.pi * i / n))) for i in range(n)]
                m.face(pts, 'liso', tom=cor)
        cruz(m, xm, y0 + 0.03, z1 + 0.90, 0.40)
    # o campanario
    a0, a1, b0, b1 = -1.30, -0.66, -0.66, -0.02
    with m.fase('alicerce'): m.caixa(a0 - 0.05, a1, b0 - 0.05, b1 + 0.05, 0, z0, 'pedra_seca', chanfro=0.02 if m.nivel == 0 else 0)
    for p, q, furo in (((a0, b0), (a1, b0), [(0.20, 0.44, 0.75, 1.08, 'vao')]), ((a1, b0), (a1, b1), []), ((a1, b1), (a0, b1), []), ((a0, b1), (a0, b0), [(0.20, 0.44, 0.75, 1.08, 'vao')])):
        parede(m, p, q, z0, 1.78, 'cal', furo if m.nivel < 2 else [], tom=(1.04, 1.03, 1.0), passo_z=0.6)
    with m.fase('acabamento'):
        m.caixa(a0 - 0.06, a1 + 0.06, b0 - 0.06, b1 + 0.06, 1.78, 1.86, 'liso', tom=azul)
        for x in (a0 + 0.07, a1 - 0.07):
            for y in (b0 + 0.07, b1 - 0.07): m.caixa(x - 0.07, x + 0.07, y - 0.07, y + 0.07, 1.86, 2.34, 'cal', tom=(1.06, 1.05, 1.0), sem=('z-', 'z+'))
        m.caixa(a0 - 0.05, a1 + 0.05, b0 - 0.05, b1 + 0.05, 2.34, 2.42, 'cal', tom=(1.1, 1.08, 1.04))
        cx, cy = (a0 + a1) / 2, (b0 + b1) / 2
        m.torno((cx, cy, 2.02), [(0.16, 0.0), (0.13, 0.07), (0.10, 0.18), (0.05, 0.24), (0.0, 0.25)], 'metal', lados=lados(m, 10, 6, 4), tom=(1.35, 0.95, 0.42))
        if m.nivel < 2: m.vara((a0 + 0.05, cy, 2.29), (a1 - 0.05, cy, 2.29), 0.025, lados=4)
    with m.fase('telhado'):
        topo = (cx, cy, 2.86)
        e = [(a0 - 0.09, b0 - 0.09, 2.42), (a1 + 0.09, b0 - 0.09, 2.42), (a1 + 0.09, b1 + 0.09, 2.42), (a0 - 0.09, b1 + 0.09, 2.42)]
        for i in range(4): m.face([e[i], e[(i + 1) % 4], topo], 'telha', tom=(1.0,) * 3, ini=0.9)
    with m.fase('acabamento'): cruz(m, cx, cy, 2.82, 0.28, 'metal', (0.6,) * 3, 0.018)
    with m.fase('objeto'):
        degraus(m, xm, y0 - 0.05, 0.72, z0, 2)
        # o cruzeiro do adro
        if m.nivel < 2: m.caixa(-1.18, -0.86, -1.32, -1.0, 0, 0.12, 'pedra_seca', chanfro=0.02 if m.nivel == 0 else 0)
        cruz(m, -1.02, -1.16, 0.10, 0.86, 'tronco', (0.95,) * 3, 0.035)
    bandeira(m, 1.12, y1 - 0.1, 0.0, 2.35)
    faixa_do_bando(m, xm - 0.32, xm + 0.32, y0 - 0.05, 1.16, 1.22)
    andaime(m, x0, x1, y0, y1, 1.5)
    entulho(m, -1.2, 0.9, -0.7, 1.2)
    m.ancora('porta', xm, -0.72, 0)


@predio('reservoir', 4, 3)
def acude(m):
    """O barreiro de pedra: um espelho d'agua redondo, o dique grosso ao sul, a comporta e os potes de quem veio buscar."""
    m.alto = 0.5
    cx, cy, a, b = 0.0, 0.24, 1.74, 1.02
    n = lados(m, 24, 14, 9)
    P = lambda i, k, z: Vector((cx + a * k * math.cos(2 * math.pi * i / n), cy + b * k * math.sin(2 * math.pi * i / n), z))
    # quanto o muro sobe em cada lado: alto no sul, quase nada no norte, onde a agua entra
    alto = lambda i: 0.18 + 0.26 * max(0.0, -math.sin(2 * math.pi * i / n)) ** 0.7
    with m.fase('alicerce'):
        # a cava: o barro batido que a enxada abre antes do muro
        m.face([P(i, 1.08, 0.03) for i in range(n)], 'lama', tom=(0.95,) * 3)
    with m.fase('acabamento'):
        fundo, meio, margem = liso('#2c4f57'), liso('#3f6d70'), liso('#769e88')
        for i in range(n):
            m.face([P(i, 0.0, 0.10), P(i, 0.52, 0.10), P(i + 1, 0.52, 0.10)], 'liso', tom=fundo)
            m.face([P(i, 0.52, 0.10), P(i, 0.80, 0.10), P(i + 1, 0.80, 0.10), P(i + 1, 0.52, 0.10)], 'liso', tom=meio)
            m.face([P(i, 0.80, 0.10), P(i, 0.90, 0.10), P(i + 1, 0.90, 0.10), P(i + 1, 0.80, 0.10)], 'liso', tom=margem)
    with m.fase('parede'):
        for i in range(n):
            h0, h1 = alto(i), alto(i + 1)
            t = m.tom(1.0, 0.08)
            m.face([P(i + 1, 0.88, 0.02), P(i, 0.88, 0.02), P(i, 0.90, h0), P(i + 1, 0.90, h1)], 'pedra_seca', tom=tuple(k * 0.72 for k in t))
            m.face([P(i, 0.90, h0), P(i, 1.05, h0 + 0.01), P(i + 1, 1.05, h1 + 0.01), P(i + 1, 0.90, h1)], 'pedra_seca', tom=tuple(k * 1.15 for k in t))
            m.face([P(i, 1.05, h0 + 0.01), P(i, 1.12, 0), P(i + 1, 1.12, 0), P(i + 1, 1.05, h1 + 0.01)], 'pedra_seca', tom=t)
    with m.fase('objeto'):
        # pedras grandes na crista do dique
        for i in range(lados(m, 9, 4, 0)):
            ang = math.pi * (1.12 + 0.76 * (i + 0.5) / lados(m, 9, 4, 1))
            if abs(math.cos(ang)) < 0.16: continue
            m._dano = 0.2 + 0.7 * ((i * 4) % 9) / 9
            penedo(m, cx + a * 0.98 * math.cos(ang), cy + b * 0.98 * math.sin(ang), 0.40, m.acaso(0.08, 0.13), m.acaso(0.08, 0.13), 6)
        m._dano = 9
        # a comporta: dois mouroes, a trave e a tabua
        ys = cy - b * 0.97
        for s in (-1, 1): m.vara((s * 0.25, ys, 0), (s * 0.25, ys, 0.98), 0.05, lados=lados(m, 6, 4, 3), tom=(1.1,) * 3)
        m._dano = 0.5
        m.vara((-0.36, ys, 0.95), (0.36, ys, 0.95), 0.045, lados=lados(m, 6, 4, 3), tom=(1.15,) * 3)
        m.caixa(-0.20, 0.20, ys - 0.03, ys + 0.03, 0.22, 0.66, 'tabua', tom=(1.3,) * 3, chanfro=0.01 if m.nivel == 0 else 0)
        m.vara((0, ys, 0.64), (0, ys, 1.16), 0.022, lados=4, tom=(1.0,) * 3)
        m._dano = 9
        # a bica e o cocho
        m.caixa(-0.10, 0.10, -1.16, ys - 0.02, 0.20, 0.26, 'tabua', tom=(1.1,) * 3, eixo_u=(1, 0, 0))
        m.caixa(-0.34, 0.34, -1.40, -1.14, 0, 0.17, 'tronco', tom=(1.1,) * 3, chanfro=0.02 if m.nivel == 0 else 0)
        m.quadro((-0.29, -1.36, 0.172), (0.29, -1.36, 0.172), (0.29, -1.18, 0.172), (-0.29, -1.18, 0.172), 'liso', tom=liso('#4f7d7c'))
        if m.nivel < 2:
            for x, y, r in ((0.62, -1.22, 0.12), (0.86, -1.30, 0.10), (-0.66, -1.26, 0.11)): pote(m, x, y, 0, r, r * 2.1)
        # taboa na beira rasa
        for i in range(lados(m, 13, 5, 2)):
            ang = math.pi * (0.18 + 0.62 * i / 12)
            x, y = cx + a * 0.84 * math.cos(ang), cy + b * 0.84 * math.sin(ang)
            h = m.acaso(0.32, 0.55)
            m.vara((x, y, 0.08), (x + m.acaso(-0.05, 0.05), y + m.acaso(-0.03, 0.03), h), 0.016, 0.006, 'liso', lados=3, tom=liso('#7c8a4a', m.acaso(0.8, 1.2)), pontas=False)
            if m.nivel == 0 and i % 2 == 0: m.vara((x, y, h - 0.02), (x, y, h + 0.10), 0.018, mat='liso', lados=5, tom=liso('#5d3f28'))
    bandeira(m, -1.72, -0.86, 0.0, 1.9)
    entulho(m, -1.5, 1.5, -0.9, 1.0, 9)
    m.ancora('porta', 0.0, -1.44, 0)


@predio('watchtower', 2, 2)
def torre(m):
    """Torre quadrada de pedra que afina ate a plataforma de madeira, com o vigia no alto e o monte de pedras embaixo."""
    m.alto = 1.8
    a, b, z1 = 0.70, 0.54, 1.86
    cy = 0.14
    alicerce(m, -a, a, cy - a, cy + a, 0.12, 0.05)
    with m.fase('parede'):
        k = lados(m, 5, 2, 1)
        for i in range(k):
            for lado in range(4):
                def canto(q, j):
                    r = a + (b - a) * j / k
                    s = [(-1, -1), (1, -1), (1, 1), (-1, 1)][q % 4]
                    return (s[0] * r, cy + s[1] * r, 0.12 + (z1 - 0.12) * j / k)
                m.quadro(canto(lado, i), canto(lado + 1, i), canto(lado + 1, i + 1), canto(lado, i + 1), 'pedra_seca', tom=m.tom(0.98 if i else 0.86, 0.05))
        # cunhais de pedra maior
        if m.nivel == 0:
            for sx in (-1, 1):
                for i in range(6):
                    v = i / 6; r = a + (b - a) * v; z = 0.12 + (z1 - 0.12) * v
                    c = 0.10 + 0.04 * (i % 2)
                    m.caixa(min(sx * r, sx * (r - c)) - 0.01, max(sx * r, sx * (r - c)) + 0.01, cy - r - 0.02, cy - r + 0.08, z, z + 0.22, 'pedra', tom=m.tom(1.12, 0.08), chanfro=0.015)
    with m.fase('acabamento'):
        f = cy - a
        m.quadro((-0.20, f + 0.005, 0.12), (0.20, f + 0.005, 0.12), (0.20, f + 0.055, 0.86), (-0.20, f + 0.055, 0.86), 'liso', tom=ESCURO)
        m.caixa(-0.27, 0.27, f - 0.01, f + 0.09, 0.86, 0.96, 'tabua', tom=(0.9,) * 3)
        if m.nivel < 2:
            m.quadro((0.0, f - 0.004, 0.13), (0.19, f - 0.004, 0.13), (0.19, f + 0.045, 0.85), (0.0, f + 0.045, 0.85), 'tabua', tom=(1.1,) * 3)
            m.quadro((-0.05, cy - 0.60, 1.18), (0.05, cy - 0.60, 1.18), (0.05, cy - 0.565, 1.46), (-0.05, cy - 0.565, 1.46), 'liso', tom=ESCURO)
        # maos-francesas e o piso
        for s in ((-1, 1) if m.nivel < 2 else ()):
            for yy, d in ((cy - b, -1), (cy + b, 1)): m.vara((s * 0.42, yy, z1 - 0.32), (s * 0.42, yy + d * 0.22, z1 + 0.0), 0.034, lados=4, tom=(0.95,) * 3)
        c = 0.80
        m.caixa(-c, c, cy - c, cy + c, z1, z1 + 0.08, 'tabua', tom=(1.15,) * 3, chanfro=0.012 if m.nivel == 0 else 0, eixo_u=(1, 0, 0))
        for x in (-c + 0.05, c - 0.05):
            for y in (cy - c + 0.05, cy + c - 0.05): m.vara((x, y, z1 + 0.06), (x, y, z1 + 0.96), 0.038, lados=lados(m, 5, 4, 3), tom=(1.05,) * 3)
        for z in ((0.24, 0.42) if m.nivel == 0 else (0.38,)):
            for p, q in (((-c + 0.05, cy - c + 0.05), (c - 0.05, cy - c + 0.05)), ((c - 0.05, cy - c + 0.05), (c - 0.05, cy + c - 0.05)), ((-c + 0.05, cy + c - 0.05), (-c + 0.05, cy - c + 0.05))):
                m.vara((*p, z1 + z), (*q, z1 + z), 0.024, lados=lados(m, 4, 3, 3), tom=(1.15,) * 3, pontas=False)
    if m.nivel < 2: telhado_quatro_aguas(m, -0.78, 0.78, cy - 0.78, cy + 0.78, z1 + 0.96, z1 + 1.40, beiral=0.10, tom=0.86)
    else:
        with m.fase('telhado'):
            t = (0, cy, z1 + 1.42); r = 0.9
            q = [(-r, cy - r, z1 + 0.92), (r, cy - r, z1 + 0.92), (r, cy + r, z1 + 0.92), (-r, cy + r, z1 + 0.92)]
            for i in range(4): m.face([q[i], q[(i + 1) % 4], t], 'telha', tom=(0.82,) * 3, ini=0.9)
    with m.fase('objeto'):
        # a escada de mao, no lado leste
        for x in ((0.76, 0.76),) if m.nivel < 2 else ():
            for y in (cy - 0.20, cy + 0.02): m.vara((0.94, y, 0), (0.60, y, z1), 0.022, lados=4, tom=(1.2,) * 3)
            for i in range(lados(m, 9, 4, 0)):
                v = (i + 0.7) / lados(m, 9, 4, 1)
                if v < 1: m.vara((0.94 - 0.34 * v, cy - 0.20, z1 * v), (0.94 - 0.34 * v, cy + 0.02, z1 * v), 0.015, lados=3, tom=(1.25,) * 3, pontas=False)
    bandeira(m, -0.80, cy + 0.80, z1, z1 + 1.86)
    entulho(m, -0.7, 0.7, -0.6, 0.8, 12)
    m.ancora('porta', 0.0, -0.58, 0)
    m.ancora('entrada0', -0.66, -0.80, 0)
    m.ancora('vigia', 0.0, cy - 0.3, z1 + 0.08)


@predio('schoolhouse', 3, 3)
def casa_do_coronel(m):
    """Casarao caiado de platibanda recortada, varanda de pilares na frente inteira e janelas altas azuis."""
    m.alto = 1.6
    m.coluna, m.lance = 0.21, 0.50
    x0, x1, y0, y1, z0, z1 = -1.30, 1.30, -0.36, 1.28, 0.22, 1.66
    alicerce(m, x0, x1, -0.98, y1, z0)
    t = casa(m, x0, x1, y0, y1, z0, z1, 'cal', tom=(1.05, 1.02, 0.95), sul=[(0.34, 0.66, 0.30, 0.96, 'janela-azul'), (1.06, 1.54, 0.0, 1.02, 'porta-azul'), (1.94, 2.26, 0.30, 0.96, 'janela-azul')],
             leste=[(0.60, 0.92, 0.34, 0.94, 'janela-azul')], oeste=[(0.70, 1.02, 0.34, 0.94, 'janela-azul')])
    if m.nivel < 2: telhado_quatro_aguas(m, x0 + 0.08, x1 - 0.08, y0 + 0.14, y1, z1 + 0.04, z1 + 0.50, beiral=0.05, tom=1.0)
    else:
        with m.fase('telhado'):
            q = [(x0, y0 + 0.1, z1), (x1, y0 + 0.1, z1), (x1, y1, z1), (x0, y1, z1)]
            ym = (y0 + y1) / 2 + 0.05; e, d = (x0 + 0.75, ym, z1 + 0.5), (x1 - 0.75, ym, z1 + 0.5)
            for f in ([q[0], q[1], d, e], [q[1], q[2], d], [q[2], q[3], e, d], [q[3], q[0], e]): m.face(f, 'telha', tom=(0.72,) * 3, ini=0.9)
    # a platibanda: sobe no meio, com a cimalha azul
    azul = liso(CAL_AZUL)
    with m.fase('parede'):
        p = [(x0 - 0.04, 0.0), (x1 + 0.04, 0.0), (x1 + 0.04, 0.30), (0.56, 0.30), (0.44, 0.50), (-0.44, 0.50), (-0.56, 0.30), (x0 - 0.04, 0.30)]
        f = y0 - 0.05
        m.face([(x, f, z1 + z) for x, z in p], 'cal', tom=(1.1, 1.07, 1.0), ini=0.72)
        if m.nivel < 2: m.face([(x, f + 0.13, z1 + z) for x, z in reversed(p)], 'cal', tom=(0.85,) * 3, ini=0.72)
        for (xa, za), (xb, zb) in zip(p[2:], p[3:] + p[:1]):
            m.face([(xa, f - 0.02, z1 + za), (xa, f + 0.13, z1 + za), (xb, f + 0.13, z1 + zb), (xb, f - 0.02, z1 + zb)], 'liso', tom=azul, ini=0.72)
    with m.fase('acabamento'):
        m.caixa(x0 - 0.07, x1 + 0.07, y0 - 0.09, y0 - 0.05, z1 - 0.02, z1 + 0.06, 'liso', tom=azul)
        if m.nivel == 0:
            for x in (-0.98, 0.98): m.caixa(x - 0.17, x + 0.17, y0 - 0.075, y0 - 0.05, z1 + 0.11, z1 + 0.24, 'liso', tom=azul)
            m.torno((0, y0 + 0.02, z1 + 0.50), [(0.06, 0), (0.085, 0.07), (0.05, 0.14), (0.0, 0.22)], 'cal', lados=8, tom=(1.05,) * 3)
        # a varanda
        for x in ((x0 + 0.06, -0.52, 0.52, x1 - 0.06) if m.nivel < 2 else (x0 + 0.06, x1 - 0.06)): pilar(m, x, -0.92, z0, 1.14, 0.065)
        m.caixa(x0, x1, -0.99, -0.86, 1.14, 1.22, 'cal', tom=(1.08, 1.05, 1.0))
        if m.nivel == 0:
            for xa, xb in ((x0 + 0.13, -0.58), (0.58, x1 - 0.13)):
                m.caixa(xa, xb, -0.95, -0.89, z0 + 0.30, z0 + 0.35, 'tabua', tom=(1.1,) * 3, eixo_u=(0, 1, 0))
                for i in range(6): m.vara((xa + (xb - xa) * (i + 0.5) / 6, -0.92, z0), (xa + (xb - xa) * (i + 0.5) / 6, -0.92, z0 + 0.31), 0.018, mat='tabua', lados=4, tom=(1.15,) * 3)
    telhado_uma_agua(m, x0, x1, -0.92, y0, 1.22, 1.46, 'telha', beiral=0.10, oitao=0.06, tom=1.02)
    with m.fase('objeto'):
        degraus(m, 0.0, -1.03, 0.80, z0, 2, 0.14)
        with m.em(Matrix.Translation((0.86, -0.62, z0))): mesa(m, -0.24, 0.24, -0.12, 0.12, 0.30, 1.2)
        if m.nivel == 0:
            m.caixa(0.74, 0.94, -0.70, -0.58, z0 + 0.30, z0 + 0.312, 'liso', tom=liso('#efe3c4'))
            m.torno((1.02, -0.60, z0 + 0.30), [(0.03, 0), (0.02, 0.05), (0, 0.05)], 'liso', lados=6, tom=liso('#223a52'))
            pote(m, -1.14, -1.18, 0, 0.12, 0.24); pote(m, 1.14, -1.18, 0, 0.12, 0.24)
            for x in (-1.14, 1.14):
                for i in range(5):
                    ang = 1.256 * i
                    m.vara((x, -1.18, 0.22), (x + 0.13 * math.cos(ang), -1.18 + 0.13 * math.sin(ang), 0.42), 0.022, 0.004, 'liso', lados=3, tom=liso('#6c8a45'), pontas=False)
    bandeira(m, x1 + 0.06, y1 + 0.02, 0.0, 2.85)
    faixa_do_bando(m, -0.30, 0.30, -1.0, 1.15, 1.21)
    andaime(m, x0, x1, -0.95, y1, 1.6)
    entulho(m, -1.2, 1.2, -0.8, 1.2, 12)
    m.ancora('porta', 0.0, -1.06, 0)
    m.ancora('entrada0', -0.92, -0.64, z0)


@predio('inn', 4, 3)
def bodega(m):
    """Casa ocre em L: o corpo comprido, a ala que avanca, o balcao no canto e as mesas na sombra do alpendre."""
    m.alto = 1.3
    m.coluna, m.lance = 0.27, 0.80
    x0, x1, y0, y1, z0, z1 = -1.80, 1.72, 0.10, 1.28, 0.12, 1.24
    alicerce(m, x0, x1, y0, y1, z0)
    t = casa(m, x0, x1, y0, y1, z0, z1, 'cal', tom=OCRE, sul=[(1.62, 2.10, 0.0, 0.96, 'porta-verde'), (2.60, 3.04, 0.40, 0.84, 'janela-verde')],
             leste=[(0.42, 0.80, 0.40, 0.84, 'janela-verde')])
    ym = (y0 + y1) / 2
    empena(m, (x1, y0), (x1, y1), z1, 1.80, 'cal', tom=t); empena(m, (x0, y1), (x0, y0), z1, 1.80, 'cal', tom=t)
    telhado_duas_aguas(m, x0, x1, y0, y1, z1, 1.80, 'telha', beiral=0.13, oitao=0.10, tom=1.0)
    # a ala da frente, com o balcao aberto para a rua
    ax0, ax1, ay0 = -1.80, -0.62, -0.78
    alicerce(m, ax0, ax1, ay0, y0, z0)
    esqueleto(m, ax0 + 0.02, ax1 - 0.02, ay0 + 0.02, y0, z0, z1)
    parede(m, (ax0, ay0), (ax1, ay0), z0, z1, 'cal', [(0.24, 0.94, 0.42, 0.90, 'vao')], tom=t)
    parede(m, (ax1, ay0), (ax1, y0), z0, z1, 'cal', [], tom=t)
    parede(m, (ax0, y0), (ax0, ay0), z0, z1, 'cal', [(0.28, 0.62, 0.42, 0.84, 'janela-verde')], tom=t)
    empena(m, (ax0, ay0), (ax1, ay0), z1, 1.76, 'cal', tom=t, furo=(0.09, -0.34))
    telhado_duas_aguas(m, ax0, ax1, ay0, 0.64, z1, 1.76, 'telha', beiral=0.10, oitao=0.12, eixo='y', tom=1.0)
    with m.fase('acabamento'):
        m.caixa(ax0 + 0.16, ax1 - 0.16, ay0 - 0.17, ay0 + 0.05, z0 + 0.36, z0 + 0.42, 'tabua', tom=(1.35,) * 3, chanfro=0.01 if m.nivel == 0 else 0, eixo_u=(0, 1, 0))
        if m.nivel == 0:
            for i, cor in enumerate(('#5b7a4a', '#a8763f', '#7b3b2c')):
                m.torno((ax0 + 0.40 + 0.15 * i, ay0 - 0.02, z0 + 0.42), [(0.032, 0), (0.034, 0.09), (0.012, 0.13), (0.013, 0.17), (0, 0.17)], 'liso', lados=6, tom=liso(cor))
            # a tabuleta sem letra: uma caneca recortada
            m.vara((ax1, ay0 - 0.02, 1.16), (ax1 + 0.38, ay0 - 0.02, 1.16), 0.018, lados=4)
            m.caixa(ax1 + 0.10, ax1 + 0.36, ay0 - 0.035, ay0 - 0.01, 0.88, 1.10, 'tabua', tom=(1.5, 1.35, 1.1), chanfro=0.008)
            m.caixa(ax1 + 0.17, ax1 + 0.26, ay0 - 0.045, ay0 - 0.034, 0.93, 1.05, 'liso', tom=liso('#7b3b2c'))
    # o alpendre das mesas
    telhado_uma_agua(m, -0.50, x1, -0.66, y0, 0.92, 1.18, 'telha', beiral=0.08, oitao=0.05, tom=0.98)
    with m.fase('esqueleto'):
        for x in ((-0.42, 0.62, 1.66) if m.nivel < 2 else (-0.42, 1.66)): m.vara((x, -0.62, 0), (x, -0.62, 0.92), 0.042, lados=lados(m, 6, 4, 3), tom=(1.0,) * 3)
        m.vara((-0.50, -0.62, 0.92), (1.74, -0.62, 0.92), 0.034, lados=4, tom=(0.95,) * 3)
    with m.fase('objeto'):
        for x, y in ((0.98, -1.06),) if m.nivel else ((0.98, -1.06), (1.30, -0.30)):
            n = lados(m, 10, 6, 4)
            m.torno((x, y, 0.30), [(0.22, 0), (0.22, 0.035), (0, 0.035)], 'tabua', lados=n, tom=(1.35,) * 3)
            m.vara((x, y, 0), (x, y, 0.30), 0.04, lados=4)
            if m.nivel < 2:
                for ang in (0.6, 2.5, 4.4): m.torno((x + 0.34 * math.cos(ang), y + 0.30 * math.sin(ang), 0), [(0.065, 0), (0.075, 0.17), (0, 0.17)], 'tronco', lados=lados(m, 7, 5, 3), tom=(1.15,) * 3)
            if m.nivel == 0: m.torno((x + 0.06, y, 0.335), [(0.025, 0), (0.03, 0.06), (0, 0.055)], 'liso', lados=6, tom=liso('#a55d3c'))
        barril(m, -1.62, -1.10, 0, 0.14, 0.34); barril(m, -1.32, -1.18, 0, 0.12, 0.30)
    bandeira(m, x1 + 0.08, y1 + 0.04, 0.0, 2.55)
    faixa_do_bando(m, -0.24, 0.36, y0 - 0.012, 1.08, 1.14)
    fumaca(m, 1.2, ym, 1.84)
    andaime(m, x0, x1, ay0, y1, 1.3)
    entulho(m, -1.7, 1.6, -0.7, 1.2, 10)
    m.ancora('porta', 0.06, -0.72, 0)
    for i, (x, y) in enumerate([(-1.02, -1.16), (-0.72, -1.16), (-1.02, -1.38), (-0.72, -1.38)]): m.ancora(f'entrada{i}', x, y, 0)


@predio('marketplace', 4, 3)
def feira(m):
    """Quatro toldos de pano em volta do largo, cada banca com o que vende; no meio, o caminho de quem compra."""
    m.alto = 1.0
    with m.fase('alicerce'):
        m.caixa(-1.92, 1.92, -1.30, 1.40, 0, 0.035, 'terra', tom=(1.06, 1.0, 0.94))
    # panos de cor de terra e de anil lavado: vermelho, azul, verde e amarelo vivos sao dos bandos, e a feira nao tem lado
    cafe, roxo, linho, ferrugem = (linear(c) for c in ('#6d4a36', '#75566a', '#8b7c66', '#9a6a3c'))
    toldo(m, -1.74, -0.52, 0.40, 1.22, 1.02, ferrugem, ('#d9ae4c', '#e7d9b4', '#d9ae4c', '#8f5a34'), parte=1)
    toldo(m, 0.52, 1.74, 0.40, 1.22, 1.02, roxo, ('#e4d3ab', '#c97f4a', '#e4d3ab', '#7d8a4e'), parte=2)
    toldo(m, -1.74, -0.52, -0.98, -0.22, 0.90, linho, ('#a8482f', '#7d8a4e', '#c9a04a', '#a8482f'), parte=3)
    toldo(m, 0.52, 1.74, -0.98, -0.22, 0.90, cafe, ('#8f5a34', '#e7d9b4', '#d9ae4c', '#8f5a34'), parte=4)
    with m.fase('objeto'):
        if m.nivel < 2:
            for x, y in ((-0.30, 0.98), (0.30, 1.12), (-0.24, 1.24)): saco(m, x, y, 0.035, 0.9, deitado=False)
            caixote(m, 0.30, 0.78, 0.035, 0.24, 0.20, 0.3); caixote(m, -1.84, -0.06, 0.035, 0.2, 0.18, 0.1)
            pote(m, 1.86, 0.02, 0.035, 0.12, 0.25); 
            if m.nivel == 0: pote(m, 1.82, 0.26, 0.035, 0.09, 0.19)
        if m.nivel == 0:
            # rede e corda penduradas entre as bancas
            corda(m, (-0.52, 0.40, 1.0), (0.52, 0.40, 1.0), 0.008)
            with m.parte(5, (0, 0.40, 0.99), (0, 0, 1), 'pendura'):
                for i, cor in enumerate(('#9a6a3c', '#e4d3ab', '#75566a', '#8b7c66', '#e4d3ab')):
                    x = -0.40 + 0.20 * i
                    m.face([(x - 0.07, 0.395, 0.99), (x, 0.395, 0.84), (x + 0.07, 0.395, 0.99)], 'pano', tom=linear(cor))
                    m.face([(x + 0.07, 0.40, 0.99), (x, 0.40, 0.84), (x - 0.07, 0.40, 0.99)], 'pano', tom=linear(cor))
    bandeira(m, 0.0, 1.30, 0.0, 2.0)
    entulho(m, -1.6, 1.6, -0.9, 1.2)
    m.ancora('porta', 0.0, -1.32, 0)
    for i, (x, y) in enumerate([(-1.50, -1.22), (-1.06, -1.22), (-0.62, -1.22)]): m.ancora(f'entrada{i}', x, y, 0.035)
    for i, (x, y) in enumerate([(0.62, -1.22), (1.06, -1.22), (1.50, -1.22)]): m.ancora(f'saida{i}', x, y, 0.035)


def bicho(m, pelo, escuro, comp, alto, chifre, partes=(0, 0)):
    """O bode ou o cavalo do lote: o mesmo bicho da mercadoria de perto, e so o vulto de longe. `partes`: os numeros da cabeca e do rabo."""
    from mercadorias import parte_do_bicho, quadrupede
    if m.nivel < 2:
        quadrupede(m, pelo, escuro, comp, alto, chifre, partes)
        return
    t, k = comp, alto
    m.vara((0, t * 0.42, k * 0.70), (0, -t * 0.34, k * 0.70), k * 0.17, k * 0.19, 'liso', lados=5, tom=pelo)
    with parte_do_bicho(m, partes[0], (0, -t * .34, k * .72), 'cabeca'):
        m.vara((0, -t * 0.30, k * 0.74), (0, -t * 0.54, k * 1.04), k * 0.10, k * 0.07, 'liso', lados=3, tom=pelo, pontas=False)
        m.vara((0, -t * 0.48, k * 1.04), (0, -t * 0.76, k * 0.88), k * 0.07, k * 0.04, 'liso', lados=4, tom=escuro if chifre else pelo)
    for y in (-t * 0.27, t * 0.31): m.vara((0, y, k * 0.62), (0, y, 0), k * 0.11, k * 0.09, 'liso', lados=3, tom=tuple(q * 0.8 for q in pelo) if chifre else escuro, pontas=False)


def sela(m, x, y, z, giro=0.0):
    with m.em(Matrix.Translation((x, y, z)) @ Matrix.Rotation(giro, 4, 'Z')):
        c = tuple(k * 1.1 for k in linear('#7a4a2c'))
        for s in (-1, 1): m.face([(-0.13, 0, 0.05), (0.13, 0, 0.05), (0.11, s * 0.13, -0.16), (-0.11, s * 0.13, -0.16)][:: (1 if s < 0 else -1)], 'liso', tom=c)
        m.vara((-0.15, 0, 0.05), (0.13, 0, 0.05), 0.045, mat='liso', lados=lados(m, 6, 4, 3), tom=c)
        if m.nivel == 0: m.vara((-0.15, 0, 0.05), (-0.17, 0, 0.17), 0.05, 0.03, 'liso', lados=5, tom=c); m.vara((0.12, 0, 0.05), (0.15, 0, 0.14), 0.025, mat='liso', lados=4, tom=c)


@predio('town_hall', 4, 3)
def mercenarios(m):
    """O pouso de quem se aluga: casa pequena de pedra num canto, o patio de arreios no outro e o mastro torto no meio."""
    m.alto = 1.2
    x0, x1, y0, y1, z0, z1 = -1.78, -0.10, 0.04, 1.26, 0.12, 1.20
    alicerce(m, x0, x1, y0, y1, z0)
    t = casa(m, x0, x1, y0, y1, z0, z1, 'pedra_seca', tom=(1.12, 1.05, 0.94), sul=[(0.94, 1.38, 0.0, 0.92, 'porta-ocre'), (0.28, 0.64, 0.38, 0.78, 'janela-ocre')])
    empena(m, (x1, y0), (x1, y1), z1, 1.72, 'pedra_seca', tom=t); empena(m, (x0, y1), (x0, y0), z1, 1.72, 'pedra_seca', tom=t)
    telhado_duas_aguas(m, x0, x1, y0, y1, z1, 1.72, 'telha', beiral=0.15, oitao=0.10, tom=1.18)
    faixa_do_bando(m, -0.90, -0.34, y0 - 0.012, 1.06, 1.12)
    # o telheiro dos arreios
    telhado_uma_agua(m, 0.16, 1.76, 0.44, 1.24, 0.96, 1.22, 'palha', beiral=0.12, oitao=0.08, tom=0.86)
    with m.fase('esqueleto'):
        for x in ((0.22, 0.96, 1.70) if m.nivel < 2 else (0.22, 1.70)):
            for y, h in ((0.46, 0.96), (1.20, 1.2)): m.vara((x, y, 0), (x, y, h), 0.042, lados=lados(m, 5, 4, 3), tom=(1.0,) * 3)
    with m.fase('objeto'):
        # o cavalete das selas, ao sol
        m.vara((0.30, 0.12, 0.44), (1.66, 0.12, 0.44), 0.040, lados=lados(m, 6, 4, 3), tom=(1.15,) * 3)
        for x in (0.36, 1.60):
            for s in (-1, 1): m.vara((x, 0.12 + s * 0.13, 0), (x, 0.12, 0.44), 0.028, lados=lados(m, 4, 3, 3), tom=(1.0,) * 3)
        for x in ((0.62, 0.98, 1.34) if m.nivel < 2 else (0.72, 1.22)): sela(m, x, 0.12, 0.45)
        # o quadro de contratacao: papeis pregados, sem letra
        for x in (-1.62, -0.98): m.vara((x, -0.62, 0), (x, -0.62, 0.86), 0.030, lados=lados(m, 5, 4, 3), tom=(1.05,) * 3)
        m.caixa(-1.68, -0.92, -0.65, -0.61, 0.38, 0.82, 'tabua', tom=(1.25,) * 3, chanfro=0.01 if m.nivel == 0 else 0, eixo_u=(0, 0, 1))
        if m.nivel < 2:
            for x, z, a, b in ((-1.52, 0.58, 0.09, 0.12), (-1.29, 0.62, 0.08, 0.11), (-1.08, 0.57, 0.09, 0.13)):
                m.face([(x - a, -0.656, z - b), (x + a, -0.656, z - b + 0.01), (x + a, -0.656, z + b), (x - a, -0.656, z + b - 0.01)], 'liso', tom=liso('#e6d6ae', m.acaso(0.9, 1.05)))
        # o mastro que pende para a rua
        base, topo = Vector((0.06, -0.52, 0)), Vector((0.52, -0.62, 2.35))
        m.vara(base, topo, 0.045, 0.026, lados=lados(m, 6, 4, 3), tom=(1.1,) * 3)
        if m.nivel < 2:
            for p in ((-0.40, -0.40, 0), (0.18, -1.04, 0)): corda(m, base.lerp(topo, 0.62), p, 0.009)
            penedo(m, 0.10, -0.42, 0, 0.13, 0.13); penedo(m, -0.06, -0.62, 0, 0.12, 0.11)
        with m.bando(1.0):
            u = base.lerp(topo, 0.72)
            q = [(topo.x + 0.01, topo.y, topo.z - 0.03), (u.x + 0.01, u.y, u.z), (u.x + 0.62, u.y, u.z + 0.16), (topo.x + 0.54, topo.y, topo.z - 0.16)]
            m.face(q, 'pano', tom=(1, 1, 1)); m.face([(a, b + 0.01, c) for a, b, c in q[::-1]], 'pano', tom=(0.85,) * 3)
    bandeira(m, x0 - 0.06, y1 + 0.02, 0.0, 2.35)
    andaime(m, x0, x1, y0, y1, 1.2)
    entulho(m, -1.7, 0.0, 0.0, 1.2)
    m.ancora('porta', -0.62, -0.02, 0)
    m.ancora('entrada0', -1.42, -0.30, 0)


@predio('barracks', 4, 4)
def quartel(m):
    """Quatro cantos fechados: duas alas de pedra e o fundo em U, o terreiro de treino no meio e o portao entre dois mastros."""
    m.alto = 1.2
    m.coluna, m.lance = 0.25, 0.60
    z0, z1, zc = 0.12, 1.12, 1.56
    y0, y1 = -1.28, 1.82
    t = (1.02, 0.98, 0.92)
    for s in (-1, 1):
        a, b = sorted((s * 1.84, s * 0.96))
        alicerce(m, a, b, y0, y1, z0, 0.04)
        if m.nivel == 0: esqueleto(m, a + 0.02, b - 0.02, y0 + 0.02, y1 - 0.02, z0, z1, 1.4)
        parede(m, (a, y0), (b, y0), z0, z1, 'pedra_seca', [(0.28, 0.60, 0.42, 0.80, 'janela-crua')], tom=t, passo_z=0.6)
        parede(m, (b, y0), (b, y1), z0, z1, 'pedra_seca', [], tom=t, passo_z=0.6)
        parede(m, (a, y1), (a, y0), z0, z1, 'pedra_seca', [], tom=t, passo_z=0.6)
        empena(m, (a, y0), (b, y0), z1, zc, 'pedra_seca', tom=t)
        telhado_duas_aguas(m, a, b, y0, y1, z1, zc, 'telha', beiral=0.09, oitao=0.10, eixo='y', tom=0.84, forro=False)
    alicerce(m, -0.96, 0.96, 1.02, y1, z0, 0.0)
    parede(m, (-0.96, 1.02), (0.96, 1.02), z0, z1, 'pedra_seca', [(0.74, 1.18, 0.0, 0.88, 'porta-crua')], tom=t, passo_z=0.6)
    parede(m, (0.96, y1), (-0.96, y1), z0, z1, 'pedra_seca', [], tom=t, passo_z=0.9)
    telhado_duas_aguas(m, -1.0, 1.0, 1.02, y1, z1, zc - 0.02, 'telha', beiral=0.10, oitao=0.0, tom=0.86, forro=False)
    # o muro da frente e o portao
    with m.fase('parede'):
        for s in (-1, 1):
            a, b = sorted((s * 0.96, s * 0.46))
            m.caixa(a, b, y0 + 0.02, y0 + 0.18, 0, 0.66, 'pedra_seca', tom=t, chanfro=0.02 if m.nivel == 0 else 0)
            m.caixa(s * 0.44 - 0.11, s * 0.44 + 0.11, y0 - 0.02, y0 + 0.22, 0, 1.16, 'pedra_seca', tom=(1.12, 1.08, 1.02), chanfro=0.02 if m.nivel == 0 else 0)
    with m.fase('acabamento'):
        m.caixa(-0.62, 0.62, y0 + 0.03, y0 + 0.17, 1.16, 1.27, 'tabua', tom=(1.0,) * 3, chanfro=0.012 if m.nivel == 0 else 0, eixo_u=(0, 0, 1))
        if m.nivel < 2:
            for s in (-1, 1):
                a, b = sorted((s * 0.33, s * 0.40))
                m.caixa(a, b, y0 + 0.22, y0 + 0.54, 0.05, 0.98, 'tabua', tom=(1.15,) * 3)
    faixa_do_bando(m, -0.36, 0.36, y0 + 0.02, 1.18, 1.25)
    with m.fase('objeto'):
        # terreiro: bonecos de palha e o cocho das aguilhadas
        for x, y in ((-0.52, 0.30), (0.52, 0.10)) if m.nivel < 2 else ():
            m.vara((x, y, 0), (x, y, 0.66), 0.03, lados=4, tom=(1.0,) * 3)
            m.vara((x - 0.22, y, 0.50), (x + 0.22, y, 0.50), 0.024, lados=4, tom=(1.0,) * 3)
            m.torno((x, y, 0.24), [(0.09, 0), (0.115, 0.16), (0.09, 0.30), (0.0, 0.32)], 'palha', lados=lados(m, 8, 5, 3), tom=(1.1,) * 3)
            m.torno((x, y, 0.60), [(0.05, 0), (0.075, 0.07), (0.0, 0.14)], 'palha', lados=lados(m, 7, 5, 3), tom=(1.2,) * 3)
        if m.nivel == 0:
            m.vara((-0.80, -0.30, 0.42), (-0.80, 0.24, 0.42), 0.022, lados=4)
            for i in range(5): m.vara((-0.68, -0.26 + 0.11 * i, 0), (-0.83, -0.24 + 0.11 * i, 0.86), 0.013, lados=3, tom=(1.3,) * 3); m.vara((-0.83, -0.24 + 0.11 * i, 0.86), (-0.845, -0.238 + 0.11 * i, 0.97), 0.018, 0.002, 'metal', lados=4, tom=(1.1,) * 3)
    bandeira(m, -1.86, -1.62, 0.0, 2.45); bandeira(m, 1.42, -1.62, 0.0, 2.45, 8)
    entulho(m, -1.7, 1.7, -1.2, 1.7, 14)
    m.ancora('porta', 0.0, -1.40, 0)
    n = 0
    for x in (-1.60, -1.28, -0.96, 0.92, 1.24):
        m.ancora(f'entrada{n}', x, -1.46, 0); n += 1
    for x in (-0.70, -0.40, 0.40, 0.70):
        for y in (0.78,): m.ancora(f'entrada{n}', x, y, 0); n += 1
    for x, y in ((0.76, 0.46), (0.76, -0.24), (-0.70, 0.54)): m.ancora(f'entrada{n}', x, y, 0); n += 1


@predio('swine_farm', 4, 3)
def curral(m):
    """O curral dos bodes: cerca de varas em volta, o chiqueiro baixo de palha no fundo, o cocho e tres bodes soltos."""
    from producao_rural import cocho, traves
    m.alto=1.35
    x0,x1,y0,y1=-1.76,.24,-.07,1.25
    if m.nivel<2: alicerce(m,x0,x1,y0,y1,.08)
    t=casa(m,x0,x1,y0,y1,.08,1.12,'taipa',sul=[(.62,1.43,0,.90,'vao')],tom=(1.14,1.02,.85))
    empena(m,(x0,y0),(x1,y0),1.12,1.85,'taipa',tom=t)
    traves(m,x0,x1,-.12,1.12,1.85)
    telhado_duas_aguas(m,x0,x1,y0,y1,1.12,1.85,'palha',eixo='y',beiral=.12,oitao=.08,tom=.85)
    if m.nivel<2:
        telhado_uma_agua(m,.26,1.79,.49,1.23,.91,1.07,'palha',beiral=.06,oitao=.06,tom=.88)
        with m.fase('esqueleto'):
            for x in (.34,1.72):
                m.vara((x,.5,0),(x,.5,.95),.057,lados=5)
                m.vara((x,1.18,0),(x,1.18,1.1),.054,lados=5)
            for x in (-1.16,-.33): m.caixa(x-.054,x+.054,-.17,-.04,.02,1.14,'tronco')
    with m.fase('parede'):
        cerca(m,[(.35,1.22),(1.82,1.22),(1.82,-.97),(.32,-.97)],.53,3,.63)
        if not m.nivel:
            cerca(m,[(-.35,-.97),(-1.81,-.97),(-1.81,.07)],.52,3,.54)
            for x in (-1.46,-.035):
                m.caixa(x-.13,x+.13,-.13,-.06,.54,.81,'liso',tom=ESCURO)
                for i in range(3): m.vara((x-.09+.09*i,-.14,.52),(x-.09+.09*i,-.14,.84),.018,lados=5)
            m.vara((.32,-.27,0),(.32,-.27,.67),.049,lados=6)
    cocho(m,-.28,-.62,.51)
    if not m.nivel:
        cocho(m,-1.51,-.44,.42)
        cocho(m,1.19,.75,.71)
        telhado_uma_agua(m,-1.81,-1.19,-.53,-.04,.64,.86,'palha',beiral=.035,oitao=.025)
    with m.fase('objeto'):
        escuro=linear('#3c2a20')
        for x,y,g,cor in ([(.09,-.57,-1.57,'#d8b991'),(1.16,.37,3.14,'#904d25'),(1.34,-.42,-.9,'#e3dacb')] if not m.nivel else [(.09,-.57,-1.57,'#d8b991')]):
            with m.em(Matrix.Translation((x,y,0)) @ Matrix.Rotation(g,4,'Z')):
                bicho(m,linear(cor),escuro,.38,.43,True)
        if m.nivel<2:
            with m.parte(4,(-.30,-.61,.23),(0,0,1),'racao'):
                for i in range(6):
                    m.vara((-.42+i*.04,-.62,.22),(-.40+i*.04,-.60,.28+.018*(i%2)),.028,mat='palha',lados=4,pontas=False)
    bandeira(m, x0 - 0.08, y1 + 0.02, 0.0, 1.95)
    andaime(m, x0, x1, y0, y1, 0.9)
    entulho(m, -1.6, 0.0, 0.3, 1.2, 10)
    m.ancora('porta', 0.0, -0.92, 0)
    m.ancora('entrada0', -0.62, -1.18, 0)
    for i, (x, y) in enumerate([(0.66, -1.18), (1.10, -1.18)]): m.ancora(f'saida{i}', x, y, 0)


@predio('stables', 4, 3)
def cocheira(m):
    """D do ZIP: três vãos a sul, piquete aberto a leste, cochos de tábua."""
    m.alto = 1.65
    x0, x1, y0, y1 = -1.76, .82, -.40, 1.22
    z, topo = 1.27, 2.01
    meio = (x0+x1)/2
    perto = m.nivel == 0
    com = m.nivel < 2
    pilares = (x0, -.92, -.02, x1)
    with m.fase('alicerce'):
        m.caixa(x0-.06, x1+.05, y0-.06, y1+.04, 0, .055, 'terra')
    with m.fase('esqueleto'):
        for x in pilares:
            m.vara((x,y0,0),(x,y0,z),.074,lados=lados(m,9,5,3),pontas=False)
            if com:
                m.caixa(x-.085,x+.085,y0-.085,y0+.085,0,.18,'pedra_seca')
                m.vara((x,y1,0),(x,y1,z),.06,lados=4,pontas=False)
                if perto:
                    for h in (.19,.23,1.1,1.14,1.18):
                        m.vara((x,y0,h),(x,y0,h+.031),.083,mat='palha',lados=8,pontas=False)
        m.caixa(x0-.06,x1+.06,y0-.066,y0+.05,z-.09,z+.02,'tabua')
        if com:
            for x in (x0,x1):
                m.vara((x,y0,z),(meio,y0,topo),.065,lados=5)
            m.vara((meio,y0,z),(meio,y0,topo),.063,lados=5)
    with m.fase('parede'):
        if perto:
            for j in range(17):
                u=x0+.15*j
                m.caixa(u,u+.143,.26,.33,.04,1.21,'tabua',tom=m.tom(1.12,.25))
            for h in (.28,.85):
                m.caixa(x0,x1,.20,.26,h,h+.072,'tronco')
            for x in (-1.3,.38):
                m.torno((x,-.11,.21),[(.31,0),(.29,.32),(.18,.45),(0,.46)],'palha',lados=8)
        m.quadro((x0,y1,0),(x1,y1,0),(x1,y1,z),(x0,y1,z),'tabua',tom=(.42,)*3)
        for x in pilares:
            h = z if x in (x0,x1) else .61
            if perto:
                for j in range(5):
                    m.caixa(x-.033,x+.033,y0,y1,.04+h*j/5,h*(j+1)/5+.033,'tabua',tom=m.tom(.82,.13))
            elif com:
                m.caixa(x-.03,x+.03,y0,y1,.05,h,'tabua')
        if com:
            empena(m,(x0,y0+.07),(x1,y0+.07),z,topo,'tabua',tom=(.74,)*3)
        else:
            m.face([(x0,y0,z),(x1,y0,z),(meio,y0,topo)],'tabua')
        for a,b in ((x0,-.92),(-.02,x1)):
            m.caixa(a+.05,b-.05,y0-.05,y0,.09,.48,'tabua')
            if com:
                m.caixa(a+.04,b-.04,y0-.075,y0+.02,.45,.51,'tronco')
            if perto:
                for j in range(7):
                    x = a+.11+j*.1
                    m.caixa(x,x+.091,y0-.06,y0-.048,.11,.45,'tabua',tom=m.tom(1.1,.24))
    telhado_duas_aguas(m,x0,x1,y0,y1,z,topo,'palha',eixo='y',beiral=.135,oitao=.115,tom=.72)
    if com:
        with m.fase('telhado',dano=.59):
            m.vara((meio,y0-.18,topo+.10),(meio,y1+.15,topo+.10),.084,lados=7)
            if perto:
                for x in (x0,x1):
                    for i in range(38):
                        t=i/38
                        a=meio+(x-meio)*t
                        h=topo+(z-topo)*t
                        m.vara((a,y0-.124,h+.136),(a+(x-meio)*.12,y0-.14,h+.014),.021,.013,mat='palha',lados=3,tom=m.tom(.90,.25),pontas=False)
                for y in (-.44,.10,.62,1.15):
                    for x in (x0-.12,x1+.12):
                        m.vara((x,y,z+.05),(meio,y,topo+.15),.034,lados=5)
                    m.vara((meio,y,topo+.10),(meio,y+.046,topo+.10),.097,mat='palha',lados=8)
    with m.fase('esqueleto'):
        # Curral com porteira diagonal e travessas em três alturas.
        for x,y in ((1.84,y0),(1.84,y1),(1.84,.39)):
            if com or y==y0: m.vara((x,y,0),(x,y,.78),.065,lados=lados(m,8,4,3))
        for h in ((.15,.4,.65) if perto else (.33,.66) if com else (.48,)):
            for y in (y0,y1):
                m.vara((x1,y,h),(1.84,y,h),.046,lados=4,pontas=False)
            m.vara((1.84,y0,h),(1.84,y1,h),.046,lados=4,pontas=False)
        if com: m.vara((x1,y0-.04,.13),(1.84,y0-.04,.7),.045,lados=4)
    with m.fase('objeto'):
        with m.em(Matrix.Translation((-1.47,-.71,0)) @ Matrix.Rotation(math.pi/2,4,'Z')):
            bicho(m,linear('#99502b'),linear('#372216'),.78,.81,False,(6,7))
            if perto:
                from mercadorias import parte_do_bicho
                with parte_do_bicho(m,6,(0,-.78*.34,.81*.72),'cabeca'):
                    for lado in (-1,1):
                        m.vara((lado*.04,-.46,.811),(lado*.061,-.46,.811),.016,mat='liso',tom=linear('#1a1010'),lados=6)
                        m.vara((lado*.05,-.38,.87),(lado*.05,-.54,.74),.011,mat='tabua',lados=4)
                    m.vara((0,-.52,.765),(0,-.585,.71),.049,.034,mat='liso',tom=linear('#462614'),lados=7)
                    for j in range(6):
                        m.vara((0,-.36+j*.019,.89-j*.024),(-.05,-.34+j*.019,.80-j*.024),.03,.011,mat='liso',tom=linear('#301913'),lados=5)
                for u in (-.081,.081):
                    for v in (-.218,.234):
                        m.vara((u,v,0),(u,v,.073),.04,.03,mat='liso',tom=linear('#261818'),lados=6)


        if com:
            for x,r in ((-.83,.19),(.40,.35)):
                m.caixa(x-r,x+r,-.99,-.66,.03,.22,'tabua')
                m.quadro((x-r,-.98,.23),(x+r,-.98,.23),(x+r,-.67,.23),(x-r,-.67,.23),'liso',tom=liso('#442815'))
                if perto:
                    for u in (x-r,x+r): m.caixa(u-.024,u+.024,-1,-.65,0,.27,'tronco')
            with m.parte(5,(-.74,-.81,.43),(0,0,1),'feixe'):
                for j in range(4):
                    m.vara((-.79,-.73,.41),(-.68,-.90,.43+j*.024),.024,mat='palha',tom=(.67,1.12,.25),lados=4,pontas=False)
            for j in range(9 if perto else 4):
                x=-.97+j*(.037 if perto else .085)
                m.vara((x,-.8,.22),(x+.045,-.82,.38+.045*(j%3)),.038,mat='palha',tom=(.55,.85,.27),lados=4,pontas=False)
            if perto:
                for x in (-.92,-.02):
                    for j in range(10):
                        def elo(i):
                            a=i*math.pi/5
                            return (x+.052*math.sin(a),y0-.085,.68+.07*math.cos(a))
                        m.vara(elo(j),elo(j+1),.014,lados=4,mat='metal',pontas=False)
    bandeira(m,x0-.08,y1+.02,0,2.39)
    andaime(m,x0,x1,y0,y1,1.16)
    entulho(m,-1.7,1.7,-.1,1.2)
    m.ancora('porta',-.4,-.4,0)
    m.ancora('entrada0',-1.36,-1.18,0)
    for i,x in enumerate([.62,1.14]): m.ancora(f'saida{i}',x,-1.16,0)
