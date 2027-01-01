"""Quem transforma: carne, couro, gibao, metal e arma. Cada casa tem a sua chamine ou a sua armacao, para nao se confundir com a vizinha."""
import math

from mathutils import Matrix, Vector

from casa import (ESCURO, alicerce, andaime, bandeira, barril, caixote, cerca, empena, entulho, esqueleto, faixa_do_bando, fumaca, liso, parede,
                  pote, saco, telhado_duas_aguas, telhado_uma_agua, toras)
from malha import linear
from oficio import (bigorna, bloco, chamine, corda, couraca, couro_na_armacao, degraus, fole, fornalha, gibao_no_cabide, lados, mesa, monte, penedo, tacho)
from predios import casa, predio

OCRE = (1.02, 0.80, 0.50)
TIJOLO = (1.24, 0.72, 0.52)
CARVAO = (0.14, 0.13, 0.13)
CARNE = '#8f3a2a'


def arma_no_cavalete(m, x, y, z, comp, ponta, tom=1.3, inclina=0.18):
    """Uma haste encostada, com a ponta de metal: aguilhada, ferrao, lamina."""
    m.vara((x, y, z), (x + inclina * 0.3, y + inclina, z + comp), 0.014, lados=lados(m, 4, 3, 3), tom=(tom,) * 3, pontas=False)
    if ponta: m.vara((x + inclina * 0.3, y + inclina, z + comp), (x + inclina * 0.33, y + inclina * 1.12, z + comp + 0.14), 0.026, 0.002, 'metal', lados=4, tom=(1.25,) * 3)


def lamina(m, x, y, z, comp, giro=0.0, larg=0.028):
    """Peixeira pendurada pelo cabo, de ponta para baixo."""
    with m.em(Matrix.Translation((x, y, z)) @ Matrix.Rotation(giro, 4, 'Z')):
        m.face([(-larg, -0.006, -comp * 0.72), (0.0, -0.006, -comp), (larg, -0.006, -comp * 0.72), (larg, -0.006, 0), (-larg, -0.006, 0)], 'metal', tom=(1.35,) * 3)
        m.caixa(-0.014, 0.014, -0.014, 0.004, 0, 0.10, 'liso', tom=liso('#4a3020'))


@predio('butchers', 3, 3)
def casa_de_carne(m):
    """Casa ocre com o jirau de carne de sol na frente: as mantas vermelhas em duas varas, sob a tampa de palha."""
    m.alto = 1.3
    x0, x1, y0, y1, z0, z1 = -1.28, 0.62, 0.02, 1.28, 0.14, 1.26
    alicerce(m, x0, x1, y0, y1, z0)
    t = casa(m, x0, x1, y0, y1, z0, z1, 'cal', tom=OCRE, sul=[(0.26, 0.74, 0.0, 0.96, 'porta-crua'), (1.16, 1.60, 0.40, 0.84, 'janela-crua')])
    for a, b in (((x1, y0), (x1, y1)), ((x0, y1), (x0, y0))): empena(m, a, b, z1, 1.84, 'cal', tom=t)
    telhado_duas_aguas(m, x0, x1, y0, y1, z1, 1.84, 'telha', beiral=0.16, oitao=0.10, tom=1.0)
    faixa_do_bando(m, -1.08, -0.48, y0 - 0.012, 1.10, 1.16)
    # o jirau
    jx0, jx1, jy0, jy1 = 0.10, 1.34, -1.02, -0.44
    with m.fase('objeto'):
        for x in (jx0, jx1):
            for y in (jy0, jy1): m.vara((x, y, 0), (x, y, 1.06), 0.034, lados=lados(m, 5, 4, 3), tom=(1.1,) * 3)
        for y in (jy0, jy1): m.vara((jx0 - 0.06, y, 0.94), (jx1 + 0.06, y, 0.94), 0.022, lados=lados(m, 4, 3, 3), tom=(1.15,) * 3)
        n = lados(m, 6, 4, 2)
        for j, y in enumerate((jy0, jy1)):
            for i in range(n):
                x = jx0 + 0.12 + (jx1 - jx0 - 0.24) * i / (n - 1)
                w, h = m.acaso(0.07, 0.095) * (6 / n) ** 0.7, m.acaso(0.42, 0.60)
                c = liso(CARNE, m.acaso(0.8, 1.35))
                p = [(x - w, y - 0.03, 0.95), (x - w * 0.9, y - 0.035, 0.95 - h), (x + w * 0.8, y - 0.035, 0.97 - h), (x + w, y - 0.03, 0.95)]
                m.face(p, 'liso', tom=c)
                if m.nivel == 0:
                    m.face([(q[0], q[1] + 0.025, q[2]) for q in reversed(p)], 'liso', tom=tuple(k * 0.7 for k in c))
                    m.face([(x - w * 0.95, y - 0.037, 0.90), (x - w * 0.92, y - 0.038, 0.86), (x + w * 0.9, y - 0.038, 0.87), (x + w * 0.95, y - 0.037, 0.91)], 'liso', tom=liso('#dcb794'))
    telhado_uma_agua(m, jx0, jx1, jy1 - 0.16, jy1 + 0.18, 1.06, 1.20, 'palha', beiral=0.04, oitao=0.08, tom=0.95)
    with m.fase('objeto'):
        # o cepo do corte, com a machadinha
        m.torno((-0.30, -0.86, 0), [(0.17, 0), (0.18, 0.32), (0, 0.32)], 'tronco', lados=lados(m, 10, 6, 5), tom=(1.2,) * 3)
        if m.nivel < 2:
            m.caixa(-0.38, -0.24, -0.92, -0.80, 0.32, 0.37, 'liso', tom=liso(CARNE, 1.2), chanfro=0.015 if m.nivel == 0 else 0)
            m.caixa(-0.22, -0.20, -0.96, -0.84, 0.30, 0.42, 'metal', tom=(1.2,) * 3); m.vara((-0.21, -0.84, 0.39), (-0.18, -0.66, 0.46), 0.014, lados=4, tom=(1.3,) * 3)
            barril(m, 0.98, 0.30, 0, 0.13, 0.32); pote(m, 1.28, 0.40, 0, 0.10, 0.20)
            toras(m, 1.06, 0.96, 0, 0.55, camadas=2, r=0.05, largura=4)
    bandeira(m, x0 - 0.06, y1 + 0.02, 0.0, 2.45)
    andaime(m, x0, x1, y0, y1, 1.3)
    entulho(m, -1.2, 0.6, 0.0, 1.2)
    m.ancora('porta', -0.78, -0.02, 0)
    m.ancora('entrada0', -1.26, -0.86, 0)
    m.ancora('saida0', 0.70, -1.26, 0)
    m.ancora('trabalho', -0.30, -1.14, 0)


@predio('tannery', 3, 2)
def curtume(m):
    """Telheiro baixo de palha, tres tanques redondos na frente e os couros esticados em varas, de cara para o sol."""
    m.alto = 1.0
    x0, x1, y0, y1, z0, z1 = -1.32, 0.10, 0.12, 0.88, 0.08, 1.07
    alicerce(m, x0, x1, y0, y1, z0)
    t = casa(m, x0, x1, y0, y1, z0, z1, 'taipa', tom=(1.0, 0.93, 0.85), sul=[(0.20, 0.66, 0.0, 0.84, 'porta-crua')])
    # Telheiro aberto para ventilar o couro, com o pente de secagem lateral.
    telhado_uma_agua(m, x0, x1, y0, y1, z1, 1.65, 'palha', beiral=0.11, oitao=0.12, tom=0.86)
    with m.fase('parede'):
        m.quadro((x1,y1,z1), (x0,y1,z1), (x0,y1,1.65), (x1,y1,1.65), 'tabua', tom=(0.92,)*3)
        for x in (x0, x1):
            m.vara((x,y1,z1), (x,y1,1.65), 0.043, lados=4)
    with m.fase('objeto'):
        for x in (0.40, 1.38):
            m.vara((x,0.68,0), (x,0.68,2.12), 0.05, lados=4)
        m.vara((0.32,0.68,1.97), (1.46,0.68,1.97), 0.048, lados=4)
        for x in (0.62, 1.09):
            q = [(x-0.18,0.65,1.94), (x-0.12,0.60,1.59), (x-0.19,0.63,1.29),
                 (x+0.17,0.63,1.34), (x+0.12,0.60,1.61), (x+0.18,0.65,1.94)]
            m.face(q, 'liso', tom=liso('#ae5934'))
            m.face(q[::-1], 'liso', tom=liso('#854427'))
    with m.fase('objeto'):
        for x, y, r, c in ((-0.36, -0.42, 0.24, '#8a5a2c'), (0.20, -0.36, 0.24, '#5c3a22'), (-0.08, -0.80, 0.19, '#b9a27a')):
            tacho(m, x, y, 0, r, 0.26, c, 'pedra_seca', (1.05,) * 3)
        if m.nivel < 2: m.vara((-0.36, -0.40, 0.18), (-0.18, -0.16, 0.62), 0.016, lados=4, tom=(1.3,) * 3)
    with m.fase('objeto'):
        couro_na_armacao(m, 0.86, -0.34, 0.04, 0.78, 0.92, (1.45, 1.20, 0.95), 0.12)
        couro_na_armacao(m, 0.92, 0.36, 0.04, 0.72, 0.98, (1.05, 0.72, 0.52), -0.10)
        if m.nivel == 0:
            # o cavalete de raspar fica do outro lado do terreiro: na frente da porta passa gente
            m.vara((1.30, -0.50, 0.52), (1.30, -0.92, 0.30), 0.075, mat='tronco', lados=8, tom=(1.1,) * 3)
            for y, z in ((-0.54, 0.48), (-0.88, 0.30)): m.vara((1.22, y, 0), (1.30, y, z), 0.022, lados=4); m.vara((1.38, y, 0), (1.30, y, z), 0.022, lados=4)
    bandeira(m, x0 - 0.04, y1 + 0.04, 0.0, 2.0)
    andaime(m, x0, x1, y0, y1, 1.0)
    entulho(m, -1.1, 0.2, 0.0, 0.6, 10)
    m.ancora('porta', -0.89, 0.08, 0)
    m.ancora('entrada0', -1.30, -0.62, 0)
    m.ancora('saida0', 0.62, -0.80, 0)
    m.ancora('trabalho', -0.50, -0.74, 0)


@predio('armory_workshop', 3, 3)
def casa_do_gibao(m):
    """Oficina ocre de telha clara; na frente, tres gibaos de couro nos cabides e a fila de escudos encostada."""
    m.alto = 1.3
    x0, x1, y0, y1, z0, z1 = -1.26, 1.10, 0.06, 1.28, 0.14, 1.24
    alicerce(m, x0, x1, y0, y1, z0)
    t = casa(m, x0, x1, y0, y1, z0, z1, 'cal', tom=(1.04, 0.86, 0.60), sul=[(0.30, 0.80, 0.0, 0.94, 'porta-ocre'), (1.30, 1.98, 0.36, 0.84, 'janela-ocre')])
    # cumeeira de norte a sul: o oitao virado para a rua separa esta casa da de carne
    empena(m, (x0, y0), (x1, y0), z1, 1.92, 'cal', tom=t, furo=(0.12, -0.36)); empena(m, (x1, y1), (x0, y1), z1, 1.92, 'cal', tom=t)
    telhado_duas_aguas(m, x0, x1, y0, y1, z1, 1.92, 'telha', beiral=0.12, oitao=0.18, eixo='y', tom=1.10)
    faixa_do_bando(m, -1.0, -0.42, y0 - 0.012, 1.10, 1.16)
    with m.fase('objeto'):
        for x, tom in ((0.16, (1.75, 1.28, 0.90)), (1.06, (1.25, 0.88, 0.62))): gibao_no_cabide(m, x, -0.70, 0.36, tom, 1.26)
        if m.nivel < 2:
            m.vara((-0.30, -0.66, 0.02), (1.44, -0.66, 0.02), 0.028, lados=4, tom=(1.0,) * 3)
        # escudos de tabua no pe da parede
        for i, x in enumerate((0.20, 0.52) if m.nivel < 2 else (0.36,)):
            with m.em(Matrix.Translation((x, -0.04, 0.0)) @ Matrix.Rotation(-0.24, 4, 'X')):
                q = [(-0.15, 0, 0.10), (0.0, 0, 0.0), (0.15, 0, 0.10), (0.15, 0, 0.46), (-0.15, 0, 0.46)]
                m.face(q, 'tabua', tom=m.tom(1.6, 0.1), eixo_u=(1, 0, 0)); m.face([(a, 0.03, c) for a, _, c in reversed(q)], 'tabua', tom=(0.8,) * 3)
                if m.nivel == 0: m.torno((0, -0.02, 0.27), [(0.05, 0), (0.0, 0.05)], 'metal', lados=6)
    bandeira(m, x0 - 0.06, y1 + 0.02, 0.0, 2.55)
    andaime(m, x0, x1, y0, y1, 1.3)
    entulho(m, -1.2, 1.0, 0.0, 1.2)
    m.ancora('porta', -0.71, 0.02, 0)
    for i, (x, y) in enumerate([(-1.28, -0.62), (-1.28, -0.96)]): m.ancora(f'entrada{i}', x, y, 0)
    for i, (x, y) in enumerate([(0.30, -1.24), (0.82, -1.24)]): m.ancora(f'saida{i}', x, y, 0)
    m.ancora('trabalho', 0.32, -0.98, 0)


@predio('metallurgists', 3, 3)
def fundicao(m):
    """O cadinho: uma cupula grande de tijolo com a boca acesa e o respiro no topo; a casa, baixa, fica atras."""
    m.alto = 1.15
    x0, x1, y0, y1, z0, z1 = -1.28, 0.16, 0.22, 1.28, 0.12, 1.08
    alicerce(m, x0, x1, y0, y1, z0)
    t = casa(m, x0, x1, y0, y1, z0, z1, 'pedra_seca', tom=TIJOLO, sul=[(0.22, 0.70, 0.0, 0.88, 'porta-crua')], oeste=[(0.34, 0.72, 0.38, 0.76, 'janela-crua')])
    for a, b in (((x1, y0), (x1, y1)), ((x0, y1), (x0, y0))): empena(m, a, b, z1, 1.54, 'pedra_seca', tom=t)
    telhado_duas_aguas(m, x0, x1, y0, y1, z1, 1.54, 'telha', beiral=0.14, oitao=0.08, tom=0.80)
    ox, oy = 0.66, -0.06
    with m.fase('acabamento'):
        n = lados(m, 16, 10, 7)
        m.torno((ox, oy, 0), [(0.76, 0), (0.76, 0.22), (0.70, 0.24)], 'pedra_seca', lados=n, tom=(1.0,) * 3)
        m.torno((ox, oy, 0.22), [(0.66, 0.0), (0.66, 0.26), (0.60, 0.56), (0.46, 0.84), (0.27, 1.02), (0.20, 1.06)] if m.nivel < 2 else [(0.66, 0.0), (0.58, 0.58), (0.20, 1.06)], 'pedra_seca', lados=n, tom=TIJOLO)
        if m.nivel == 0:
            for z, r in ((0.52, 0.645), (0.90, 0.50)): m.torno((ox, oy, 0.22 + z - 0.03), [(r + 0.02, 0), (r + 0.015, 0.05)], 'metal', lados=n, tom=(0.55,) * 3)
        m.torno((ox, oy, 1.26), [(0.20, 0), (0.17, 0.36), (0.23, 0.38), (0.23, 0.46), (0.13, 0.46)], 'pedra_seca', lados=lados(m, 10, 7, 5), tom=tuple(k * 0.9 for k in TIJOLO))
        m.torno((ox, oy, 1.70), [(0.14, 0), (0, 0.004)], 'liso', lados=lados(m, 10, 7, 5), tom=liso('#17100b'))
        fornalha(m, ox - 0.02, oy, 0.28, 0.40, 0.34, oy - 0.69)
    with m.fase('objeto'):
        # a calha e as formas do ouro
        m.caixa(ox - 0.09, ox + 0.09, oy - 0.98, oy - 0.70, 0.20, 0.25, 'pedra_seca', tom=(0.8,) * 3)
        mesa(m, -0.44, 0.02, -1.02, -0.72, 0.28, 1.1)
        if m.nivel < 2:
            for i in range(3):
                for j in range(2): m.caixa(-0.40 + 0.14 * i, -0.31 + 0.14 * i, -0.98 + 0.13 * j, -0.88 + 0.13 * j, 0.28, 0.315, 'metal', tom=(1.7, 1.25, 0.45))
            m.vara((1.42, -0.52, 0.0), (1.34, -0.10, 0.94), 0.016, lados=4, tom=(1.2,) * 3)
        fole(m, 1.28, 0.42, 0.40, 0.40)
    bandeira(m, x0 - 0.06, y1 + 0.02, 0.0, 2.2)
    faixa_do_bando(m, -1.10, -0.54, y0 - 0.012, 1.00, 1.06)
    fumaca(m, ox, oy, 1.76)
    m.ancora('brasa', ox - 0.02, oy - 0.72, 0.40)
    andaime(m, x0, x1, y0, y1, 1.1)
    entulho(m, -1.2, 1.2, -0.5, 1.2)
    m.ancora('porta', -0.82, 0.18, 0)
    for i, (x, y) in enumerate([(-1.30, -0.60), (-1.30, -0.96)]): m.ancora(f'entrada{i}', x, y, 0)
    m.ancora('saida0', 0.24, -1.26, 0)
    m.ancora('trabalho', ox, oy - 1.08, 0)


@predio('weapons_workshop', 4, 2)
def casa_de_armas(m):
    """Galpao de tabua e palha com o feixe alto de aguilhadas espetado do lado e o torno de arco na frente."""
    m.alto = 1.2
    x0, x1, y0, y1, z0, z1 = -1.78, 0.44, -0.10, 0.86, 0.10, 1.12
    alicerce(m, x0, x1, y0, y1, z0)
    t = casa(m, x0, x1, y0, y1, z0, z1, 'tabua', tom=(1.45, 1.30, 1.12), sul=[(0.30, 0.80, 0.0, 0.90, 'porta-verde'), (1.20, 1.94, 0.34, 0.84, 'vao')])
    for a, b in (((x1, y0), (x1, y1)), ((x0, y1), (x0, y0))): empena(m, a, b, z1, 1.66, 'tabua', tom=t)
    telhado_duas_aguas(m, x0, x1, y0, y1, z1, 1.66, 'palha', beiral=0.13, oitao=0.12, tom=0.78)
    # Alpendre transversal. O triângulo aberto na frente deixa o torno à vista.
    telhado_duas_aguas(m, -0.56, 0.38, -0.72, 0.20, 1.06, 1.51, 'palha',
                       beiral=0.052, oitao=0.085, eixo='y', tom=1.08)
    with m.fase('esqueleto'):
        for x in (-0.54, 0.36):
            m.vara((x, -0.70, 0), (x, -0.70, 1.08), 0.045, lados=4)
            m.vara((x, -0.70, 1.05), (-0.09, -0.70, 1.51), 0.038, lados=4)
        m.vara((-0.60, -0.70, 1.05), (0.42, -0.70, 1.05), 0.04, lados=4)
        if m.nivel < 2:
            m.vara((-0.09, -0.70, 1.06), (-0.09, -0.70, 1.50), 0.034, lados=4)
    faixa_do_bando(m, -1.52, -0.94, y0 - 0.012, 1.00, 1.06)
    with m.fase('objeto'):
        # o feixe: hastes em pe, abertas em leque, na armacao quadrada
        cx, cy = 1.22, 0.22
        for x in (cx - 0.42, cx + 0.42):
            for y in (cy - 0.20, cy + 0.20): m.vara((x, y, 0), (x, y, 0.66), 0.034, lados=lados(m, 5, 4, 3), tom=(1.0,) * 3)
        for y in (cy - 0.20, cy + 0.20): m.vara((cx - 0.48, y, 0.60), (cx + 0.48, y, 0.60), 0.026, lados=lados(m, 4, 3, 3), tom=(1.1,) * 3)
        n = lados(m, 13, 8, 5)
        for i in range(n):
            u = -1 + 2 * i / (n - 1)
            x, y = cx + 0.36 * u, cy + (0.09 if i % 2 else -0.07)
            topo = Vector((cx + 0.66 * u, y + 0.06, 1.98 + 0.88 * math.cos(u * 1.4) + m.acaso(-0.05, 0.05)))
            m.vara((x, y, 0.02), topo, 0.029, lados=lados(m, 4, 3, 3), tom=(1.5, 1.35, 1.1), pontas=False)
            d = (topo - Vector((x, y, 0.02))).normalized()
            if m.nivel < 2: m.vara(topo, topo + d * 0.22, 0.060, 0.002, 'metal', lados=4, tom=(1.35,) * 3)
        # a bancada com o arco em obra
        mesa(m, -0.62, 0.36, -0.62, -0.34, 0.34, 1.25)
        if m.nivel < 2:
            k = lados(m, 8, 4, 2)
            p = [Vector((-0.46 + 0.66 * i / k, -0.50 + 0.11 * math.sin(math.pi * i / k), 0.37)) for i in range(k + 1)]
            for a, b in zip(p, p[1:]): m.vara(a, b, 0.018, lados=4, tom=(1.45, 1.2, 0.95), pontas=False)
            corda(m, p[0], p[-1], 0.006, '#efe3c4')
            m.torno((-0.14, -0.86, 0), [(0.17, 0), (0.10, 0.04), (0, 0.07)], 'liso', lados=7, tom=liso('#d9b27a'))
        if m.nivel == 0:
            for i in range(4): m.vara((0.05 + 0.07 * i, y0 - 0.05, 0.98), (0.05 + 0.07 * i, y0 - 0.05, 0.60), 0.013, lados=4, tom=(1.3,) * 3); m.caixa(0.05 + 0.07 * i - 0.05, 0.05 + 0.07 * i + 0.012, y0 - 0.06, y0 - 0.045, 0.86, 0.98, 'metal', tom=(1.1,) * 3)
    bandeira(m, x0 - 0.06, y1 + 0.04, 0.0, 2.3)
    andaime(m, x0, x1, y0, y1, 1.2)
    entulho(m, -1.7, 0.4, -0.1, 0.8, 11)
    m.ancora('porta', -1.23, -0.14, 0)
    m.ancora('entrada0', -1.80, -0.66, 0)
    for i, x in enumerate((0.72, 1.18, 1.64)): m.ancora(f'saida{i}', x, -0.72, 0)
    m.ancora('trabalho', -0.14, -0.72, 0)


@predio('iron_smithy', 4, 2)
def forja(m):
    """Um forno alto so, de pedra e tijolo, mais alto que a casa: e ele que se ve de longe, com a rampa de carga atras."""
    m.alto = 1.1
    x0, x1, y0, y1, z0, z1 = -1.78, -0.02, -0.08, 0.86, 0.10, 1.04
    alicerce(m, x0, x1, y0, y1, z0)
    t = casa(m, x0, x1, y0, y1, z0, z1, 'pedra_seca', tom=TIJOLO, sul=[(0.26, 0.76, 0.0, 0.86, 'porta-crua'), (1.08, 1.50, 0.38, 0.76, 'janela-crua')])
    for a, b in (((x1, y0), (x1, y1)), ((x0, y1), (x0, y0))): empena(m, a, b, z1, 1.46, 'pedra_seca', tom=t)
    telhado_duas_aguas(m, x0, x1, y0, y1, z1, 1.46, 'telha', beiral=0.12, oitao=0.08, tom=0.80)
    ox, oy = 0.72, 0.18
    with m.fase('acabamento'):
        m.caixa(ox - 0.58, ox + 0.58, oy - 0.50, oy + 0.62, 0, 0.36, 'pedra_seca', chanfro=0.03 if m.nivel == 0 else 0)
        chamine(m, ox, oy + 0.06, 0.36, 1.30, 0.46, tom=(0.98, 0.94, 0.9), boca=False)
        chamine(m, ox, oy + 0.06, 1.38, 2.34, 0.30, tom=TIJOLO)
        if m.nivel == 0:
            for z, r in ((0.80, 0.42), (1.80, 0.27)): m.caixa(ox - r, ox + r, oy + 0.06 - r, oy + 0.06 + r, z, z + 0.05, 'metal', tom=(0.5,) * 3)
        fornalha(m, ox, oy, 0.36, 0.40, 0.32, oy - 0.44)
        m.quadro((ox - 0.20, oy - 0.505, 0.02), (ox + 0.20, oy - 0.505, 0.02), (ox + 0.20, oy - 0.505, 0.28), (ox - 0.20, oy - 0.505, 0.28), 'liso', tom=liso('#1c120c'))
    with m.fase('objeto'):
        fole(m, 1.52, 0.02, 0.42, 0.44)
        monte(m, 1.62, -0.62, 0.22, 0.16, 'pedra', CARVAO, 4)
        bigorna(m, -0.16, -0.62, 0.15)
        if m.nivel < 2: tacho(m, 0.22, -0.52, 0, 0.13, 0.20, '#3f5a60', 'tabua', (0.9,) * 3)
    bandeira(m, x0 - 0.06, y1 + 0.04, 0.0, 2.1)
    faixa_do_bando(m, -1.56, -0.98, y0 - 0.012, 0.96, 1.02)
    fumaca(m, ox, oy + 0.06, 2.46)
    m.ancora('brasa', ox, oy - 0.48, 0.50)
    andaime(m, x0, x1, y0, y1, 1.1)
    entulho(m, -1.7, 1.2, -0.1, 0.8, 12)
    m.ancora('porta', -1.27, -0.12, 0)
    for i, (x, y) in enumerate([(-1.80, -0.52), (-1.80, -0.80)]): m.ancora(f'entrada{i}', x, y, 0)
    m.ancora('saida0', 1.10, -0.76, 0)
    m.ancora('trabalho', 0.30, -0.78, 0)


@predio('weapon_smithy', 4, 2)
def ferraria(m):
    """Duas chamines desiguais furando o telhado escuro, o alpendre aberto da forja e a fila de laminas na vara."""
    m.alto = 1.2
    x0, x1, y0, y1, z0, z1 = -1.56, 1.24, 0.04, 0.88, 0.10, 1.08
    alicerce(m, x0, x1, y0, y1, z0)
    t = casa(m, x0, x1, y0, y1, z0, z1, 'pedra_seca', tom=TIJOLO, sul=[(0.24, 0.72, 0.0, 0.88, 'porta-ocre'), (1.30, 2.40, 0.0, 0.84, 'vao')])
    for a, b in (((x1, y0), (x1, y1)), ((x0, y1), (x0, y0))): empena(m, a, b, z1, 1.52, 'pedra_seca', tom=t)
    telhado_duas_aguas(m, x0, x1, y0, y1, z1, 1.52, 'telha', beiral=0.12, oitao=0.08, tom=0.78)
    with m.fase('acabamento'):
        chamine(m, 0.06, 0.62, 1.20, 2.36, 0.20, tom=TIJOLO)
        chamine(m, 0.66, 0.62, 1.20, 1.92, 0.23, tom=tuple(k * 0.88 for k in TIJOLO))
        fornalha(m, 0.30, 0.3, 0.20, 0.44, 0.30, y0 + 0.02)
    with m.fase('objeto'):
        bigorna(m, -0.30, -0.52, 0.2)
        # a vara das laminas
        for x in (0.62, 1.70): m.vara((x, -0.40, 0), (x, -0.40, 0.80), 0.030, lados=lados(m, 5, 4, 3), tom=(1.05,) * 3)
        m.vara((0.54, -0.40, 0.76), (1.78, -0.40, 0.76), 0.022, lados=lados(m, 4, 3, 3), tom=(1.1,) * 3)
        n = lados(m, 7, 5, 3)
        for i in range(n): lamina(m, 0.74 + 0.84 * i / (n - 1), -0.42, 0.64, m.acaso(0.34, 0.48), 0.0, 0.034 * (7 / n) ** 0.6)
        if m.nivel < 2:
            tacho(m, 0.18, -0.42, 0, 0.14, 0.22, '#3f5a60', 'tabua', (0.9,) * 3)
            # o rebolo de amolar
            with m.em(Matrix.Translation((1.54, 0.42, 0.34)) @ Matrix.Rotation(math.pi / 2, 4, 'X')): m.torno((0, 0, -0.04), [(0.0, 0.0), (0.20, 0.0), (0.20, 0.08), (0.0, 0.08)], 'pedra', lados=lados(m, 12, 7, 5), tom=(1.2,) * 3)
            for s in (-1, 1): m.caixa(1.30, 1.78, 0.42 + s * 0.08 - 0.02, 0.42 + s * 0.08 + 0.02, 0.28, 0.34, 'tabua'); m.vara((1.34, 0.42 + s * 0.08, 0), (1.34, 0.42 + s * 0.08, 0.30), 0.02, lados=4); m.vara((1.74, 0.42 + s * 0.08, 0), (1.74, 0.42 + s * 0.08, 0.30), 0.02, lados=4)
    bandeira(m, x0 - 0.10, y1 + 0.04, 0.0, 2.15)
    faixa_do_bando(m, -1.36, -0.80, y0 - 0.012, 1.00, 1.06)
    fumaca(m, 0.06, 0.62, 2.48)
    m.ancora('brasa', 0.30, 0.0, 0.34)
    andaime(m, x0, x1, y0, y1, 1.2)
    entulho(m, -1.5, 1.2, 0.0, 0.8, 12)
    m.ancora('porta', -1.08, 0.0, 0)
    for i, (x, y) in enumerate([(-1.76, -0.46), (-1.76, -0.78)]): m.ancora(f'entrada{i}', x, y, 0)
    for i, x in enumerate((0.60, 1.10, 1.60)): m.ancora(f'saida{i}', x, -0.76, 0)
    m.ancora('trabalho', -0.02, -0.62, 0)


@predio('armor_smithy', 4, 3)
def casa_do_ferro(m):
    """Cobertura em dois degraus com o exaustor largo de tabua na cumeeira; na frente, os peitos de ferro nas estacas."""
    m.alto = 1.4
    x0, x1, y0, y1, z0 = -1.76, 1.76, 0.0, 1.28, 0.12
    alicerce(m, x0, x1, y0, y1, z0)
    xm = 0.36
    # a parte alta, a leste, e a baixa, a oeste
    casa(m, x0, xm, y0, y1, z0, 1.02, 'pedra_seca', tom=TIJOLO, sul=[(0.34, 0.84, 0.0, 0.86, 'porta-crua'), (1.24, 1.68, 0.36, 0.76, 'janela-crua')])
    casa(m, xm, x1, y0, y1, z0, 1.42, 'pedra_seca', tom=tuple(k * 1.05 for k in TIJOLO), sul=[(0.22, 1.18, 0.0, 0.96, 'vao')])
    empena(m, (x0, y1), (x0, y0), 1.02, 1.46, 'pedra_seca', tom=TIJOLO)
    for a, b in (((x1, y0), (x1, y1)), ((xm, y1), (xm, y0))): empena(m, a, b, 1.42, 1.92, 'pedra_seca', tom=TIJOLO)
    telhado_duas_aguas(m, x0, xm - 0.02, y0, y1, 1.02, 1.46, 'telha', beiral=0.13, oitao=0.04, tom=1.12)
    telhado_duas_aguas(m, xm, x1, y0, y1, 1.42, 1.92, 'telha', beiral=0.13, oitao=0.06, tom=1.12)
    # o exaustor: caixa ripada com chapeu
    ex, ey = (xm + x1) / 2, (y0 + y1) / 2
    with m.fase('acabamento'):
        m.caixa(ex - 0.42, ex + 0.42, ey - 0.20, ey + 0.20, 1.78, 2.14, 'tabua', tom=(0.75,) * 3)
        for i in range(lados(m, 3, 1, 0)): m.caixa(ex - 0.44, ex + 0.44, ey - 0.225, ey - 0.20, 1.84 + 0.11 * i, 1.89 + 0.11 * i, 'tabua', tom=(1.25,) * 3, eixo_u=(0, 0, 1))
        a, b, c, d = (ex - 0.56, ey - 0.34, 2.12), (ex + 0.56, ey - 0.34, 2.12), (ex + 0.56, ey + 0.34, 2.12), (ex - 0.56, ey + 0.34, 2.12)
        e, f = (ex - 0.52, ey, 2.36), (ex + 0.52, ey, 2.36)
        for q in ([a, b, f, e], [c, d, e, f], [b, c, f], [d, a, e]): m.face(q, 'metal', tom=(0.72, 0.66, 0.62))
        fornalha(m, ex - 0.10, 0.4, 0.22, 0.46, 0.34, y0 + 0.03)
    with m.fase('objeto'):
        # peitos de ferro nas estacas
        for x in ((0.62, 1.12, 1.62) if m.nivel < 2 else (0.72, 1.48)):
            m.vara((x, -0.62, 0), (x, -0.62, 0.40), 0.028, lados=lados(m, 5, 4, 3), tom=(1.05,) * 3)
            couraca(m, x, -0.62, 0.26)
        bigorna(m, -0.18, -0.52, -0.15)
        if m.nivel < 2:
            tacho(m, 0.22, -0.36, 0, 0.13, 0.20, '#3f5a60', 'tabua', (0.9,) * 3)
            monte(m, -1.58, -0.42, 0.18, 0.13, 'pedra', CARVAO, 3)
    bandeira(m, x0 - 0.08, y1 + 0.02, 0.0, 2.2)
    faixa_do_bando(m, -1.46, -0.88, y0 - 0.012, 0.94, 1.0)
    fumaca(m, ex, ey, 2.40)
    m.ancora('brasa', ex - 0.10, -0.02, 0.38)
    andaime(m, x0, x1, y0, y1, 1.3)
    entulho(m, -1.7, 1.7, 0.0, 1.2)
    m.ancora('porta', -1.17, -0.04, 0)
    for i, (x, y) in enumerate([(-1.70, -0.86), (-1.70, -1.20)]): m.ancora(f'entrada{i}', x, y, 0)
    for i, x in enumerate((0.70, 1.26)): m.ancora(f'saida{i}', x, -1.16, 0)
    m.ancora('trabalho', 0.10, -0.70, 0)
