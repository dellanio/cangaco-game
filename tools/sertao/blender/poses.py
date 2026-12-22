"""O esqueleto da gente e do cavalo e os clipes, tudo por conta: maos e pes sao alvos no espaco e os ossos se resolvem por
cinematica inversa. E o que mantem o pe no chao durante o apoio e a mao na ferramenta durante o golpe.

Eixos do Blender: a pessoa olha para -y (sul); a direita dela e -x; z para cima. Uma unidade = uma celula.
Saida: por familia, uma textura de quadros (linhas) x ossos (tres texels por osso, as tres linhas da matriz de pele).
"""
import json
import math
import struct

from mathutils import Euler, Matrix, Vector

# ---- a gente
QUADRIL, TRONCO, CABECA, BRACO_D, ANTE_D, MAO_D, BRACO_E, ANTE_E, MAO_E, COXA_D, CANELA_D, PE_D, COXA_E, CANELA_E, PE_E, ARMA, ARMA2, CARGA = range(18)
NOMES = ['quadril', 'tronco', 'cabeca', 'bracoD', 'antebracoD', 'maoD', 'bracoE', 'antebracoE', 'maoE', 'coxaD', 'canelaD', 'peD', 'coxaE', 'canelaE', 'peE', 'arma', 'arma2', 'carga']
PIVO = [Vector(p) for p in (
    (0, 0, .42), (0, 0, .45), (0, .005, .715),
    (-.142, 0, .655), (-.168, .004, .528), (-.176, -.004, .405),
    (.142, 0, .655), (.168, .004, .528), (.176, -.004, .405),
    (-.056, 0, .42), (-.060, -.004, .235), (-.062, 0, .055),
    (.056, 0, .42), (.060, -.004, .235), (.062, 0, .055),
    (-.176, -.004, .405), (.176, -.004, .405), (0, .10, .66))]
# ---- o cavalo, com o cavaleiro na sela
H_CORPO, H_PESCOCO, H_CABECA, H_RABO = 18, 19, 20, 21
H_PERNAS = [(22, 23, 24), (25, 26, 27), (28, 29, 30), (31, 32, 33)]  # dianteira D, dianteira E, traseira D, traseira E
H_X, H_FRENTE, H_TRAS = .095, -.30, .30
PIVO_CAVALO = [Vector(p) for p in (
    (0, 0, .60), (0, -.36, .70), (0, -.55, .95), (0, .42, .72),
    (-H_X, H_FRENTE, .56), (-H_X, H_FRENTE + .01, .30), (-H_X, H_FRENTE, .07),
    (H_X, H_FRENTE, .56), (H_X, H_FRENTE + .01, .30), (H_X, H_FRENTE, .07),
    (-H_X, H_TRAS, .56), (-H_X, H_TRAS + .035, .31), (-H_X, H_TRAS, .07),
    (H_X, H_TRAS, .56), (H_X, H_TRAS + .035, .31), (H_X, H_TRAS, .07))]
SELA = Vector((0, .02, .84)) - PIVO[QUADRIL]

GRAU = math.pi / 180
T = Matrix.Translation


def rot(g):
    return Euler((g[0] * GRAU, g[1] * GRAU, g[2] * GRAU), 'XYZ').to_matrix().to_4x4()


def alinhar(de, para, polo=None):
    """A rotacao que leva a direcao `de` para `para`; com `polo`, sem torcer o membro."""
    return de.rotation_difference(para).to_matrix().to_4x4()


def dois_ossos(raiz, alvo, l1, l2, polo):
    """A articulacao do meio (joelho, cotovelo) que leva a ponta ao alvo, dobrada para o lado do polo."""
    d = alvo - raiz
    c = min(d.length, (l1 + l2) * 0.9995)
    d = d.normalized() if d.length > 1e-6 else Vector((0, 0, -1))
    a = (l1 * l1 - l2 * l2 + c * c) / (2 * c)
    h = math.sqrt(max(0.0, l1 * l1 - a * a))
    p = polo - d * polo.dot(d)
    p = p.normalized() if p.length > 1e-6 else Vector((0, -1, 0))
    return raiz + d * a + p * h, raiz + d * c


BASE = {
    'quadril': (0, 0, 0), 'giro': (0, 0, 0), 'tronco': (0, 0, 0), 'cabeca': (0, 0, 0),
    'maoD': (-.19, -.03, .41), 'maoE': (.19, -.03, .41), 'cotD': (-.4, .5, -.1), 'cotE': (.4, .5, -.1),
    'arma': (0, -.25, 1), 'arma2': (0, 0, 1),
    'peD': (-.066, 0, .055), 'peE': (.066, 0, .055), 'bicoD': 0, 'bicoE': 0, 'joelho': (0, -1, .12),
    'carga': (0, 0, 0), 'giroCarga': (0, 0, 0),
}


def pose(base=None, **k):
    p = dict(BASE if base is None else base)
    p.update(k)
    return p


def misturar(a, b, t):
    r = {}
    for k in a:
        r[k] = tuple(x + (y - x) * t for x, y in zip(a[k], b[k])) if isinstance(a[k], tuple) else a[k] + (b[k] - a[k]) * t
    return r


def chaves(t, quadros, laco=True):
    """Poses-chave [(instante, pose, suavidade)]. Suavidade 'golpe' acelera ate a chave; 'lisa' entra e sai macia."""
    q = sorted(quadros, key=lambda x: x[0])
    if laco: q = q + [(q[0][0] + 1, *q[0][1:])]
    for i in range(len(q) - 1):
        if q[i][0] <= t <= q[i + 1][0]:
            u = (t - q[i][0]) / max(1e-6, q[i + 1][0] - q[i][0])
            jeito = q[i + 1][2] if len(q[i + 1]) > 2 else 'lisa'
            u = u * u * u if jeito == 'golpe' else 1 - (1 - u) ** 2.2 if jeito == 'solta' else u * u * (3 - 2 * u)
            return misturar(q[i][1], q[i + 1][1], u)
    return q[-1][1] if t > q[-1][0] else q[0][1]


def ossos_da_pose(p, sela=None):
    """As 18 matrizes de mundo. `sela`: a matriz do lombo, quando a pessoa esta montada."""
    m = [None] * 18
    raiz = T(PIVO[QUADRIL] + Vector(p['quadril'])) @ rot(p['giro'])
    if sela is not None: raiz = sela @ raiz
    m[QUADRIL] = raiz
    m[TRONCO] = raiz @ T(PIVO[TRONCO] - PIVO[QUADRIL]) @ rot(p['tronco'])
    m[CABECA] = m[TRONCO] @ T(PIVO[CABECA] - PIVO[TRONCO]) @ rot(p['cabeca'])
    peito = m[TRONCO] @ T(-PIVO[TRONCO])  # leva um ponto dado "de pe" para o tronco inclinado
    giro = peito.to_3x3()
    for (ombro, cot, mao), alvo, polo in (((BRACO_D, ANTE_D, MAO_D), p['maoD'], p['cotD']), ((BRACO_E, ANTE_E, MAO_E), p['maoE'], p['cotE'])):
        r = peito @ PIVO[ombro]
        l1, l2 = (PIVO[cot] - PIVO[ombro]).length, (PIVO[mao] - PIVO[cot]).length
        meio, ponta = dois_ossos(r, peito @ Vector(alvo), l1, l2, giro @ Vector(polo))
        q1 = alinhar(giro @ (PIVO[cot] - PIVO[ombro]), meio - r) @ giro.to_4x4()
        q2 = alinhar(q1.to_3x3() @ (PIVO[mao] - PIVO[cot]), ponta - meio) @ q1
        m[ombro], m[cot], m[mao] = T(r) @ q1, T(meio) @ q2, T(ponta) @ q2
    raizes = m[QUADRIL] @ T(-PIVO[QUADRIL])
    for (coxa, canela, pe), alvo, bico in (((COXA_D, CANELA_D, PE_D), p['peD'], p['bicoD']), ((COXA_E, CANELA_E, PE_E), p['peE'], p['bicoE'])):
        r = raizes @ PIVO[coxa]
        l1, l2 = (PIVO[canela] - PIVO[coxa]).length, (PIVO[pe] - PIVO[canela]).length
        a = Vector(alvo) if sela is None else sela @ Vector(alvo)
        frente = Vector(p['joelho']) if sela is None else sela.to_3x3() @ Vector(p['joelho'])
        frente = Vector((frente.x + (alvo[0] * 4 if sela is not None else 0), frente.y, frente.z))
        meio, ponta = dois_ossos(r, a, l1, l2, frente)
        rg = m[QUADRIL].to_3x3()
        q1 = alinhar(rg @ (PIVO[canela] - PIVO[coxa]), meio - r) @ rg.to_4x4()
        q2 = alinhar(q1.to_3x3() @ (PIVO[pe] - PIVO[canela]), ponta - meio) @ q1
        chao = Matrix.Identity(4) if sela is None else sela.to_3x3().to_4x4()
        m[coxa], m[canela], m[pe] = T(r) @ q1, T(meio) @ q2, T(ponta) @ chao @ rot((bico, 0, p['giro'][2]))
    for osso, mao, d in ((ARMA, MAO_D, p['arma']), (ARMA2, MAO_E, p['arma2'])):
        m[osso] = T(m[mao].translation) @ giro.to_4x4() @ alinhar(Vector((0, 0, 1)), Vector(d).normalized())
    m[CARGA] = peito @ T(PIVO[CARGA] + Vector(p['carga'])) @ rot(p['giroCarga'])
    return m


# ---- passadas
def passo(t, passada, alto, apoio, x, y0=0.0, calcanhar=26):
    """O tornozelo num ciclo: no apoio anda para tras em linha reta e velocidade fixa; no ar volta por cima."""
    t %= 1
    curso = passada * apoio
    if t < apoio:
        u = t / apoio
        return (x, y0 - curso / 2 + curso * u, .055 + (max(0, u - .72) / .28) ** 2 * alto * .55), -calcanhar * (max(0, u - .62) / .38) ** 1.5 + 14 * max(0, 1 - u / .16)
    u = (t - apoio) / (1 - apoio)
    s = u * u * (3 - 2 * u)
    return (x, y0 + curso / 2 - curso * s, .055 + alto * math.sin(math.pi * min(1, u * .92 + .10)) * (1 - .25 * u)), -calcanhar * (1 - s) ** 1.4 + 14 * s


def andando(t, base, passada=.52, alto=.075, apoio=.58, balanco=.10, inclina=4, sobe=.010, bracos=True):
    d, bd = passo(t, passada, alto, apoio, -.052)
    e, be = passo(t + .5, passada, alto, apoio, .052)
    s, c2 = math.sin(2 * math.pi * t), math.cos(4 * math.pi * t)
    p = pose(base, peD=d, peE=e, bicoD=bd, bicoE=be)
    p['quadril'] = (base['quadril'][0] + .012 * math.sin(2 * math.pi * t + .9), base['quadril'][1], base['quadril'][2] - .034 - sobe * c2)
    p['giro'] = (0, 1.5 * s, 7 * math.cos(2 * math.pi * t))
    p['tronco'] = (base['tronco'][0] + inclina, base['tronco'][1], base['tronco'][2] - 12 * math.cos(2 * math.pi * t))
    p['cabeca'] = (base['cabeca'][0] - inclina * .7, 0, base['cabeca'][2] + 6 * math.cos(2 * math.pi * t))
    if bracos:
        k = math.cos(2 * math.pi * t)
        mD, mE = base['maoD'], base['maoE']
        if bracos in (True, 'D'): p['maoD'] = (mD[0], mD[1] + balanco * k, mD[2] + .02 * abs(k))
        if bracos in (True, 'E'): p['maoE'] = (mE[0], mE[1] - balanco * k, mE[2] + .02 * abs(k))
    return p


def marchando(t, base, bracos=True):
    """O passo de todo dia: a regra anda duas celulas por segundo, entao o corpo vai no passo apressado de quem tem servico."""
    p = andando(t, base, 1.12, .11, .35, .13, 7, -.012, bracos)
    p['quadril'] = (p['quadril'][0], p['quadril'][1], p['quadril'][2] - .030)
    return p


def correndo(t, base, bracos=True):
    p = andando(t, base, 1.50, .16, .26, .18, 15, -.024, bracos)
    p['quadril'] = (p['quadril'][0], p['quadril'][1], p['quadril'][2] - .032)
    return p


def carregando(t):
    p = andando(t, CARREGA, 1.02, .08, .38, .05, 4, -.006, 'E')
    p['quadril'] = (p['quadril'][0], p['quadril'][1], p['quadril'][2] - .030)
    return p


def respirando(t, base, quanto=1.0):
    s = math.sin(2 * math.pi * t)
    p = pose(base)
    p['quadril'] = (base['quadril'][0] + .006 * math.sin(2 * math.pi * t + 1), base['quadril'][1], base['quadril'][2] - .004 + .003 * s)
    p['tronco'] = (base['tronco'][0] - 1.2 * s * quanto, base['tronco'][1], base['tronco'][2])
    p['cabeca'] = (base['cabeca'][0] + .8 * s, 0, base['cabeca'][2] + 9 * math.sin(2 * math.pi * t * 1) * quanto)
    for k in ('maoD', 'maoE'): p[k] = (base[k][0], base[k][1], base[k][2] + .005 * s)
    return p


# ---- posturas de descanso por jeito de segurar
CIVIL = pose(arma=(0, -.30, 1))
CARREGA = pose(maoD=(-.13, -.02, .72), cotD=(-1, -.35, -.2), maoE=(.10, -.10, .56), tronco=(9, 0, 0), cabeca=(-7, 0, 0), arma=(0, -.3, 1))
LAMINA = pose(maoD=(-.20, -.10, .47), maoE=(.19, -.05, .43), arma=(-.10, -.75, .75), peD=(-.075, .03, .055), peE=(.07, -.035, .055), giro=(0, 0, -8), cabeca=(0, 0, 8))
HASTE = pose(maoD=(-.19, -.10, .50), maoE=(.18, -.04, .42), arma=(-.02, -.10, 1), peD=(-.075, .03, .055), peE=(.07, -.03, .055))
CANO = pose(maoD=(-.12, -.13, .47), maoE=(.07, -.20, .57), cotE=(.8, .1, -.5), arma=(.62, -.30, .62), peD=(-.075, .03, .055), peE=(.07, -.03, .055))
BODOQUE = pose(maoE=(.18, -.12, .50), maoD=(-.17, -.05, .43), arma2=(.05, -.35, 1), peD=(-.075, .03, .055), peE=(.07, -.03, .055))
REZA = pose(maoD=(-.05, -.14, .56), maoE=(.05, -.14, .56), arma=(0, -.2, 1))
MONTA = pose(peD=(-.155, -.045, .115), peE=(.155, -.045, .115), bicoD=6, bicoE=6, joelho=(0, -1, .5), maoE=(.045, -.17, .52), maoD=(-.19, -.08, .50), arma=(-.12, -.55, .85), tronco=(3, 0, 0))


def bater(t, base=CIVIL):
    """Machado, picareta, marreta: sobe por cima do ombro, desce com o corpo."""
    alto = pose(base, maoD=(-.06, .02, .84), maoE=(.03, .05, .78), arma=(.05, .85, .55), tronco=(-13, 0, -10), quadril=(0, .01, .01), cabeca=(6, 0, 6), peD=(-.08, .05, .055), peE=(.08, -.05, .055))
    baixo = pose(base, maoD=(-.03, -.27, .47), maoE=(.03, -.20, .45), arma=(0, -1, -.35), tronco=(31, 0, 5), quadril=(0, .035, -.05), cabeca=(-12, 0, 0), peD=(-.08, .05, .055), peE=(.08, -.05, .055))
    volta = pose(baixo, maoD=(-.04, -.24, .52), arma=(0, -1, -.05), tronco=(25, 0, 3))
    return chaves(t, [(0, alto), (.10, alto), (.34, baixo, 'golpe'), (.48, volta, 'solta'), (.60, volta)])


def cavar(t, base=CIVIL):
    """Enxada: puxa a terra para perto."""
    longe = pose(base, maoD=(-.05, -.24, .55), maoE=(.04, -.13, .62), arma=(0, -.80, -.62), tronco=(24, 0, 0), quadril=(0, .02, -.035), cabeca=(-8, 0, 0), peD=(-.08, .06, .055), peE=(.08, -.06, .055))
    alto = pose(longe, maoD=(-.05, -.20, .68), maoE=(.04, -.08, .62), arma=(0, -.95, .15), tronco=(8, 0, 0), quadril=(0, .01, -.01))
    perto = pose(longe, maoD=(-.05, -.13, .50), maoE=(.04, -.03, .60), arma=(0, -.62, -.80), tronco=(29, 0, 0), quadril=(0, .035, -.045))
    return chaves(t, [(0, alto), (.24, longe, 'golpe'), (.62, perto), (.74, perto)])


def martelar(t, base=CIVIL):
    """Golpes curtos na altura da parede."""
    a = pose(base, maoD=(-.15, -.06, .72), arma=(-.1, .25, 1), maoE=(.10, -.20, .55), tronco=(8, 0, -8), peD=(-.08, .04, .055), peE=(.08, -.04, .055))
    b = pose(a, maoD=(-.05, -.25, .58), arma=(.05, -1, .25), tronco=(15, 0, 6))
    return chaves(t, [(0, a), (.30, b, 'golpe'), (.42, b), (.75, a)])


def semear(t, base=CIVIL):
    a = pose(base, maoE=(.10, -.12, .50), maoD=(.05, -.15, .50), tronco=(12, 0, 14))
    b = pose(a, maoD=(-.27, -.18, .50), tronco=(14, 0, -16))
    return chaves(t, [(0, a), (.38, b, 'solta'), (.60, b)])


def colher(t, base=CIVIL):
    a = pose(base, maoD=(-.09, -.22, .42), maoE=(.09, -.22, .40), tronco=(34, 0, 0), quadril=(0, .045, -.05), cabeca=(-14, 0, 0), arma=(0, -.6, .3), peD=(-.08, .04, .055), peE=(.08, -.04, .055))
    b = pose(a, maoD=(-.13, -.12, .52), maoE=(.05, -.20, .48), tronco=(20, 0, 12), quadril=(0, .02, -.02))
    return chaves(t, [(0, a), (.45, b), (.60, b)])


def pescar(t, base=CIVIL):
    a = pose(base, maoD=(-.05, -.18, .52), maoE=(.05, -.12, .47), arma=(0, -.85, .60), tronco=(5, 0, 0), peD=(-.08, .04, .055), peE=(.08, -.04, .055))
    b = pose(a, maoD=(-.05, -.15, .57), arma=(0, -.65, .85), tronco=(-3, 0, 0))
    return chaves(t, [(0, a), (.55, a), (.70, b, 'solta'), (.85, a)])


def serrar(t, base=CIVIL):
    s = math.sin(2 * math.pi * t)
    return pose(base, maoD=(-.10, -.16 - .07 * s, .50 - .03 * s), maoE=(.12, -.20, .47), arma=(0, -1, -.25), tronco=(26 + 3 * s, 0, 4 * s), quadril=(0, .035, -.03), cabeca=(-8, 0, 0), peD=(-.08, .06, .055), peE=(.09, -.05, .055))


def comer(t, base=CIVIL):
    a = pose(base, maoD=(-.08, -.18, .52), maoE=(.08, -.16, .52))
    b = pose(a, maoD=(-.03, -.12, .72), cabeca=(10, 0, 0))
    return chaves(t, [(0, a), (.35, b), (.55, b)])


def cortar(t):
    """Facao: por cima do ombro direito e atravessado."""
    b = LAMINA
    arma = pose(b, maoD=(-.17, .05, .80), arma=(-.35, .75, .65), tronco=(-7, 0, -24), quadril=(0, .02, 0), giro=(0, 0, -14), peD=(-.08, .07, .055), peE=(.08, -.06, .055))
    corte = pose(b, maoD=(.05, -.27, .50), arma=(.55, -.80, -.10), maoE=(.22, .05, .50), tronco=(17, 0, 26), quadril=(0, -.045, -.03), giro=(0, 0, 10), peD=(-.08, .07, .055), peE=(.08, -.10, .055))
    return chaves(t, [(0, b), (.26, arma), (.34, arma), (.46, corte, 'golpe'), (.62, corte, 'solta')])


def estocar(t):
    b = pose(HASTE, maoD=(-.17, .02, .52), maoE=(.02, -.20, .56), arma=(.10, -1, .08), tronco=(8, 0, -22), peD=(-.08, .08, .055), peE=(.08, -.08, .055))
    tras = pose(b, maoD=(-.19, .12, .54), maoE=(-.02, -.12, .57), quadril=(0, .03, -.015), tronco=(3, 0, -30))
    vai = pose(b, maoD=(-.11, -.20, .56), maoE=(.06, -.28, .57), quadril=(0, -.055, -.035), tronco=(17, 0, -8), peE=(.08, -.15, .055))
    return chaves(t, [(0, b), (.24, tras), (.32, tras), (.44, vai, 'golpe'), (.58, vai, 'solta')])


def atirar_cano(t):
    b = CANO
    mira = pose(b, maoD=(-.09, -.10, .66), maoE=(.01, -.25, .67), cotD=(-1, .2, -.35), arma=(.03, -1, .02), tronco=(4, 0, -16), cabeca=(2, 8, 12), peD=(-.09, .08, .055), peE=(.08, -.07, .055))
    coice = pose(mira, maoD=(-.10, -.05, .68), maoE=(.01, -.20, .70), arma=(.03, -1, .22), tronco=(-6, 0, -18), quadril=(0, .02, 0))
    carga = pose(b, maoD=(.02, -.21, .60), maoE=(.09, -.17, .50), arma=(.35, -.25, .9), tronco=(12, 0, 6), cabeca=(12, 0, 0))
    return chaves(t, [(0, b), (.20, mira), (.42, mira), (.45, coice, 'solta'), (.54, mira), (.68, carga), (.86, carga)])


def atirar_bodoque(t):
    b = BODOQUE
    mira = pose(b, maoE=(.06, -.27, .64), maoD=(.02, -.20, .63), arma2=(.12, 0, 1), tronco=(2, 0, 26), cabeca=(0, 0, -22), peD=(-.09, .07, .055), peE=(.08, -.07, .055))
    puxa = pose(mira, maoD=(-.12, -.02, .67), cotD=(-1, .4, .05), tronco=(-2, 0, 22))
    solta = pose(mira, maoD=(-.17, .05, .66), tronco=(-1, 0, 18))
    return chaves(t, [(0, b), (.18, mira), (.40, puxa), (.50, puxa), (.53, solta, 'solta'), (.66, solta)])


def rodar_funda(t):
    a = 2 * math.pi * t * 3
    k = min(1, t / .1) * (1 if t < .66 else max(0, 1 - (t - .66) / .2))
    p = misturar(LAMINA, pose(LAMINA, maoD=(-.16 + .04 * math.cos(a), .02 + .05 * math.sin(a), .84), tronco=(-4, 0, -10)), k)
    p['arma'] = tuple(misturar({'v': LAMINA['arma']}, {'v': (math.cos(a), math.sin(a), .35)}, k)['v']) if t < .66 else (0, -1, .1)
    if .66 <= t: p['maoD'], p['tronco'] = tuple(misturar({'v': (-.02, -.26, .62)}, {'v': LAMINA['maoD']}, (t - .66) / .34)['v']), (14 * (1 - (t - .66) / .34), 0, 14 * (1 - (t - .66) / .34))
    return p


def reagir(t, base):
    r = pose(base, tronco=(-20, 6, 16), cabeca=(-14, 0, -8), quadril=(0, .05, -.03), maoE=(.24, .02, .56), peD=(-.09, .11, .055), peE=(.08, .0, .055))
    return chaves(t, [(0, base), (.22, r, 'solta'), (1, base)], laco=False)


def cair(t, base):
    """Joelhos cedem, gira e deita de costas. O ultimo quadro e o corpo no chao."""
    cede = pose(base, quadril=(.02, .04, -.14), tronco=(-14, 8, 10), cabeca=(-16, 0, 0), maoD=(-.26, .0, .50), maoE=(.25, -.02, .54), peD=(-.10, .03, .055), peE=(.09, -.03, .055))
    senta = pose(base, quadril=(.03, .16, -.30), giro=(-48, 0, 8), tronco=(-16, 0, 6), cabeca=(-10, 0, 0), maoD=(-.32, .02, .60), maoE=(.32, .0, .60), peD=(-.13, -.12, .06), peE=(.12, -.10, .06), bicoD=-30, bicoE=-30, arma=(-1, -.1, -.1))
    deita = pose(senta, quadril=(.03, .22, -.345), giro=(-86, 0, 10), tronco=(-3, 0, 3), cabeca=(4, 0, 18), maoD=(-.36, .05, .62), maoE=(.33, .08, .52), peD=(-.15, -.18, .05), peE=(.10, -.20, .05), bicoD=-70, bicoE=-62, arma=(-1, .3, .0))
    return chaves(t, [(0, base), (.26, cede, 'solta'), (.56, senta, 'golpe'), (.80, deita, 'golpe'), (1, deita)], laco=False)


def converter(t):
    a = pose(REZA, maoD=(-.13, -.14, .74), arma=(0, -.2, 1), cabeca=(6, 0, 0))
    b = pose(a, maoD=(-.13, -.20, .84), maoE=(.16, -.20, .66), tronco=(-6, 0, 0), cabeca=(-10, 0, 0))
    return chaves(t, [(0, a), (.4, b), (.7, b)])


# ---- cavalo
def cavalo(corpo=(0, 0, 0), giro=(0, 0, 0), pescoco=0.0, cabeca=0.0, rabo=(0, 0), pes=None, bicos=(0, 0, 0, 0), lado=0.0):
    return {'corpo': corpo, 'giro': giro, 'pescoco': pescoco, 'cabeca': cabeca, 'rabo': rabo, 'pes': pes, 'bicos': bicos, 'lado': lado}


def ossos_do_cavalo(c):
    p = PIVO_CAVALO
    m = [None] * 16
    corpo = T(p[0] + Vector(c['corpo'])) @ rot(c['giro'])
    m[0] = corpo
    lombo = corpo @ T(-p[0])
    m[1] = lombo @ T(p[1]) @ rot((c['pescoco'], 0, c['lado']))
    m[2] = m[1] @ T(p[2] - p[1]) @ rot((c['cabeca'], 0, c['lado'] * .4))
    m[3] = lombo @ T(p[3]) @ rot((c['rabo'][0], 0, c['rabo'][1]))
    for i in range(4):
        a, b, e = 4 + 3 * i, 5 + 3 * i, 6 + 3 * i
        r = lombo @ p[a]
        alvo = Vector(c['pes'][i]) if c['pes'] else p[e]
        polo = Vector((0, -1, 0)) if i < 2 else Vector((0, 1, 0))
        meio, ponta = dois_ossos(r, alvo, (p[b] - p[a]).length, (p[e] - p[b]).length, polo)
        g = lombo.to_3x3()
        q1 = alinhar(g @ (p[b] - p[a]), meio - r) @ g.to_4x4()
        q2 = alinhar(q1.to_3x3() @ (p[e] - p[b]), ponta - meio) @ q1
        m[a], m[b], m[e] = T(r) @ q1, T(meio) @ q2, T(ponta) @ rot((c['bicos'][i], 0, 0))
    return m, lombo


def cascos(t, passada, alto, apoio, fases):
    pes, bicos = [], []
    for i, f in enumerate(fases):
        x = PIVO_CAVALO[6 + 3 * i].x
        y = H_FRENTE if i < 2 else H_TRAS
        (px, py, pz), b = passo(t + f, passada, alto, apoio, x, y, 34)
        pes.append((px, py, pz + .015))
        bicos.append(b)
    return pes, tuple(bicos)


def montado(t, gente, andar='parado'):
    s = math.sin(2 * math.pi * t)
    if andar == 'parado':
        c = cavalo((0, 0, -.004 + .003 * s), (0, 0, 0), 4 + 3 * s, 4 * s, (6, 14 * math.sin(2 * math.pi * t)), lado=30 + 5 * s)
        dz, inc = 0, 0
    elif andar == 'trote':
        pes, b = cascos(t, .95, .13, .50, (0, .5, .5, 0))
        c = cavalo((0, 0, -.02 + .020 * math.cos(4 * math.pi * t)), (1.2 * math.cos(4 * math.pi * t), 0, 0), 6 + 4 * math.cos(4 * math.pi * t), -4, (24, 8 * s), pes, b, 10)
        dz, inc = .016 * math.cos(4 * math.pi * t + .7), 5
    else:
        pes, b = cascos(t, 1.75, .19, .30, (.12, 0, .62, .50))
        k = math.sin(2 * math.pi * t + .8)
        c = cavalo((0, 0, -.02 + .045 * k), (7 * math.cos(2 * math.pi * t + .8), 0, 0), 20 + 9 * k, -12, (52, 6 * s), pes, b, 5)
        dz, inc = .022 * k, 14
    ossos, lombo = ossos_do_cavalo(c)
    g = dict(gente)
    q = g['quadril']
    g['quadril'] = (q[0], q[1], q[2] + dz)
    g['tronco'] = (g['tronco'][0] + inc, g['tronco'][1], g['tronco'][2])
    return ossos_da_pose(g, lombo @ T(SELA)) + ossos


def montado_cai(t):
    """O cavalo ajoelha e tomba de lado; o cavaleiro cai com ele e fica ao lado."""
    u = min(1, t / .75)
    k = u * u * (3 - 2 * u)
    b = [(p.x + .16 * k * (1 if p.x > 0 else 1.5), p.y * (1 + .22 * k), .07 + .16 * k * (1 if p.x > 0 else .25)) for p in (PIVO_CAVALO[6 + 3 * i] for i in range(4))]
    ossos, lombo = ossos_do_cavalo(cavalo((.10 * k, 0, -.40 * k), (0, 82 * k, 0), 18 * k, 10 * k, (10, 0), b, (0, 0, 0, 0)))
    g = misturar(MONTA, pose(MONTA, tronco=(-18, 0, 20), maoD=(-.32, -.1, .70), maoE=(.30, -.05, .66), quadril=(-.08, -.02, -.02), arma=(-1, -.2, .1)), k)
    return ossos_da_pose(g, lombo @ T(SELA)) + ossos


def golpe_montado(t):
    a = pose(MONTA, maoD=(-.22, .04, .84), arma=(-.40, .55, .75), tronco=(-4, 0, -20))
    b = pose(MONTA, maoD=(-.27, -.20, .47), arma=(-.45, -.85, -.35), tronco=(20, -12, 12))
    return chaves(t, [(0, MONTA), (.28, a), (.36, a), (.48, b, 'golpe'), (.62, b, 'solta')])


# nome: (funcao de 0 a 1, quadros, segundos, em laco, instante do golpe ou None)
def _classe(nome, b, ataque, seg, golpe, bracos):
    return {
        f'{nome}.parado': (lambda t: respirando(t, b), 24, 3.4, True, None),
        f'{nome}.andar': (lambda t: andando(t, b, bracos=bracos), 24, 1.0, True, None),
        f'{nome}.marchar': (lambda t: marchando(t, b, bracos), 24, .56, True, None),
        f'{nome}.correr': (lambda t: correndo(t, b, bracos), 20, .5, True, None),
        f'{nome}.atacar': (ataque, 30, seg, True, golpe),
        f'{nome}.reagir': (lambda t: reagir(t, b), 12, .45, False, None),
        f'{nome}.cair': (lambda t: cair(t, b), 26, 1.1, False, None),
    }


PE = {
    'civil.parado': (lambda t: respirando(t, CIVIL), 24, 3.4, True, None),
    'civil.andar': (lambda t: andando(t, CIVIL), 24, 1.0, True, None),
    'civil.marchar': (lambda t: marchando(t, CIVIL), 24, .56, True, None),
    'civil.carregar': (carregando, 24, .5, True, None),
    'civil.segurar': (lambda t: respirando(t, CARREGA), 24, 3.4, True, None),
    'civil.reagir': (lambda t: reagir(t, CIVIL), 12, .45, False, None),
    'civil.cair': (lambda t: cair(t, CIVIL), 26, 1.1, False, None),
    'civil.bater': (bater, 30, 1.5, True, .34), 'civil.cavar': (cavar, 28, 1.6, True, .24), 'civil.martelar': (martelar, 20, .8, True, .30),
    'civil.semear': (semear, 24, 1.3, True, None), 'civil.colher': (colher, 24, 1.4, True, None), 'civil.pescar': (pescar, 30, 3.2, True, None),
    'civil.serrar': (serrar, 16, .9, True, None), 'civil.comer': (comer, 24, 1.8, True, None),
    **_classe('lamina', LAMINA, cortar, 1.0, .46, 'E'), **_classe('haste', HASTE, estocar, 1.0, .44, 'E'),
    **_classe('cano', CANO, atirar_cano, 2.0, .43, False), **_classe('bodoque', BODOQUE, atirar_bodoque, 1.6, .51, 'D'),
    'funda.atacar': (rodar_funda, 36, 1.4, True, .66), 'padre.converter': (converter, 30, 2.4, True, None),
}
MONTADO = {
    'monta.parado': (lambda t: montado(t, respirando(t, MONTA)), 24, 3.6, True, None),
    'monta.andar': (lambda t: montado(t, MONTA, 'trote'), 24, .8, True, None),
    'monta.correr': (lambda t: montado(t, MONTA, 'galope'), 20, .55, True, None),
    'monta.atacar': (lambda t: montado(t, golpe_montado(t)), 30, 1.0, True, .48),
    'monta.reagir': (lambda t: montado(t, reagir(t, MONTA) | {'peD': MONTA['peD'], 'peE': MONTA['peE'], 'quadril': (0, 0, 0)}), 12, .45, False, None),
    'monta.cair': (montado_cai, 26, 1.2, False, None),
}
PASSADA = {'andar': .52, 'marchar': 1.12, 'carregar': 1.02, 'correr': 1.50}
PASSADA_MONTADO = {'andar': .95, 'correr': 1.75}


def gravar(caminho, clipes, pivos, passadas, montar):
    """[tamanho do json][json][float16 rgba...]: uma linha por quadro; o ultimo quadro do laco repete o primeiro."""
    C = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
    Ci = C.inverted()
    volta = [T(-p) for p in pivos]
    tabela, linhas = {}, bytearray()
    n = 0
    for nome, (f, quadros, seg, laco, golpe) in clipes.items():
        tabela[nome] = {'de': n, 'quadros': quadros, 'segundos': seg, 'laco': laco}
        if golpe is not None: tabela[nome]['golpe'] = golpe
        jeito = nome.split('.')[1]
        if jeito in passadas: tabela[nome]['passada'] = passadas[jeito]
        for i in range(quadros + 1):
            t = i / quadros
            for m, v in zip(montar(f(t % 1 if laco else t)), volta):
                k = C @ m @ v @ Ci
                linhas += struct.pack('<12e', *k[0], *k[1], *k[2])
            n += 1
    texto = json.dumps({'ossos': len(pivos), 'linhas': n, 'clipes': tabela, 'pivos': [[round(p.x, 4), round(p.z, 4), round(-p.y, 4)] for p in pivos]}, separators=(',', ':')).encode()
    texto += b' ' * ((8 - (len(texto) + 4) % 8) % 8)
    with open(caminho, 'wb') as arq: arq.write(struct.pack('<I', len(texto)) + texto + bytes(linhas))
    return n


def gravar_tudo(pasta):
    a = gravar(f'{pasta}/pe.poses', PE, PIVO, PASSADA, ossos_da_pose)
    b = gravar(f'{pasta}/montado.poses', MONTADO, PIVO + PIVO_CAVALO, PASSADA_MONTADO, lambda m: m)
    return a, b


def conferir_apoio():
    """O pe apoiado anda para tras em velocidade fixa e na altura do chao: e a prova de que nao desliza."""
    ruim = []
    for nome, jeito in (('civil.andar', 'andar'), ('lamina.andar', 'andar'), ('civil.marchar', 'marchar'), ('haste.marchar', 'marchar'), ('civil.carregar', 'carregar'), ('lamina.correr', 'correr')):
        f, passada = PE[nome][0], PASSADA[jeito]
        apoio = {'andar': .58, 'marchar': .35, 'carregar': .38, 'correr': .26}[jeito]
        for i in range(1, 12):
            t0, t1 = apoio * i / 14, apoio * (i + 1) / 14
            a, b = ossos_da_pose(f(t0))[PE_D].translation, ossos_da_pose(f(t1))[PE_D].translation
            erro = abs((b.y - a.y) - passada * (t1 - t0))
            if erro > .004: ruim.append(f'{nome} t={t0:.2f} desliza {erro:.4f}')
    return ruim
