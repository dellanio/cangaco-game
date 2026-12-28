"""Pecas que varias casas usam: mesa, tacho, chamine, bigorna, pedra, corda, armacao de couro. Tudo do kit, nada de fora."""
import math
from contextlib import nullcontext

from mathutils import Matrix, Vector

from casa import ESCURO, liso
from malha import linear


def lados(m, a, b, c): return (a, b, c)[m.nivel]


def corda(m, a, b, r=0.009, tom='#c9b283'):
    m.vara(a, b, r, mat='liso', lados=3, tom=liso(tom), pontas=False)


def bloco(m, x, y, z, a, b, h, giro=0.0, tom=None):
    """Pedra lavrada."""
    with m.em(Matrix.Translation((x, y, z)) @ Matrix.Rotation(giro, 4, 'Z')):
        m.caixa(-a / 2, a / 2, -b / 2, b / 2, 0, h, 'pedra', chanfro=0.03, tom=m.tom(1.15, 0.1) if tom is None else tom)


def penedo(m, x, y, z, r, h, n=7, tom=1.0, mat='pedra', cor=None):
    """Pedra bruta: um torno torto, de poucos lados. `cor` tinge o minerio."""
    t = m.tom(tom, 0.1) if cor is None else tuple(k * m.acaso(0.85, 1.15) for k in cor)
    with m.em(Matrix.Translation((x, y, z)) @ Matrix.Rotation(m.acaso(0, 6), 4, 'Z') @ Matrix.Diagonal((1.0, m.acaso(0.75, 1.1), 1.0, 1))):
        m.torno((0, 0, 0), [(r, 0), (r * 0.95, h * 0.45), (r * 0.62, h * 0.86), (0.0, h)], mat, lados=n, tom=t)


def monte(m, x, y, r, h, mat, tom, soltos=0, achata=0.86):
    """Um monte de graos ou pedras, com os que rolaram em volta."""
    with m.em(Matrix.Translation((x, y, 0)) @ Matrix.Diagonal((1.0, achata, 1.0, 1))):
        m.torno((0, 0, 0), [(r, 0), (r * 0.8, h * 0.4), (r * 0.42, h * 0.82), (0.0, h)], mat, lados=lados(m, 11, 7, 5), tom=tom)
    if m.nivel == 0:
        for _ in range(soltos):
            a, q = m.acaso(0, 6.28), m.acaso(0.2, 1.05) * r
            penedo(m, x + q * math.cos(a), y + achata * q * math.sin(a), max(0.0, h * (1 - q / r)) - 0.02, r * m.acaso(0.10, 0.16), r * m.acaso(0.13, 0.2), 5, mat=mat, cor=tom)


def mesa(m, x0, x1, y0, y1, h=0.36, tom=1.2, pes=True):
    m.caixa(x0, x1, y0, y1, h - 0.045, h, 'tabua', tom=(tom,) * 3, chanfro=0.01 if m.nivel == 0 else 0, eixo_u=(0, 1, 0) if x1 - x0 > y1 - y0 else (1, 0, 0))
    if not pes or m.nivel == 2: return
    for x in (x0 + 0.05, x1 - 0.05):
        for y in (y0 + 0.04, y1 - 0.04): m.caixa(x - 0.022, x + 0.022, y - 0.022, y + 0.022, 0, h - 0.04, 'tronco')


def tacho(m, x, y, z, r, h, dentro, fora='metal', tom=(0.62, 0.42, 0.28)):
    """Vasilha aberta: por fora, o material; por dentro, o que tem nela."""
    n = lados(m, 11, 7, 5)
    m.torno((x, y, z), [(r * 0.75, 0), (r, h * 0.5), (r * 1.04, h)], fora, lados=n, tom=tom)
    m.torno((x, y, z + h * 0.86), [(r * 1.0, 0.0), (0.0, 0.004)], 'liso', lados=n, tom=liso(dentro))


def chamine(m, x, y, z0, z1, a=0.2, mat='pedra_seca', tom=None, boca=True):
    """Chamine quadrada que afina para cima, com a boca escura."""
    t = m.tom(1.0, 0.04) if tom is None else tom
    b = a * 0.78
    p0 = [(x - a, y - a, z0), (x + a, y - a, z0), (x + a, y + a, z0), (x - a, y + a, z0)]
    p1 = [(x - b, y - b, z1), (x + b, y - b, z1), (x + b, y + b, z1), (x - b, y + b, z1)]
    for i in range(4): m.quadro(p0[i], p0[(i + 1) % 4], p1[(i + 1) % 4], p1[i], mat, tom=t)
    m.caixa(x - b - 0.04, x + b + 0.04, y - b - 0.04, y + b + 0.04, z1, z1 + 0.09, mat, chanfro=0.015 if m.nivel == 0 else 0, tom=tuple(k * 1.1 for k in t))
    if boca: m.face([(x - b * 0.7, y - b * 0.7, z1 + 0.095), (x + b * 0.7, y - b * 0.7, z1 + 0.095), (x + b * 0.7, y + b * 0.7, z1 + 0.095), (x - b * 0.7, y + b * 0.7, z1 + 0.095)], 'liso', tom=liso('#17100b'))


def fornalha(m, x, y, z, largo, alto, frente):
    """A boca do fogo, virada para o sul: moldura de pedra e o fundo preto. A brasa e da tela, na ancora."""
    m.quadro((x - largo / 2, frente, z), (x + largo / 2, frente, z), (x + largo / 2, frente, z + alto), (x - largo / 2, frente, z + alto), 'liso', tom=liso('#1c120c'))
    if m.nivel == 2: return
    e = 0.06
    for s in (-1, 1): m.caixa(x + s * (largo / 2 + e / 2) - e / 2, x + s * (largo / 2 + e / 2) + e / 2, frente - 0.03, frente + 0.02, z, z + alto, 'pedra_seca', tom=(0.8,) * 3)
    m.caixa(x - largo / 2 - e, x + largo / 2 + e, frente - 0.04, frente + 0.02, z + alto, z + alto + e, 'pedra_seca', tom=(0.9,) * 3)


def bigorna(m, x, y, giro=0.0):
    """Bigorna no cepo."""
    with m.em(Matrix.Translation((x, y, 0)) @ Matrix.Rotation(giro, 4, 'Z')):
        m.vara((0, 0, 0), (0, 0, 0.28), 0.11, 0.10, 'tronco', lados=lados(m, 8, 6, 4), tom=(1.1,) * 3)
        m.caixa(-0.11, 0.11, -0.045, 0.045, 0.28, 0.34, 'metal', tom=(0.55,) * 3)
        m.caixa(-0.15, 0.13, -0.055, 0.055, 0.34, 0.42, 'metal', tom=(0.75,) * 3, chanfro=0.01 if m.nivel == 0 else 0)
        if m.nivel < 2: m.vara((0.12, 0, 0.385), (0.26, 0, 0.40), 0.035, 0.006, 'metal', lados=5, tom=(0.75,) * 3)


def fole(m, x, y, z, comp=0.42, parte=2):
    """O fole de couro no cavalete: a tampa sobe e desce com o ciclo, presa na dobradica do bico."""
    m.caixa(x - 0.16, x + 0.16, y, y + comp, z - 0.04, z, 'tabua', tom=(0.9,) * 3)
    if m.nivel < 2:
        for s in (-1, 1): m.vara((x + s * 0.13, y + comp * 0.7, 0), (x + s * 0.13, y + comp * 0.7, z - 0.04), 0.025, lados=4)
        m.vara((x, y + 0.02, z), (x, y - 0.16, z - 0.02), 0.035, 0.018, 'metal', lados=5, tom=(0.6,) * 3)
    with m.parte(parte, (x, y, z), (1, 0, 0), 'fole'):
        a, b = 0.03, 0.19
        q = [(x - 0.15, y, z + a), (x + 0.15, y, z + a), (x + 0.15, y + comp, z + b), (x - 0.15, y + comp, z + b)]
        for i, j, p, r in (((x - 0.15, y, z), (x + 0.15, y, z), q[1], q[0]), ((x + 0.15, y, z), (x + 0.15, y + comp, z), q[2], q[1]), ((x + 0.15, y + comp, z), (x - 0.15, y + comp, z), q[3], q[2]), ((x - 0.15, y + comp, z), (x - 0.15, y, z), q[0], q[3])):
            m.face([i, j, p, r], 'couro', tom=(0.55,) * 3)
        m.face(q, 'tabua', tom=(1.15,) * 3, eixo_u=(1, 0, 0))


def couro_na_armacao(m, x, y, z, largo, alto, tom, giro=0.0, inclina=0.18):
    """Couro esticado num quadro de varas: a forma do couro, com as pernas e o pescoco."""
    with m.em(Matrix.Translation((x, y, z)) @ Matrix.Rotation(giro, 4, 'Z') @ Matrix.Rotation(-inclina, 4, 'X')):
        L, H = largo / 2, alto
        if m.nivel < 2:
            for s in (-1, 1): m.vara((s * L, 0, 0), (s * L, 0, H + 0.08), 0.026, lados=4, tom=(1.15,) * 3)
            for v in (0.07, H): m.vara((-L - 0.05, 0, v), (L + 0.05, 0, v), 0.022, lados=4, tom=(1.15,) * 3)
        forma = [(-0.30, 0.10), (-0.13, 0.16), (0.13, 0.16), (0.30, 0.10), (0.34, 0.20), (0.24, 0.40), (0.26, 0.66), (0.36, 0.84), (0.27, 0.92), (0.10, 0.82), (0.08, 0.96), (-0.08, 0.96), (-0.10, 0.82), (-0.27, 0.92), (-0.36, 0.84), (-0.26, 0.66), (-0.24, 0.40), (-0.34, 0.20)]
        if m.nivel == 2: forma = [(-0.32, 0.12), (0.32, 0.12), (0.32, 0.90), (-0.32, 0.90)]
        p = [Vector((u * largo * 1.15, 0, v * alto)) for u, v in forma]
        c = Vector((0, 0, 0.52 * alto))
        for i in range(len(p)):
            a, b = p[i], p[(i + 1) % len(p)]
            m.face([c + Vector((0, -0.012, 0)), a + Vector((0, -0.012, 0)), b + Vector((0, -0.012, 0))], 'couro', tom=tom)
            if m.nivel == 0: m.face([c + Vector((0, 0.012, 0)), b + Vector((0, 0.012, 0)), a + Vector((0, 0.012, 0))], 'couro', tom=tuple(k * 0.8 for k in tom))
        if m.nivel == 0:
            for u, v in forma[::3]: corda(m, (u * largo * 1.15, 0, v * alto), (math.copysign(L, u), 0, min(H, max(0.07, v * alto))), 0.006)


def gibao_no_cabide(m, x, y, z, tom, escala=1.0, giro=0.0):
    """O gibao de couro aberto numa cruzeta: peito, mangas e a barra em bico."""
    with m.em(Matrix.Translation((x, y, z)) @ Matrix.Rotation(giro, 4, 'Z') @ Matrix.Scale(escala, 4)):
        if m.nivel < 2: m.vara((0, 0.03, -z / escala), (0, 0.03, 0.62), 0.022, lados=4, tom=(1.1,) * 3)
        m.vara((-0.34, 0.03, 0.52), (0.34, 0.03, 0.52), 0.020, lados=4 if m.nivel == 0 else 3, tom=(1.1,) * 3)
        frente = [(-0.17, 0.02), (0.0, -0.07), (0.17, 0.02), (0.19, 0.50), (0.07, 0.56), (-0.07, 0.56), (-0.19, 0.50)]
        for lado in (-1, 1):
            q = [(u, lado * 0.06, v) for u, v in frente]
            m.face(q if lado < 0 else q[::-1], 'couro', tom=tom if lado < 0 else tuple(k * 0.8 for k in tom))
        for a, b in zip(frente, frente[1:] + frente[:1]):
            m.face([(a[0], -0.06, a[1]), (a[0], 0.06, a[1]), (b[0], 0.06, b[1]), (b[0], -0.06, b[1])], 'couro', tom=tuple(k * 0.85 for k in tom))
        for s in (-1, 1): m.vara((s * 0.15, 0.0, 0.47), (s * 0.34, 0.0, 0.20), 0.065, 0.05, 'couro', lados=6 if m.nivel == 0 else 4, tom=tuple(k * 0.95 for k in tom))
        if m.nivel == 0:
            m.face([(-0.012, -0.064, -0.05), (0.012, -0.064, -0.05), (0.012, -0.064, 0.54), (-0.012, -0.064, 0.54)], 'liso', tom=ESCURO)
            for s in (-1, 1): m.face([(s * 0.10 - 0.04, -0.065, 0.36), (s * 0.10 + 0.04, -0.065, 0.36), (s * 0.10 + 0.04, -0.065, 0.42), (s * 0.10 - 0.04, -0.065, 0.42)], 'metal', tom=(1.1,) * 3)


def couraca(m, x, y, z):
    """Peito de ferro na estaca: chato de lado, cintura marcada, ombros largos, o vao do pescoco escuro e a correia de couro."""
    perfil = [(0.150, 0), (0.118, 0.09), (0.176, 0.27), (0.182, 0.36), (0.085, 0.43)]
    with m.em(Matrix.Translation((x, y, z)) @ Matrix.Scale(0.58, 4, (0, 1, 0))):
        m.torno((0, 0, 0), perfil if m.nivel < 2 else [perfil[0], perfil[2], perfil[4]], 'metal', lados=lados(m, 12, 6, 4), tom=(1.3, 1.3, 1.34))
        if m.nivel < 2:
            m.torno((0, 0, 0.426), [(0.074, 0), (0.0, 0.006)], 'liso', lados=lados(m, 8, 5, 4), tom=ESCURO)
            m.torno((0, 0, 0.075), [(0.126, 0), (0.126, 0.045)], 'couro', lados=lados(m, 12, 6, 4), tom=(0.8, 0.6, 0.45))
        if m.nivel == 0:
            for s in (-1, 1): m.vara((s * 0.12, -0.02, 0.44), (s * 0.13, -0.17, 0.30), 0.024, 0.02, 'couro', lados=4, tom=(0.8, 0.6, 0.45))
            m.vara((0, -0.170, 0.30), (0, -0.128, 0.13), 0.012, 0.008, 'metal', lados=4, tom=(1.6,) * 3, pontas=False)


def toldo(m, x0, x1, y0, y1, z, cor, tabuleiro=None, parte=0):
    """Quatro varas e o pano em duas aguas, listrado, com a barriga do proprio peso; embaixo, o tabuleiro da banca. `parte`: o numero do
    pano que respira com o vento."""
    with m.fase('esqueleto'):
        for x in (x0, x1):
            for y in (y0, y1) if m.nivel < 2 else (y0,): m.vara((x, y, 0), (x, y, z), 0.030, lados=lados(m, 5, 3, 3), tom=(1.1,) * 3, pontas=m.nivel < 2)
    xm = (x0 + x1) / 2
    faixas = lados(m, 6, 4, 1)
    claro = linear('#e4d3ab')
    b = 0.07
    with m.fase('telhado'), m.parte(parte, (xm, (y0 + y1) / 2, z), (0, 0, 1), 'toldo') if parte else nullcontext():
        for i in range(faixas):
            v0, v1 = y0 - b + (y1 - y0 + 2 * b) * i / faixas, y0 - b + (y1 - y0 + 2 * b) * (i + 1) / faixas
            t = cor if i % 2 == 0 else claro
            # o pano rasga por faixa: a avaria mostra as varas
            m._dano = 0.15 + 0.75 * ((i * 5 + round(x0 * 7)) % faixas + 0.5) / faixas
            for xa, xb, za, zb in ((x0 - b, xm, z - 0.05, z + 0.30), (xm, x1 + b, z + 0.30, z - 0.05)):
                q = [(xa, v0, za), (xb, v0, zb), (xb, v1, zb), (xa, v1, za)]
                m.face(q, 'pano', tom=t)
                if m.nivel == 0: m.face(q[::-1], 'pano', tom=tuple(k * 0.55 for k in t))
        # a saia da frente
        m._dano = 0.6
        for xa, xb, za, zb in ((x0 - b, xm, z - 0.05, z + 0.30), (xm, x1 + b, z + 0.30, z - 0.05)):
            m.face([(xa, y0 - b, za - 0.09), (xb, y0 - b, zb - 0.09), (xb, y0 - b, zb), (xa, y0 - b, za)], 'pano', tom=tuple(k * 0.9 for k in cor))
    if tabuleiro is not None:
        with m.fase('objeto'):
            if m.nivel == 2:
                # de longe a banca e a faixa colorida do que ela vende
                k = len(tabuleiro)
                for i, cor in enumerate(tabuleiro):
                    a, c = (x0 + 0.06 + (x1 - x0 - 0.12) * (i + q) / k for q in (0, 1))
                    m.quadro((a, y0 + 0.05, 0.40), (c, y0 + 0.05, 0.40), (c, y0 + 0.36, 0.40), (a, y0 + 0.36, 0.40), 'liso', tom=linear(cor))
                m.quadro((x0 + 0.06, y0 + 0.05, 0), (x1 - 0.06, y0 + 0.05, 0), (x1 - 0.06, y0 + 0.05, 0.40), (x0 + 0.06, y0 + 0.05, 0.40), 'tabua', tom=(0.7,) * 3)
                return
            mesa(m, x0 + 0.06, x1 - 0.06, y0 + 0.05, y0 + 0.36, 0.34)
            # cada monte passa da beira do balaio e acaba em ponta: de cima, grao e fruta tem luz de um lado e sombra do outro
            k = 4 if m.nivel == 0 else 3
            r = (x1 - x0 - 0.16) / k * 0.46
            m.redondo = True
            for i in range(k):
                xx = x0 + 0.06 + (x1 - x0 - 0.12) * (i + 0.5) / k
                yy = y0 + 0.205 + (0.03 if i % 2 else -0.02)
                cor = linear(tabuleiro[i % len(tabuleiro)])
                m.torno((xx, yy, 0.34), [(r * 0.82, 0), (r, 0.06)], 'palha', lados=lados(m, 12, 8, 5), tom=(0.95, 0.85, 0.7))
                if (i + round(x0)) % 2 == 0 or m.nivel == 1:
                    # a saia do monte e mais escura que o bico: e o que da volume de longe
                    m.torno((xx, yy, 0.385), [(r * 0.97, 0.0), (r * 0.60, 0.085)], 'liso', lados=lados(m, 12, 8, 5), tom=tuple(q * 0.72 for q in cor))
                    m.torno((xx, yy, 0.470), [(r * 0.60, 0.0), (0.0, 0.085)], 'liso', lados=lados(m, 12, 8, 5), tom=tuple(q * 1.12 for q in cor))
                else:
                    # fruta e raiz: bolas empilhadas
                    for j in range(7):
                        a = 6.283 * j / 6; d = 0.0 if j == 6 else r * 0.58
                        m.torno((xx + d * math.cos(a), yy + d * math.sin(a), 0.375 + (0.075 if j == 6 else 0.0)), [(0.0, 0.0), (r * 0.40, 0.04), (r * 0.36, 0.08), (0.0, 0.105)], 'liso', lados=6, tom=tuple(q * m.acaso(0.8, 1.15) for q in cor))
            m.redondo = False


def degraus(m, x, y, largo, alto, n=2, passo=0.13):
    """Batentes de pedra na frente da porta."""
    n = n if m.nivel < 2 else 1
    for i in range(n):
        h = alto * (n - i) / (n + 0.4)
        m.caixa(x - largo / 2 - 0.03 * i, x + largo / 2 + 0.03 * i, y - passo * (i + 1), y - passo * i, 0, h, 'pedra_seca', tom=(1.12,) * 3)
