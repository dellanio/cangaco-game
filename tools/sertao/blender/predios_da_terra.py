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
    """Telheiro de palha sobre pedra bruta e, no terreiro, a lança de madeira e a bancada."""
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
    # Alpendre sobre a bancada de corte e lança lateral com roldana.
    if m.nivel<2:
        telhado_uma_agua(m,-1.37,-.43,-.68,-.16,1.04,1.28,'palha',beiral=.055,oitao=.08)
        with m.fase('esqueleto'):
            for x in (-1.34,-.42):
                m.vara((x,-.68,0),(x,-.68,1.08),.052,lados=6)
    with m.fase('esqueleto',dano=.67):
        m.vara((.28,0,0),(.28,0,1.88),.095,lados=6)
        m.vara((.18,0,1.69),(1.34,0,1.69),.078,lados=5)
        if m.nivel < 2: m.vara((.27,0,.93),(.86,0,1.68),.056,lados=5)
    with m.fase('acabamento',dano=.67):
        m.vara((1.14,0,1.63),(1.14,0,.69),.018,lados=4,mat='palha')
        m.vara((1.14,-.08,1.6),(1.14,.08,1.6),.102,lados=8,mat='metal')
        if m.nivel<2:
            m.caixa(.49,1.41,-.62,.54,0,.105,'pedra_seca')
            for j in range(3):
                for y in (-.49,.43): bloco(m,.65+j*.30,y,.10,.28,.19,.21,0)
            for x in (.60,1.32): bloco(m,x,0,.10,.19,.70,.21,0)
            for i in range(8):
                def gancho(j):
                    a=j*math.pi/5
                    return (1.14+.07*math.sin(a),0,.62+.07*math.cos(a))
                m.vara(gancho(i),gancho(i+1),.016,lados=4,mat='metal',pontas=False)
            for x in (-.36,-.10):
                m.caixa(x-.038,x+.038,-.86,-.63,0,.23,'tronco')
            m.caixa(-.45,.01,-.94,-.58,.20,.25,'tabua')
            bloco(m,-.29,-.76,.25,.29,.28,.17,0,(1.44,1.38,1.26))
            if not m.nivel:
                for j in range(12):
                    penedo(m,m.acaso(-1.35,-.97),m.acaso(-.84,-.4),0,.066,.075,5)
    bandeira(m, x0 - 0.04, y1 + 0.06, 0.0, 2.0)
    andaime(m, x0, x1, y0, y1, 1.0)
    entulho(m, -1.2, 0.2, -0.2, 0.8, 9)
    m.ancora('porta', -0.73, -0.2, 0)
    for i, (x, y) in enumerate([(.83, -.77), (1.23, -.77)]): m.ancora(f'saida{i}', x, y, 0)
    m.ancora('trabalho', -.29, -.76, .42)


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


def galeria(m, tipo):
    """O túnel ocupa o eixo central. Os dois flancos são áreas de serviço."""
    ouro, ferro = tipo == 'ouro', tipo == 'ferro'
    carvao = not (ouro or ferro)
    perto, medio = m.nivel == 0, m.nivel < 2
    largura = .95 if ouro else 1.46
    frente, fundo = (-.35,.77) if carvao else (-.14,.42)
    x = -.05 if ouro else 0
    r = .51 if ouro else .69
    h = 1.11 if ouro else 1.56 if ferro else 1.35
    topo = h + (.36 if ouro else .52)
    m.alto = h
    with m.fase('alicerce'):
        m.caixa(-largura,largura,frente,fundo,0,.075,'pedra_seca')
    boca_de_mina(m,x,frente,.65 if ouro else .82,.90 if ouro else 1.02)
    with m.fase('esqueleto'):
        if medio:
            for u in (x-r,x+r):
                for y in (frente,fundo):
                    m.caixa(u-.057,u+.057,y-.055,y+.055,.04,h,'tronco')
                m.caixa(u-.09,u+.09,frente-.09,frente+.09,0,.24,'pedra_seca')
                m.vara((u,frente-.05,h-.34),(u+(x-u)*.5,frente-.05,h),.045,lados=4)
                if perto:
                    for z in (.26,.29,h-.12,h-.09):
                        m.vara((u,frente,z),(u,frente,z+.025),.087,mat='palha',lados=8,pontas=False)
            m.caixa(x-r-.07,x+r+.07,frente-.08,frente+.05,h-.10,h,'tabua')
        if carvao:
            for y in ([frente,.17,fundo] if medio else [frente,fundo]):
                for lado in (-1,1):
                    m.vara((x+lado*(r+.09),y,h-.07),(x,y,topo),.052,lados=4,pontas=False)
            for j in range(-3,4,1 if medio else 3):
                z=topo-abs(j)*.173
                m.vara((x+j*r/3,frente-.13,z),(x+j*r/3,fundo+.1,z),.048,lados=4,pontas=False)
    with m.fase('parede'):
        if not carvao:
            m.face([(x-r,frente,h),(x+r,frente,h),(x,frente,topo)],'tabua')
        if medio:
            for lado in (-1,1):
                for i in range(5 if perto else 1):
                    u=x+lado*(r-.11)
                    a=h/(5 if perto else 1)
                    m.caixa(u-.105,u+.105,frente+.02,fundo,i*a,(i+1)*a-.009,'pedra_seca',tom=m.tom(1,.22))
            if not carvao: m.caixa(x-r,x+r,frente+.03,fundo,.89,h,'tabua',tom=(.55,)*3)
    if not carvao:
        telhado_duas_aguas(m,x-r,x+r,frente,fundo,h,topo,'palha' if ouro else 'telha',eixo='y',beiral=.09,oitao=.08)
    if medio:
        with m.fase('acabamento',dano=.58):
            # Pranchado com guarda-corpo a leste, independente do minério em estoque.
            fim = -.66 if carvao else -.44
            for j in range(5):
                a=x+r+.01+j*(largura-x-r)/5
                m.caixa(a,a+(largura-x-r)/5-.014,fim,fundo,.11,.18,'tabua',tom=m.tom(1.18,.16))
            for y in (fim,fundo):
                m.vara((largura-.04,y,0),(largura-.04,y,.55),.052,lados=5)
            m.vara((largura-.04,fim,.46),(largura-.04,fundo,.46),.04,lados=4)
            if not ouro:
                for i in range(6):
                    y=fim+i*(.055 if ferro else .12)
                    m.caixa(-.32,.32,y,y+.043,.025,.075,'tabua')
                for u in (-.225,.225): m.caixa(u-.025,u+.025,fim,.02,.075,.103,'metal')
    if ouro:
        with m.fase('objeto'):
            with m.parte(4,(-.74,-.25,.38),(1,0,0),'bateia'):
                m.torno((-.74,-.25,.32),[(.105,0),(.219,.095),(.19,.11),(.15,.056),(0,.055)],'metal',lados=(16,9,5)[m.nivel])
            if medio:
                for u in (-.88,-.60): m.caixa(u-.024,u+.024,-.53,.23,.24,.34,'tabua')
                m.caixa(-.90,-.58,-.51,.27,.12,.24,'tabua')
                with m.parte(4,(-.74,-.25,.38),(1,0,0),'bateia'):
                    for i in range(6 if perto else 2):
                        penedo(m,-.82+.038*i,-.32+.04*(i%2),.38,.035,.046,4,mat='liso',cor=liso('#ffc34b'))
                telhado_uma_agua(m,-.94,-.54,-.28,.36,.85,1.03,'palha',beiral=.03,oitao=.04)
    else:
        with m.fase('acabamento',dano=.65):
            cor = liso('#994422' if ferro else '#323139')
            if medio:
                # Fragmentos angulosos empilhados em fiadas de largura decrescente.
                escala = Matrix.Identity(4) if perto else Matrix.Diagonal((1.32,1.52,1.55,1))
                for nivel in range(5 if perto else 3):
                    colunas=(4 if perto else 3)-nivel//2
                    for j in range(colunas):
                        for i in range(colunas-1):
                            u=-1.07+(j-(colunas-1)*.5)*(.178 if perto else .255)+m.acaso(-.045,.045)
                            y=(.13 if carvao else .09)-i*(.37 if carvao else .216)*(1 if perto else 1.46)+m.acaso(-.045,.045)
                            z=nivel*(.156 if perto else .245)-.025
                            t=m.acaso(.55,2.0)
                            v=tuple(q*t for q in cor)
                            with m.em(Matrix.Translation((u,y,z)) @ Matrix.Rotation(m.acaso(0,6),4,'Z') @ escala):
                                base=[(-.14,-.10,0),(.115,-.14,0),(.154,.10,0),(-.10,.145,0)]
                                crista=[(-.09,-.06,.17),(.057,-.09,.23),(.096,.06,.157),(-.04,.077,.21)]
                                for k in range(4):
                                    m.quadro(base[k-1],base[k],crista[k],crista[k-1],'liso',tom=v)
                                m.face(crista[:3],'liso',tom=v)
                                m.face([crista[0],crista[2],crista[3]],'liso',tom=tuple(q*1.32 for q in v))
                for j in range(14 if perto else 2):
                    penedo(m,m.acaso(-1.37,-.8),m.acaso(-.84,-.59) if carvao else m.acaso(-.46,-.3),0,.088,.13,5,mat='liso',cor=cor)
            else:
                penedo(m,-1.08,.07,0,.335,.89,6,mat='liso',cor=cor)
    # O sarilho de carvão gira no eixo do tambor. As roldanas giram de frente.
    c=Vector((x,frente-.085,h-.28 if not ouro else h+.07))
    if carvao:
        with m.fase('objeto'),m.parte(3,c,(1,0,0),'sarilho'):
            m.vara(c-Vector((.33,0,0)),c+Vector((.33,0,0)),.081,lados=7)
            if medio: m.vara(c+Vector((.33,0,0)),c+Vector((.33,0,.15)),.032,lados=4)
    else:
        with m.fase('objeto'),m.parte(1,c,(0,1,0),'roldana'):
            m.vara(c,c-Vector((0,.07,0)),.108,lados=(12,8,5)[m.nivel],mat='metal')
            if medio: m.vara(c-Vector((.12,.08,0)),c+Vector((.12,-.08,0)),.025,lados=4)
    bandeira(m,r,fundo,0,topo+.23)
    entulho(m,-largura+.32,largura-.32,frente+.1,fundo-.25,8)
    m.ancora('porta',x,frente,0)
    for i,u in enumerate([.59,.83] if ouro else [.91,1.23]):
        m.ancora(f'saida{i}',u,-.29,.18)


@predio('gold_mine', 2, 1)
def garimpo(m):
    galeria(m,'ouro')


@predio('coal_mine', 3, 2)
def carvoeira(m):
    galeria(m,'carvao')


@predio('iron_mine', 3, 1)
def mina_de_ferro(m):
    galeria(m,'ferro')
