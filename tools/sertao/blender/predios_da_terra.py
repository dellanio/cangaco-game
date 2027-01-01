"""Quem tira da terra, do mato e da agua: pedreira, canavial, pescador e as tres minas."""
import math

from mathutils import Matrix, Vector

from casa import (ESCURO, alicerce, andaime, bandeira, barril, caixote, cerca, empena, entulho, esqueleto, faixa_do_bando, liso, palha_quatro_aguas, parede, pote,
                  saco, telhado_duas_aguas, telhado_uma_agua, toras)
from malha import linear
from oficio import bloco, corda, monte, penedo
from predios import casa, predio


def boca_de_mina(m, x, y, largo, alto, fundo=0.5, mat='tronco'):
    """Portal de esteios com o escuro la dentro."""
    e = 0.065
    with m.fase('esqueleto'):
        for s in (-1, 1): m.vara((x + s * largo / 2, y, 0), (x + s * (largo / 2 - 0.05), y, alto), e, mat=mat, lados=6 if m.nivel == 0 else 4, tom=(1.05,) * 3)
        m.vara((x - largo / 2 - 0.12, y, alto), (x + largo / 2 + 0.12, y, alto), e * 1.05, mat=mat, lados=6 if m.nivel == 0 else 4, tom=(1.1,) * 3)
    with m.fase('parede'):
        m.quadro((x - largo / 2, y + 0.05, 0), (x + largo / 2, y + 0.05, 0), (x + largo / 2 - 0.05, y + 0.05, alto), (x - largo / 2 + 0.05, y + 0.05, alto), 'liso', tom=tuple(k * 0.35 for k in ESCURO))


def morro(m, x0, x1, y0, y1, alto, frente, tom=1.0, mat='pedra'):
    """O pe da serra: um costado de rocha em degraus, com a face sul cortada em `frente`."""
    nx = (6, 4, 2)[m.nivel]; ny = (4, 2, 1)[m.nivel]
    pts = {}
    for i in range(nx + 1):
        for j in range(ny + 1):
            u, v = i / nx, j / ny
            x = x0 + (x1 - x0) * u; y = y0 + (y1 - y0) * v
            borda = min(1.0, 3.2 * min(u, 1 - u) + 0.12)
            h = alto * (0.70 + 0.30 * math.sin(math.pi * u)) * borda * (1.0 if v < 0.75 else 0.75)
            if m.nivel < 2: x += m.acaso(-0.05, 0.05); y += m.acaso(-0.04, 0.04) if j else 0; h *= m.acaso(0.86, 1.1)
            pts[i, j] = Vector((x, y, h))
    with m.fase('alicerce'):
        for i in range(nx):
            for j in range(ny):
                a, b, c, d = pts[i, j], pts[i + 1, j], pts[i + 1, j + 1], pts[i, j + 1]
                m.face([a, b, c], mat, tom=m.tom(tom * 1.08, 0.08)); m.face([a, c, d], mat, tom=m.tom(tom * 1.08, 0.08))
            a, b = pts[i, 0], pts[i + 1, 0]
            m.face([(a.x, a.y - 0.04, 0), (b.x, b.y - 0.04, 0), b, a], mat, tom=m.tom(tom * 0.92, 0.1))
        for lado, ordem in ((0, 1), (nx, -1)):
            for j in range(ny):
                a, b = pts[lado, j], pts[lado, j + 1]
                q = [(b.x, b.y, 0), (a.x, a.y, 0), a, b]
                m.face(q if ordem > 0 else q[::-1], mat, tom=m.tom(tom * 0.9, 0.1))


def roda_de_carro(m, x, y, z, r, lados=9, grosso=0.03):
    with m.em(Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.pi / 2, 4, 'X')):
        m.torno((0, 0, -grosso / 2), [(r, 0), (r, grosso), (0.0, grosso)], 'metal', lados=lados, tom=(0.75,) * 3)
        if m.nivel == 0: m.torno((0, 0, -grosso / 2 - 0.001), [(0.0, 0), (r, 0.001)], 'metal', lados=lados, tom=(0.55,) * 3)


def carrinho(m, x, y, carga, tom, giro=0.0):
    """A vagoneta de tabua da mina, com o minerio ate a boca."""
    with m.em(Matrix.Translation((x, y, 0)) @ Matrix.Rotation(giro, 4, 'Z')):
        a, b = 0.19, 0.27
        for i, (p, q) in enumerate((((-a, -b), (a, -b)), ((a, -b), (a, b)), ((a, b), (-a, b)), ((-a, b), (-a, -b)))):
            m.face([(p[0] * 0.8, p[1] * 0.8, 0.12), (q[0] * 0.8, q[1] * 0.8, 0.12), (*q, 0.36), (*p, 0.36)], 'tabua', tom=m.tom(1.05, 0.08), eixo_u=(0, 0, 1))
        m.torno((0, 0, 0.30), [(0.19, 0), (0.12, 0.10), (0.0, 0.14)], carga, lados=6, tom=tom)
        if m.nivel < 2:
            for sx in (-1, 1):
                for sy in (-1, 1):
                    with m.em(Matrix.Translation((sx * 0.17, sy * 0.15, 0.075)) @ Matrix.Rotation(math.pi / 2, 4, 'Z')): roda_de_carro(m, 0, 0, 0, 0.075, 7)


@predio('quarry', 3, 2)
def pedreira(m):
    """Telheiro de palha sobre pedra bruta e, no terreiro, o guincho de tres paus com o bloco no ar."""
    m.alto = 1.2
    x0, x1, y0, y1, z0, z1 = -1.34, -0.12, -0.2, 0.84, 0.1, 1.08
    alicerce(m, x0, x1, y0, y1, z0)
    t = casa(m, x0, x1, y0, y1, z0, z1, 'pedra_seca', tom=(1.12, 1.06, 0.98), sul=[(0.36, 0.86, 0.0, 0.84, 'porta-crua')], leste=[(0.4, 0.72, 0.36, 0.7, 'janela-crua')])
    # Oitão sul de pedra com óculo e verga de laje sobre a porta.
    for a, b in (((x0, y0), (x1, y0)), ((x1, y1), (x0, y1))):
        empena(m, a, b, z1, 1.80, 'pedra_seca', tom=t, furo=(0.105, 1.35))
    telhado_duas_aguas(m, x0, x1, y0, y1, z1, 1.80, 'palha', beiral=0.11, oitao=0.095, eixo='y', tom=1.06)
    with m.fase('parede'):
        m.caixa(-1.09, -0.35, y0 - 0.075, y0, 0.94, 0.99, 'pedra', tom=(1.26, 1.15, 1.06))
    if m.nivel == 1:
        with m.fase('acabamento'):
            m.quadro((-0.84, y0 - 0.012, 1.24), (-0.62, y0 - 0.012, 1.24),
                     (-0.62, y0 - 0.012, 1.44), (-0.84, y0 - 0.012, 1.44), 'liso', tom=ESCURO)
    faixa_do_bando(m, -0.98, -0.48, y0 - 0.02, 0.99, 1.06)
    # Cavalete alto, com lança em balanço e contraventamento na pedreira.
    topo = Vector((0.78, 0.0, 2.48))
    with m.fase('objeto'):
        m.vara((0.04, 0.0, 2.34), (1.38, 0.0, 2.54), 0.066, lados=4, tom=(0.94, 0.71, 0.48))
        if m.nivel < 2:
            for x in (0.16, 1.30):
                m.vara((0.78, 0, 2.86), (x, 0, 2.34 + x * 0.15), 0.024, lados=4)
            m.vara((0.78, 0, 2.45), (0.78, 0, 2.90), 0.050, lados=5)
            m.vara((0.24, -0.46, 0.62), (1.34, -0.36, 0.62), 0.032, lados=4)
    with m.fase('objeto'):
        # o tripe: tres paus roliços amarrados no alto
        for p in ((0.24, -0.46), (1.34, -0.36), (0.80, 0.74)):
            d = (topo - Vector((*p, 0))).normalized()
            m.vara((*p, 0), topo + d * 0.16, 0.073, 0.051, lados=6 if m.nivel == 0 else 4, tom=(1.1,) * 3)
        if m.nivel < 2: m.vara(topo - Vector((0, 0, 0.09)), topo + Vector((0, 0, 0.02)), 0.085, 0.08, 'liso', lados=6, tom=liso('#c9b283'))
        corda(m, topo - Vector((0, 0, 0.05)), (0.78, 0.0, 0.86), 0.012 if m.nivel else 0.010)
        if m.nivel == 0:
            for s in (-1, 1): corda(m, (0.78, 0, 0.92), (0.78 + s * 0.19, 0, 0.72))
            corda(m, topo - Vector((0, 0, 0.05)), (0.24, -0.40, 0.42))
        bloco(m, 0.78, 0.0, 0.42, 0.40, 0.30, 0.28, 0.2, (1.35, 1.3, 1.22))
        # a frente de corte: blocos lavrados e a pedra bruta de onde eles sairam
        for i, (x, y, z, a, b, h, g) in enumerate(((0.42, 0.72, 0, 0.42, 0.34, 0.28, 0.1), (0.88, 0.76, 0, 0.40, 0.32, 0.26, -0.1), (0.64, 0.74, 0.27, 0.40, 0.30, 0.24, 0.25), (1.28, 0.60, 0, 0.30, 0.42, 0.30, 0.0))):
            if m.nivel < 2 or i in (0, 3): bloco(m, x, y, z, a, b, h, g)
        if m.nivel < 2:
            for x, y, r, h in ((1.26, 0.12, 0.15, 0.16), (0.16, 0.44, 0.13, 0.15), (1.20, -0.66, 0.11, 0.11)): penedo(m, x, y, 0, r, h, 6, 0.95)
        # marreta e ponteiro no cepo
        if m.nivel == 0:
            m.vara((0.34, -0.70, 0.02), (0.60, -0.62, 0.05), 0.014, lados=4, tom=(1.3,) * 3)
            m.caixa(0.56, 0.68, -0.66, -0.58, 0.02, 0.09, 'metal')
    bandeira(m, x0 - 0.04, y1 + 0.06, 0.0, 2.0)
    andaime(m, x0, x1, y0, y1, 1.0)
    entulho(m, -1.2, 0.2, -0.2, 0.8, 9)
    m.ancora('porta', -0.73, -0.2, 0)
    for i, (x, y) in enumerate([(-0.02, -0.52), (0.02, -0.80)]): m.ancora(f'saida{i}', x, y, 0)
    m.ancora('trabalho', 0.78, -0.55, 0)


@predio('wineyard', 3, 2)
def canavial(m):
    """A moenda de tres rolos em pe, com a almanjarra atravessada, e o feixe alto de cana."""
    m.alto = 1.15
    x0, x1, y0, y1, z0, z1 = -1.36, -0.22, -0.16, 0.84, 0.1, 1.06
    alicerce(m, x0, x1, y0, y1, z0)
    casa(m, x0, x1, y0, y1, z0, z1, 'taipa', tom=(1.08, 1.0, 0.9), sul=[(0.34, 0.82, 0.0, 0.82, 'porta-verde')], leste=[(0.34, 0.66, 0.34, 0.68, 'janela-verde')])
    # A água lateral livra a almanjarra que gira ao lado da casa.
    palha_quatro_aguas(m, x0, x1, y0, y1, z1, 1.67, 0.095, 0.87)
    faixa_do_bando(m, -1.0, -0.52, y0 - 0.02, 0.96, 1.03)
    cx, cy = 0.62, -0.06
    with m.fase('objeto'):
        # o banco e os esteios da moenda
        m.caixa(cx - 0.52, cx + 0.52, cy - 0.20, cy + 0.20, 0.0, 0.26, 'tabua', tom=(0.85,) * 3, chanfro=0.02, eixo_u=(0, 1, 0))
        for s in (-1, 1): m.caixa(cx + s * 0.46 - 0.06, cx + s * 0.46 + 0.06, cy - 0.10, cy + 0.10, 0.26, 0.98, 'tabua', tom=(0.95,) * 3, chanfro=0.015)
        m.caixa(cx - 0.54, cx + 0.54, cy - 0.12, cy + 0.12, 0.90, 1.02, 'tabua', tom=(1.05,) * 3, chanfro=0.015, eixo_u=(0, 1, 0))
        # a bica e o tacho do caldo
        if m.nivel < 2:
            m.caixa(cx - 0.10, cx + 0.10, cy - 0.44, cy - 0.18, 0.16, 0.21, 'tabua', tom=(1.2,) * 3)
        m.torno((cx, cy - 0.52, 0), [(0.10, 0), (0.17, 0.10), (0.18, 0.18), (0.15, 0.17), (0.0, 0.14)], 'metal', lados=9, tom=(0.62, 0.42, 0.28))
        # rolos de fora
        for s in (-1, 1): m.vara((cx + s * 0.235, cy, 0.26), (cx + s * 0.235, cy, 0.90), 0.115, 0.115, 'tronco', lados=9 if m.nivel == 0 else 5, tom=(1.25,) * 3)
    c = Vector((cx, cy, 0.6))
    with m.fase('objeto'), m.parte(2, c, (0, 0, 1), 'moenda'):
        m.vara((cx, cy, 0.26), (cx, cy, 1.24), 0.115, 0.10, 'tronco', lados=9 if m.nivel == 0 else 5, tom=(1.05,) * 3)
        # a almanjarra: o pau comprido que o boi puxava, aqui o braco do homem
        m.vara((cx - 0.62, cy, 1.24), (cx + 0.74, cy, 1.16), 0.042, 0.034, lados=5 if m.nivel == 0 else 4, tom=(1.2,) * 3)
        if m.nivel < 2: m.vara((cx + 0.70, cy, 1.18), (cx + 0.70, cy, 0.74), 0.024, lados=4, tom=(1.2,) * 3)
    with m.fase('objeto'):
        # o feixe de cana em pe, atado, mais alto que a cerca
        n = (11, 5, 3)[m.nivel]
        for i in range(n):
            a = 2 * math.pi * i / n
            r0, r1 = (0.10, 0.20) if i % 2 else (0.05, 0.13)
            verde = linear('#8f9a45' if i % 3 else '#b8a14a')
            h = m.acaso(1.20, 1.42)
            p, q = Vector((1.16 + r0 * math.cos(a), 0.62 + r0 * math.sin(a), 0)), Vector((1.16 + r1 * math.cos(a), 0.62 + r1 * math.sin(a), h))
            m.vara(p, q, 0.028 if m.nivel < 2 else 0.06, 0.022 if m.nivel < 2 else 0.05, 'liso', lados=5 if m.nivel == 0 else 3, tom=verde)
            if m.nivel < 2: m.vara(q, q + Vector((0.16 * math.cos(a), 0.16 * math.sin(a), 0.14)), 0.03, 0.004, 'liso', lados=3, tom=linear('#6f7f38'), pontas=False)
        if m.nivel < 2: m.torno((1.16, 0.62, 0.50), [(0.155, 0), (0.16, 0.06)], 'liso', lados=8, tom=liso('#c9b283'))
        # cana cortada, deitada
        if m.nivel < 2:
            for i in range(7 if m.nivel == 0 else 3):
                y = 0.50 + 0.055 * (i % 4); z = 0.03 + 0.05 * (i // 4)
                m.vara((0.16, y, z), (0.86, y + m.acaso(-0.04, 0.04), z), 0.026, mat='liso', lados=4, tom=linear('#a89a48'))
        barril(m, 0.02, 0.66, 0.0, 0.13, 0.34)
    bandeira(m, x0 - 0.04, y1 + 0.06, 0.0, 1.95)
    andaime(m, x0, x1, y0, y1, 0.95)
    # A trave caída ocupa até 0,4 de célula além do centro dos escombros.
    entulho(m, -1.2, 0.2, -0.2, 0.66, 9)
    m.ancora('porta', -0.78, -0.16, 0)
    for i, (x, y) in enumerate([(-0.06, -0.46), (-0.02, -0.78)]): m.ancora(f'saida{i}', x, y, 0)
    m.ancora('trabalho', cx + 0.1, cy - 0.7, 0)


@predio('fishermans', 3, 2)
def pescador(m):
    """Casinha de tabua, a canoa emborcada no cavalete e as redes estendidas em V, mais altas que o telhado."""
    m.alto = 1.15
    x0, x1, y0, y1, z0, z1 = -0.62, 0.52, -0.10, 0.84, 0.15, 1.08
    with m.fase('alicerce'):
        # sobre estacas: a cheia passa por baixo
        for x in (x0 + 0.06, 0, x1 - 0.06) if m.nivel < 2 else (x0 + 0.06, x1 - 0.06):
            for y in (y0 + 0.05, y1 - 0.05): m.vara((x, y, 0), (x, y, z0), 0.05, lados=5 if m.nivel == 0 else 3)
        m.caixa(x0 - 0.06, x1 + 0.06, y0 - 0.22, y1 + 0.04, z0 - 0.05, z0, 'tabua', tom=(1.0,) * 3, eixo_u=(1, 0, 0))
    t = casa(m, x0, x1, y0, y1, z0, z1, 'tabua', tom=(1.12, 1.16, 1.14), sul=[(0.32, 0.80, 0.0, 0.76, 'porta-azul')], oeste=[(0.3, 0.6, 0.3, 0.6, 'janela-azul')])
    # Oitão para a água, com veneziana e cumeeira alta para secar a rede.
    for a, b in (((x0, y0), (x1, y0)), ((x1, y1), (x0, y1))):
        empena(m, a, b, z1, 1.96, 'tabua', tom=t)
    telhado_duas_aguas(m, x0, x1, y0, y1, z1, 1.96, 'palha', beiral=0.10, oitao=0.17, eixo='y', tom=1.12)
    with m.fase('objeto'):
        for i in range(3 if m.nivel < 2 else 1):
            w = 0.23 - i * 0.043
            m.caixa(-w, w, y0 - 0.045, y0, 1.23 + 0.09*i, 1.29 + 0.09*i, 'liso', tom=liso('#265564'))
    faixa_do_bando(m, -0.28, 0.16, y0 - 0.02, 1.0, 1.07)
    with m.fase('objeto'):
        m.face([(-0.30, -0.56, 0.005), (0.18, -0.56, 0.005), (0.18, -0.30, z0), (-0.30, -0.30, z0)], 'tabua', tom=(1.15,) * 3, eixo_u=(0, 1, 0))
        # as redes: tres varas altas e o pano de malha entre elas, em V
        pes = [(0.78, 0.86), (1.08, 0.10), (1.40, 0.82)]
        for x, y in pes: m.vara((x, y, 0), (x, y, 2.17), 0.042, 0.032, lados=5 if m.nivel == 0 else 3, tom=(1.15,) * 3)
        malha = tuple(k * 1.0 for k in linear('#a8b3a0'))
        for (ax, ay), (bx, by) in (((pes[0], pes[1])), ((pes[1], pes[2]))):
            a, b = Vector((ax, ay, 0)), Vector((bx, by, 0))
            nu, nv = (7, 6) if m.nivel == 0 else (3, 3) if m.nivel == 1 else (0, 0)
            P = lambda u, v: a.lerp(b, u) + Vector((0, 0, 0.42 + 1.68 * v - 0.22 * math.sin(math.pi * u) * (0.35 + 0.65 * v)))
            if m.nivel == 2:
                q = [P(0, 0), P(1, 0), P(1, 1), P(0, 1)]
                m.face(q, 'liso', tom=malha); m.face(q[::-1], 'liso', tom=malha)
                continue
            for i in range(nu + 1):
                for j in range(nv):
                    u0, u1 = i / nu, (i + (1 if j % 2 == 0 else -1)) / nu
                    if 0 <= u1 <= 1: corda(m, P(u0, j / nv), P(u1, (j + 1) / nv), 0.010 if m.nivel == 0 else 0.018, '#a8b3a0')
            for v in (0, 1):
                for i in range(nu): corda(m, P(i / nu, v), P((i + 1) / nu, v), 0.013, '#c9b283')
        # a canoa emborcada em dois cavaletes
        n = (9, 5, 3)[m.nivel]
        def casco(u, a):
            x = -1.10 + 0.0 * u; y = -0.46 + 1.26 * u
            r = 0.21 * math.sin(math.pi * min(0.97, max(0.03, u))) ** 0.55
            return Vector((x + r * math.cos(a), y, 0.30 + 0.05 * abs(2 * u - 1) ** 2 + r * 0.95 * math.sin(a)))
        k = (6, 4, 3)[m.nivel]
        for i in range(n):
            for j in range(k):
                a0, a1 = math.pi * j / k, math.pi * (j + 1) / k
                q = [casco(i / n, a0), casco(i / n, a1), casco((i + 1) / n, a1), casco((i + 1) / n, a0)]
                m.face(q, 'tabua', tom=m.tom(0.95 if j % 2 else 1.1, 0.03), eixo_u=(1, 0, 0))
        if m.nivel < 2:
            for y in (-0.22, 0.52):
                m.vara((-1.34, y, 0.28), (-0.86, y, 0.28), 0.03, lados=4)
                for x in (-1.28, -0.92): m.vara((x, y, 0), (x, y, 0.28), 0.028, lados=4)
            m.vara((-0.80, -0.42, 0.03), (-0.72, 0.74, 0.40), 0.018, lados=4, tom=(1.25,) * 3)
            pote(m, 0.76, -0.24, 0, 0.12, 0.24, '#8a7a55')
    bandeira(m, x0 - 0.06, y1 + 0.08, 0.0, 2.02)
    andaime(m, x0, x1, y0 - 0.1, y1, 1.05)
    entulho(m, -0.8, 0.8, -0.2, 0.8, 9)
    m.ancora('porta', -0.06, -0.10, 0)
    for i, (x, y) in enumerate([(0.62, -0.62), (0.96, -0.62)]): m.ancora(f'saida{i}', x, y, 0)


@predio('gold_mine', 2, 1)
def garimpo(m):
    """Boca estreita no barranco, a roldana no alto e a calha de lavar com a bateia."""
    m.alto = 1.0
    morro(m, -0.96, 0.44, -0.02, 0.47, 0.96, 0, 1.12)
    boca_de_mina(m, -0.34, -0.10, 0.46, 0.82)
    with m.fase('telhado'):
        feixes = (6, 3, 1)[m.nivel]
        for i in range(feixes):
            m._dano = 0.15 + 0.75 * ((i * 5) % feixes + 0.5) / feixes
            a, b = -0.70 + 0.72 * i / feixes, -0.70 + 0.72 * (i + 1) / feixes
            m.caixa(a, b, -0.24, 0.10, 0.88 + 0.012 * (i % 2), 0.94 + 0.012 * (i % 2), 'palha', tom=m.tom(1.05, 0.08))
    c = Vector((0.24, -0.06, 1.42))
    with m.fase('objeto'):
        # a cabrilha: dois paus cruzados e a roldana
        for s in (-1, 1): m.vara((0.24 + s * 0.30, -0.06, 0), (0.24 - s * 0.07, -0.06, 1.56), 0.036, lados=5 if m.nivel == 0 else 3, tom=(1.15,) * 3)
        corda(m, (0.24, -0.06, 1.34), (0.24, -0.06, 0.52), 0.012)
        m.torno((0.24, -0.06, 0.34), [(0.07, 0), (0.10, 0.18), (0.08, 0.18), (0.0, 0.10)], 'tabua', lados=7, tom=(1.1,) * 3)
        # a calha de lavar, inclinada, com o cascalho dourado
        for y in (-0.36, -0.14) if m.nivel < 2 else ():
            m.vara((0.52, y, 0.44), (0.94, y, 0.22), 0.018, lados=4)
        m.face([(0.50, -0.38, 0.44), (0.94, -0.38, 0.22), (0.94, -0.12, 0.22), (0.50, -0.12, 0.44)], 'tabua', tom=(1.2,) * 3, eixo_u=(0, 1, 0))
        m.face([(0.56, -0.33, 0.425), (0.84, -0.33, 0.285), (0.84, -0.17, 0.285), (0.56, -0.17, 0.425)], 'liso', tom=liso('#d9a53a'))
        if m.nivel < 2:
            for x, z in ((0.54, 0.42), (0.90, 0.24)):
                for y in (-0.36, -0.14): m.vara((x, y, 0), (x, y, z), 0.02, lados=4)
            m.torno((0.74, 0.22, 0.02), [(0.0, 0.0), (0.15, 0.05), (0.17, 0.09), (0.15, 0.09), (0.0, 0.03)], 'metal', lados=9, tom=(0.8, 0.6, 0.35))
            m.torno((0.80, 0.24, 0), [(0.17, 0), (0.09, 0.09), (0.0, 0.13)], 'liso', lados=7, tom=liso('#b98a36'))
    with m.fase('objeto'), m.parte(1, c, (0, 1, 0), 'roldana'):
        lados = (10, 7, 5)[m.nivel]
        with m.em(Matrix.Translation(c) @ Matrix.Rotation(math.pi / 2, 4, 'X')):
            m.torno((0, 0, -0.03), [(0.0, 0.0), (0.12, 0.0), (0.12, 0.06), (0.0, 0.06)], 'tabua', lados=lados, tom=(1.35,) * 3)
    bandeira(m, -0.90, -0.22, 0.0, 1.72)
    entulho(m, -0.8, 0.8, -0.3, 0.4, 7)
    m.ancora('porta', -0.34, -0.10, 0)
    for i, (x, y) in enumerate([(0.06, -0.36), (0.30, -0.38)]): m.ancora(f'saida{i}', x, y, 0)


@predio('coal_mine', 3, 2)
def carvoeira(m):
    """Um fosso raso cercado de paus, a pilha preta e baixa ao lado e o sarilho atravessado."""
    m.alto = 1.0
    with m.fase('alicerce'):
        # a boca do fosso, com moldura de toras
        m.caixa(-1.20, 0.10, -0.24, 0.78, 0.0, 0.10, 'pedra_seca', chanfro=0.02, tom=(0.8,) * 3)
        m.quadro((-1.02, -0.10, 0.105), (-0.08, -0.10, 0.105), (-0.08, 0.62, 0.105), (-1.02, 0.62, 0.105), 'liso', tom=tuple(k * 0.3 for k in ESCURO))
    with m.fase('esqueleto'):
        for y in (-0.14, 0.66): m.vara((-1.18, y, 0.15), (0.08, y, 0.15), 0.06, lados=6 if m.nivel == 0 else 4, tom=(0.8,) * 3)
        for x in (-1.08, -0.02): m.vara((x, -0.24, 0.15), (x, 0.76, 0.15), 0.06, lados=6 if m.nivel == 0 else 4, tom=(0.75,) * 3)
        # a coberta baixa de telha escura, so sobre o sarilho
        for x in (-1.14, 0.04):
            for y in (0.04, 0.86): m.vara((x, y, 0), (x, y, 1.02 if y > 0.5 else 0.86), 0.05, lados=5 if m.nivel == 0 else 3, tom=(0.75,) * 3)
    telhado_uma_agua(m, -1.14, 0.04, 0.02, 0.88, 0.88, 1.16, 'telha', beiral=0.10, oitao=0.12, tom=0.62)
    with m.fase('objeto'):
        corda(m, (-0.55, 0.26, 0.60), (-0.55, 0.26, 0.12), 0.012)
        # a pilha: larga, baixa e preta
        perfil = [(0.62, 0), (0.50, 0.16), (0.26, 0.33), (0.0, 0.40)]
        with m.em(Matrix.Translation((0.86, 0.34, 0)) @ Matrix.Diagonal((1.0, 0.86, 1.0, 1))):
            m.torno((0, 0, 0), perfil, 'pedra', lados=11 if m.nivel == 0 else 7, tom=(0.13, 0.13, 0.15))
        if m.nivel < 2:
            for i in range(22 if m.nivel == 0 else 7):
                a, r = m.acaso(0, 6.28), m.acaso(0.12, 0.64)
                z = max(0.0, 0.40 * (1 - r / 0.62)) - 0.02
                penedo(m, 0.86 + r * math.cos(a), 0.34 + 0.86 * r * math.sin(a), z, m.acaso(0.05, 0.09), m.acaso(0.07, 0.12), 5, 0.17)
            # a pa e o balaio
            m.vara((0.30, -0.60, 0.02), (0.52, -0.18, 0.62), 0.015, lados=4, tom=(1.2,) * 3)
            m.caixa(0.22, 0.36, -0.68, -0.58, 0.0, 0.05, 'metal')
        cerca(m, [(-1.34, -0.40), (-1.34, 0.90)], alto=0.44)
    c = Vector((-0.55, 0.26, 0.64))
    with m.fase('objeto'), m.parte(3, c, (1, 0, 0), 'sarilho'):
        m.vara((-1.16, 0.26, 0.64), (0.06, 0.26, 0.64), 0.075, mat='tronco', lados=7 if m.nivel == 0 else 4, tom=(1.25,) * 3)
        m.vara((0.10, 0.26, 0.64), (0.10, 0.02, 0.64), 0.022, lados=4, tom=(1.3,) * 3)
        if m.nivel < 2: m.vara((0.10, 0.03, 0.64), (0.24, 0.03, 0.64), 0.018, lados=4, tom=(1.3,) * 3)
    bandeira(m, -1.36, 0.94, 0.0, 1.80)
    entulho(m, -1.1, 0.8, -0.2, 0.8, 9)
    m.ancora('porta', 0.0, -0.4, 0)
    for i, (x, y) in enumerate([(0.96, -0.62), (1.28, -0.56)]): m.ancora(f'saida{i}', x, y, 0)


@predio('iron_mine', 3, 1)
def mina_de_ferro(m):
    """Travessa alta de madeira sobre a boca larga, trilho e carrinho de minerio vermelho ao lado."""
    m.alto = 1.15
    morro(m, -1.46, 0.30, 0.02, 0.47, 0.84, 0, 0.92)
    boca_de_mina(m, -0.60, -0.08, 0.74, 0.82)
    c = Vector((-0.60, -0.14, 1.36))
    with m.fase('esqueleto'):
        # o portico: dois esteios altos e a travessa que passa por cima do barranco
        for x in (-1.24, 0.06): m.vara((x, -0.14, 0), (x, -0.14, 1.52), 0.055, lados=6 if m.nivel == 0 else 4, tom=(1.0,) * 3)
        m.vara((-1.44, -0.14, 1.50), (0.30, -0.14, 1.50), 0.060, lados=6 if m.nivel == 0 else 4, tom=(1.1,) * 3)
        if m.nivel < 2:
            for x, s in ((-1.24, 1), (0.06, -1)): m.vara((x, -0.14, 1.12), (x + s * 0.30, -0.14, 1.48), 0.032, lados=4, tom=(1.0,) * 3)
    with m.fase('telhado'):
        # o telheiro da boca, de tabua solta: do portico ao barranco
        tabuas = (8, 4, 1)[m.nivel]
        for i in range(tabuas):
            m._dano = 0.15 + 0.75 * ((i * 3) % tabuas + 0.5) / tabuas
            a, b = -1.30 + 1.42 * i / tabuas, -1.30 + 1.42 * (i + 0.93) / tabuas
            z = 1.50 + m.acaso(0.0, 0.02)
            m.face([(a, -0.06, z), (b, -0.06, z), (b, 0.42, z - 0.36), (a, 0.42, z - 0.36)], 'tabua', tom=m.tom(1.05, 0.1), eixo_u=(0, 1, 0))
            m.face([(b, -0.06, z - 0.02), (a, -0.06, z - 0.02), (a, 0.42, z - 0.38), (b, 0.42, z - 0.38)], 'tabua', tom=(0.5,) * 3, eixo_u=(0, 1, 0))
    with m.fase('objeto'):
        corda(m, (-0.60, -0.14, 1.30), (-0.60, -0.14, 1.08), 0.012)
        if m.nivel < 2: m.torno((-0.60, -0.14, 0.92), [(0.08, 0), (0.11, 0.17), (0.09, 0.17), (0.0, 0.10)], 'metal', lados=7, tom=(0.7,) * 3)
        # trilho de madeira e o carrinho
        for y in (-0.36, -0.16): m.caixa(0.30, 1.42, y - 0.02, y + 0.02, 0.0, 0.045, 'metal', tom=(0.7,) * 3)
        if m.nivel == 0:
            for i in range(6): m.caixa(0.36 + 0.19 * i, 0.44 + 0.19 * i, -0.44, -0.08, 0.0, 0.03, 'tabua', tom=(0.8,) * 3)
        carrinho(m, 0.92, -0.26, 'pedra', (1.05, 0.52, 0.36), math.pi / 2)
        # o minerio vermelho no pe do barranco
        monte(m, 0.86, 0.20, 0.42, 0.30, 'pedra', (0.95, 0.46, 0.32), soltos=11, achata=0.6)
    with m.fase('objeto'), m.parte(1, c, (0, 1, 0), 'roldana'):
        with m.em(Matrix.Translation(c) @ Matrix.Rotation(math.pi / 2, 4, 'X')):
            m.torno((0, 0, -0.03), [(0.0, 0.0), (0.13, 0.0), (0.13, 0.06), (0.0, 0.06)], 'metal', lados=(10, 7, 5)[m.nivel], tom=(1.1,) * 3)
    bandeira(m, 0.34, 0.36, 0.0, 1.78)
    entulho(m, -1.2, 1.2, -0.3, 0.4, 8)
    m.ancora('porta', -0.60, -0.08, 0)
    for i, (x, y) in enumerate([(-1.18, -0.38), (-1.40, -0.38)]): m.ancora(f'saida{i}', x, y, 0)
