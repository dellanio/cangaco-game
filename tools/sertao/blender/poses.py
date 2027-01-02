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


def no_plano(u, normal):
    """A base de um osso do braco: ao longo dele e no plano do cotovelo. E o que impede o antebraco de torcer sozinho."""
    u = u.normalized()
    n = (normal - u * normal.dot(u)).normalized()
    return Matrix((u, n, u.cross(n))).transposed()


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
    'maoD': (-.19, -.03, .41), 'maoE': (.19, -.03, .41), 'cotD': (-.5, .35, -.45), 'cotE': (.5, .35, -.45),
    'arma': (0, -.25, 1), 'arma2': (0, 0, 1), 'volta2': 0,
    'peD': (-.066, 0, .055), 'peE': (.066, 0, .055), 'bicoD': 0, 'bicoE': 0, 'joelho': (0, -1, .12),
    'carga': (0, 0, 0), 'giroCarga': (0, 0, 0),
}


def pose(base=None, **k):
    p = dict(BASE if base is None else base)
    p.update(k)
    return p


def em_arco(ombro, a, b, t):
    """A mao vai de `a` a `b` girando em volta do ombro: em linha reta ela passaria rente a ele e o cotovelo estalaria."""
    u, v = Vector(a) - ombro, Vector(b) - ombro
    if min(u.length, v.length) < .03 or u.angle(v) < .01: return tuple(x + (y - x) * t for x, y in zip(a, b))
    lado = Vector((0, -1, 0)) - u.normalized() * -u.normalized().y  # quando as duas se opoem, a volta e pela frente
    return tuple(ombro + u.normalized().slerp(v.normalized(), t, lado.normalized()) * (u.length + (v.length - u.length) * t))


def misturar(a, b, t):
    r = {}
    for k in a:
        if k in ('maoD', 'maoE'):
            r[k] = em_arco(PIVO[BRACO_D if k == 'maoD' else BRACO_E], a[k], b[k], t)
            continue
        r[k] = tuple(x + (y - x) * t for x, y in zip(a[k], b[k])) if isinstance(a[k], tuple) else a[k] + (b[k] - a[k]) * t
    return r


def chaves(t, quadros, laco=True):
    """Poses-chave [(instante, pose, suavidade)]. Suavidade 'golpe' acelera ate a chave e para nela; 'corta' acelera
    ate a chave e 'solta' sai dela na mesma velocidade, freando; 'lisa' entra e sai macia."""
    q = sorted(quadros, key=lambda x: x[0])
    if laco: q = q + [(q[0][0] + 1, *q[0][1:])]
    for i in range(len(q) - 1):
        if q[i][0] <= t <= q[i + 1][0]:
            u = (t - q[i][0]) / max(1e-6, q[i + 1][0] - q[i][0])
            jeito = q[i + 1][2] if len(q[i + 1]) > 2 else 'lisa'
            u = u * u * u if jeito == 'golpe' else u ** 2.2 if jeito == 'corta' else 1 - (1 - u) ** 2.2 if jeito == 'solta' else u * u * (3 - 2 * u)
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
        solto = (PIVO[mao] - PIVO[ombro]).cross(Vector(BASE['cotD' if ombro == BRACO_D else 'cotE']))
        dobra = (ponta - r).cross(meio - r)
        q1 = (no_plano(meio - r, dobra) @ no_plano(PIVO[cot] - PIVO[ombro], solto).transposed()).to_4x4()
        q2 = (no_plano(ponta - meio, dobra) @ no_plano(PIVO[mao] - PIVO[cot], solto).transposed()).to_4x4()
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
        m[coxa], m[canela], m[pe] = T(r) @ q1, T(meio) @ q2, T(ponta) @ chao @ rot((bico, 0, 0))  # o quadril gira, o pe apoiado nao: girar com ele e escorregar
    # `volta2` gira o arco em volta da vara dele: com o ombro para a frente, a corda continua atras da mao
    for osso, mao, d, volta in ((ARMA, MAO_D, p['arma'], 0), (ARMA2, MAO_E, p['arma2'], p['volta2'])):
        m[osso] = T(m[mao].translation) @ giro.to_4x4() @ alinhar(Vector((0, 0, 1)), Vector(d).normalized()) @ rot((0, 0, volta))
    m[CARGA] = peito @ T(PIVO[CARGA] + Vector(p['carga'])) @ rot(p['giroCarga'])
    return m


# ---- passadas
# a sola vista do tornozelo: onde estao a ponta e o calcanhar, e a altura do tornozelo com o pe chato
SOLA = (-.094, .040, .055)
CASCO = (-.055, .031, .070)


def rolar(graus, sola):
    """Com a ponta para baixo o pe se apoia nela; com a ponta para cima, no calcanhar. Devolve quanto o tornozelo anda e a que
    altura fica para esse ponto de apoio nao sair do lugar nem entrar no chao."""
    a = graus * GRAU
    y = sola[0] if a > 0 else sola[1]
    return y - (y * math.cos(a) + sola[2] * math.sin(a)), sola[2] * math.cos(a) - y * math.sin(a)


def passo(t, passada, alto, apoio, x, y0=0.0, saida=26, chegada=14, sola=SOLA):
    """O tornozelo num ciclo. No apoio, o ponto que pisa anda para tras em velocidade fixa: chega de calcanhar, assenta e sai pela
    ponta. No ar volta por cima. A rotacao positiva abaixa a ponta."""
    t %= 1
    curso = passada * apoio
    if t < apoio:
        u = t / apoio
        graus = saida * (max(0, u - .60) / .40) ** 1.6 - chegada * max(0, 1 - u / .20) ** 1.4
        dy, z = rolar(graus, sola)
        return (x, y0 - curso / 2 + curso * u + dy, z), graus
    u = (t - apoio) / (1 - apoio)
    s = u * u * (3 - 2 * u)
    graus = saida * (1 - s) ** 1.4 - chegada * s
    dy, z = rolar(graus, sola)
    return (x, y0 + curso / 2 - curso * s + dy, z + alto * math.sin(math.pi * u) * (1.12 - .3 * u)), graus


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
# parado, cada papel tem o porte dele: e isso, com o chapeu e a arma, que se le de longe (K-ARTE-SILHUETA-POR-ARMA)
DE_PE = {

    'lamina': pose(LAMINA, quadril=(0, 0, -.035), maoD=(-.27, -.13, .50), maoE=(.26, -.06, .50), cotE=(1, .4, 0), arma=(-.80, -.55, .35), peD=(-.125, .05, .055), peE=(.12, -.06, .055), tronco=(7, 0, 0)),
    'haste': pose(HASTE, maoD=(-.22, -.10, .56), arma=(-.24, -.06, 1), maoE=(.15, -.02, .42), peD=(-.055, .0, .055), peE=(.055, -.01, .055), tronco=(-2, 0, 0)),
    'cano': pose(CANO, maoD=(-.16, -.15, .50), maoE=(.12, -.17, .52), arma=(1, -.10, .10), peD=(-.09, .04, .055), peE=(.09, -.04, .055)),
    'bodoque': pose(BODOQUE, quadril=(0, .02, -.115), tronco=(16, 0, 6), cabeca=(-12, 0, -4), maoE=(.17, -.22, .54), arma2=(.10, -.10, 1), maoD=(-.13, -.14, .45), peD=(-.09, .13, .055), peE=(.08, -.11, .055)),
}
REZA = pose(maoD=(-.05, -.14, .56), maoE=(.05, -.14, .56), arma=(0, -.2, 1))
MONTA = pose(peD=(-.155, -.045, .115), peE=(.155, -.045, .115), bicoD=6, bicoE=6, joelho=(0, -1, .5), maoE=(.045, -.17, .52), maoD=(-.19, -.08, .50), arma=(-.12, -.55, .85), tronco=(3, 0, 0))


def bater(t, base=CIVIL):
    """Machado, picareta, marreta: sobe por cima do ombro, desce com o corpo."""
    base = pose(base, cotD=(-1, .2, -.1), cotE=(.3, .5, -1))
    alto = pose(base, maoD=(-.06, .02, .84), maoE=(.03, .05, .78), arma=(.05, .85, .55), tronco=(-13, 0, -10), quadril=(0, .01, .01), cabeca=(6, 0, 6), peD=(-.08, .05, .055), peE=(.08, -.05, .055))
    baixo = pose(base, maoD=(-.03, -.27, .47), maoE=(.03, -.20, .45), arma=(0, -1, -.35), tronco=(31, 0, 5), quadril=(0, .035, -.05), cabeca=(-12, 0, 0), peD=(-.08, .05, .055), peE=(.08, -.05, .055))
    volta = pose(baixo, maoD=(-.04, -.24, .52), arma=(0, -1, -.05), tronco=(25, 0, 3))
    return chaves(t, [(0, alto), (.10, alto), (.38, baixo, 'corta'), (.50, volta, 'solta'), (.62, volta)])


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
    return chaves(t, [(0, a), (.34, b, 'corta'), (.44, b), (.80, a)])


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


# A regra bate a cada tres passos: um golpe inteiro nao cabe em 0,3 s sem virar tremor. Por isso a arma branca anda em ida e
# volta, e pega nas duas: cada volta do clipe tem dois golpes, e a arma nunca para nem recomeca.
def ida_e_volta(t, a, ida, b, volta):
    return chaves(t, [(0, a), (.25, ida, 'corta'), (.5, b, 'solta'), (.75, volta, 'corta'), (1, a, 'solta')], laco=False)


def cortar(t):
    """Facao: desce atravessado da direita para a esquerda e volta subindo de reves."""
    pes = dict(peD=(-.08, .07, .055), peE=(.08, -.09, .055))
    a = pose(LAMINA, maoD=(-.27, -.12, .59), arma=(-.75, .30, .60), maoE=(.17, -.09, .50), tronco=(2, 0, -28), quadril=(0, .01, -.01), giro=(0, 0, -10), **pes)
    ida = pose(LAMINA, maoD=(-.11, -.19, .56), arma=(.05, -1, .02), maoE=(.20, -.02, .48), tronco=(13, 0, 2), quadril=(0, -.03, -.02), **pes)
    b = pose(LAMINA, maoD=(-.04, -.17, .53), arma=(.90, -.45, -.12), maoE=(.21, .03, .50), tronco=(11, 0, 28), quadril=(0, -.02, -.025), giro=(0, 0, 8), **pes)
    volta = pose(ida, maoD=(-.12, -.19, .59), arma=(-.10, -1, .22), tronco=(9, 0, -2))
    return ida_e_volta(t, a, ida, b, volta)


def estocar(t):
    """Aguilhada e ferrao: duas estocadas por volta, uma na altura do peito e outra na da barriga."""
    pes = dict(peD=(-.08, .08, .055), peE=(.08, -.11, .055))
    a = pose(HASTE, maoD=(-.19, .03, .55), maoE=(.01, -.13, .59), arma=(.10, -1, .06), tronco=(5, 0, -24), quadril=(0, .02, -.02), **pes)
    ida = pose(a, maoD=(-.13, -.12, .56), maoE=(.05, -.20, .60), arma=(.08, -1, .10), tronco=(15, 0, -9), quadril=(0, -.045, -.035))
    b = pose(a, maoD=(-.19, .03, .57), maoE=(.01, -.13, .58), arma=(.10, -1, -.06))
    volta = pose(ida, maoD=(-.13, -.12, .57), maoE=(.05, -.20, .57), arma=(.08, -1, -.12), tronco=(17, 0, -9))
    return ida_e_volta(t, a, ida, b, volta)


def no_rumo(volta, sobe=.02):
    """A arma reta para a frente do corpo quando o tronco esta torcido `volta` graus para a direita."""
    return (math.sin(volta * GRAU), -math.cos(volta * GRAU), sobe)


def atirar_cano(t):
    """Bacamarte: ergue, firma a mira, o tiro sai em .5, o coice, e baixa para socar a carga."""
    b = CANO
    # o ombro esquerdo vai a frente; o cano desconta a volta do tronco e aponta para onde o corpo olha
    mira = pose(b, maoD=(-.09, -.10, .66), maoE=(-.02, -.22, .67), cotD=(-1, .2, -.35), arma=no_rumo(24), tronco=(4, 0, -24), cabeca=(2, 8, 20), peD=(-.09, .08, .055), peE=(.08, -.07, .055))
    coice = pose(mira, maoD=(-.10, -.05, .68), maoE=(.01, -.20, .70), arma=no_rumo(26, .22), tronco=(-6, 0, -26), quadril=(0, .02, 0))
    carga = pose(b, maoD=(.02, -.21, .60), maoE=(.09, -.17, .50), arma=(.35, -.25, .9), tronco=(12, 0, 6), cabeca=(12, 0, 0), peD=(-.09, .08, .055), peE=(.08, -.07, .055))
    return chaves(t, [(0, carga), (.28, mira), (.50, mira), (.57, coice, 'solta'), (.82, carga)])


def atirar_bodoque(t):
    """Bodoque: encaixa, puxa, solta em .5 e busca a pelota na bolsa sem baixar o arco."""
    b = BODOQUE
    # o ombro esquerdo vai a frente, como em quem atira de arco: a mao do arco fica no rumo do alvo
    mira = pose(b, maoE=(.15, -.235, .65), maoD=(.02, -.17, .64), cotD=(-1, .45, .0), arma2=(.10, 0, 1), volta2=32, tronco=(2, 0, -32), cabeca=(0, 0, 28), peD=(-.09, .07, .055), peE=(.08, -.07, .055))
    puxa = pose(mira, maoD=(-.06, -.07, .68), cotD=(-1, .5, .05), tronco=(-2, 0, -34), volta2=34)
    solta = pose(mira, maoD=(-.12, -.05, .69), cotD=(-1, .5, .05), tronco=(-1, 0, -36), volta2=36)
    bolsa = pose(mira, maoD=(-.16, -.09, .53), cotD=(-1, .45, -.05), maoE=(.14, -.22, .58), tronco=(5, 0, -22), volta2=22, cabeca=(6, 0, 16))
    return chaves(t, [(0, mira), (.30, puxa), (.50, puxa), (.58, solta, 'solta'), (.80, bolsa)])


def rodar_funda(t):
    """Funda: duas voltas e tres quartos por cima da cabeca e solta em .66, com o braco ja indo para a frente."""
    solta, voltas = .66, 2.75
    a = 2 * math.pi * voltas * min(t, solta) / solta
    macio = lambda u: (lambda k: k * k * (3 - 2 * k))(max(0, min(1, u)))
    entra, lanca, desce = macio(t / .26), macio((t - .52) / .24), macio((t - .76) / .24)
    gira = pose(LAMINA, cotD=(-1, .1, -.2), maoD=(-.16 + .04 * math.cos(a), .02 + .05 * math.sin(a), .84), tronco=(-4, 0, -10), arma=(math.cos(a), math.sin(a), .35))
    frente = pose(LAMINA, cotD=(-1, .1, -.2), maoD=(-.05, -.22, .64), tronco=(14, 0, 14), arma=(0, -1, .10))
    p = misturar(misturar(LAMINA, gira, entra), frente, lanca)
    if t < solta: p['arma'] = misturar(LAMINA, gira, entra)['arma']
    return misturar(p, LAMINA, desce)


def reagir(t, base):
    solto = misturar(base, pose(base, maoE=(.24, .02, .56)), .45)['maoE']
    r = pose(base, tronco=(-20, 6, 16), cabeca=(-14, 0, -8), quadril=(0, .05, -.03), maoE=solto, peD=(-.09, .11, .055), peE=(.08, .0, .055))
    return chaves(t, [(0, base), (.32, r, 'solta'), (1, base)], laco=False)


def cair(t, base):
    """Joelhos cedem, gira e deita de costas. O ultimo quadro e o corpo no chao: a mao direita ao lado, a esquerda sobre o peito."""
    cede = pose(base, quadril=(.02, .04, -.14), tronco=(-14, 8, 10), cabeca=(-16, 0, 0), maoD=(-.26, .0, .50), maoE=(.25, -.02, .54), peD=(-.10, .03, .055), peE=(.09, -.03, .055))
    senta = pose(base, cotD=(-.2, 1, .2), cotE=(.2, 1, .2), quadril=(.03, .16, -.30), giro=(-48, 0, 8), tronco=(-16, 0, 6), cabeca=(-10, 0, 0), maoD=(-.25, .02, .46), maoE=(.24, -.10, .56), peD=(-.13, -.12, .06), peE=(.12, -.10, .06), bicoD=-30, bicoE=-30, arma=(-1, -.1, -.1))
    deita = pose(senta, quadril=(.03, .22, -.345), giro=(-86, 0, 10), tronco=(-3, 0, 3), cabeca=(4, 0, 18), cotD=(-1, .5, 0), cotE=(1, .2, -.2), maoD=(-.225, .035, .425), maoE=(.01, -.115, .55), peD=(-.15, -.18, .05), peE=(.10, -.20, .05), bicoD=-70, bicoE=-62, arma=(-.45, .12, -1))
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
        p, b = passo(t + f, passada, alto, apoio, x, y, 34, 14, CASCO)
        pes.append(p)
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
        # a frente baixa enquanto as maos do cavalo pisam, a garupa enquanto pisam os pes; no meio, ele voa
        pes, b = cascos(t, 1.75, .19, .28, (.12, 0, .62, .50))
        pisa = 2 * math.pi * (t - .08)
        k = -math.cos(2 * pisa)
        c = cavalo((0, 0, -.055 + .020 * k), (5.5 * math.cos(pisa), 0, 0), 20 + 9 * k, -12, (52, 6 * s), pes, b, 5)
        dz, inc = .022 * k, 14
    ossos, lombo = ossos_do_cavalo(c)
    g = dict(gente)
    q = g['quadril']
    g['quadril'] = (q[0], q[1], q[2] + dz)
    g['tronco'] = (g['tronco'][0] + inc, g['tronco'][1], g['tronco'][2])
    return ossos_da_pose(g, lombo @ T(SELA)) + ossos


def montado_cai(t):
    """O cavalo ajoelha e tomba de lado; o cavaleiro cai com ele e fica ao lado."""
    u = min(1, t / .85)
    k = u * u * (3 - 2 * u)
    b = [(p.x + .16 * k * (1 if p.x > 0 else 1.5), p.y * (1 + .22 * k), .07 + .16 * k * (1 if p.x > 0 else .25)) for p in (PIVO_CAVALO[6 + 3 * i] for i in range(4))]
    ossos, lombo = ossos_do_cavalo(cavalo((.10 * k, 0, -.40 * k), (0, 82 * k, 0), 18 * k, 10 * k, (10, 0), b, (0, 0, 0, 0)))
    g = misturar(MONTA, pose(MONTA, tronco=(-18, 0, 20), maoD=(-.32, -.1, .70), maoE=(.30, -.05, .66), quadril=(-.08, -.02, -.02), arma=(-1, -.2, .1)), k)
    return ossos_da_pose(g, lombo @ T(SELA)) + ossos


def golpe_montado(t):
    """Do alto da sela, sempre do lado direito do cavalo: desce cortando para a frente e volta de reves."""
    sela = pose(MONTA, cotD=(-.1, .9, -.5))
    a = pose(sela, maoD=(-.28, -.02, .68), arma=(-.55, .50, .70), tronco=(-2, 0, -24))
    ida = pose(sela, maoD=(-.27, -.11, .55), arma=(-1, -.35, -.22), tronco=(10, -8, -4))
    b = pose(sela, maoD=(-.20, -.19, .54), arma=(-.30, -1, .02), tronco=(17, -8, 10))
    volta = pose(sela, maoD=(-.27, -.11, .59), arma=(-1, -.35, .12), tronco=(8, -5, -4))
    return ida_e_volta(t, a, ida, b, volta)


# nome: (funcao de 0 a 1, quadros, segundos, em laco, instante do golpe ou None, golpes por volta)
# Os segundos dos golpes sao a cadencia da regra (data/combat.json x a escala de combate): a tela estica ou aperta o clipe para o
# golpe pegar no passo certo, e o teste mede a velocidade dos ossos nesse ritmo.
def _classe(nome, b, ataque, seg, golpe, bracos):
    return {
        f'{nome}.parado': (lambda t: respirando(t, DE_PE[nome]), 24, 3.4, True, None),
        f'{nome}.andar': (lambda t: andando(t, b, bracos=bracos), 24, 1.0, True, None),
        f'{nome}.marchar': (lambda t: marchando(t, b, bracos), 24, .56, True, None),
        f'{nome}.correr': (lambda t: correndo(t, b, bracos), 20, .5, True, None),
        f'{nome}.atacar': (ataque, 30, seg, True, golpe),
        f'{nome}.reagir': (lambda t: reagir(t, b), 12, .45, False, None),
        f'{nome}.cair': (lambda t: cair(t, b), 26, 1.1, False, None),
    }


def amassar(t):
    """Erguer, dobrar e comprimir a massa com o peso dos dois braços."""
    a = pose(CIVIL, maoD=(-.095,-.17,.68), maoE=(.085,-.17,.68),
             tronco=(7,0,-3), cabeca=(-7,0,0))
    b = pose(a, maoD=(-.085,-.245,.422), maoE=(.085,-.245,.422), tronco=(27,0,0), quadril=(0,.03,-.05))
    c = pose(b, maoD=(-.07,-.29,.406), maoE=(.075,-.29,.407), tronco=(34,0,3))
    d = pose(a, maoD=(-.12,-.13,.52), maoE=(.10,-.14,.54), tronco=(18,0,-7))
    dobra = pose(c, maoD=(-.105,-.21,.46), maoE=(.055,-.16,.48), tronco=(23,0,-8))
    return chaves(t, [(0,a),(.30,b,'golpe'),(.47,c),(.61,dobra),(.72,d),(.95,a)])


def alimentar(t):
    """Apanhar o feixe de um lado e soltá-lo no cocho com os dois braços."""
    a = pose(CIVIL, maoD=(-.22,-.11,.41), maoE=(-.08,-.14,.43), tronco=(29,0,-24))
    b = pose(a, maoD=(-.11,-.18,.68), maoE=(.08,-.20,.68), tronco=(5,0,0))
    c = pose(b, maoD=(-.08,-.34,.49), maoE=(.10,-.32,.45), tronco=(27,0,10))
    d = pose(c, maoD=(-.13,-.35,.38), maoE=(.13,-.34,.40), tronco=(32,0,12), cabeca=(-10,0,-9))
    observa = pose(a, maoD=(-.12,-.20,.45), maoE=(.15,-.15,.46), tronco=(9,0,7), cabeca=(-6,0,13))
    return chaves(t, [(0,a),(.32,b),(.55,c),(.69,d),(.84,observa),(.92,observa)])


def talhar(t, altura, alcance, volta, ombro):
    """O cabo passa pela frente na descida, com breve contato antes do recuo."""
    base = pose(CIVIL, cotD=(-1,.2,-.1),cotE=(.3,.5,-1),peD=(-.085,.05,.055),peE=(.085,-.05,.055))
    alto = pose(base,maoD=(-.09,-.035,ombro),maoE=(.015,-.08,ombro-.09),
                arma=(-.10,.35,.94),tronco=(-8,0,-volta),cabeca=(6,0,volta/2))
    meio = pose(alto,maoD=(-.055,-.22,.74),maoE=(.04,-.165,.65),arma=(0,-.87,.51),tronco=(6,0,-3))
    bate = pose(base,maoD=(-.04,-alcance,altura),maoE=(.025,-alcance+.091,altura+.025),
                arma=(0,-1,-.29),tronco=(29,0,6),quadril=(0,.03,-.045),cabeca=(-10,0,0))
    tira = pose(bate,maoD=(-.065,-.21,altura+.06),maoE=(.055,-.14,altura+.085),arma=(0,-1,.04),tronco=(19,0,10))
    return chaves(t,[(0,alto),(.14,alto),(.275,meio),(.43,bate,'corta'),(.50,bate),(.67,tira),(.82,meio)])


def conduzir(t):
    """O serrador guia a tora para a direita e volta sem passar a mão no disco."""
    a=pose(CIVIL,maoD=(-.21,-.28,.408),maoE=(.025,-.285,.412),tronco=(23,0,-11),cabeca=(-7,0,4))
    b=pose(a,maoD=(-.04,-.28,.408),maoE=(.225,-.28,.408),tronco=(26,0,12))
    c=pose(b,maoD=(-.08,-.19,.51),maoE=(.15,-.20,.49),tronco=(13,0,6))
    return chaves(t,[(0,a),(.51,b),(.60,b),(.74,c),(.94,a)])


def lavar(t):
    """Balanço da bateia e inspeção do fundo."""
    a=2*math.pi*t
    d=.038*math.sin(a)
    return pose(CIVIL,maoD=(-.145+d,-.31,.435+d),maoE=(.145+d,-.31,.435-d),
                tronco=(31+3*math.cos(a),0,6*math.sin(a)),cabeca=(-10,0,-5*math.sin(a)),quadril=(0,.02,-.042))


def debulhar(t):
    a=pose(CIVIL,maoD=(-.11,-.24,.38),maoE=(.07,-.24,.39),tronco=(34,0,0))
    b=pose(a,maoD=(-.09,-.20,.65),maoE=(.08,-.20,.62),tronco=(8,0,-6))
    c=pose(b,maoD=(-.04,-.23,.47),maoE=(.07,-.20,.60),tronco=(18,0,7))
    return chaves(t,[(0,a),(.28,b),(.42,c),(.51,b),(.68,c),(.88,a)])


def moer(t):
    a=2*math.pi*t
    x=.12*math.sin(a-.39)
    y=-.34+.12*math.cos(a-.39)
    return pose(CIVIL,maoD=(x-.035,y,.495),maoE=(x+.035,y,.50),
                tronco=(26-12*math.cos(a-.39),0,20*x/.12),cabeca=(-8,0,0))


def fatiar(t):
    a=pose(CIVIL,maoD=(-.10,-.15,.72),maoE=(.12,-.24,.50),arma=(0,-1,.52),tronco=(9,0,-8))
    b=pose(a,maoD=(-.055,-.22,.49),arma=(0,-1,-.22),tronco=(23,0,3))
    c=pose(b,maoD=(-.06,-.14,.50),maoE=(.16,-.22,.53),tronco=(19,0,7))
    return chaves(t,[(0,a),(.09,a),(.41,b,'golpe'),(.49,b),(.67,c),(.92,a)])


def distribuir(t):
    a=pose(CIVIL,maoD=(-.18,-.15,.42),maoE=(.015,-.17,.42),tronco=(29,0,-18))
    b=pose(a,maoD=(-.07,-.23,.61),maoE=(.07,-.23,.61),tronco=(12,0,0))
    c=pose(b,maoD=(-.14,-.34,.39),maoE=(.14,-.34,.40),tronco=(34,0,0))
    d=pose(c,maoD=(-.19,-.20,.42),maoE=(.18,-.18,.45),tronco=(16,0,12))
    return chaves(t,[(0,a),(.32,b),(.55,c),(.69,d),(.79,d)])


def remendar(t):
    a=pose(CIVIL,maoD=(-.09,-.29,.55),maoE=(.08,-.28,.60),tronco=(16,0,0))
    b=pose(a,maoD=(.02,-.29,.62),maoE=(.07,-.27,.57),tronco=(21,0,7))
    c=pose(b,maoD=(-.18,-.14,.73),maoE=(.10,-.19,.64),tronco=(3,0,-14))
    return chaves(t,[(0,a),(.22,b),(.34,a),(.49,b),(.72,c),(.8,c)])


def prensar(t):
    a=pose(CIVIL,maoD=(-.10,-.14,.49),maoE=(.07,-.24,.52),tronco=(13,0,0))
    b=pose(a,maoD=(-.10,-.30,.49),maoE=(.07,-.39,.52),tronco=(32,0,5))
    c=pose(b,maoD=(-.14,-.21,.60),maoE=(.13,-.25,.64),tronco=(18,0,-4))
    return chaves(t,[(0,a),(.54,b),(.66,b),(.81,c)])


def raspar(t):
    a=pose(CIVIL,maoD=(-.13,-.22,.48),maoE=(.14,-.27,.44),arma=(.20,-1,-.23),tronco=(26,0,-13))
    b=pose(a,maoD=(.035,-.16,.46),tronco=(20,0,7))
    c=pose(b,maoD=(-.07,-.14,.56),tronco=(13,0,-4))
    return chaves(t,[(0,a),(.34,b),(.49,c),(.63,a),(.87,b)])


def trancar(t):
    a=pose(CIVIL,maoD=(-.16,-.25,.47),maoE=(.13,-.27,.47),tronco=(24,0,-7))
    b=pose(a,maoD=(.035,-.23,.54),maoE=(-.04,-.29,.47),tronco=(21,0,6))
    c=pose(a,maoD=(-.18,-.20,.53),maoE=(.18,-.24,.50),tronco=(9,0,0))
    return chaves(t,[(0,a),(.32,b),(.61,c),(.73,c)])


def verter(t):
    a=pose(CIVIL,maoD=(-.11,-.15,.52),maoE=(.13,-.24,.49),arma=(.23,-1,-.20),tronco=(22,0,0))
    b=pose(a,maoD=(-.11,-.15,.69),maoE=(.13,-.25,.67),tronco=(9,0,0))
    c=pose(b,maoD=(-.04,-.19,.73),maoE=(.20,-.27,.61),arma=(.45,-1,-.51),tronco=(16,0,14))
    return chaves(t,[(0,a),(.28,b),(.49,c),(.64,c),(.79,b)])


def temperar(t):
    a=pose(CIVIL,maoD=(-.13,-.14,.46),maoE=(.14,-.25,.48),arma=(.3,-1,-.12),tronco=(26,0,0))
    b=pose(a,maoD=(-.09,-.13,.64),maoE=(.18,-.22,.56),arma=(.28,-1,-.36),tronco=(11,0,7))
    c=pose(b,maoD=(-.2,-.14,.57),maoE=(.08,-.23,.60),tronco=(16,0,-12))
    return chaves(t,[(0,a),(.29,b),(.61,c),(.85,a)])


def atender(t, largura, altura, desloca, sobe, avanca):
    """As duas mãos acompanham a caixa, bandeja, cesto ou balde."""
    u=(1-math.cos(t*2*math.pi))*.5
    x=desloca*u
    y=-.246-avanca*u
    z=altura+sobe*u
    return pose(CIVIL,maoD=(x-largura,y,z),maoE=(x+largura,y,z),
                tronco=(21+avanca*80*u-sobe*57*u,0,desloca*105*u),cabeca=(-9,0,-x*43))


def ensinar(t):
    a=pose(CIVIL,maoD=(-.134,-.24,.55),maoE=(.134,-.25,.55),tronco=(14,0,0),cabeca=(-15,0,0))
    b=pose(a,maoD=(-.12,-.26,.78),maoE=(.14,-.25,.59),tronco=(7,0,-8),cabeca=(1,0,12))
    c=pose(b,maoD=(.04,-.30,.64),tronco=(12,0,5),cabeca=(-12,0,5))
    return chaves(t,[(0,a),(.33,b),(.51,b),(.76,c)])


def repicar(t):
    a=pose(CIVIL,maoD=(-.035,-.26,.86),maoE=(.035,-.26,.73),tronco=(4,0,0),cabeca=(16,0,0))
    b=pose(a,maoD=(-.035,-.26,.59),maoE=(.035,-.26,.475),tronco=(24,0,0),quadril=(0,.035,-.055))
    return chaves(t,[(0,a),(.32,b),(.43,b),(.78,a)])


def carimbar(t):
    a=pose(CIVIL,maoD=(0,-.24,.56),maoE=(.145,-.26,.45),tronco=(19,0,7))
    b=pose(a,maoD=(0,-.24,.74),tronco=(7,0,-6))
    c=pose(a,maoD=(0,-.24,.54),tronco=(28,0,8))
    return chaves(t,[(0,a),(.33,b),(.53,c),(.66,c)])


def exercitar(t):
    """Guarda, avanço do ombro e golpe direto no espantalho."""
    guarda=pose(CIVIL,maoD=(-.105,-.14,.656),maoE=(.115,-.184,.699),
                peD=(-.098,.103,.056),peE=(.091,-.115,.055),tronco=(8,0,-12))
    golpe=pose(guarda,maoD=(-.025,-.341,.51),maoE=(.113,-.147,.667),
               quadril=(0,-.019,-.037),tronco=(21,0,17),cabeca=(-7,0,-9))
    recuo=pose(guarda,maoD=(-.09,-.19,.598),tronco=(4,0,-7))
    return chaves(t,[(0,guarda),(.17,guarda),(.35,golpe),(.39,golpe),(.61,recuo),(.88,guarda)])


def instruir(t):
    """O instrutor dá o sinal e demonstra a guarda."""
    a=pose(CIVIL,maoD=(-.172,-.17,.49),maoE=(.16,-.10,.423),tronco=(4,0,0))
    b=pose(a,maoD=(-.16,-.117,.923),maoE=(.135,-.12,.58),tronco=(-3,0,-8))
    c=pose(a,maoD=(-.068,-.331,.638),maoE=(.109,-.156,.61),tronco=(11,0,9))
    d=pose(c,maoD=(-.101,-.141,.67),maoE=(.089,-.186,.66),tronco=(4,0,-6))
    return chaves(t,[(0,a),(.18,b),(.27,b),(.46,c),(.63,d),(.77,d)])


def vigiar(t):
    """Sombreia os olhos e varre o horizonte, mantendo a outra mão no parapeito."""
    giro=math.sin(2*math.pi*t)
    return pose(CIVIL,maoD=(-.092+.073*giro,-.138,.814),maoE=(.123,-.19,.414),
                tronco=(8,0,16*giro),cabeca=(-4,0,31*giro),quadril=(.019*giro,0,-.012))


PE = {
    'civil.exercitar': (exercitar, 32, 1.05, True, None),
    'civil.instruir': (instruir, 40, 2.10, True, None),
    'civil.vigiar': (vigiar, 54, 3.6, True, None),
    'civil.descarregar': (lambda t: atender(t,.147,.51,-.045,.14,0), 32, 1.26, True, None),
    'civil.ensinar': (ensinar, 32, 1.47, True, None),
    'civil.servir': (lambda t: atender(t,.165,.45,0,.066,.11), 32, 1.29, True, None),
    'civil.oferecer': (lambda t: atender(t,.15,.52,-.1,.093,.04), 32, 1.31, True, None),
    'civil.repicar': (repicar, 32, 1.32, True, None),
    'civil.carimbar': (carimbar, 32, 1.12, True, None),
    'civil.abastecer': (lambda t: atender(t,.112,.47,0,.19,-.073), 32, 1.41, True, None),

    'civil.raspar': (raspar, 30, 1.61, True, None),
    'civil.trancar': (trancar, 30, 1.46, True, None),
    'civil.serrarHaste': (serrar, 30, 1.13, True, None),
    'civil.verter': (verter, 30, 2.07, True, None),
    'civil.temperar': (temperar, 30, 1.73, True, None),
    'civil.forjar': (lambda t: talhar(t,.50,.10,10,.82), 30, 1.44, True, None),
    'civil.rebater': (lambda t: talhar(t,.55,.10,18,.91), 30, 1.83, True, None),

    'civil.debulhar': (debulhar, 30, 1.65, True, None),
    'civil.moer': (moer, 30, 1.9, True, None),
    'civil.fatiar': (fatiar, 30, 1.56, True, None),
    'civil.distribuir': (distribuir, 30, 1.92, True, None),
    'civil.remendar': (remendar, 30, 1.45, True, None),
    'civil.prensar': (prensar, 30, 1.78, True, None),
    'civil.rachar': (lambda t: talhar(t,.48,.29,19,.89), 34, 1.78, True, .43),
    'civil.lavrar': (lambda t: talhar(t,.505,.24,8,.745), 24, 1.12, True, .43),
    'civil.extrair': (lambda t: talhar(t,.395,.27,14,.81), 28, 1.58, True, .43),
    'civil.desbastar': (lambda t: talhar(t,.425,.30,22,.885), 32, 1.68, True, .43),
    'civil.conduzir': (conduzir, 28, 1.65, True, None),
    'civil.lavar': (lavar, 24, 1.26, True, None),
    'civil.amassar': (amassar, 26, 1.45, True, None),
    'civil.alimentar': (alimentar, 32, 2.15, True, None),
    'civil.parado': (lambda t: respirando(t, CIVIL), 24, 3.4, True, None),
    'civil.andar': (lambda t: andando(t, CIVIL), 24, 1.0, True, None),
    'civil.marchar': (lambda t: marchando(t, CIVIL), 24, .56, True, None),
    'civil.carregar': (carregando, 24, .5, True, None),
    'civil.segurar': (lambda t: respirando(t, CARREGA), 24, 3.4, True, None),
    'civil.reagir': (lambda t: reagir(t, CIVIL), 12, .45, False, None),
    'civil.cair': (lambda t: cair(t, CIVIL), 26, 1.1, False, None),
    'civil.bater': (bater, 30, 1.5, True, .38), 'civil.cavar': (cavar, 28, 1.6, True, .24), 'civil.martelar': (martelar, 20, .9, True, .34),
    'civil.semear': (semear, 24, 1.3, True, None), 'civil.colher': (colher, 24, 1.4, True, None), 'civil.pescar': (pescar, 30, 3.2, True, None),
    'civil.serrar': (serrar, 16, .9, True, None), 'civil.comer': (comer, 24, 1.8, True, None),
    **_classe('lamina', LAMINA, cortar, .6, .25, 'E'), **_classe('haste', HASTE, estocar, .6, .25, 'E'),
    **_classe('cano', CANO, atirar_cano, 1.1, .50, False), **_classe('bodoque', BODOQUE, atirar_bodoque, .85, .50, 'D'),
    'funda.atacar': (rodar_funda, 36, 1.2, True, .66), 'padre.converter': (converter, 30, 2.4, True, None),
}
MONTADO = {
    'monta.parado': (lambda t: montado(t, respirando(t, MONTA)), 24, 3.6, True, None),
    'monta.andar': (lambda t: montado(t, MONTA, 'trote'), 24, .8, True, None),
    'monta.correr': (lambda t: montado(t, MONTA, 'galope'), 20, .55, True, None),
    'monta.atacar': (lambda t: montado(t, golpe_montado(t)), 30, .6, True, .25),
    'monta.reagir': (lambda t: montado(t, reagir(t, MONTA) | {'peD': MONTA['peD'], 'peE': MONTA['peE'], 'quadril': (0, 0, 0)}), 12, .45, False, None),
    'monta.cair': (montado_cai, 28, 1.35, False, None),
}
DOIS_GOLPES = {'lamina.atacar', 'haste.atacar', 'monta.atacar'}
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
        if nome in DOIS_GOLPES: tabela[nome]['golpes'] = 2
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
    """Quem anda, pisa: em todo apoio, de gente e de cavalo, o ponto que toca o chao fica na altura dele, anda para tras na
    velocidade do corpo e esta ao alcance da perna (senao a cinematica encurta a passada e o pe desliza)."""
    ruim = []
    gente = [(n, PE[n][0], PASSADA[n.split('.')[1]], [(PE_D, 0), (PE_E, .5)], SOLA, ossos_da_pose, PIVO) for n in PE if n.split('.')[1] in PASSADA]
    cavalo_ = [(n, MONTADO[n][0], PASSADA_MONTADO[n.split('.')[1]], [(24 + 3 * i, None) for i in range(4)], CASCO, lambda m: m, PIVO + PIVO_CAVALO) for n in MONTADO if n.split('.')[1] in PASSADA_MONTADO]
    for nome, f, passada, pes, (ponta, calcanhar, _), montar, pivos in gente + cavalo_:
        n = 96
        quadros = [montar(f(i / n)) for i in range(n + 1)]
        for osso, _fase in pes:
            m0 = pivos[osso]
            cantos = [Vector((0, y, -m0.z if osso < 18 else -.070)) for y in (ponta, calcanhar)]
            pontos = [[q[osso] @ c for c in cantos] for q in quadros]
            fundo = min(p.z for linha in pontos for p in linha)
            if fundo < -.004: ruim.append(f'{nome} osso {osso}: a sola entra {-fundo:.4f} no chao')
            soma = pior = pisa = 0
            for a, b in zip(pontos, pontos[1:]):
                d = [abs((q.y - p.y) - passada / n) for p, q in zip(a, b) if p.z < .006 and q.z < .006]
                if not d: soma = 0; continue
                pisa += 1 / n; soma += min(d); pior = max(pior, soma)
            if pior > .03: ruim.append(f'{nome} osso {osso}: desliza {pior:.4f} num apoio')
            if pisa < .15: ruim.append(f'{nome} osso {osso}: so pisa {pisa:.2f} da volta')
    return ruim


def conferir_ritmo(limite=1100, limite_da_arma=2200):
    """Graus por segundo de cada osso, no ritmo em que o clipe toca."""
    ruim = []
    for familia, montar in ((PE, ossos_da_pose), (MONTADO, lambda m: m)):
        for nome, (f, quadros, seg, laco, _) in familia.items():
            linhas = [montar(f((i / quadros) % 1 if laco else i / quadros)) for i in range(quadros + 1)]
            for osso in range(len(linhas[0])):
                q = [m[osso].to_3x3().to_quaternion() for m in linhas]
                giros = [a.rotation_difference(b).angle for a, b in zip(q, q[1:])]
                maior = max(min(g, 2 * math.pi - g) for g in giros) / GRAU / (seg / quadros)
                teto = limite_da_arma if osso in (ARMA, ARMA2) else limite
                if maior > teto: ruim.append(f'{nome} osso {osso}: {maior:.0f} graus/s')
    return ruim
