"""O cenario das fases: o muro e o casario da capital, o portao, o trapiche, a barcaca e a feira de chao.

So tela. Peca alta fica em celula que nao se pisa; a rasteira, onde se anda. O pe das casas e dos muros desce abaixo do chao,
porque o relevo por baixo nao e aplainado. Onde o tecido recebe a cor do bando (`m.bando`), quem monta a paisagem manda a tinta
da parede. A camera nao gira: a face que olha para leste ou oeste nao se ve, e casa nao a leva.
"""
import math

from mathutils import Matrix, Vector

from casa import ESCURO, barril, caixote, liso, parede, pote, saco, telhado_duas_aguas, telhado_quatro_aguas, telhado_uma_agua
from malha import linear
from oficio import chamine, corda, degraus, lados
from plantas import copa, galho, movel, palma
from predios_da_vila import bicho, cruz

CENARIO = {}
FUNDO = -0.35
FUNDO_DO_MURO = -1.1


def peca(ident, teto):
    def guardar(f):
        CENARIO[ident] = (f, teto)
        return f
    return guardar


# ---- o muro da cidade e do forte
def pano_de_muro(m, x0, x1, y0, y1, alto, gasto=False):
    """Alvenaria caiada com o pe de pedra; no alto, o passeio de laje entre dois parapeitos, que e o que se ve de cima:
    pedra cinza, porque em tijoleira a faixa parecia uma estrada de terra.  O pe
    desce fundo: as pecas de um mesmo pano ficam na altura do ponto mais alto do chao dele."""
    grosso = min(0.20, (y1 - y0) * 0.24)
    passeio, beira = alto - 0.16, alto + 0.08
    with m.fase('objeto'):
        m.caixa(x0, x1, y0, y1, FUNDO_DO_MURO, 0.26, 'pedra_seca', tom=m.tom(0.95, 0.05), sem=('x-', 'x+', 'z-', 'z+') if m.nivel == 2 else ('z-', 'z+'))
        m.caixa(x0, x1, y0 + 0.05, y1 - 0.05, 0.26, passeio, 'cal', tom=(0.96, 0.93, 0.86), sem=('z-', 'z+'))
        m.face([(x0, y0 + grosso, passeio), (x1, y0 + grosso, passeio), (x1, y1 - grosso, passeio), (x0, y1 - grosso, passeio)], 'pedra', tom=(0.66, 0.63, 0.57))
        for a, b in ((y0 - 0.02, y0 + grosso), (y1 - grosso, y1 + 0.02)):
            m.caixa(x0, x1, a, b, passeio - 0.02, beira, 'cal', tom=(1.14, 1.10, 1.02), sem=('z-',) if m.nivel < 2 else ('z-', 'x-', 'x+'))
        if m.nivel == 0:
            m.caixa(x0, x1, y0 + 0.01, y0 + 0.05, passeio - 0.12, passeio - 0.07, 'cal', tom=(0.84, 0.78, 0.68), sem=('x-', 'x+', 'y+'))
            m.caixa(x0, x1, y0 + 0.02, y0 + 0.05, 0.30, 0.36, 'cal', tom=(0.86, 0.80, 0.70), sem=('x-', 'x+', 'y+'))
        if gasto and m.nivel < 2:
            for u, v, w, h in ((0.30, 0.42, 0.34, 0.30), (0.62, 0.70, 0.24, 0.14))[:2 if m.nivel == 0 else 1]:
                x = x0 + (x1 - x0) * u
                m.face([(x, y0 + 0.04, v), (x + w, y0 + 0.04, v - 0.05), (x + w * 0.9, y0 + 0.04, v + h), (x + w * 0.2, y0 + 0.04, v + h * 0.8)], 'pedra_seca', tom=(0.92,) * 3)
            # a cal que caiu do parapeito
            m.caixa(x0 + 0.12, x0 + 0.44, y0 - 0.03, y0 + grosso * 0.7, beira - 0.05, beira + 0.02, 'pedra_seca', tom=(0.86,) * 3)


@peca('muro', (240, 80, 40))
def muro(m): pano_de_muro(m, -0.5, 0.5, -0.86, 0.86, 1.06)


@peca('muro-gasto', (240, 90, 40))
def muro_gasto(m): pano_de_muro(m, -0.5, 0.5, -0.86, 0.86, 1.06, True)


@peca('muro-gigante', (320, 130, 60))
def muro_gigante(m):
    """O pano com o gigante: o contraforte dos dois lados e o pilarete que atravessa o parapeito. Marca o compasso do muro, e
    esconde a emenda onde o alto muda de linha."""
    pano_de_muro(m, -0.5, 0.5, -0.86, 0.86, 1.06)
    with m.fase('objeto'):
        for s in (-1, 1):
            a, b = sorted((s * 0.66, s * 0.98))
            m.caixa(-0.17, 0.17, a, b, FUNDO_DO_MURO, 0.62, 'cal', tom=(1.02, 0.98, 0.90), sem=('z-', 'z+', 'y-' if s > 0 else 'y+'))
            # a agua do contraforte, que encosta no muro
            fora, dentro = s * 0.98, s * 0.80
            q = [(-0.17, fora, 0.62), (0.17, fora, 0.62), (0.17, dentro, 0.92), (-0.17, dentro, 0.92)]
            m.face(q if s < 0 else q[::-1], 'pedra', tom=(1.08, 1.04, 0.96))
            if m.nivel < 2:
                for x in (-0.17, 0.17):
                    t = [(x, fora, 0.62), (x, dentro, 0.62), (x, dentro, 0.92)]
                    m.face(t if (x < 0) == (s > 0) else t[::-1], 'cal', tom=(1.02, 0.98, 0.90))
            a, b = sorted((s * 0.60, s * 0.92))
            m.caixa(-0.17, 0.17, a, b, 0.90, 1.30, 'cal', tom=(1.10, 1.06, 0.98), sem=('z-', 'z+') if m.nivel < 2 else ('z-', 'z+', 'y+'))
            c = Vector((0, s * 0.76, 1.42))
            cantos = [(-0.20, a - 0.03, 1.30), (0.20, a - 0.03, 1.30), (0.20, b + 0.03, 1.30), (-0.20, b + 0.03, 1.30)]
            if m.nivel == 2: m.face(cantos, 'pedra', tom=(1.16, 1.12, 1.04)); continue
            for i in range(4): m.face([cantos[i], cantos[(i + 1) % 4], c], 'pedra', tom=(1.16, 1.12, 1.04))


@peca('muro-fino', (240, 80, 40))
def muro_fino(m): pano_de_muro(m, -0.5, 0.5, -0.42, 0.42, 1.06)


def alicerce_do_muro(m, fiada, miolo):
    """O pe do muro que caiu: as duas fiadas de fora, com falha, e o entulho assentado no meio. Rente, para se ler como chao."""
    with m.fase('objeto'):
        if m.nivel == 2:
            for s in (-1, 1): m.caixa(-0.5, 0.5, min(s * 0.52, s * 0.84), max(s * 0.52, s * 0.84), -0.2, 0.08, 'pedra_seca', tom=(0.92,) * 3, sem=('x-', 'x+', 'z-'))
            return
        for x0, x1, s, alto, tom in fiada:
            fora, dentro = s * (0.84 + m.acaso(-0.03, 0.03)), s * (0.50 + m.acaso(-0.04, 0.04))
            m.caixa(x0, x1, min(fora, dentro), max(fora, dentro), -0.2, alto, 'pedra_seca', tom=(tom, tom * 0.97, tom * 0.90), chanfro=0.0, sem=('z-',))
        for x, y, r, alto, tom in miolo[:None if m.nivel == 0 else 3]:
            m.caixa(x - r, x + r, y - r * 0.8, y + r * 0.8, -0.2, alto, 'pedra_seca' if tom < 1.05 else 'cal', tom=(tom, tom * 0.97, tom * 0.90), sem=('z-',))


@peca('alicerce', (240, 130, 24))
def alicerce(m):
    alicerce_do_muro(m, [(-0.50, -0.14, -1, 0.15, 1.00), (-0.10, 0.22, -1, 0.10, 0.88), (0.26, 0.50, -1, 0.16, 1.06), (-0.50, -0.24, 1, 0.09, 0.90), (-0.20, 0.14, 1, 0.14, 1.04), (0.18, 0.50, 1, 0.07, 0.84)],
                     [(-0.30, -0.22, 0.13, 0.07, 0.86), (0.08, 0.10, 0.15, 0.09, 0.98), (0.34, -0.12, 0.11, 0.06, 1.10), (-0.12, 0.30, 0.09, 0.05, 0.80), (0.38, 0.28, 0.08, 0.05, 1.12)])


@peca('alicerce-gasto', (180, 110, 24))
def alicerce_gasto(m):
    """Onde o caminho passa por cima: a fiada afundou, e sobra pedra solta."""
    alicerce_do_muro(m, [(-0.50, -0.26, -1, 0.05, 0.92), (0.10, 0.46, -1, 0.07, 1.00), (-0.44, -0.08, 1, 0.06, 0.98), (0.30, 0.50, 1, 0.04, 0.86)],
                     [(-0.02, -0.30, 0.09, 0.03, 0.90), (0.24, 0.16, 0.08, 0.03, 1.10), (-0.28, 0.14, 0.07, 0.03, 0.84)])


@peca('quina', (900, 300, 90))
def quina(m):
    """A quina do muro com a guarita redonda de forte, coberta de cal, e a seteira olhando para fora."""
    pano_de_muro(m, -1.0, 1.0, -0.96, 0.96, 1.14)
    with m.fase('objeto'):
        n = lados(m, 12, 8, 5)
        m.torno((0, -0.22, 1.10), [(0.62, 0.0), (0.66, 0.10), (0.46, 0.12), (0.46, 0.66), (0.56, 0.70), (0.52, 0.76), (0.40, 0.92), (0.20, 1.02), (0.0, 1.06)], 'cal', lados=n, tom=(1.08, 1.04, 0.96))
        if m.nivel < 2:
            for a in (-0.9, 0.0, 0.9):
                d = Vector((math.sin(a), -math.cos(a), 0)); l = Vector((math.cos(a), math.sin(a), 0))
                c = Vector((0, -0.22, 1.50)) + d * 0.468
                m.face([c - l * 0.05 - Vector((0, 0, 0.14)), c + l * 0.05 - Vector((0, 0, 0.14)), c + l * 0.05 + Vector((0, 0, 0.14)), c - l * 0.05 + Vector((0, 0, 0.14))], 'liso', tom=ESCURO)
            m.torno((0, -0.22, 2.14), [(0.05, 0.0), (0.075, 0.06), (0.0, 0.14)], 'cal', lados=6, tom=(1.15, 1.1, 1.0))


@peca('umbral', (320, 110, 40))
def umbral(m):
    """O pilar do portao, mais alto que o muro. Deitado no sentido do muro do oeste: duas celulas de fundo, uma de lado."""
    with m.fase('objeto'):
        c = 0.03 if m.nivel == 0 else 0
        m.caixa(-1.0, 1.0, -0.5, 0.5, FUNDO, 0.30, 'pedra', tom=(1.0,) * 3)
        m.caixa(-0.92, 0.92, -0.46, 0.46, 0.30, 1.50, 'cal', tom=(1.06, 1.02, 0.94), sem=('z-', 'z+'))
        m.caixa(-1.0, 1.0, -0.5, 0.5, 1.50, 1.62, 'pedra', tom=(1.12, 1.08, 1.0), chanfro=c)
        if m.nivel < 2:
            m.torno((0, 0, 1.62), [(0.20, 0.0), (0.12, 0.06), (0.20, 0.18), (0.14, 0.32), (0.0, 0.38)], 'cal', lados=lados(m, 10, 6, 4), tom=(1.1, 1.06, 0.98))


@peca('folha-do-portao', (300, 90, 24))
def folha(m):
    """Uma folha do portao: dobradica na origem, tabuado para +x, com travessas, cravos e o ferrolho."""
    with m.fase('objeto'):
        if m.nivel == 2:
            m.caixa(0, 1.94, -0.06, 0.06, 0.02, 1.16, 'tabua', tom=(0.72,) * 3)
            return
        n = 7 if m.nivel == 0 else 1
        for i in range(n):
            m.caixa(1.94 * i / n + 0.006, 1.94 * (i + 1) / n - 0.006, -0.04, 0.04, 0.03, 1.14 + (0.03 if i % 2 else 0.0), 'tabua', tom=m.tom(0.78, 0.10))
        for z in (0.24, 0.86):
            for lado in (-1, 1): m.caixa(0.02, 1.90, min(0.04 * lado, 0.075 * lado), max(0.04 * lado, 0.075 * lado), z, z + 0.10, 'tabua', tom=(0.58,) * 3)
        if m.nivel == 0:
            m.caixa(1.50, 1.96, -0.10, -0.075, 0.54, 0.60, 'metal', tom=(0.55,) * 3)


# ---- o casario
def fachada(m, x0, x1, y, alto, furos, cunhal=True):
    """A parede do sul, na cor da casa, com barra escura no pe, cunhais e cimalha de cal."""
    with m.bando(1.0):
        parede(m, (x0, y), (x1, y), 0.10, alto, 'cal', furos, tom=(1.0,) * 3, passo_z=0.7)
    with m.fase('objeto'):
        m.caixa(x0 - 0.01, x1 + 0.01, y - 0.03, y + 0.2, FUNDO, 0.12, 'pedra', tom=(0.92,) * 3, sem=('x-', 'x+', 'y+', 'z-'))
        m.caixa(x0, x1, y - 0.06, y, alto - 0.08, alto + 0.01, 'cal', tom=(1.15, 1.12, 1.05), sem=('x-', 'x+', 'y+'))
        if cunhal and m.nivel < 2:
            for x in (x0, x1 - 0.09): m.caixa(x, x + 0.09, y - 0.025, y, 0.12, alto - 0.08, 'cal', tom=(1.12, 1.09, 1.02), sem=('z-', 'z+', 'y+'))


def telha_da_casa(m):
    """O telhado puxa um pouco para a cor da casa: sem isso, cem telhados do mesmo barro viram um carimbo."""
    return m.bando(0.09)


def costas(m, x0, x1, y, alto):
    with m.fase('objeto'), m.bando(0.85): m.face([(x1, y, FUNDO), (x0, y, FUNDO), (x0, y, alto), (x1, y, alto)], 'cal', tom=(0.92,) * 3)


@peca('sobrado', (1500, 420, 90))
def sobrado(m):
    """Dois pavimentos: tres portas embaixo, tres janelas de pulpito em cima com sacada corrida de ferro."""
    x0, x1, y0, y1 = -1.42, 1.42, -1.32, 1.06
    m.coluna, m.lance, m.de_cenario = 0.30, 0.8, True
    portas = [(0.30 + 0.88 * i, 0.68 + 0.88 * i, 0.0, 0.74, 'porta-verde' if i != 1 else 'porta-azul') for i in range(3)]
    janelas = [(0.30 + 0.88 * i, 0.68 + 0.88 * i, 0.98, 1.56, 'janela-verde') for i in range(3)]
    fachada(m, x0, x1, y0, 1.86, portas + janelas)
    costas(m, x0, x1, y1, 1.70)
    with m.fase('objeto'):
        m.caixa(x0 + 0.12, x1 - 0.12, y0 - 0.24, y0, 0.98, 1.05, 'pedra', tom=(1.05,) * 3, sem=('y+', 'z-'))
        if m.nivel < 2:
            m.caixa(x0 + 0.12, x1 - 0.12, y0 - 0.235, y0 - 0.215, 1.32, 1.35, 'metal', tom=(0.4,) * 3, sem=() if m.nivel == 0 else ('y+', 'z-', 'z+', 'x-', 'x+'))
        if m.nivel == 0:
            for i in range(14):
                x = x0 + 0.14 + (x1 - x0 - 0.28) * i / 13
                m.vara((x, y0 - 0.225, 1.05), (x, y0 - 0.225, 1.33), 0.008, mat='metal', lados=3, tom=(0.4,) * 3, pontas=False)
    with telha_da_casa(m): telhado_duas_aguas(m, x0, x1, y0, y1, 1.84, 2.32, 'telha', beiral=0.16, oitao=0.05, meio=0.55, tom=0.90, forro=False)


@peca('porta-e-janela', (1500, 420, 90))
def porta_e_janela(m):
    """Duas casas geminadas de porta e janela, baixas, debaixo do mesmo telhado, com o quintal nas costas."""
    x0, x1, y0, y1 = -1.49, 1.49, -1.30, 0.86
    m.coluna, m.lance, m.de_cenario = 0.30, 0.8, True
    furos = [(0.22, 0.58, 0.0, 0.78, 'porta-crua'), (0.86, 1.22, 0.30, 0.76, 'janela-azul'), (1.74, 2.10, 0.0, 0.78, 'porta-azul'), (2.38, 2.74, 0.30, 0.76, 'janela-crua')]
    fachada(m, x0, x1, y0, 1.08, furos)
    if m.nivel < 2:
        with m.fase('objeto'): m.caixa(-0.05, 0.05, y0 - 0.03, y0, 0.12, 1.0, 'cal', tom=(1.12, 1.09, 1.02), sem=('z-', 'z+', 'y+'))
    costas(m, x0, x1, y1, 0.98)
    with telha_da_casa(m): telhado_duas_aguas(m, x0, x1, y0, y1, 1.10, 1.58, 'telha', beiral=0.18, oitao=0.0, meio=0.52, tom=1.08, forro=False)
    with m.fase('objeto'):
        # o quintal: muro baixo de tijolo cru e a bacia de lavar
        m.caixa(x0, x1, 1.34, 1.44, FUNDO, 0.34, 'taipa', tom=(0.95,) * 3, sem=('x-', 'x+'))
        if m.nivel == 0: pote(m, 0.7, 1.12, 0.0, 0.09, 0.2)
        chamine(m, -0.95, 0.42, 1.10, 1.62, a=0.11, mat='cal', tom=(0.74, 0.60, 0.46), boca=m.nivel < 2)
    m.ancora('fumaca', -0.95, 0.42, 1.74)


@peca('platibanda', (1300, 380, 90))
def platibanda(m):
    """Casa de platibanda: a fachada passa do telhado em degraus, com friso de cal, e a agua cai para tras."""
    x0, x1, y0, y1 = -1.44, 1.44, -1.32, 0.92
    m.coluna, m.lance, m.de_cenario = 0.30, 0.8, True
    furos = [(0.26, 0.62, 0.22, 0.80, 'janela-crua'), (1.18, 1.70, 0.0, 0.86, 'porta-verde'), (2.24, 2.60, 0.22, 0.80, 'janela-crua')]
    fachada(m, x0, x1, y0, 1.12, furos)
    perfil = [(x0, 0.0), (x1, 0.0), (x1, 0.24), (0.86, 0.24), (0.70, 0.40), (0.30, 0.40), (0.0, 0.54), (-0.30, 0.40), (-0.70, 0.40), (-0.86, 0.24), (x0, 0.24)]
    if m.nivel == 2: perfil = [(x0, 0.0), (x1, 0.0), (x1, 0.24), (0.0, 0.50), (x0, 0.24)]
    with m.fase('objeto'):
        # o contorno nao e convexo: cada degrau vira um pano
        pano = perfil[2:]
        for (xa, za), (xb, zb) in zip(pano, pano[1:]):
            if xa - xb < 0.01: continue
            with m.bando(1.0): m.face([(xb, y0, 1.12), (xa, y0, 1.12), (xa, y0, 1.12 + za), (xb, y0, 1.12 + zb)], 'cal', tom=(1.0,) * 3)
            m.face([(xb, y0 + 0.10, 1.12), (xb, y0 + 0.10, 1.12 + zb), (xa, y0 + 0.10, 1.12 + za), (xa, y0 + 0.10, 1.12)], 'cal', tom=(0.7,) * 3)
            m.face([(xb, y0 - 0.02, 1.12 + zb), (xa, y0 - 0.02, 1.12 + za), (xa, y0 + 0.12, 1.12 + za), (xb, y0 + 0.12, 1.12 + zb)], 'cal', tom=(1.16, 1.12, 1.05))
            if m.nivel < 2: m.face([(xb, y0 - 0.02, 1.07 + zb), (xa, y0 - 0.02, 1.07 + za), (xa, y0 - 0.02, 1.12 + za), (xb, y0 - 0.02, 1.12 + zb)], 'cal', tom=(1.12, 1.09, 1.02))
    costas(m, x0, x1, y1, 0.94)
    # a agua cai para o norte: vira o telhado de uma agua so
    with m.em(Matrix.Rotation(math.pi, 4, 'Z')), telha_da_casa(m):
        telhado_uma_agua(m, x0, x1, -y1, -(y0 + 0.10), 0.96, 1.34, 'telha', beiral=0.12, oitao=0.02, tom=1.0)
    with m.fase('objeto'):
        m.caixa(x0, x1, 1.34, 1.44, FUNDO, 0.34, 'taipa', tom=(0.95,) * 3, sem=('x-', 'x+'))
        chamine(m, 1.02, 0.55, 0.98, 1.60, a=0.11, mat='cal', tom=(0.74, 0.60, 0.46), boca=m.nivel < 2)
    m.ancora('fumaca', 1.02, 0.55, 1.72)


@peca('sobrado-de-mirante', (2200, 680, 110))
def sobrado_de_mirante(m):
    """O sobrado do comerciante: quatro aguas e, no alto, a camarinha de onde se ve o rio. E o telhado mais alto da rua."""
    x0, x1, y0, y1 = -1.36, 1.36, -1.30, 1.00
    m.coluna, m.lance, m.de_cenario = 0.44, 1.5, True
    portas = [(0.24, 0.60, 0.0, 0.72, 'porta-crua'), (1.12, 1.60, 0.0, 0.80, 'porta-verde'), (2.12, 2.48, 0.0, 0.72, 'porta-crua')]
    janelas = [(0.26 + 0.92 * i, 0.62 + 0.92 * i, 1.00, 1.50, 'janela-azul') for i in range(3)]
    fachada(m, x0, x1, y0, 1.76, portas + janelas)
    costas(m, x0, x1, y1, 1.70)
    with telha_da_casa(m): telhado_quatro_aguas(m, x0, x1, y0, y1, 1.76, 2.18, beiral=0.13, tom=0.82)
    # a camarinha sai da cumeeira
    a0, a1, b0, b1 = -0.52, 0.52, -0.52, 0.22
    with m.bando(1.0): parede(m, (a0, b0), (a1, b0), 1.90, 2.52, 'cal', [(0.30, 0.74, 0.24, 0.54, 'janela-azul')], tom=(1.0,) * 3, passo_z=0.9)
    with m.fase('objeto'): m.caixa(a0 - 0.02, a1 + 0.02, b0 - 0.04, b0, 2.46, 2.53, 'cal', tom=(1.15, 1.12, 1.05), sem=('x-', 'x+', 'y+'))
    with telha_da_casa(m): telhado_duas_aguas(m, a0, a1, b0, b1, 2.52, 2.72, 'telha', beiral=0.10, oitao=0.08, tom=0.86, forro=False)


@peca('meia-morada', (1700, 480, 110))
def meia_morada(m):
    """Casa terrea de porao alto, de um lado so do lote; do outro, o quintal murado com a mangueira e a roupa no varal."""
    x0, x1, y0, y1 = -1.44, 0.42, -1.28, 0.90
    m.coluna, m.lance, m.de_cenario = 0.30, 0.8, True
    furos = [(0.18, 0.50, 0.44, 0.98, 'janela-verde'), (0.76, 1.14, 0.22, 1.02, 'porta-azul'), (1.38, 1.70, 0.44, 0.98, 'janela-verde')]
    fachada(m, x0, x1, y0, 1.30, furos)
    costas(m, x0, x1, y1, 1.20)
    with m.fase('objeto'):
        degraus(m, x0 + 0.95, y0, 0.46, 0.22, 2, 0.10)
        # o oitao que da para o quintal olha para leste, e so o muro aparece
        m.caixa(x1, 1.46, y0 + 0.02, y0 + 0.12, FUNDO, 0.50, 'cal', tom=(1.02, 0.97, 0.88), sem=('x-', 'x+'))
        m.caixa(x1, 1.48, y0, y0 + 0.14, 0.50, 0.56, 'telha', tom=(0.9,) * 3, sem=('x-', 'x+'))
        m.caixa(x0, 1.46, 1.34, 1.44, FUNDO, 0.34, 'taipa', tom=(0.95,) * 3, sem=('x-', 'x+'))
        m.face([(x1, y0 + 0.12, 0.015), (1.46, y0 + 0.12, 0.015), (1.46, 1.34, 0.015), (x1, 1.34, 0.015)], 'terra', tom=(1.0, 0.96, 0.9))
        # a roupa no varal, atravessada no quintal: o lencol aparece mesmo de longe
        if m.nivel < 2:
            corda(m, (0.46, -0.52, 0.80), (1.42, -0.52, 0.80))
            for x in (0.46, 1.42)[:2 if m.nivel == 0 else 0]: m.vara((x, -0.52, 0.0), (x, -0.52, 0.84), 0.016, 0.012, 'tronco', lados=3, tom=(1.2,) * 3, pontas=False)
        with m.parte(1, (0.94, -0.52, 0.80), (0, 0, 1), 'pendura'):
            for x, w, h, cor in ((0.50, 0.36, 0.42, '#efe4c8'), (0.89, 0.20, 0.30, '#8b7c66'), (1.12, 0.27, 0.38, '#e6dcc6')):
                k = lados(m, 3, 1, 1)
                for i in range(k):
                    a, b = x + w * i / k, x + w * (i + 1) / k
                    m.face([(a, -0.52, 0.80), (a, -0.52, 0.80 - h), (b, -0.52, 0.80 - h), (b, -0.52, 0.80)], 'pano', tom=tuple(1.4 * q for q in linear(cor)))
        if m.nivel == 0: pote(m, 0.62, 1.08, 0.015, 0.09, 0.2)
    with telha_da_casa(m): telhado_duas_aguas(m, x0, x1, y0, y1, 1.32, 1.84, 'telha', beiral=0.16, oitao=0.03, meio=0.5, tom=1.18, forro=False)
    with m.fase('objeto'), movel(m):
        galho(m, (0.98, 0.48, 0), (1.0, 0.46, 0.80), 0.06, 0.045)
        copa(m, [(0.98, 0.46, 1.16, 0.40), (0.76, 0.62, 1.02, 0.26), (1.18, 0.30, 1.02, 0.26)][:3 if m.nivel < 2 else 1], (70, 21, 7)[m.nivel], (0.27, 0.40, 0.62)[m.nivel], 0, 0.95)


@peca('platibanda-reta', (1500, 420, 100))
def platibanda_reta(m):
    """Loja de esquina: platibanda reta com balaustres e jarras, tres portas largas e o toldo de pano na calcada."""
    x0, x1, y0, y1 = -1.45, 1.45, -1.32, 0.94
    m.coluna, m.lance, m.de_cenario = 0.30, 0.8, True
    furos = [(0.24 + 0.88 * i, 0.72 + 0.88 * i, 0.0, 0.84, 'porta-azul' if i == 1 else 'porta-verde') for i in range(3)]
    fachada(m, x0, x1, y0, 1.26, furos)
    with m.fase('objeto'):
        m.caixa(x0, x1, y0 - 0.02, y0 + 0.09, 1.27, 1.33, 'cal', tom=(1.08, 1.05, 0.98), sem=('x-', 'x+', 'z-'))
        k = (12, 5, 0)[m.nivel]
        for i in range(k):
            x = x0 + 0.08 + (x1 - x0 - 0.16) * (i + 0.5) / k
            m.caixa(x - 0.035, x + 0.035, y0 + 0.01, y0 + 0.07, 1.33, 1.50, 'cal', tom=(1.10, 1.07, 1.0), sem=('z-', 'z+', 'y+'))
        if m.nivel == 2: m.face([(x0, y0 + 0.05, 1.33), (x1, y0 + 0.05, 1.33), (x1, y0 + 0.05, 1.50), (x0, y0 + 0.05, 1.50)], 'cal', tom=(0.92, 0.89, 0.82))
        m.caixa(x0, x1, y0 - 0.02, y0 + 0.10, 1.50, 1.57, 'cal', tom=(1.16, 1.12, 1.05), sem=('x-', 'x+'))
        if m.nivel < 2:
            for x in (x0 + 0.10, 0.0, x1 - 0.10): m.torno((x, y0 + 0.04, 1.57), [(0.05, 0.0), (0.03, 0.04), (0.085, 0.12), (0.06, 0.20), (0.0, 0.22)], 'cal', lados=7, tom=(1.12, 1.08, 1.0))
    costas(m, x0, x1, y1, 1.0)
    # o toldo listrado de uma das portas
    claro, cor = linear('#e4d3ab'), linear('#6d5a3c')
    with m.fase('objeto'):
        f = (6, 3, 1)[m.nivel]
        for i in range(f):
            a, b = -0.44 + 0.88 * i / f, -0.44 + 0.88 * (i + 1) / f
            q = [(a, y0 - 0.17, 0.80), (b, y0 - 0.17, 0.80), (b, y0 - 0.01, 0.98), (a, y0 - 0.01, 0.98)]
            m.face(q, 'pano', tom=tuple(1.5 * k for k in (claro if i % 2 else cor)))
    with m.em(Matrix.Rotation(math.pi, 4, 'Z')), telha_da_casa(m):
        telhado_uma_agua(m, x0, x1, -y1, -(y0 + 0.10), 1.02, 1.42, 'telha', beiral=0.12, oitao=0.02, tom=0.84)
    with m.fase('objeto'): m.caixa(x0, x1, 1.34, 1.44, FUNDO, 0.34, 'taipa', tom=(0.95,) * 3, sem=('x-', 'x+'))


@peca('capela', (1700, 480, 110))
def capela(m):
    """Capela de bairro: frontao curvo de cal, uma porta alta, a sineira de um lado e o adro de pedra na frente."""
    x0, x1, y0, y1 = -0.80, 0.80, -1.00, 1.30
    m.coluna, m.lance, m.de_cenario = 0.30, 0.8, True
    branco = (1.12, 1.08, 1.0)
    with m.fase('objeto'): m.caixa(-1.44, 1.44, -1.46, 1.44, FUNDO, 0.06, 'pedra', tom=(1.05, 1.0, 0.92), sem=('y+', 'x-', 'x+'))
    parede(m, (x0, y0), (x1, y0), 0.06, 1.46, 'cal', [(0.58, 1.02, 0.0, 0.86, 'porta-azul'), (0.24, 0.44, 0.94, 1.20, 'janela-azul'), (1.16, 1.36, 0.94, 1.20, 'janela-azul')], tom=branco, passo_z=0.7)
    with m.fase('objeto'):
        perfil = [(-0.80, 0.0), (-0.80, 0.08), (-0.56, 0.16), (-0.36, 0.42), (0.0, 0.60), (0.36, 0.42), (0.56, 0.16), (0.80, 0.08), (0.80, 0.0)]
        if m.nivel == 2: perfil = [(-0.80, 0.0), (-0.80, 0.08), (0.0, 0.60), (0.80, 0.08), (0.80, 0.0)]
        for (xa, za), (xb, zb) in zip(perfil, perfil[1:]):
            if xb - xa < 0.01: continue
            m.face([(xa, y0, 1.46), (xb, y0, 1.46), (xb, y0, 1.46 + zb), (xa, y0, 1.46 + za)], 'cal', tom=branco)
            m.face([(xa, y0 - 0.02, 1.46 + za), (xb, y0 - 0.02, 1.46 + zb), (xb, y0 + 0.12, 1.46 + zb), (xa, y0 + 0.12, 1.46 + za)], 'pedra', tom=(1.1, 1.05, 0.96))
        if m.nivel < 2: m.caixa(x0, x1, y0 - 0.05, y0, 1.42, 1.49, 'pedra', tom=(1.1, 1.05, 0.96), sem=('y+',))
        cruz(m, 0.0, y0 + 0.05, 2.06, 0.30)
        # a sineira, encostada no lado do nascente
        m.caixa(0.84, 1.28, y0 + 0.02, y0 + 0.42, FUNDO, 1.70, 'cal', tom=(1.06, 1.02, 0.94), sem=('z-', 'y+'))
        m.face([(0.94, y0 + 0.012, 1.26), (1.18, y0 + 0.012, 1.26), (1.18, y0 + 0.012, 1.58), (0.94, y0 + 0.012, 1.58)], 'liso', tom=ESCURO)
        if m.nivel < 2: m.torno((1.06, y0 + 0.0, 1.32), [(0.07, 0.0), (0.05, 0.08), (0.03, 0.16), (0.0, 0.18)], 'metal', lados=7, tom=(1.1, 0.85, 0.45))
        c = Vector((1.06, y0 + 0.22, 1.98)); q = [(0.80, y0 - 0.02, 1.70), (1.32, y0 - 0.02, 1.70), (1.32, y0 + 0.46, 1.70), (0.80, y0 + 0.46, 1.70)]
        for i in range(4): m.face([q[i], q[(i + 1) % 4], c], 'telha', tom=(0.95,) * 3)
    with m.fase('objeto'): m.face([(x1, y1, FUNDO), (x0, y1, FUNDO), (x0, y1, 1.30), (x1, y1, 1.30)], 'cal', tom=(0.92,) * 3)
    with telha_da_casa(m): telhado_duas_aguas(m, x0, x1, y0 + 0.10, y1, 1.30, 1.92, 'telha', beiral=0.06, oitao=0.10, eixo='y', tom=0.80, forro=False)


# ---- a rua: o que fica na calcada, encostado nas casas
@peca('lampiao', (260, 100, 30))
def lampiao(m):
    """Poste de ferro com o lampiao de querosene."""
    with m.fase('objeto'):
        ferro = (0.42, 0.44, 0.46)
        m.vara((0, 0, 0), (0, 0, 1.06), 0.026 if m.nivel < 2 else 0.036, 0.018 if m.nivel < 2 else 0.036, 'metal', lados=lados(m, 6, 4, 3), tom=ferro, pontas=False)
        if m.nivel < 2: m.torno((0, 0, 0), [(0.07, 0.0), (0.06, 0.08), (0.03, 0.14)], 'metal', lados=6, tom=ferro)
        m.torno((0, 0, 1.06), [(0.04, 0.0), (0.075, 0.14), (0.0, 0.14)], 'liso', lados=4, tom=tuple(1.3 * k for k in linear('#e8cf8a')))
        m.torno((0, 0, 1.20), [(0.095, 0.0), (0.0, 0.08)], 'metal', lados=5, tom=ferro)


@peca('banco-de-rua', (260, 100, 30))
def banco_de_rua(m):
    """O banco e a cadeira de tomar fresca na porta."""
    with m.fase('objeto'):
        m.caixa(-0.27, 0.06, -0.07, 0.07, 0.17, 0.21, 'tabua', tom=(1.15,) * 3)
        if m.nivel < 2:
            for x in (-0.25, 0.01): m.caixa(x, x + 0.03, -0.06, 0.06, 0, 0.17, 'tabua', tom=(0.85,) * 3, sem=('z+',))
            m.caixa(0.12, 0.27, -0.07, 0.08, 0.17, 0.20, 'palha', tom=(1.0,) * 3)
            m.caixa(0.12, 0.27, 0.07, 0.09, 0.20, 0.44, 'tabua', tom=(0.95,) * 3)
            for x in (0.125, 0.245):
                for y in (-0.06, 0.07): m.caixa(x, x + 0.02, y, y + 0.02, 0, 0.17, 'tabua', tom=(0.8,) * 3, sem=('z+',))


@peca('barris', (420, 150, 30))
def barris(m):
    """Dois barris e um caixote na porta da venda."""
    with m.fase('objeto'):
        if m.nivel == 2:
            for x in (-0.16, 0.04): m.caixa(x - 0.08, x + 0.08, -0.08, 0.08, 0, 0.28, 'tabua', tom=(0.85,) * 3)
            return
        barril(m, -0.165, 0.0, 0.0, 0.09, 0.29); barril(m, 0.03, 0.0, 0.0, 0.085, 0.25)
        caixote(m, 0.195, 0.0, 0.0, 0.13, 0.12, 0.1)


@peca('jarros', (420, 170, 30))
def jarros(m):
    """Dois jarros de barro com planta verde: a calcada de quem mora."""
    with m.fase('objeto'):
        for x, r in ((-0.16, 0.085), (0.16, 0.075)):
            if m.nivel == 2: m.caixa(x - r * 0.8, x + r * 0.8, -r * 0.8, r * 0.8, 0, r * 1.9, 'liso', tom=linear('#a55d3c'), sem=('y+', 'z+'))
            else: m.torno((x, 0, 0), [(r * 0.6, 0.0), (r, r * 1.4), (r * 0.9, r * 1.9), (0.0, r * 1.8)], 'liso', lados=8, tom=linear('#a55d3c'))
            with movel(m): palma(m, (x, 0, r * 1.7), (6, 4, 2)[m.nivel], 0.17, 0.45, (0.06, 0.07, 0.09)[m.nivel], '#6d8f45', (2, 1, 1)[m.nivel])


# ---- o ancoradouro
@peca('trapiche', (700, 220, 60))
def trapiche(m):
    """O trapiche de tabua sobre estacas, comprido para o leste, com os cabecos de amarrar."""
    with m.fase('objeto'):
        x0, x1, y0, y1, z = -1.5, 1.5, -0.95, 0.95, 0.20
        n = 14 if m.nivel == 0 else 5 if m.nivel == 1 else 1
        for i in range(n):
            a, b = x0 + (x1 - x0) * i / n, x0 + (x1 - x0) * (i + 1) / n
            m.caixa(a + 0.008, b - 0.008, y0, y1, z, z + 0.05, 'tabua', tom=m.tom(0.98, 0.12))
        for x in (-1.3, -0.4, 0.5, 1.38)[:4 if m.nivel < 2 else 2]:
            for y in (y0 + 0.08, y1 - 0.08): m.vara((x, y, -0.9), (x, y, z), 0.055, mat='tronco', tom=(0.75,) * 3)
        for y in (y0 + 0.08, y1 - 0.08): m.vara((1.38, y, z), (1.38, y, z + 0.30), 0.06, mat='tronco', tom=(0.95,) * 3)
        if m.nivel == 0: barril(m, 1.0, 0.62, z + 0.05)


@peca('barcaca', (1300, 420, 110))
def barcaca(m):
    """Barcaca de carga da costa: casco de tabua bojudo, um mastro e a vela ferrada na verga."""
    comprido, meia, nz = 1.75, 0.62, (9, 6, 4)[m.nivel]
    def seccao(s):
        """Meia largura e altura da borda em s de -1 (popa) a 1 (proa)."""
        w = meia * (1 - abs(s) ** (3.2 if s < 0 else 2.2)) + (0.16 if s < 0 else 0.02)
        return w, 0.34 + 0.20 * s * s + (0.10 if s > 0.7 else 0.0)
    with m.fase('objeto'):
        marrom, faixa = linear('#5b3d28'), linear('#4c7d86')
        for i in range(nz):
            s0, s1 = -1 + 2 * i / nz, -1 + 2 * (i + 1) / nz
            (w0, h0), (w1, h1) = seccao(s0), seccao(s1)
            a0, a1 = comprido * s0, comprido * s1
            for lado in (-1, 1):
                fora = [(a0, lado * w0 * 0.55, -0.22), (a1, lado * w1 * 0.55, -0.22), (a1, lado * w1, h1), (a0, lado * w0, h0)]
                m.face(fora if lado < 0 else fora[::-1], 'tabua', tom=tuple(4 * k for k in marrom))
                dentro = [(a0, lado * w0 * 0.92, h0), (a1, lado * w1 * 0.92, h1), (a1, lado * w1 * 0.7, 0.12), (a0, lado * w0 * 0.7, 0.12)]
                m.face(dentro if lado < 0 else dentro[::-1], 'tabua', tom=(0.55,) * 3)
                borda = [(a0, lado * w0 * 1.04, h0), (a1, lado * w1 * 1.04, h1), (a1, lado * w1 * 0.90, h1 + 0.03), (a0, lado * w0 * 0.90, h0 + 0.03)]
                m.face(borda if lado < 0 else borda[::-1], 'tabua', tom=(1.1,) * 3)
                if m.nivel < 2:
                    f = [(a0, lado * (w0 + 0.012), h0 - 0.13), (a1, lado * (w1 + 0.012), h1 - 0.13), (a1, lado * (w1 + 0.012), h1 - 0.04), (a0, lado * (w0 + 0.012), h0 - 0.04)]
                    m.face(f if lado < 0 else f[::-1], 'liso', tom=faixa)
            m.face([(a0, -w0 * 0.7, 0.12), (a1, -w1 * 0.7, 0.12), (a1, w1 * 0.7, 0.12), (a0, w0 * 0.7, 0.12)], 'tabua', tom=(0.75,) * 3)
        m.vara((0.35, 0, 0.1), (0.35, 0, 2.45), 0.045, 0.028, 'tronco', tom=(1.1,) * 3)
        m.vara((-0.85, 0.06, 0.95), (1.05, 0.06, 2.10), 0.026, 0.02, 'tronco', tom=(1.0,) * 3)
        # a vela enrolada na verga
        d = Vector((1.90, 0, 1.15))
        for i in range((6, 3, 1)[m.nivel]):
            k = (6, 3, 1)[m.nivel]
            p = Vector((-0.85, 0.0, 0.88)) + d * (i + 0.06) / k; q = Vector((-0.85, 0.0, 0.88)) + d * (i + 0.94) / k
            m.vara(p, q, 0.075, 0.065, 'pano', tom=(1.9, 1.75, 1.45))
        if m.nivel < 2:
            for x, y in ((-1.7, 0.0), (1.7, 0.0)): m.vara((0.35, 0, 2.3), (x, y, 0.5), 0.008, mat='liso', lados=3, tom=linear('#6b5a41'), pontas=False)
            for x in (-0.9, -0.5): saco(m, x, 0.12, 0.12, 1.1)
            m.caixa(-1.45, -0.95, -0.30, 0.30, 0.34, 0.62, 'tabua', tom=(0.9,) * 3)


@peca('saca', (260, 80, 16))
def saca(m):
    """Duas sacas deitadas e uma por cima, como o embarcadico empilha."""
    with m.fase('objeto'):
        if m.nivel == 2:
            m.caixa(-0.20, 0.20, -0.17, 0.17, 0, 0.24, 'liso', tom=linear('#cdb079'))
            return
        if m.nivel == 1:
            # no zoom de trabalho a saca ainda tem barriga: a caixa do saco simples parecia caixote
            t = tuple(k * 0.98 for k in linear('#d9bd86'))
            for y, z, g in ((-0.09, 0.0, 0.05), (0.09, 0.0, -0.05), (0.0, 0.13, 0.2)):
                with m.em(Matrix.Translation((0, y, z + 0.075)) @ Matrix.Rotation(g, 4, 'Z') @ Matrix.Diagonal((1, 1, 0.85, 1)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')):
                    m.torno((0, 0, 0), [(0.0, -0.2), (0.09, -0.10), (0.085, 0.09), (0.0, 0.22)], 'liso', lados=5, tom=t)
            return
        for y in (-0.09, 0.09): saco(m, 0, y, 0, 1.0, giro=m.acaso(-0.08, 0.08))
        saco(m, 0.0, 0.0, 0.13, 1.0, giro=m.acaso(-0.3, 0.3))
        for y, z in ((-0.09, 0.0), (0.09, 0.0), (0.0, 0.13)): m.caixa(-0.012, 0.012, y - 0.07, y + 0.07, z + 0.136, z + 0.148, 'liso', tom=linear('#8a4a34'), sem=('z-', 'x-', 'x+', 'y-', 'y+'))


# ---- a feira de chao, e o cordao da casa grande
def esteira(m, cor):
    with m.fase('objeto'):
        m.caixa(-0.52, 0.52, -0.36, 0.36, 0.0, 0.018, 'palha', tom=cor)
        if m.nivel < 2:
            for y in (-0.35, 0.33): m.caixa(-0.52, 0.52, y, y + 0.02, 0.018, 0.026, 'liso', tom=linear('#8a4a34'), sem=('z-',))


@peca('esteira-de-louca', (900, 260, 24))
def esteira_de_louca(m):
    """Louca de barro em cima da esteira: pote, panela e quartinha, do maior para o menor."""
    esteira(m, (1.05,) * 3)
    with m.fase('objeto'):
        if m.nivel == 2:
            m.caixa(-0.36, 0.36, -0.16, 0.20, 0.018, 0.12, 'liso', tom=linear('#a55d3c'))
            return
        for x, y, r, h in ((-0.36, 0.16, 0.10, 0.22), (-0.12, 0.18, 0.09, 0.20), (0.12, 0.17, 0.08, 0.17), (0.34, 0.16, 0.07, 0.15), (-0.30, -0.12, 0.07, 0.10), (-0.08, -0.14, 0.06, 0.09), (0.14, -0.13, 0.06, 0.08), (0.34, -0.14, 0.05, 0.08))[:8 if m.nivel == 0 else 4]:
            pote(m, x, y, 0.018, r, h, '#a55d3c' if x < 0.2 else '#8d4a34')


@peca('esteira-de-fruta', (900, 260, 24))
def esteira_de_fruta(m):
    """Monte de fruta e balaio: umbu verde, manga e o balaio de palha."""
    m.redondo = True
    esteira(m, (0.95, 0.98, 0.9))
    with m.fase('objeto'):
        montes = ((-0.32, 0.12, '#8d9a45'), (0.02, 0.14, '#c98a35'), (0.34, 0.10, '#b5532f'), (-0.18, -0.16, '#c9a23c'), (0.18, -0.16, '#8d9a45'))
        for x, y, cor in montes[:5 if m.nivel == 0 else 3]:
            if m.nivel == 2: m.caixa(x - 0.12, x + 0.12, y - 0.10, y + 0.10, 0.018, 0.10, 'liso', tom=linear(cor), sem=('z-', 'x-', 'x+', 'y+'))
            else:
                m.torno((x, y, 0.018), [(0.135, 0.0), (0.085, 0.07)], 'liso', lados=8, tom=tuple(0.72 * q for q in linear(cor)))
                m.torno((x, y, 0.088), [(0.085, 0.0), (0.0, 0.065)], 'liso', lados=8, tom=tuple(1.12 * q for q in linear(cor)))
        if m.nivel == 0: m.torno((0.44, -0.18, 0.018), [(0.07, 0.0), (0.10, 0.12), (0.085, 0.12), (0.06, 0.03), (0.0, 0.03)], 'palha', lados=8, tom=(1.1,) * 3)


# ---- quem veio vender: carroca, bicho e carga em volta das bancas. Gente, nao: gente na tela e sempre alguem do jogo
def roda(m, x, y, r):
    """Roda de carro, em pe, virada para leste e oeste."""
    with m.em(Matrix.Translation((x, y, r)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')):
        k = lados(m, 12, 8, 6)
        m.torno((0, 0, -0.02), [(r * 0.80, 0.0), (r, 0.0), (r, 0.04), (r * 0.80, 0.04)] if m.nivel < 2 else [(0.0, 0.0), (r, 0.0), (r, 0.04), (0.0, 0.04)], 'tabua', lados=k, tom=(0.78,) * 3)
        if m.nivel < 2:
            for i in range(4 if m.nivel == 0 else 2):
                a = math.pi * i / (4 if m.nivel == 0 else 2)
                m.vara((-r * 0.85 * math.cos(a), -r * 0.85 * math.sin(a), 0), (r * 0.85 * math.cos(a), r * 0.85 * math.sin(a), 0), 0.014, mat='tabua', lados=3, tom=(1.0,) * 3, pontas=False)


@peca('carroca', (900, 320, 90))
def carroca(m):
    """Carroca de duas rodas, com os varais no chao e meia carga de sacas: quem veio vender ainda nao foi embora."""
    with m.fase('objeto'):
        with m.em(Matrix.Translation((0, 0.05, 0.24)) @ Matrix.Rotation(0.16, 4, 'X')):
            m.caixa(-0.27, 0.27, -0.42, 0.42, 0.0, 0.035, 'tabua', tom=(1.1,) * 3)
            for x in (-0.27, 0.25): m.caixa(x, x + 0.02, -0.42, 0.42, 0.035, 0.17, 'tabua', tom=(0.95,) * 3)
            m.caixa(-0.27, 0.27, 0.40, 0.42, 0.035, 0.17, 'tabua', tom=(0.95,) * 3)
            for x in (-0.20, 0.20): m.vara((x, -0.40, 0.01), (x, -1.02, 0.02), 0.022, 0.018, 'tronco', lados=lados(m, 5, 4, 3), tom=(1.1,) * 3)
            if m.nivel < 2:
                for y, z in ((0.26, 0.035), (0.06, 0.035), (0.16, 0.15)): saco(m, 0.0, y, z, 1.0, giro=0.06)
            else: m.caixa(-0.20, 0.20, -0.04, 0.36, 0.035, 0.22, 'liso', tom=linear('#cdb079'))
        for x in (-0.34, 0.34): roda(m, x, 0.05, 0.24)


def cacua(m, x, alto, cor):
    """O cacua: cesto comprido de cipo, um de cada lado da cangalha."""
    if m.nivel == 2:
        m.caixa(x - 0.075, x + 0.075, -0.12, 0.14, alto - 0.20, alto + 0.02, 'palha', tom=(0.80, 0.72, 0.60))
        return
    with m.em(Matrix.Translation((x, 0.01, 0)) @ Matrix.Diagonal((0.62, 1.0, 1.0, 1))):
        m.torno((0, 0, alto - 0.22), [(0.085, 0.0), (0.13, 0.12), (0.145, 0.22), (0.13, 0.22)], 'palha', lados=9, tom=(0.86, 0.78, 0.64))
        m.torno((0, 0, alto - 0.01), [(0.13, 0.0), (0.08, 0.04), (0.0, 0.055)], 'liso', lados=9, tom=linear(cor))


@peca('jumento', (900, 360, 110))
def jumento(m):
    """Jumento de carga parado, com a cangalha e dois cacuas cheios."""
    with m.fase('objeto'):
        bicho(m, linear('#8d8175'), linear('#4a4038'), 0.62, 0.50, False, partes=(1, 2))
        m.caixa(-0.13, 0.13, -0.10, 0.12, 0.43, 0.47, 'couro', tom=(0.8,) * 3)
        for x, cor in ((-0.185, '#b57f3a'), (0.185, '#7f8a48')): cacua(m, x, 0.44, cor)


@peca('cabras-de-feira', (1300, 520, 130))
def cabras_de_feira(m):
    """Duas cabras amarradas na estaca, a espera de comprador."""
    with m.fase('objeto'):
        m.vara((0.0, 0.0, 0), (0.0, 0.0, 0.34), 0.022, mat='tronco', lados=4, tom=(1.0,) * 3)
        for i, (x, y, g, pelo) in enumerate(((-0.26, 0.04, 1.1, linear('#d8c9ac')), (0.24, -0.14, 0.5, linear('#7d5136')))):
            if m.nivel < 2: corda(m, (0, 0, 0.22), (x * 0.85, y - 0.10, 0.30))
            with m.em(Matrix.Translation((x, y, 0)) @ Matrix.Rotation(g, 4, 'Z')): bicho(m, pelo, linear('#3c2a20'), 0.30, 0.34, True, partes=(1 + 2 * i, 2 + 2 * i))
        # uma pasta enquanto a outra olha
        m.partes[3]['nome'] = 'outra-cabeca'


@peca('cabra', (700, 300, 90))
def cabra(m):
    """Cabra solta na rua."""
    with m.fase('objeto'): bicho(m, linear('#b99a72'), linear('#3c2a20'), 0.32, 0.36, True, partes=(1, 2))


@peca('galinha', (260, 120, 40))
def galinha(m):
    """Galinha solta, que olha para o sul: o corpo, o rabo em leque e a cabeca que desce para ciscar."""
    pelo, escuro, crista = linear('#c98a4e'), linear('#5a3524'), linear('#a8482f')
    with m.fase('objeto'):
        m.vara((0, 0.075, 0.115), (0, -0.05, 0.125), 0.062, 0.045, 'liso', lados=lados(m, 7, 5, 3), tom=pelo)
        m.face([(-0.045, 0.07, 0.13), (0.045, 0.07, 0.13), (0.035, 0.135, 0.235), (-0.035, 0.135, 0.235)], 'liso', tom=escuro)
        m.face([(-0.035, 0.135, 0.235), (0.035, 0.135, 0.235), (0.045, 0.07, 0.13), (-0.045, 0.07, 0.13)], 'liso', tom=escuro)
        if m.nivel < 2:
            for x in (-0.022, 0.022): m.vara((x, 0.0, 0.08), (x, -0.01, 0.0), 0.007, 0.006, 'liso', lados=3, tom=linear('#c9a03c'), pontas=False)
        with m.parte(1, (0, -0.04, 0.12), (1, 0, 0), 'cabeca'):
            m.vara((0, -0.035, 0.12), (0, -0.075, 0.215), 0.034, 0.022, 'liso', lados=lados(m, 6, 4, 3), tom=pelo)
            if m.nivel < 2:
                m.vara((0, -0.085, 0.212), (0, -0.125, 0.200), 0.011, 0.002, 'liso', lados=3, tom=linear('#d9ae4c'), pontas=False)
                m.vara((0, -0.055, 0.228), (0, -0.085, 0.240), 0.010, 0.008, 'liso', lados=3, tom=crista)


@peca('tacho-no-fogo', (600, 240, 60))
def tacho_no_fogo(m):
    """O tacho de mungunza em cima de tres pedras, com a lenha acesa por baixo."""
    m.redondo = True
    with m.fase('objeto'):
        k = lados(m, 11, 8, 5)
        if m.nivel < 2:
            for i in range(3):
                a = 2.1 * i + 0.5
                m.caixa(0.17 * math.cos(a) - 0.05, 0.17 * math.cos(a) + 0.05, 0.17 * math.sin(a) - 0.045, 0.17 * math.sin(a) + 0.045, 0, 0.12, 'pedra', tom=(0.7,) * 3, sem=('z-',))
            for i in range(4):
                a = 1.55 * i + 0.2
                m.vara((0.30 * math.cos(a), 0.30 * math.sin(a), 0.025), (0.05 * math.cos(a), 0.05 * math.sin(a), 0.06), 0.022, 0.018, 'tronco', lados=4, tom=(0.7,) * 3)
            m.torno((0, 0, 0.0), [(0.11, 0.0), (0.05, 0.05), (0.0, 0.07)], 'liso', lados=6, tom=linear('#e0602a'))
        m.torno((0, 0, 0.12), [(0.10, 0.0), (0.19, 0.08), (0.205, 0.16), (0.18, 0.16)], 'liso', lados=k, tom=linear('#3a2c24'))
        m.torno((0, 0, 0.255), [(0.18, 0.0), (0.0, 0.012)], 'liso', lados=k, tom=linear('#e2c178'))
        if m.nivel == 0: m.vara((0.05, 0.03, 0.26), (0.20, 0.13, 0.50), 0.012, 0.010, 'tabua', lados=4, tom=(1.2,) * 3)
    m.ancora('fumaca', 0.0, 0.0, 0.30)


@peca('capoeira-de-galinha', (520, 200, 50))
def capoeira(m):
    """A gaiola de vara com as galinhas dentro, em cima do caixote."""
    with m.fase('objeto'):
        m.caixa(-0.24, 0.24, -0.16, 0.16, 0.0, 0.05, 'tabua', tom=(0.95,) * 3)
        if m.nivel == 2:
            m.caixa(-0.22, 0.22, -0.14, 0.14, 0.05, 0.26, 'palha', tom=(0.8,) * 3)
            return
        for x, cor in ((-0.12, '#e6dcc6'), (0.02, '#a5522f'), (0.14, '#4a3a30')):
            m.torno((x, 0.0, 0.06), [(0.0, 0.0), (0.055, 0.05), (0.03, 0.11), (0.0, 0.16)], 'liso', lados=6, tom=linear(cor))
            m.torno((x, -0.02, 0.20), [(0.012, 0.0), (0.0, 0.03)], 'liso', lados=5, tom=linear('#c23b2a'))
        k = 7 if m.nivel == 0 else 4
        for i in range(k):
            x = -0.22 + 0.44 * i / (k - 1)
            m.vara((x, -0.15, 0.05), (x, -0.15, 0.28), 0.008, mat='tronco', lados=3, tom=(1.2,) * 3, pontas=False)
            m.vara((x, -0.15, 0.28), (x, 0.15, 0.28), 0.008, mat='tronco', lados=3, tom=(1.2,) * 3, pontas=False)


@peca('balaios', (900, 300, 60))
def balaios(m):
    """Balaios de farinha, feijao e milho, e a saca aberta ao lado."""
    m.redondo = True
    with m.fase('objeto'):
        for x, y, r, cor in ((-0.26, 0.06, 0.15, '#ece2c8'), (0.06, 0.10, 0.14, '#6e3a26'), (-0.08, -0.18, 0.13, '#d9ae4c')):
            if m.nivel == 2:
                m.caixa(x - r * 0.85, x + r * 0.85, y - r * 0.85, y + r * 0.85, 0, 0.13, 'palha', tom=(0.95,) * 3, sem=('y+', 'z+'))
                m.face([(x - r * 0.85, y - r * 0.85, 0.13), (x + r * 0.85, y - r * 0.85, 0.13), (x + r * 0.85, y + r * 0.85, 0.13), (x - r * 0.85, y + r * 0.85, 0.13)], 'liso', tom=linear(cor))
                continue
            m.torno((x, y, 0), [(r * 0.75, 0.0), (r, 0.13), (r * 0.94, 0.14)], 'palha', lados=lados(m, 10, 8, 5), tom=(0.95,) * 3)
            m.torno((x, y, 0.115), [(r * 0.93, 0.0), (r * 0.55, 0.06)], 'liso', lados=lados(m, 10, 8, 5), tom=tuple(0.72 * q for q in linear(cor)))
            m.torno((x, y, 0.175), [(r * 0.55, 0.0), (0.0, 0.06)], 'liso', lados=lados(m, 10, 8, 5), tom=tuple(1.12 * q for q in linear(cor)))
        if m.nivel < 2: saco(m, 0.34, -0.06, 0.0, 1.0, deitado=False)
        else: m.caixa(0.25, 0.43, -0.15, 0.03, 0, 0.27, 'liso', tom=linear('#cdb079'))


@peca('cordao', (160, 60, 24))
def cordao(m):
    """Pedra caiada em fila no chao: o limite que se ve e ainda se pisa."""
    with m.fase('objeto'):
        if m.nivel == 2:
            m.caixa(-0.46, 0.46, -0.06, 0.06, 0, 0.09, 'liso', tom=(0.86, 0.84, 0.78))
            return
        for i in range(4):
            x = -0.375 + 0.25 * i
            r = m.acaso(0.075, 0.095)
            perfil = [(r, 0.0), (r * 0.95, 0.05), (r * 0.5, 0.10), (0.0, 0.115)] if m.nivel == 0 else [(r, 0.0), (r * 0.8, 0.075), (0.0, 0.115)]
            m.torno((x, m.acaso(-0.015, 0.015), 0), perfil, 'liso', lados=5 if m.nivel == 0 else 4, tom=tuple(m.acaso(0.80, 0.95) * k for k in (1.0, 0.97, 0.90)))
