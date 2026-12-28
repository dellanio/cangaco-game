"""As 28 mercadorias: a mesma peca vai nas costas do carregador, na pilha do lote e no retrato do painel.

Origem no chao, no centro. O tom do vertice e a cor final (a textura so varia em volta da media), como na gente.
"""
import math
from contextlib import contextmanager

from mathutils import Matrix, Vector

import poses as P
from gente import COR, Corpo, ferramenta, mult
from malha import linear

C = {k: linear(v) for k, v in {
    'milho': '#d9ae4c', 'fuba': '#ecc75c', 'saco': '#cbb78c', 'casca': '#8a6a47', 'cerne': '#d2a873', 'tabua': '#c59a62', 'pedra': '#a5a197',
    'ouro': '#e2b437', 'carvao': '#26241f', 'minerio': '#8c4a34', 'ferro': '#8d969b', 'cana': '#8fa050', 'cana_ponta': '#6d8b3c', 'cru': '#d9c4a4',
    'sola': '#9a6238', 'bode': '#cbbca0', 'bode_escuro': '#5d4a39', 'chifre': '#4b4238', 'carne': '#a8402f', 'gordura': '#e4c9a8', 'peixe': '#9fb0b4',
    'peixe_costas': '#54676b', 'barril': '#8d5b34', 'cesto': '#b98f4f', 'cesto_escuro': '#85602f', 'barro': '#a9583a', 'corda': '#c9ab74', 'cavalo': '#7a4a2b', 'crina': '#33211a'}.items()}


def peca(m, x, y, z, giro=0.0, tomba=0.0, rola=0.0):
    return m.em(Matrix.Translation((x, y, z)) @ Matrix.Rotation(giro, 4, 'Z') @ Matrix.Rotation(tomba, 4, 'X') @ Matrix.Rotation(rola, 4, 'Y'))


def cesto(m, r=.17, h=.13, cor='cesto'):
    m.torno((0, 0, 0), [(r * .78, 0), (r * .96, h * .5), (r, h), (r * .93, h), (r * .86, h * .55)], 'palha', lados=11, tom=C[cor])
    if m.nivel == 0:
        m.torno((0, 0, 0), [(r * 1.02, h - .022), (r * 1.05, h - .008), (r * 1.0, h + .006)], 'palha', lados=11, tom=C['cesto_escuro'])
        m.torno((0, 0, 0), [(r * .90, .045), (r * .955, .058), (r * .93, .07)], 'palha', lados=11, tom=C['cesto_escuro'])


def montinho(m, r, z, n, tam, cores, mat='liso', achata=.8):
    """Pedras, espigas ou carvoes amontoados: um miolo e as pecas por cima."""
    m.bola((0, 0, z - .01), (r * .95, r * .95, r * .42), mat, mult(cores[0], .8), 8, 3, .45, 1.0)
    if m.nivel == 2: return
    for i in range(n if m.nivel == 0 else n // 2):
        a = i * 2.4
        d = r * .82 * math.sqrt((i + .3) / n)
        k = tam * m.acaso(.8, 1.2)
        with peca(m, d * math.cos(a), d * math.sin(a), z + (r - d) * .38, a, m.acaso(-.5, .5)):
            m.bola((0, 0, 0), (k, k * m.acaso(.7, .95), k * achata), mat, mult(cores[i % len(cores)], m.acaso(.85, 1.12)), 5, 3)


def tora(m, x, y, z, comp, r, giro=0.0):
    with peca(m, x, y, z, giro):
        m.vara((-comp / 2, 0, 0), (comp / 2, 0, 0), r, r * .94, 'tronco', lados=8 if m.nivel == 0 else 6 if m.nivel == 1 else 4, tom=C['casca'], pontas=False)
        for s in (-1, 1):
            n = 8 if m.nivel == 0 else 6 if m.nivel == 1 else 4
            anel = [(s * comp / 2, r * .97 * math.cos(2 * math.pi * i / n) * s, r * .97 * math.sin(2 * math.pi * i / n)) for i in range(n)]
            m.face(anel, 'tronco', tom=C['cerne'])


def saco(m, cor_boca, alto=.30):
    m.tubo([((0, 0, 0), .115, .095, (0, 0, 1)), ((0, 0, alto * .28), .145, .120, (0, 0, 1)), ((0, 0, alto * .66), .135, .112, (0, 0, 1)), ((0, 0, alto * .86), .075, .066, (0, 0, 1)), ((0, 0, alto * .93), .085, .075, (0, 0, 1))], 'pano', C['saco'], 9)
    m.bola((0, 0, alto * .90), (.078, .068, .040), 'liso', cor_boca, 8, 3, .45, 1.0)
    if m.nivel == 0: m.torno((0, 0, alto * .83), [(.076, 0), (.084, .012), (.076, .024)], 'palha', lados=8, tom=C['corda'])


@contextmanager
def parte_do_bicho(m, numero, ponto, nome):
    """A cabeca ou o rabo, que a tela mexe: o eixo diz para onde o bicho olha. `numero` 0: o bicho fica parado."""
    if numero == 0:
        yield
        return
    with m.parte(numero, m._m @ Vector(ponto), m._m.to_3x3() @ Vector((1, 0, 0)), nome): yield


def quadrupede(m, pelo, escuro, comp, alto, chifre, partes=(0, 0)):
    """Bode ou cavalo parado, olhando para o sul. `partes`: os numeros da cabeca e do rabo que se mexem."""
    k = alto
    t = comp
    with parte_do_bicho(m, partes[0], (0, -t * .34, k * .72), 'cabeca'): cabeca_do_bicho(m, pelo, escuro, t, k, chifre)
    with parte_do_bicho(m, partes[1], (0, t * .43, k * .78), 'rabo'):
        if chifre: m.vara((0, t * .43, k * .78), (0, t * .50, k * .86), k * .03, k * .012, 'liso', lados=4, tom=escuro)
        else: m.vara((0, t * .44, k * .78), (0, t * .54, k * .36), k * .04, k * .02, 'liso', lados=5, tom=escuro)
    w = (0, 0, 1)
    from gente import tubo_y
    tubo_y(m, [(Vector((0, -t * .42, k * .72)), k * .10, k * .13, w), (Vector((0, -t * .28, k * .68)), k * .16, k * .19, w), (Vector((0, t * .10, k * .66)), k * .18, k * .20, w), (Vector((0, t * .36, k * .70)), k * .14, k * .17, w), (Vector((0, t * .44, k * .72)), k * .05, k * .08, w)], 'liso', pelo, 8)
    for x in (-1, 1):
        for y in (-t * .28, t * .30):
            m.vara((k * .10 * x, y, k * .62), (k * .10 * x, y, 0), k * .050, k * .030, 'liso', lados=5 if m.nivel < 2 else 3, tom=mult(pelo, .85) if chifre else escuro, pontas=False)


def cabeca_do_bicho(m, pelo, escuro, t, k, chifre):
    from gente import tubo_y
    w = (0, 0, 1)
    tubo_y(m, [(Vector((0, -t * .36, k * .76)), k * .085, k * .13, w), (Vector((0, -t * .52, k * .98)), k * .060, k * .085, w)], 'liso', pelo, 6, Vector((0, -.6, .8)).normalized())
    tubo_y(m, [(Vector((0, -t * .47, k * 1.04)), k * .062, k * .075, w), (Vector((0, -t * .62, k * .98)), k * .055, k * .062, w), (Vector((0, -t * .76, k * .88)), k * .032, k * .036, w)], 'liso', pelo, 6, Vector((0, -.85, -.5)).normalized(), True)
    for x in (-1, 1):
        if chifre:
            m.vara((k * .035 * x, -t * .49, k * 1.09), (k * .10 * x, -t * .38, k * 1.26), k * .022, k * .006, 'liso', lados=4, tom=C['chifre'], pontas=False)
            if m.nivel < 2: m.vara((k * .06 * x, -t * .47, k * 1.05), (k * .17 * x, -t * .46, k * .98), k * .028, k * .008, 'liso', lados=4, tom=escuro, pontas=False)
        elif m.nivel < 2: m.vara((k * .03 * x, -t * .46, k * 1.10), (k * .04 * x, -t * .45, k * 1.20), k * .02, k * .004, 'liso', lados=4, tom=pelo, pontas=False)
    if chifre:
        if m.nivel < 2: m.vara((0, -t * .72, k * .88), (0, -t * .70, k * .74), k * .022, k * .004, 'liso', lados=4, tom=escuro, pontas=False)
    else:
        if m.nivel < 2: m.vara((0, -t * .33, k * .93), (0, -t * .47, k * 1.12), k * .035, k * .03, 'liso', lados=4, tom=escuro)
        if m.nivel < 2: m.torno((0, -t * .64, k * .93), [(k * .062, 0), (k * .064, k * .03)], 'couro', lados=6, tom=mult(COR['couro_escuro'], 1.0))


def arma(m, qual, giro=0.0, deita=True, z=.02):
    """A mesma arma da mao da tropa, deitada: quem ve a pilha reconhece quem vai usar."""
    antes = len(m.faces)
    with m.em(Matrix.Translation((0, 0, z)) @ Matrix.Rotation(giro, 4, 'Z') @ (Matrix.Rotation(math.pi / 2, 4, 'Y') @ Matrix.Rotation(math.pi / 2, 4, 'Z') if deita else Matrix.Identity(4)) @ Matrix.Translation(-P.PIVO[P.ARMA2 if qual == 'bodoque' else P.ARMA])):
        ferramenta(m, qual)
    m.faces = m.faces[:antes] + [f for f in m.faces[antes:] if f['obra'][0] != 2]
    for f in m.faces[antes:]: f['obra'] = (0, 9.0)


def feixe(m, qual, desloca):
    for i, (dy, g) in enumerate(((-.05, .06), (.02, -.05), (.08, .03)) if m.nivel < 2 else ((0, 0),)):
        with m.em(Matrix.Translation((desloca, dy, 0))): arma(m, qual, g, z=.03 + .022 * i)


def laminas(m, qual):
    """Tres laminas deitadas com o lado para cima, que e o que a camera ve: de pe, o aco sumia num risco preto. O facao e largo e
    de cabo de pau; a peixeira e fina, de cabo de osso, e uma delas vai na bainha de couro."""
    facao = qual == 'facao'
    comp, larga = (.30, .088) if facao else (.36, .046)
    n = 3 if m.nivel == 0 else 2
    for i, (y, g) in enumerate((((-.085, .10), (.005, -.08), (.095, .05)) if facao else ((-.070, .07), (.0, -.05), (.075, .04)))[:3 if m.nivel < 2 else 2]):
        z = .020 + .020 * i
        with peca(m, -.17 if facao else -.18, y, z, g):
            m.vara((-.055, 0, 0), (.055, 0, 0), .016, .014, 'liso', lados=5 if m.nivel < 2 else 3, tom=mult(COR['pau'], 1.35) if facao else COR['branco'])
            if m.nivel < 2: m.caixa(.050, .066, -.026, .026, -.012, .012, 'metal', tom=COR['latao'])
            embainhada = not facao and i == 1
            pts = [(.06 + comp * k / n, (.030 if facao else 0) * (k / n) ** 2, larga * (1 + (.18 if facao else -.12) * k / n) * (.30 if k == n else 1)) for k in range(n + 1)]
            for (xa, ya, la), (xb, yb, lb) in zip(pts, pts[1:]):
                q = [(xa, ya - la * .5, .004), (xb, yb - lb * .5, .004), (xb, yb + lb * .5, .004), (xa, ya + la * .5, .004)]
                # 'liso' e claro: a camada de metal devolve o ceu, e aqui nao ha ceu para devolver
                m.face(q, 'couro' if embainhada else 'liso', tom=mult(COR['vermelho'], 1.5) if embainhada else mult(COR['aco'], 1.12), normais=[(0, -.25, 1)] * 4)
            if m.nivel == 0 and not embainhada:
                fio = [(p[0], p[1] - p[2] * .5, .0055) for p in pts] + [(p[0], p[1] - p[2] * .26, .0055) for p in reversed(pts)]
                for k in range(n): m.face([fio[k], fio[k + 1], fio[2 * n - k], fio[2 * n + 1 - k]], 'liso', tom=mult(COR['aco'], 1.55), normais=[(0, -.5, 1)] * 4)


def gibao(m, reforcado):
    # de longe a cor separa os dois; de perto, a cruz de tiras cruas e as ombreiras de chapa
    c = mult(COR['couro'], .78) if reforcado else mult(COR['couro_claro'], 1.55)
    m.tubo([((0, 0, .0), .135, .085, (0, 0, 1)), ((0, 0, .10), .115, .072, (0, 0, 1)), ((0, 0, .22), .132, .078, (0, 0, 1)), ((0, 0, .275), .085, .055, (0, 0, 1)), ((0, 0, .29), .050, .042, (0, 0, 1))], 'couro', mult(c, 1.1), 9)
    for x in (-1, 1): m.vara((.115 * x, 0, .245), (.185 * x, -.01, .10), .042, .034, 'couro', lados=6, tom=mult(c, 1.0))
    if m.nivel == 0:
        for z in (.05, .11, .17, .23): m.bola((0, -.086, z), (.011, .008, .011), 'metal', COR['latao'], 5, 2)
        if reforcado:
            for x in (-1, 1):
                for z in (.07, .14, .21): m.bola((.062 * x, -.074, z), (.012, .009, .012), 'metal', COR['aco'], 5, 2)
    if reforcado:
        tira = mult(COR['branco'], .92)
        for x in (-1, 1):
            m.caixa(.105 * x - .034, .105 * x + .034, -.052, .052, .232, .262, 'liso', tom=mult(COR['aco'], 1.05), chanfro=.008 if m.nivel == 0 else 0)
            if m.nivel < 2:
                # a tira passa um tanto por fora do peito e das costas: a camera ve as costas quando ele carrega de lado
                for y, s in ((-.090, -1), (.090, 1)):
                    q = [(-.098 * x - .013, y, .055), (-.098 * x + .013, y, .055), (.062 * x + .013, y * .93, .245), (.062 * x - .013, y * .93, .245)]
                    m.face(q if s < 0 else list(reversed(q)), 'liso', tom=tira, normais=[(0, s, .4)] * 4)
    if reforcado: m.tubo([((0, 0, .055), .131, .083, (0, 0, 1)), ((0, 0, .088), .126, .080, (0, 0, 1))], 'couro', mult(COR['couro_escuro'], 1.0), 9)


def chapeu_solto(m):
    from gente import chapeu
    antes = len(m.faces)
    with m.em(Matrix.Scale(1.25, 4) @ Matrix.Translation((0, 0, -.838))): chapeu(m, 'couro', {'cor_chapeu': 'couro_claro'})
    for f in m.faces[antes:]: f['time'] = 0.0; f['tom'] = f['tom'] if f['mat'] != 14 else mult(COR['couro_escuro'], 1.1)


def montar(ident, nivel):
    m = Corpo('mercadoria-' + ident, nivel)
    n0 = nivel == 0
    if ident == 'tree_trunk':
        tora(m, 0, 0, .085, .74, .085)
        if nivel < 2: m.vara((.10, .02, .15), (.15, .07, .23), .022, .018, 'tronco', lados=5, tom=C['casca'])
    elif ident == 'timber':
        for i, (y, z, g) in enumerate(((-.065, .022, .02), (.065, .022, -.03), (0, .066, .05), (.03, .108, -.06))[:4 if nivel < 2 else 1]):
            with peca(m, 0, y if nivel < 2 else 0, z, g): m.caixa(-.32, .32, -.058 if nivel < 2 else -.12, .058 if nivel < 2 else .12, -.019, .019 if nivel < 2 else .08, 'tabua', tom=mult(C['tabua'], m.acaso(.86, 1.14)), chanfro=.007, eixo_u=(0, 1, 0))
    elif ident == 'stone':
        m.caixa(-.16, .13, -.11, .11, 0, .15, 'pedra_seca', tom=C['pedra'], chanfro=.028)
        with peca(m, -.02, .0, .15, .35): m.caixa(-.10, .12, -.08, .08, 0, .10, 'pedra_seca', tom=mult(C['pedra'], 1.12), chanfro=.024)
    elif ident == 'gold_ore': cesto(m, cor='cesto'); montinho(m, .15, .13, 9, .048, (C['pedra'], C['ouro'], C['ouro']))
    elif ident == 'gold':
        m.caixa(-.14, .14, -.095, .095, 0, .13, 'tabua', tom=mult(COR['couro'], 1.3), chanfro=.012)
        m.bola((0, 0, .12), (.118, .076, .055), 'metal', C['ouro'], 8, 3, .45, 1.0)
        if nivel < 2:
            for x in (-.09, .09): m.caixa(x - .012, x + .012, -.10, .10, 0, .134, 'metal', tom=COR['ferro'])
            with peca(m, 0, .098, .13, 0, -1.1): m.caixa(-.14, .14, 0, .19, -.014, .014, 'tabua', tom=mult(COR['couro'], 1.45), chanfro=.008)
        if n0:
            for i in range(6): m.torno((.075 * math.cos(i * 1.05), .05 * math.sin(i * 1.05), .148 + .012 * (i % 2)), [(.022, 0), (.022, .008), (0, .008)], 'metal', lados=7, tom=mult(C['ouro'], 1.2))
    elif ident == 'coal': cesto(m, cor='cesto_escuro'); montinho(m, .155, .13, 11, .050, (C['carvao'], mult(C['carvao'], 1.6)))
    elif ident == 'iron_ore': cesto(m, cor='cesto'); montinho(m, .155, .13, 10, .052, (C['minerio'], mult(C['minerio'], .7), mult(C['minerio'], 1.3)))
    elif ident == 'iron':
        for x, z in (((-.085, 0), (.085, 0), (0, .068)) if nivel < 2 else ((0, 0),)):
            k = 1 if nivel < 2 else 1.9
            m.face([(x - .052 * k, -.17, z), (x + .052 * k, -.17, z), (x + .036 * k, -.158, z + .066), (x - .036 * k, -.158, z + .066)], 'metal', tom=C['ferro'])
            m.face([(x + .052 * k, .17, z), (x - .052 * k, .17, z), (x - .036 * k, .158, z + .066), (x + .036 * k, .158, z + .066)], 'metal', tom=C['ferro'])
            for s in (-1, 1):
                q = [(x + .052 * k * s, -.17, z), (x + .052 * k * s, .17, z), (x + .036 * k * s, .158, z + .066), (x + .036 * k * s, -.158, z + .066)]
                m.face(q if s > 0 else list(reversed(q)), 'metal', tom=mult(C['ferro'], .9))
            m.face([(x - .036 * k, -.158, z + .066), (x + .036 * k, -.158, z + .066), (x + .036 * k, .158, z + .066), (x - .036 * k, .158, z + .066)], 'metal', tom=mult(C['ferro'], 1.25))
    elif ident == 'corn':
        cesto(m, .18, .13)
        m.bola((0, 0, .12), (.155, .155, .07), 'liso', mult(C['milho'], .75), 8, 3, .45, 1.0)
        if nivel < 2:
            for i in range(9 if n0 else 5):
                a = i * 2.4
                d = .11 * math.sqrt((i + .2) / 9)
                with peca(m, d * math.cos(a), d * math.sin(a), .165 + (.11 - d) * .5, a, 0, .25):
                    m.vara((-.075, 0, 0), (.06, 0, 0), .029, .015, 'liso', lados=6 if n0 else 4, tom=mult(C['milho'], m.acaso(.95, 1.25)))
                    if n0: m.vara((-.075, 0, 0), (-.13, .01, .02), .026, .006, 'folha', lados=4, tom=C['cana'], pontas=False)
    elif ident == 'grapes':
        for i, (y, z) in enumerate(((-.05, .03), (0, .03), (.05, .03), (-.025, .078), (.028, .078), (0, .12))[:6 if n0 else 4 if nivel == 1 else 2]):
            with peca(m, 0, y, z, m.acaso(-.04, .04)):
                m.vara((-.34, 0, 0), (.26, 0, 0), .026, .024, 'liso', lados=6 if n0 else 4, tom=mult(C['cana'], m.acaso(.85, 1.15)))
                if n0:
                    for x in (-.2, -.05, .1): m.vara((x, 0, 0), (x + .012, 0, 0), .030, .030, 'liso', lados=6, tom=mult(C['cana'], .6), pontas=False)
                if nivel < 2: m.vara((.26, 0, 0), (.40, m.acaso(-.05, .05), .05), .020, .002, 'folha', lados=4, tom=C['cana_ponta'], pontas=False)
        if nivel < 2:
            for x in (-.16, .12): m.vara((x, 0, .065), (x + .02, 0, .065), .098, .098, 'palha', lados=8, tom=C['corda'], pontas=False)
    elif ident == 'flour': saco(m, C['fuba'])
    elif ident == 'pigs': quadrupede(m, C['bode'], C['bode_escuro'], .46, .30, True)
    elif ident == 'horses': quadrupede(m, C['cavalo'], C['crina'], .92, .70, False)
    elif ident == 'skins':
        for i, (z, g) in enumerate(((0, .1), (.035, -.15), (.07, .2))[:3 if nivel < 2 else 1]):
            with peca(m, 0, 0, z, g): m.caixa(-.19, .19, -.13, .13, 0, .032 if nivel < 2 else .1, 'couro', tom=mult(C['cru'], 1.1 - .12 * i), chanfro=.012)
        if n0: m.caixa(-.02, .02, -.14, .14, 0, .115, 'palha', tom=C['corda'])
    elif ident == 'leather':
        for y, z in (((-.07, .068), (.07, .068), (0, .185)) if nivel < 2 else ((0, .09),)):
            r = .068 if nivel < 2 else .1
            m.vara((-.19, y, z), (.19, y, z), r, r, 'couro', lados=8, tom=mult(C['sola'], m.acaso(.85, 1.1)))
            if n0:
                for x in (-.1, .1): m.vara((x - .008, y, z), (x + .008, y, z), .073, .073, 'palha', lados=8, tom=C['corda'], pontas=False)
    elif ident == 'loaves':
        m.torno((0, 0, 0), [(.19, 0), (.20, .022), (.17, .026), (0, .024)], 'tabua', lados=12, tom=mult(C['tabua'], .8))
        for x, y in (((-.075, .02), (.078, -.02)) if nivel < 2 else ((0, 0),)):
            m.torno((x, y, .022), [(.076, 0), (.080, .03), (.062, .10), (.034, .125), (0, .13)] if nivel < 2 else [(.12, 0), (.06, .12), (0, .13)], 'liso', lados=10, tom=C['fuba'])
        if n0: m.torno((0, .10, .022), [(.045, 0), (.05, .03), (.03, .05), (0, .052)], 'liso', lados=8, tom=C['fuba'])
    elif ident == 'sausages':
        m.caixa(-.20, .20, -.12, .12, 0, .022, 'tabua', tom=mult(C['tabua'], .8), chanfro=.006)
        for i, (x, y, g) in enumerate(((-.085, .0, .15), (.085, .01, -.2), (0, .0, 1.5))[:3 if nivel < 2 else 1]):
            with peca(m, x if nivel < 2 else 0, y, .022 + (.045 if i == 2 else 0), g):
                m.caixa(-.085, .085, -.10, .10, 0, .042, 'liso', tom=mult(C['carne'], m.acaso(.9, 1.2)), chanfro=.016)
                if nivel < 2: m.caixa(-.085, .085, .070, .104, .004, .048, 'liso', tom=C['gordura'], chanfro=.01)
    elif ident == 'wine':
        with peca(m, 0, 0, .135):
            aneis = [(-.17, .095), (-.09, .125), (0, .134), (.09, .125), (.17, .095)]
            for (xa, ra), (xb, rb) in zip(aneis, aneis[1:]) if nivel < 2 else [((-.17, .11), (.17, .11))]: m.vara((xa, 0, 0), (xb, 0, 0), ra, rb, 'tabua', lados=10 if n0 else 6, tom=C['barril'], pontas=False)
            for s in (-1, 1):
                n = 10 if n0 else 6
                m.face([(.166 * s, .094 * math.cos(2 * math.pi * i / n) * s, .094 * math.sin(2 * math.pi * i / n)) for i in range(n)], 'tabua', tom=mult(C['barril'], 1.35))
            if nivel < 2:
                for x in (-.11, .11): m.vara((x - .013, 0, 0), (x + .013, 0, 0), .124, .124, 'metal', lados=10 if n0 else 6, tom=COR['ferro'], pontas=False)
            if n0: m.vara((0, 0, .125), (0, 0, .158), .018, .015, 'tronco', lados=6, tom=mult(COR['pau'], 1.2))
        for y in (-.07, .07): m.caixa(-.03, .03, y - .02, y + .02, 0, .03, 'tabua', tom=mult(COR['pau'], 1.0))
    elif ident == 'fish':
        cesto(m, .19, .06)
        for i, (y, z, g) in enumerate(((-.06, .075, .2), (.055, .078, -.15), (0, .115, .5))[:3 if nivel < 2 else 1]):
            with peca(m, 0, y, z, g):
                m.bola((0, 0, 0), (.135, .042, .036), 'metal', C['peixe'], 8 if n0 else 6, 4)
                m.bola((0, 0, .008), (.125, .034, .034), 'liso', C['peixe_costas'], 6, 3, .6, 1.0)
                if nivel < 2:
                    m.face([(.12, 0, .002), (.20, -.045, .004), (.18, 0, .003), (.20, .045, .004)], 'metal', tom=C['peixe_costas'], normais=[(0, 0, 1)] * 4)
    elif ident == 'hand_axe': laminas(m, 'facao')
    elif ident == 'sword': laminas(m, 'peixeira')
    elif ident == 'lance': feixe(m, 'aguilhada', -.14)
    elif ident == 'pike': feixe(m, 'ferrao', -.33)
    elif ident == 'longbow': feixe(m, 'bodoque', 0)
    elif ident == 'crossbow': feixe(m, 'bacamarte', -.10)
    elif ident == 'leather_armor': gibao(m, False)
    elif ident == 'iron_armor': gibao(m, True)
    elif ident == 'wooden_shield': chapeu_solto(m)
    elif ident == 'iron_shield':
        c = mult(COR['couro_escuro'], 1.35)
        m.bola((0, .02, .15), (.135, .075, .155), 'couro', c, 10, 5)
        if nivel < 2:
            for x in (-1, 1): m.vara((.10 * x, .02, .24), (.075 * x, .05, .33), .017, .015, 'couro', lados=4, tom=COR['couro_claro'])
        if n0:
            for i in range(8): m.bola((.088 * math.cos(i * .785), -.045, .15 + .10 * math.sin(i * .785)), (.013, .010, .013), 'metal', COR['latao'], 5, 2)
            m.torno((0, 0, 0), [(0, 0)], 'metal') if False else None
            m.bola((0, -.058, .15), (.035, .014, .035), 'metal', COR['latao'], 7, 3)
    else: raise ValueError(ident)
    return m


TODAS = ['tree_trunk', 'timber', 'stone', 'gold_ore', 'gold', 'coal', 'iron_ore', 'iron', 'corn', 'grapes', 'flour', 'pigs', 'skins', 'leather', 'horses', 'loaves', 'sausages', 'wine', 'fish',
         'hand_axe', 'sword', 'lance', 'pike', 'longbow', 'crossbow', 'leather_armor', 'iron_armor', 'wooden_shield', 'iron_shield']
