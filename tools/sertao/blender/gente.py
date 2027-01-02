"""A gente do sertao: um corpo so, vestido pelo oficio. Civil usa chapeu de palha; militar, couro de aba virada.

Cada vertice leva ate dois ossos (`_OSSOS`: osso a, osso b, peso do a). `_MARCA.x` diz o que varia de pessoa para pessoa:
1 = pele, 2 = camisa, 3 = calca. `_DADOS.y` e o grupo que a tela pode esconder: 1 = ferramenta ou arma, 2 = projetil na mao.
"""
import math
from contextlib import contextmanager

from mathutils import Matrix, Vector

import poses as P
from malha import CAMADA, Malha, linear

SEM_MARCA, PELE, CAMISA, CALCA = 0, 1, 2, 3
FERRAMENTA, PROJETIL = 1, 2
COR = {k: linear(v) for k, v in {
    'pele': '#9a6a48', 'algodao': '#d8c7a2', 'cru': '#b9a47c', 'azul': '#5d7488', 'terra': '#8a5a3c', 'verde': '#6d7650', 'cinza': '#7d776c',
    'brim': '#5a5648', 'brim_claro': '#857a62', 'caqui': '#8f7d55', 'couro': '#6b4630', 'couro_claro': '#a0744a', 'couro_escuro': '#43301f',
    'palha': '#dcb868', 'preto': '#2b2622', 'branco': '#e6ddc8', 'cabelo': '#2a1e17', 'aco': '#a9b2b6', 'ferro': '#5b5d5e', 'pau': '#7a5636',
    'brasa': '#d9692c', 'latao': '#c9a24a', 'preto_batina': '#262329', 'vermelho': '#8d3b2c'}.items()}


class Corpo(Malha):
    def __init__(self, nome, nivel):
        super().__init__(nome, nivel)
        self._osso = (0, 0, 1.0)
        self._pesar = None
        self._marca = SEM_MARCA
        self._grupo = 0
        self.fase_unica = True

    def _faixa(self, meio): return (0.0, 9.0)

    @contextmanager
    def osso(self, a, b=None, peso=1.0):
        antes, self._osso = self._osso, (a, a if b is None else b, peso)
        yield self
        self._osso = antes

    @contextmanager
    def marca(self, qual):
        antes, self._marca = self._marca, qual
        yield self
        self._marca = antes

    @contextmanager
    def grupo(self, qual):
        antes, self._grupo = self._grupo, qual
        yield self
        self._grupo = antes

    def face(self, pontos, mat, pesos=None, **k):
        n = len(self.faces)
        super().face(pontos, mat, **k)
        if len(self.faces) > n:
            f = self.faces[-1]
            f['ossos'] = pesos or [self._osso] * len(pontos)
            f['obra'] = (self._grupo, 9.0)
            f['parte'] = self._marca

    def vertices(self):
        visto, linhas, indices = {}, [], []
        for f in self.faces:
            ids = []
            for i, p in enumerate(f['p']):
                n, uv = f['n'][i], f['uv'][i]
                ao = f['ao'][i] if 'ao' in f else 1.0
                a, b, w = f['ossos'][i]
                linha = (round(p.x, 4), round(p.z, 4), round(-p.y, 4), round(n.x, 2), round(n.z, 2), round(-n.y, 2), round(uv[0], 3), round(-uv[1], 3),
                         *(min(255, max(0, round(k * 127.5))) for k in f['tom']), min(255, max(0, round(ao * 255))),
                         f['mat'], f['obra'][0], 9.0, 9.0, f['parte'], round(f['time'], 2), a, b, round(w, 2))
                k = visto.get(linha)
                if k is None:
                    k = visto[linha] = len(linhas)
                    linhas.append(linha)
                ids.append(k)
            for i in range(1, len(ids) - 1):
                if len({ids[0], ids[i], ids[i + 1]}) == 3: indices += [ids[0], ids[i], ids[i + 1]]
        return linhas, indices

    # ---- pecas do corpo
    def tubo(self, aneis, mat, tom, lados=8, fecha=(False, False), eixo=None):
        """Aneis (centro, raio x, raio y, (osso a, osso b, peso do a)) costurados. O plano do anel e o horizontal, a menos de `eixo`."""
        n = lados if self.nivel == 0 else max(4, round(lados * .62)) if self.nivel == 1 else max(3, round(lados * .45))
        if self.nivel == 2 and len(aneis) > 3: aneis = [aneis[0], aneis[len(aneis) // 2], aneis[-1]]
        elif self.nivel == 1 and len(aneis) > 4: aneis = [aneis[0], *aneis[1:-1:2], aneis[-1]]
        ux, uy = (Vector((1, 0, 0)), Vector((0, 1, 0))) if eixo is None else (eixo.orthogonal().normalized(), eixo.cross(eixo.orthogonal()).normalized())
        def p(i, j):
            c, rx, ry, w = aneis[i]
            a = 2 * math.pi * (j % n) / n + (math.pi / n)
            fora = ux * math.cos(a) * rx + uy * math.sin(a) * ry
            nn = (ux * math.cos(a) / max(rx, 1e-3) + uy * math.sin(a) / max(ry, 1e-3)).normalized()
            return Vector(c) + fora, nn, w
        sobe = Vector(aneis[-1][0]).z > Vector(aneis[0][0]).z if eixo is None else (Vector(aneis[-1][0]) - Vector(aneis[0][0])).dot(ux.cross(uy)) > 0
        for i in range(len(aneis) - 1):
            for j in range(n):
                q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]
                if not sobe: q.reverse()
                self.face([a for a, _, _ in q], mat, tom=tom, normais=[b for _, b, _ in q], pesos=[c for _, _, c in q])
        for lado, i in ((fecha[0], 0), (fecha[1], len(aneis) - 1)):
            if not lado: continue
            q = [p(i, j) for j in range(n)]
            if (i == 0) == sobe: q.reverse()
            self.face([a for a, _, _ in q], mat, tom=tom, pesos=[c for _, _, c in q])

    def bola(self, c, r, mat, tom, lados=8, aneis=5, de=0.0, ate=1.0):
        """Elipsoide de raios `r`; `de`/`ate` cortam de baixo para cima."""
        c, r = Vector(c), Vector(r)
        n = lados if self.nivel == 0 else max(5, round(lados * .7)) if self.nivel == 1 else 4
        k = aneis if self.nivel == 0 else max(3, aneis - 1) if self.nivel == 1 else 2
        def p(i, j):
            t = math.pi * (de + (ate - de) * i / k)
            a = 2 * math.pi * (j % n) / n
            d = Vector((math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), -math.cos(t)))
            return c + Vector((d.x * r.x, d.y * r.y, d.z * r.z)), Vector((d.x / r.x, d.y / r.y, d.z / r.z)).normalized()
        for i in range(k):
            for j in range(n):
                q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]
                if i == 0 and de == 0: q = [q[0], q[2], q[3]]
                elif i == k - 1 and ate == 1: q = q[:3]
                self.face([a for a, _ in q], mat, tom=tom, normais=[b for _, b in q])


def mult(c, k): return tuple(x * k for x in c)


def corpo(m, r):
    """`r`: a receita da roupa. Massa engrossa tronco e ombro do militar."""
    g = r.get('massa', 1.0)
    camisa, calca = COR[r.get('camisa', 'algodao')], COR[r.get('calca', 'brim')]
    pele = COR['pele']
    Q, TR = P.QUADRIL, P.TRONCO
    lon = r.get('batina', False)
    with m.marca(CALCA):
        m.tubo([((0, 0, .385), .088 * g, .068 * g, (Q, Q, 1)), ((0, 0, .45), .096 * g, .072 * g, (Q, TR, .6))], 'pano', calca, 9, fecha=(True, False))
        for x, cx, cn, pe in ((-1, P.COXA_D, P.CANELA_D, P.PE_D), (1, P.COXA_E, P.CANELA_E, P.PE_E)):
            bota = r.get('perneira')
            dobra = r.get('calca_curta', not bota)
            m.tubo([((.052 * x, 0, .425), .058, .062, (Q, cx, .55)), ((.056 * x, -.002, .33), .052, .055, (cx, cx, 1)), ((.060 * x, -.004, .25), .044, .047, (cx, cn, .6)),
                    ((.060 * x, -.004, .22), .044, .046, (cn, cx, .7)), ((.061 * x, 0, .125), .040, .042, (cn, cn, 1))], 'pano', calca, 7)
            with m.marca(PELE if dobra else SEM_MARCA), m.osso(cn):
                m.tubo([((.061 * x, 0, .15), .033 if dobra else .047, .035 if dobra else .049, (cn, cn, 1)), ((.062 * x, 0, .05), .024 if dobra else .034, .026 if dobra else .036, (cn, pe, .5))],
                       'liso' if dobra else 'couro', pele if dobra else mult(COR['couro'], 0.62), 6)
            with m.marca(PELE if dobra else SEM_MARCA), m.osso(pe):
                m.caixa(.062 * x - .030, .062 * x + .030, -.088, .036, .008, .050, 'liso' if dobra else 'couro', tom=pele if dobra else COR['couro_escuro'], chanfro=.012)
            with m.marca(SEM_MARCA), m.osso(pe):
                if m.nivel == 0: m.caixa(.062 * x - .034, .062 * x + .034, -.094, .040, 0, .012, 'couro', tom=COR['couro'])
    with m.marca(CAMISA):
        aba = .035 if not r.get('gibao') else .0
        m.tubo([((0, 0, .425 - aba), .102 * g, .078 * g, (Q, TR, .7)), ((0, 0, .50), .098 * g, .072 * g, (TR, Q, .75)), ((0, 0, .58), .108 * g, .076 * g, (TR, TR, 1)),
                ((0, .002, .64), .122 * g, .078 * g, (TR, TR, 1)), ((0, .003, .685), .094 * g, .062 * g, (TR, TR, 1)), ((0, .004, .712), .042, .042, (TR, TR, 1))], 'pano', camisa, 10)
        for x, b, a, h in ((-1, P.BRACO_D, P.ANTE_D, P.MAO_D), (1, P.BRACO_E, P.ANTE_E, P.MAO_E)):
            longa = r.get('manga', 'curta') == 'longa'
            o = .128 + .014 * (g - 1) * 5
            m.tubo([((o * x, 0, .688), .030 * g, .034 * g, (TR, b, .6)), ((.150 * x, 0, .650), .044 * g, .046 * g, (b, TR, .7)), ((.160 * x, .002, .59), .040, .042, (b, b, 1)), ((.168 * x, .004, .528), .036, .038, (b, a, .5)),
                    ((.171 * x, .001, .485 if not longa else .43), .034, .035, (a, a, 1))], 'pano', camisa, 7, fecha=(True, False))
            with m.marca(PELE):
                if not longa: m.tubo([((.170 * x, .001, .50), .028, .029, (a, a, 1)), ((.176 * x, -.004, .415), .022, .024, (a, h, .6))], 'liso', pele, 6)
                with m.osso(h): m.bola((.176 * x, -.008, .388), (.024, .030, .034), 'liso', pele, 6, 3)
    with m.marca(PELE), m.osso(P.CABECA, P.TRONCO, .7):
        m.tubo([((0, .004, .695), .038, .038, (P.TRONCO, P.TRONCO, 1)), ((0, .002, .745), .036, .038, (P.CABECA, P.CABECA, 1))], 'liso', mult(pele, .92), 7)
    with m.marca(PELE), m.osso(P.CABECA):
        m.bola((0, -.004, .800), (.066, .074, .082), 'liso', pele, 9, 5)
        if m.nivel == 0:
            m.caixa(-.011, .011, -.094, -.070, .782, .806, 'liso', tom=mult(pele, 1.08))
            for x in (-1, 1): m.caixa(.064 * x - .008, .064 * x + .008, -.012, .012, .785, .815, 'liso', tom=mult(pele, .9))
    with m.osso(P.CABECA):
        cab = COR['cabelo']
        if m.nivel < 2:
            m.bola((0, .010, .808), (.070, .072, .080), 'liso', cab, 8, 4, .38, 1.0) if r.get('chapeu', 'palha') in ('nenhum', 'pano') else m.bola((0, .020, .795), (.066, .064, .070), 'liso', cab, 7, 3, .30, .78)
            if r.get('barba') and m.nivel == 0: m.bola((0, -.022, .762), (.052, .056, .048), 'liso', mult(cab, 1.15 if r['barba'] == 1 else 6.0), 7, 3, .0, .62)
            if m.nivel == 0:
                for x in (-1, 1): m.caixa(.026 * x - .008, .026 * x + .008, -.079, -.066, .806, .816, 'liso', tom=mult(cab, .5))
                if r.get('bigode'): m.caixa(-.026, .026, -.083, -.068, .772, .781, 'liso', tom=mult(cab, .8))


def chapeu(m, tipo, r):
    if tipo == 'nenhum': return
    with m.osso(P.CABECA):
        if tipo == 'palha':
            # a palha escurece com o oficio: nova no aprendiz, tisnada na forja
            c = mult(COR['palha'], r.get('palha', 1.0))
            aba = r.get('aba', .165)
            n = 14 if m.nivel == 0 else 9 if m.nivel == 1 else 6
            def onda(a, k): return .842 + k * (.016 * math.sin(2 * a + .6) - .018)
            for i in range(n):
                a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
                q = [(.066 * math.cos(a), .072 * math.sin(a), .850), (aba * math.cos(a), aba * 1.03 * math.sin(a), onda(a, 1)), (aba * math.cos(b), aba * 1.03 * math.sin(b), onda(b, 1)), (.066 * math.cos(b), .072 * math.sin(b), .850)]
                m.face(q, 'palha', tom=mult(c, 1.05), normais=[(0, 0, 1)] * 4, eixo_u=(-math.sin((a + b) / 2), math.cos((a + b) / 2), 0))
                m.face(list(reversed(q)), 'palha', tom=mult(c, .6), normais=[(0, 0, -1)] * 4)
            m.torno((0, 0, .846), [(.074, 0), (.071, .045), (.058, .078), (.022, .086), (0, .078)] if m.nivel == 0 else [(.074, 0), (.062, .075), (0, .084)], 'palha', lados=10, tom=mult(c, 1.12))
            with m.bando(1.0): m.torno((0, 0, .848), [(.0775, 0), (.0755, .024)], 'pano', lados=10, tom=(.5, .5, .5))
        elif tipo == 'couro':
            # a dobra da aba diz o papel de longe: meia-lua larga na lamina, aba curta de vaqueiro na haste, testa alta no
            # bacamarte, lados erguidos e bico comprido no bodoque
            dobra = r.get('dobra', 'meia-lua')
            c = mult(COR[r.get('cor_chapeu', 'couro')], 1.15)
            n = 16 if m.nivel == 0 else 10 if m.nivel == 1 else 8
            def borda(a, k):
                co, se = math.cos(a), math.sin(a)
                if dobra == 'curta': rx, ry, z = .070 + k * .046, .074 + k * .046, .020 + .012 * se * se
                elif dobra == 'pequena': rx, ry, z = .070 + k * .070, .074 + k * (.040 - .014 * se * se), .062 * abs(se) ** 1.5 - .004  # o cabra sem protecao: a aba larga e equipamento de quem tem gibao
                elif dobra == 'testa': rx, ry, z = .070 + k * .074, .074 + k * (.018 if se < 0 else .100), .165 * max(0, -se) ** 1.3 - .020 * max(0, se)
                elif dobra == 'lados': rx, ry, z = .070 + k * (.040 - .014 * co * co), .074 + k * .135, .100 * abs(co) ** 1.5 - .012
                else:
                    f = abs(se) ** 1.5
                    rx, ry, z = .070 + k * .125, .074 + k * (.050 - .016 * f), .105 * f - .006
                return (rx * co, ry * se, .848 + k * z)
            for i in range(n):
                a, b = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
                meio = (a + b) / 2
                q = [borda(a, 0), borda(a, 1), borda(b, 1), borda(b, 0)]
                nn = Vector((math.cos(meio) * .3, math.sin(meio) * .9, .5)).normalized()
                cima = [Vector((-nn.x * .5, -nn.y * .7, 1)).normalized()] * 4
                if m.nivel < 2:
                    # a beira clara e gasta: e ela que desenha a aba contra o gibao e o chao
                    m.face([borda(a, 0), borda(a, .84), borda(b, .84), borda(b, 0)], 'couro', tom=mult(c, .85), normais=cima)
                    m.face([borda(a, .84), borda(a, 1), borda(b, 1), borda(b, .84)], 'couro', tom=mult(c, 1.75), normais=cima)
                else: m.face(q, 'couro', tom=mult(c, .85), normais=cima)
                m.face(list(reversed(q)), 'couro', tom=mult(c, 1.35), normais=[nn] * 4)
            m.torno((0, 0, .842), [(.074, 0), (.072, .055), (.054, .084), (0, .088)] if m.nivel < 2 else [(.074, 0), (0, .092)], 'couro', lados=9, tom=mult(c, 1.1))
            # a fita larga na copa: e o que a camera ve do bando, de cima e de longe
            with m.bando(1.0): m.torno((0, 0, .846), [(.0800, 0), (.0790, .056), (.062, .078)] if m.nivel < 1 and dobra == 'testa' else [(.0800, 0), (.0785, .052), (.066, .070)] if m.nivel < 1 else [(.082, 0), (.070, .060)], 'pano', lados=9 if m.nivel < 2 else 6, tom=(.5, .5, .5))
            if m.nivel == 0 and dobra == 'meia-lua':
                # a estrela da aba
                for i in range(6):
                    a, b = math.pi * i / 3, math.pi * (i + .5) / 3
                    m.face([(0, -.137, .905), (.030 * math.sin(a), -.139, .905 + .030 * math.cos(a)), (.012 * math.sin(b), -.139, .905 + .012 * math.cos(b))], 'metal', tom=mult(COR['latao'], 1.20))
                    m.face([(0, -.137, .905), (.012 * math.sin(b), -.139, .905 + .012 * math.cos(b)), (.030 * math.sin(a + math.pi / 3), -.139, .905 + .030 * math.cos(a + math.pi / 3))], 'metal', tom=mult(COR['latao'], 0.90))
        elif tipo == 'pano':
            with m.bando(1.0):
                m.bola((0, .004, .825), (.074, .080, .066), 'pano', (.5, .5, .5), 9, 4, .42, 1.0)
                if m.nivel == 0: m.caixa(-.03, .03, .07, .11, .80, .835, 'pano', tom=(.45, .45, .45))
        elif tipo == 'padre':
            m.torno((0, 0, .846), [(.175, 0), (.175, .008), (.070, .012), (.066, .050), (0, .056)], 'pano', lados=12, tom=COR['preto_batina'])


def manto(m, g, folga=0.0):
    """O pano do bando: do pescoco aos dois ombros, em ponta no peito e nas costas. Um pano so, com a bainha mais escura.

    `folga` afasta a frente do peitoral, que senao fura o pano."""
    TR = P.TRONCO
    n = 16 if m.nivel == 0 else 8
    def p(i, k):
        a = 2 * math.pi * (i % n) / n
        co, se = math.cos(a), math.sin(a)
        ponta = abs(se) ** 4
        # k: 0 no pescoco, 1 na quina do ombro, 2 na bainha
        rx, ry, z = ((.058, .058, .722), (.138 * g, .090 * g + folga, .708), (.176 * g, .122 * g + folga, .676 - .112 * ponta - (.026 * ponta if se > 0 else 0)))[k]
        lado = abs(co) ** 1.5
        braco = P.BRACO_E if co > 0 else P.BRACO_D
        peso = (TR, braco, 1.0 if k == 0 else 1 - (.30 if k == 1 else .55) * lado)
        return Vector((rx * co, .002 + ry * se, z)), Vector((co * (.2 if k == 0 else .5), se * (.3 if k == 0 else .8), 1 if k < 2 else .5)).normalized(), peso
    def bainha(i, t):
        (a, na, wa), (b, nb, wb) = p(i, 1), p(i, 2)
        return a.lerp(b, t), na.lerp(nb, t).normalized(), wb
    def tira(de, ate, quanto):
        for i in range(n):
            # a dobra do pano: uma tira sim, outra nao, pega menos luz
            with m.bando(quanto * (.80 if i % 2 and m.nivel < 2 else 1.0)):
                q = [de(i), de(i + 1), ate(i + 1), ate(i)] if de(i)[0] != de(i + 1)[0] else [de(i), ate(i + 1), ate(i)]
                q.reverse()
                m.face([v for v, _, _ in q], 'pano', tom=(.05, .05, .05), normais=[v for _, v, _ in q], pesos=[w for _, _, w in q])
    # de longe a cabeca tapa a gola: um ponto so no lugar do anel
    tira((lambda i: p(i, 0)) if m.nivel < 2 else lambda i: (Vector((0, .002, .722)), Vector((0, 0, 1)), (TR, TR, 1)), lambda i: p(i, 1), 1.0)
    if m.nivel == 0:
        tira(lambda i: p(i, 1), lambda i: bainha(i, .80), 1.0)
        tira(lambda i: bainha(i, .80), lambda i: p(i, 2), .55)
    else: tira(lambda i: p(i, 1), lambda i: p(i, 2), 1.0)


def tiracolo(m, g):
    """A faixa que cruza o peito: de quem nao leva cartucheira nem manta."""
    n = 10 if m.nivel == 0 else 6
    with m.bando(1.0), m.osso(P.TRONCO):
        def pt(i):
            a = 2 * math.pi * i / n
            return Vector((math.cos(a) * .134 * g, math.sin(a) * .104 * g, .560 + .095 * math.cos(a)))
        up = Vector((-.35, 0, .94)) * .024
        for i in range(n):
            a, b = pt(i), pt(i + 1)
            no = [Vector((q.x, q.y * 1.6, 0)).normalized() for q in (a, b, b, a)]
            m.face([a - up, b - up, b + up, a + up], 'pano', tom=(.5, .5, .5), normais=no)


def vestir(m, r):
    """O que vai por cima do corpo e o que diz de que bando a pessoa e."""
    TR, Q = P.TRONCO, P.QUADRIL
    g = r.get('massa', 1.0)
    with m.bando(1.0):
        # o lenco no pescoco: a marca que todo mundo do bando usa
        m.tubo([((0, .002, .672), .076 * g, .070 * g, (TR, TR, 1)), ((0, .002, .706), .054, .054, (TR, TR, 1)), ((0, .002, .722), .046, .048, (TR, TR, 1))], 'pano', (.5, .5, .5), 9)
        with m.osso(TR):
            f = -.078 * g
            if m.nivel < 2 and not r.get('lenco_grande'): m.face([(-.050, f + .010, .690), (0, f - .012, .610), (.050, f + .010, .690)], 'pano', tom=(.55, .55, .55), normais=[(0, -1, .4)] * 3)
        if r.get('faixa'):
            m.tubo([((0, 0, .448), .108 * g, .084 * g, (Q, TR, .5)), ((0, 0, .482), .106 * g, .081 * g, (TR, Q, .7))], 'pano', (.5, .5, .5), 10)
    if r.get('ombro') or r.get('lenco_grande'):
        manto(m, g * (1.06 if r.get('ombro') else 1.0), .014 if r.get('peitoral') else 0.0)
        if not r.get('cartucheira') and not r.get('manta') and m.nivel < 2: tiracolo(m, g)
    if r.get('gibao'):
        c = COR[r.get('cor_gibao', 'couro_claro')]
        if m.nivel >= 1: m.faces = [f for f in m.faces if f['parte'] != CAMISA]  # de longe o gibao E o tronco
        m.tubo([((0, 0, .375), .118 * g, .094 * g, (Q, TR, .85)), ((0, 0, .47), .108 * g, .083 * g, (TR, Q, .6)), ((0, 0, .59), .118 * g, .086 * g, (TR, TR, 1)), ((0, .002, .652), .128 * g, .084 * g, (TR, TR, 1)), ((0, .003, .690), .088 * g, .066 * g, (TR, TR, 1))], 'couro', mult(c, 1.02), 10)
        for x, b, a in ((-1, P.BRACO_D, P.ANTE_D), (1, P.BRACO_E, P.ANTE_E)):
            m.tubo([((.132 * x, 0, .692), .036 * g, .040 * g, (TR, b, .5)), ((.152 * x, 0, .650), .050 * g, .052 * g, (b, TR, .7)), ((.163 * x, .002, .575), .046, .047, (b, b, 1)), ((.169 * x, .003, .505), .042, .043, (a, b, .6)), ((.174 * x, 0, .435), .034, .036, (a, a, 1))], 'couro', mult(c, .94), 7, fecha=(True, False))
        with m.osso(TR):
            if m.nivel == 0:
                for z in (.44, .50, .56, .62): m.caixa(-.010, .010, -.098 * g, -.080 * g, z, z + .014, 'metal', tom=mult(COR['latao'], 1.00))
    if r.get('peitoral'):
        with m.osso(TR):
            c = mult(COR[r.get('cor_peitoral', 'couro_escuro')], 1.15)
            m.tubo([((0, -.006, .485), .112 * g, .094 * g, (TR, TR, 1)), ((0, -.008, .60), .124 * g, .100 * g, (TR, TR, 1)), ((0, -.004, .672), .112 * g, .084 * g, (TR, TR, 1))], 'couro', c, 10)
            if m.nivel == 0:
                for x in (-.05, 0, .05):
                    for z in (.53, .60): m.bola((x, -.100 * g, z), (.008, .006, .008), 'metal', mult(COR['latao'], 1.00), 5, 2)
    if r.get('cartucheira') and m.nivel < 1:
        lados = (1, -1) if r['cartucheira'] == 2 else (1,)
        for s in lados:
            n = 10 if m.nivel == 0 else 6
            with m.osso(TR):
                def pt(i, k):
                    a = 2 * math.pi * i / n
                    x, y = math.cos(a), math.sin(a)
                    return (x * .132 * g * k, y * .100 * g * k, .575 + .100 * x * s + .0)
                for i in range(n):
                    a, b = pt(i, 1.0), pt(i + 1, 1.0)
                    up = Vector((-s * .35, 0, .94)) * .017
                    no = [Vector((q[0], q[1] * 1.6, 0)).normalized() for q in (a, b, b, a)]
                    m.face([Vector(a) - up, Vector(b) - up, Vector(b) + up, Vector(a) + up], 'couro', tom=mult(COR['couro_escuro'], 1.16), normais=no)
                    if m.nivel == 0 and math.sin(2 * math.pi * (i + .5) / n) < -.1:
                        c = (Vector(a) + Vector(b)) / 2 * 1.0
                        c = Vector((c.x * 1.06, c.y * 1.08, c.z))
                        m.caixa(c.x - .007, c.x + .007, c.y - .008, c.y + .004, c.z - .020, c.z + .022, 'metal', tom=mult(COR['latao'], 0.95))
    if r.get('cinto', True) and not r.get('batina') and not (r.get('gibao') and m.nivel):
        m.tubo([((0, 0, .438), .106 * g, .081 * g, (Q, TR, .6)), ((0, 0, .460), .105 * g, .080 * g, (Q, TR, .5))], 'couro', mult(COR['couro_escuro'], 0.95), 9)
    if r.get('avental'):
        c = COR[r['avental']]
        mat = 'couro' if r['avental'].startswith('couro') else 'pano'
        k = 1.05 if mat == 'couro' else 1.0
        with m.osso(TR):
            m.face([(-.062, -.082, .640), (-.074, -.090, .46), (.074, -.090, .46), (.062, -.082, .640)], mat, tom=mult(c, k), normais=[(-.4, -1, .1), (-.4, -1, 0), (.4, -1, 0), (.4, -1, .1)])
        for x, cx in ((-1, P.COXA_D), (1, P.COXA_E)):
            p = [(-.088, -.088, .46), (-.086, -.092, .245), (0, -.098, .240), (0, -.096, .46)]
            if x > 0: p = [(-a, b, z) for a, b, z in reversed(p)]
            m.face(p, mat, tom=mult(c, k * .95), normais=[(-.35 * -x * -1, -1, 0)] * 4, pesos=[(Q, Q, 1) if q[2] > .4 else (cx, Q, .65) for q in p])
    if r.get('couro_nas_costas') and m.nivel < 2:
        with m.osso(TR), m.em(Matrix.Translation((0, .092, .560)) @ Matrix.Rotation(-math.pi / 2 + .12, 4, 'X')):
            m.torno((0, 0, 0), [(.100, 0), (.096, .010), (.050, .016), (.044, .044), (0, .050)], 'couro', lados=10 if m.nivel == 0 else 7, tom=mult(COR['couro_claro'], 1.15))
    if r.get('alforje') and m.nivel < 2:
        with m.osso(Q, TR, .6):
            for x in ((1,) if r['alforje'] == 1 else (1, -1)):
                m.caixa(.125 * x - .036, .125 * x + .036, -.045, .055, .375, .465, 'pano' if r.get('cor_alforje') else 'couro', tom=COR[r['cor_alforje']] if r.get('cor_alforje') else mult(COR['couro_claro'], .94), chanfro=.014)
        with m.osso(TR):
            n = 6 if m.nivel == 0 else 0
            for i in range(n):
                a, b = math.pi * 2 * i / n, math.pi * 2 * (i + 1) / n
                q = [(math.cos(a) * .118 * g, math.sin(a) * .088 * g, .58 - .11 * math.cos(a)), (math.cos(b) * .118 * g, math.sin(b) * .088 * g, .58 - .11 * math.cos(b))]
                nn = [Vector((v[0], v[1] * 1.6, 0)).normalized() for v in q]
                m.face([(q[0][0], q[0][1], q[0][2] - .011), (q[1][0], q[1][1], q[1][2] - .011), (q[1][0], q[1][1], q[1][2] + .011), (q[0][0], q[0][1], q[0][2] + .011)], 'couro', tom=mult(COR['couro'], 1.00), normais=[nn[0], nn[1], nn[1], nn[0]])
    if r.get('manta'):
        with m.bando(.85), m.osso(TR):
            m.vara((-.115, .098, .64), (.115, .098, .64), .036, mat='pano', lados=7 if m.nivel < 2 else 5, tom=(.45, .45, .45))
    if r.get('batina'):
        c = COR['preto_batina']
        m.tubo([((0, 0, .075), .135, .125, (Q, Q, 1)), ((0, 0, .25), .120, .108, (Q, Q, 1)), ((0, 0, .43), .104, .082, (Q, TR, .7)), ((0, 0, .55), .108, .080, (TR, TR, 1)), ((0, .002, .65), .124, .082, (TR, TR, 1)), ((0, .003, .695), .08, .062, (TR, TR, 1))], 'pano', c, 11)
        with m.osso(TR):
            m.caixa(-.018, .018, -.066, -.052, .690, .716, 'pano', tom=COR['branco'])
            with m.bando(1.0):
                for x in (-1, 1): m.caixa(.045 * x - .016, .045 * x + .016, -.100, -.084, .34, .66, 'pano', tom=(.55, .55, .55))


# ---- o que vai na mao: modelado em pe, com o punho na origem da mao direita (ou esquerda) e a ponta para +z
def na_mao(m, osso):
    return m.em(Matrix.Translation(P.PIVO[osso]))


def lamina(m, comp, larga, curva=0.0, cabo=.075, cor='aco'):
    # o fio e claro e liso: com a textura de metal a lamina saia preta na foto (medido no B5, no icone e na pilha)
    m.vara((0, 0, -cabo * .55), (0, 0, cabo * .55), .011, .012, 'tronco', lados=5, tom=mult(COR['couro_escuro'], 1.58))
    n = 4 if m.nivel == 0 else 2 if m.nivel == 1 else 1
    z0 = cabo * .55
    pts = [(z0 + comp * i / n, curva * math.sin(math.pi * .5 * i / n) ** 2, larga * (1 - .15 * i / n)) for i in range(n + 1)]
    for i in range(n):
        (za, ya, la), (zb, yb, lb) = pts[i], pts[i + 1]
        if i == n - 1: lb *= .25
        for s in (1, -1):
            q = [(.004 * s, ya + la * .4, za), (.0045 * s, ya - la * .6, za), (.0045 * s, yb - lb * .6, zb), (.004 * s, yb + lb * .4, zb)]
            m.face(q if s < 0 else list(reversed(q)), 'liso', tom=mult(COR[cor], 1.32 if s > 0 else 1.1), normais=[(s, -.3, .2)] * 4)


def cabo(m, de, ate, r=.011, cor='pau'):
    m.vara((0, 0, de), (0, 0, ate), r, r * .92, 'tronco', lados=5, tom=mult(COR[cor], 1.2))


def ferramenta(m, qual, unidade=None):
    if qual is None: return
    with m.grupo(FERRAMENTA):
        if qual == 'bodoque':
            with m.osso(P.ARMA2), na_mao(m, P.ARMA2):
                n = 8 if m.nivel == 0 else 4
                flecha = .195 if unidade == 'bowman' else .130
                pts = [Vector((0, flecha * (1 - math.cos(math.pi * (i / n - .5))) - .0, .40 * (2 * i / n - 1))) for i in range(n + 1)]
                for a, b in zip(pts, pts[1:]): m.vara(a, b, .018, .015, 'tronco', lados=4, tom=mult(COR['pau'], 1.40), pontas=False)
                m.vara(pts[0], pts[-1], .0035, mat='liso', lados=3, tom=COR['branco'], pontas=False)
                if unidade == 'bowman' and m.nivel < 2:
                    m.vara((0, .004, -.056), (0, .004, .056), .026, .026, 'couro', lados=5, tom=COR['couro_escuro'], pontas=False)
                if m.nivel == 0: m.caixa(-.012, .012, pts[0].y - .008, pts[0].y + .008, -.022, .022, 'couro', tom=mult(COR['couro_escuro'], 1.26))
            with m.grupo(PROJETIL), m.osso(P.MAO_D), na_mao(m, P.MAO_D): m.bola((0, -.02, -.02), (.016, .016, .016), 'liso', COR['terra'], 5, 3)
            return
        with m.osso(P.ARMA), na_mao(m, P.ARMA):
            if unidade == 'militia':
                # Facão de dorso curvo, com guarda transversal e pomo de latão.
                lamina(m, .38, .062, .057)
                if m.nivel < 2:
                    m.vara((0, -.055, .04), (0, .047, .04), .012, .010, 'metal', lados=4, tom=COR['latao'])
                    m.vara((0, 0, -.052), (0, 0, -.034), .018, .014, 'metal', lados=4, tom=COR['latao'])
            elif qual == 'facao': lamina(m, .36, .070, .026)
            elif qual == 'peixeira': lamina(m, .46, .058, 0)
            elif qual == 'faca': lamina(m, .15, .034, 0)
            elif qual == 'machado':
                cabo(m, -.16, .30)
                m.caixa(-.013, .013, -.115, .022, .215, .290, 'metal', tom=mult(COR['aco'], 0.86), chanfro=.006)
                m.caixa(-.007, .007, -.150, -.112, .198, .308, 'liso', tom=mult(COR['aco'], 1.21))
            elif qual == 'enxada':
                cabo(m, -.22, .36)
                m.caixa(-.060, .060, -.150, -.010, .340, .356, 'metal', tom=mult(COR['ferro'], 1.11), chanfro=.004)
            elif qual == 'picareta':
                cabo(m, -.16, .30)
                for s in (-1, 1):
                    m.vara((0, 0, .285), (0, .10 * s, .272), .017, .013, 'metal', lados=4, tom=mult(COR['ferro'], 1.11), pontas=False)
                    m.vara((0, .10 * s, .272), (0, .175 * s, .235), .013, .003, 'liso', lados=4, tom=mult(COR['aco'], 1.07))
            elif qual in ('marreta', 'martelo'):
                k = 1.0 if qual == 'marreta' else .72
                cabo(m, -.07, .24 * k + .04)
                m.caixa(-.032 * k, .032 * k, -.066 * k, .066 * k, .24 * k, .24 * k + .072 * k, 'tabua' if qual == 'marreta' else 'metal', tom=mult(COR['couro_claro'], 2.12) if qual == 'marreta' else mult(COR['ferro'], 1.19), chanfro=.008)
            elif qual == 'serrote':
                m.caixa(-.010, .010, -.030, .035, -.045, .045, 'tabua', tom=mult(COR['couro_claro'], 1.88), chanfro=.006)
                for s in (1, -1):
                    q = [(.003 * s, .036, .04), (.003 * s, -.050, .04), (.003 * s, -.014, .36), (.003 * s, .034, .36)]
                    m.face(q if s < 0 else list(reversed(q)), 'liso', tom=mult(COR['aco'], 1.14))
            elif qual == 'pa':
                cabo(m, -.22, .34)
                m.caixa(-.072, .072, -.008, .008, .33, .50, 'tabua', tom=mult(COR['palha'], 1.08), chanfro=.006)
            elif qual == 'tenaz':
                for s in (-1, 1):
                    m.vara((.016 * s, 0, -.09), (0, 0, .12), .007, mat='metal', lados=4, tom=mult(COR['ferro'], 1.04))
                    m.vara((0, 0, .12), (.024 * s, 0, .20), .008, .005, 'metal', lados=4, tom=mult(COR['ferro'], 1.04))
                if m.nivel < 2: m.caixa(-.020, .020, -.018, .018, .185, .225, 'liso', tom=mult(COR['brasa'], 1.29))
            elif qual == 'vara':
                m.vara((0, 0, -.10), (0, 0, .78), .010, .004, 'tronco', lados=4, tom=mult(COR['palha'], 1.00))
                m.vara((0, 0, .78), (0, -.10, .30), .002, mat='liso', lados=3, tom=COR['branco'], pontas=False)
            elif qual == 'cambito':
                cabo(m, -.30, .40, .012)
                m.vara((0, 0, .40), (0, -.06, .47), .011, .010, 'tronco', lados=5, tom=mult(COR['pau'], 1.20))
                m.vara((0, -.06, .47), (0, -.10, .42), .010, .007, 'tronco', lados=5, tom=mult(COR['pau'], 1.20))
            elif qual == 'aguilhada':
                m.vara((0, 0, -.42), (0, 0, .78), .018, .015, 'tronco', lados=5, tom=mult(COR['palha'], 0.79))
                if unidade == 'lance_carrier':
                    # Ponta losangular com ombros abertos e encaixe escuro.
                    m.vara((0, 0, .75), (0, 0, .81), .018, .048, 'metal', lados=4, tom=COR['ferro'], pontas=False)
                    m.vara((0, 0, .81), (0, 0, .975), .048, .001, 'liso', lados=4, tom=mult(COR['aco'], 1.44), pontas=False)
                else:
                    m.vara((0, 0, .77), (0, 0, .93), .028, .001, 'liso', lados=4, tom=mult(COR['aco'], 1.21))
            elif qual == 'ferrao':
                m.vara((0, 0, -.42), (0, 0, .92), .019, .016, 'tronco', lados=5, tom=mult(COR['pau'], 1.07))
                m.vara((0, 0, .90), (0, 0, .95), .016, .044, 'liso', lados=4, tom=mult(COR['aco'], 1.00), pontas=False)
                m.vara((0, 0, .95), (0, 0, 1.16), .044, .001, 'liso', lados=4, tom=mult(COR['aco'], 1.29), pontas=False)
                with m.bando(1.0):
                    m.face([(0, .012, .87), (0, .11, .83), (0, .012, .77)], 'pano', tom=(.5, .5, .5))
                    m.face([(0, .012, .77), (0, .11, .83), (0, .012, .87)], 'pano', tom=(.5, .5, .5))
            elif qual in ('bacamarte', 'espingarda'):
                boca = qual == 'bacamarte'
                m.caixa(-.018, .018, -.026, .062, -.23, -.06, 'tabua', tom=mult(COR['pau'], 1.00), chanfro=.006)
                m.caixa(-.012, .012, -.014, .018, -.07, .16, 'tabua', tom=mult(COR['pau'], 1.00), chanfro=.004)
                m.vara((0, -.012, -.03), (0, -.012, .40), .019, .019, 'metal', lados=6, tom=mult(COR['ferro'], 0.89))
                if unidade == 'crossbowman' and m.nivel < 2:
                    m.vara((0, -.012, .48), (0, -.012, .505), .057, .064, 'metal', lados=7, tom=COR['ferro'], pontas=False)
                if boca: m.vara((0, -.012, .37), (0, -.012, .50), .021, .055, 'metal', lados=7, tom=mult(COR['latao'], 1.20))
                if m.nivel == 0: m.caixa(-.018, .018, -.030, .002, -.045, -.010, 'metal', tom=mult(COR['latao'], 1.00))
            elif qual == 'funda':
                for s in (-.012, .012): m.vara((s, 0, 0), (0, 0, -.20), .004, mat='couro', lados=3, tom=mult(COR['couro_claro'], 1.12), pontas=False)
                m.bola((0, 0, -.21), (.026, .026, .020), 'couro', mult(COR['couro_claro'], 1.12), 6, 3)
            elif qual == 'porrete':
                m.vara((0, 0, -.09), (0, 0, .34), .014, .036, 'tronco', lados=6, tom=mult(COR['pau'], 1.07))
                if m.nivel == 0:
                    for i in range(6): m.bola((.036 * math.cos(i * 1.05), .036 * math.sin(i * 1.05), .22 + .10 * (i % 2)), (.009, .009, .009), 'metal', mult(COR['aco'], 1.07), 4, 2)
            elif qual == 'cruz':
                m.vara((0, 0, -.05), (0, 0, .17), .009, mat='tronco', lados=4, tom=mult(COR['pau'], 1.00))
                m.vara((-.048, 0, .10), (.048, 0, .10), .009, mat='tronco', lados=4, tom=mult(COR['pau'], 1.00))
            else: raise ValueError(qual)


# ---- receitas
CIVIS = {
    'serf': dict(camisa='algodao', calca='brim_claro', chapeu='palha', aba=.150, arma=None, faixa=True),
    'laborer': dict(camisa='azul', calca='brim', chapeu='palha', arma='marreta', cinto=True),
    'stonemason': dict(camisa='cinza', calca='brim', chapeu='palha', aba=.146, palha=.90, arma='picareta', avental='couro', barba=1),
    'woodcutter': dict(camisa='vermelho', calca='brim', chapeu='palha', aba=.155, arma='machado', barba=1, manga='longa'),
    'carpenter': dict(camisa='cru', calca='terra', chapeu='palha', aba=.152, palha=1.04, arma='serrote', avental='couro_claro', bigode=True),
    'farmer': dict(camisa='cru', calca='brim_claro', chapeu='palha', aba=.195, arma='enxada'),
    'baker': dict(camisa='branco', calca='brim_claro', chapeu='palha', aba=.142, palha=1.10, arma='pa', avental='branco'),
    'animal_breeder': dict(camisa='verde', calca='terra', chapeu='palha', aba=.175, arma='cambito', alforje=1, cor_alforje='cru'),
    'butcher': dict(camisa='algodao', calca='brim', chapeu='palha', aba=.150, arma='faca', avental='vermelho', bigode=True),
    'fisherman': dict(camisa='azul', calca='algodao', chapeu='palha', aba=.185, arma='vara', alforje=1, cor_alforje='palha'),
    'miner': dict(camisa='cinza', calca='brim', chapeu='palha', aba=.138, palha=.70, arma='picareta', barba=1, faixa=True, alforje=1),
    'metallurgist': dict(camisa='terra', calca='brim', chapeu='palha', aba=.148, palha=.62, arma='tenaz', avental='couro_escuro', manga='longa', bigode=True),
    'blacksmith': dict(camisa='cinza', calca='brim', chapeu='palha', aba=.156, palha=.74, arma='martelo', avental='couro_escuro', massa=1.10, barba=1),
    # o chapeu de couro novo do aprendiz ainda vai nas costas: quem o tem na cabeca recebe ordem, e ele nao recebe
    'recruit': dict(camisa='caqui', calca='caqui', chapeu='palha', aba=.150, palha=1.10, couro_nas_costas=True, arma=None, perneira=True, manga='longa'),
}
MILITARES = {
    'militia': dict(camisa='caqui', calca='brim', chapeu='couro', dobra='pequena', arma='facao', faixa=True, lenco_grande=True, alforje=1, manga='longa', massa=1.08),
    'axe_fighter': dict(camisa='caqui', calca='brim', chapeu='couro', arma='facao', gibao=True, ombro=True, lenco_grande=True, perneira=True, massa=1.12),
    'sword_fighter': dict(camisa='caqui', calca='brim', chapeu='couro', cor_chapeu='couro_escuro', arma='peixeira', gibao=True, cor_gibao='couro', peitoral=True, ombro=True, lenco_grande=True, perneira=True, massa=1.18, barba=1),
    'bowman': dict(camisa='verde', calca='brim', chapeu='couro', dobra='lados', arma='bodoque', gibao=True, cor_gibao='couro_claro', alforje=2, cor_alforje='cru', lenco_grande=True, perneira=True, manta=True, massa=1.05),
    'crossbowman': dict(camisa='caqui', calca='brim', chapeu='couro', dobra='testa', arma='bacamarte', gibao=True, cor_gibao='couro', cartucheira=2, alforje=2, cor_alforje='cru', ombro=True, lenco_grande=True, perneira=True, massa=1.12, bigode=True),
    'lance_carrier': dict(camisa='cru', calca='brim', chapeu='couro', dobra='curta', arma='aguilhada', gibao=True, manta=True, lenco_grande=True, perneira=True, massa=1.08),
    'pikeman': dict(camisa='caqui', calca='brim', chapeu='couro', dobra='curta', cor_chapeu='couro_escuro', arma='ferrao', gibao=True, cor_gibao='couro', peitoral=True, manta=True, lenco_grande=True, perneira=True, massa=1.16),
    'scout': dict(camisa='cru', calca='couro_claro', chapeu='couro', arma='facao', gibao=True, ombro=True, lenco_grande=True, perneira=True, massa=1.08, cavalo='castanho'),
    'knight': dict(camisa='branco', calca='brim', chapeu='couro', cor_chapeu='couro_escuro', arma='peixeira', gibao=True, cor_gibao='couro', peitoral=True, cartucheira=2, ombro=True, lenco_grande=True, perneira=True, massa=1.16, barba=1, cavalo='tordilho'),
}
# palha e chapeu de civil (GDD §9.5): quem luta por contrato usa couro, pano ou nada
MERCENARIOS = {
    'priest': dict(batina=True, chapeu='padre', arma='cruz', cinto=False, calca='preto'),
    'rebel': dict(camisa='algodao', calca='algodao', chapeu='couro', dobra='curta', arma='aguilhada', faixa=True, lenco_grande=True, manta=True, barba=1),
    'rogue': dict(camisa='verde', calca='brim', chapeu='pano', arma='funda', faixa=True, lenco_grande=True, alforje=1, manga='longa'),
    'vagabond': dict(camisa='terra', calca='brim_claro', chapeu='couro', cor_chapeu='couro_claro', arma='facao', faixa=True, lenco_grande=True, barba=1, cavalo='baio'),
    'barbarian': dict(camisa='terra', calca='brim', chapeu='nenhum', arma='porrete', faixa=True, ombro=True, lenco_grande=True, massa=1.28, barba=1),
    'warrior': dict(camisa='branco', calca='caqui', chapeu='couro', arma='facao', cartucheira=2, faixa=True, ombro=True, lenco_grande=True, perneira=True, massa=1.14, manga='longa', bigode=True),
}
JEITO = {None: 'civil', 'facao': 'lamina', 'peixeira': 'lamina', 'porrete': 'lamina', 'aguilhada': 'haste', 'ferrao': 'haste', 'bacamarte': 'cano', 'espingarda': 'cano', 'bodoque': 'bodoque', 'funda': 'funda', 'cruz': 'padre'}
# pelo, crina e cana da perna: escuras as pontas, como no cavalo de verdade, e e isso que desenha a perna contra o chao
PELO = {'castanho': ('#8a4f2a', '#2a1a14', '#3a241a'), 'tordilho': ('#b5aea2', '#3b3532', '#4c4541'), 'baio': ('#bd935c', '#2f211a', '#3f2c20')}


def cavalo(m, cor):
    """O cavalo de vaqueiro: pequeno, seco, de sela de couro e manta do bando."""
    pelo, crina, cana = (linear(c) for c in PELO[cor])
    branco = linear('#d9d0bf')
    H, PC, CB, RB = P.H_CORPO, P.H_PESCOCO, P.H_CABECA, P.H_RABO
    y = Vector((0, 1, 0))
    def anel(yy, z, rx, rz, w): return (Vector((0, yy, z)), rx, rz, w)
    # tronco ao longo do corpo: aneis no plano xz
    corpo_ = [anel(-.43, .70, .078, .090, (H, H, 1)), anel(-.36, .665, .144, .148, (H, H, 1)), anel(-.18, .650, .146, .156, (H, H, 1)), anel(.05, .640, .142, .158, (H, H, 1)), anel(.24, .660, .134, .150, (H, H, 1)), anel(.38, .690, .108, .125, (H, H, 1)), anel(.45, .700, .050, .070, (H, H, 1))]
    tubo_y(m, corpo_, 'liso', pelo, 10)
    # pescoco arqueado e cabeca recolhida: de frente e do alto, o focinho nao pode tapar as maos, senao o cavalo vira motocicleta
    pesc = [(Vector((0, -.32, .70)), .084, .128, (H, PC, .6)), (Vector((0, -.435, .835)), .066, .108, (PC, PC, 1)), (Vector((0, -.500, .965)), .058, .084, (PC, CB, .5))]
    tubo_y(m, pesc, 'liso', pelo, 8, Vector((0, -.70, .71)).normalized())
    eixo = Vector((0, -.70, -.71)).normalized()
    cab = [(Vector((0, -.462, .998)), .066, .074, (CB, CB, 1)), (Vector((0, -.560, .930)), .072, .076, (CB, CB, 1)), (Vector((0, -.652, .826)), .050, .054, (CB, CB, 1)), (Vector((0, -.698, .768)), .044, .045, (CB, CB, 1))]
    # a cara e mais escura que o peito: sem isso a cabeca some contra o corpo claro
    cara = mult(pelo, .36 if cor == 'tordilho' else .74)
    tubo_y(m, cab, 'liso', cara, 7, eixo, True)
    with m.osso(CB):
        for x in (-1, 1): m.vara((.044 * x, -.470, 1.045), (.086 * x, -.465, 1.185), .032 if m.nivel < 2 else .042, .004, 'liso', lados=4 if m.nivel < 2 else 3, tom=mult(pelo, .8))
        # a frente aberta: a malha branca da testa ao focinho
        alto = Vector((0, -.71, .70)).normalized()
        larg = (.012, .024, .016, .022) if m.nivel < 2 else (.026, .036, .030, .034)
        pts = [(c + alto * (rz + .006), l) for (c, _, rz, _), l in zip(cab, larg)]
        if m.nivel == 2: pts = [pts[0], pts[-1]]
        for (a, la), (b, lb) in zip(pts, pts[1:]):
            m.face([a + Vector((-la, 0, 0)), b + Vector((-lb, 0, 0)), b + Vector((lb, 0, 0)), a + Vector((la, 0, 0))], 'liso', tom=branco, normais=[tuple(alto)] * 4)
        if m.nivel < 2: m.caixa(-.050, .050, -.742, -.676, .726, .790, 'liso', tom=mult(crina, 1.2), chanfro=.014)
        # os olhos dos lados da testa e o topete entre as orelhas
        if m.nivel < 2:
            for x in (-1, 1): m.caixa(.066 * x - .012, .066 * x + .012, -.575, -.545, .925, .958, 'liso', tom=mult(crina, .55), chanfro=0)
            if m.nivel == 0: m.vara((0, -.455, 1.075), (0, -.565, 1.000), .030, .006, 'liso', lados=4, tom=mult(crina, 1.2))
        if m.nivel == 0:
            for a, b in (((-.060, -.672, .884), (.060, -.672, .884)), ((-.074, -.490, .990), (-.058, -.640, .852)), ((.074, -.490, .990), (.058, -.640, .852)), ((-.058, -.640, .845), (-.080, -.20, .90)), ((.058, -.640, .845), (.080, -.20, .90))): m.vara(a, b, .008, mat='couro', lados=4, tom=mult(COR['couro_escuro'], 1.16))
    # crina: uma lamina grossa no alto do pescoco
    n = 5 if m.nivel == 0 else 3 if m.nivel == 1 else 2
    for i in range(n):
        a, b = i / n, (i + 1) / n
        q = [Vector((0, -.29 - .21 * a, .835 + .215 * a)), Vector((0, -.29 - .21 * b, .835 + .215 * b))]
        w = (PC, CB, 1 - .5 * a)
        for s in (-1, 1):
            f = [q[0] + Vector((.034 * s, .045, -.060)), q[1] + Vector((.034 * s, .045, -.060)), q[1] + Vector((0, .02, .034)), q[0] + Vector((0, .02, .034))]
            m.face(f if s > 0 else list(reversed(f)), 'liso', tom=mult(crina, 1.2), normais=[(s, .3, .5)] * 4, pesos=[w] * 4)
    with m.osso(RB):
        tubo_y(m, [(Vector((0, .42, .745)), .024, .024, (RB, RB, 1)), (Vector((0, .54, .68)), .044, .044, (RB, RB, 1)), (Vector((0, .60, .48)), .050, .042, (RB, RB, 1)), (Vector((0, .59, .28)), .012, .012, (RB, RB, 1))], 'liso', crina, 6, Vector((0, .3, -.95)).normalized())
    for i, (a, b, c) in enumerate(P.H_PERNAS):
        x = P.H_X * (-1 if i % 2 == 0 else 1)
        yy = P.H_FRENTE if i < 2 else P.H_TRAS
        j = .01 if i < 2 else .035
        k = 1.0 if i < 2 else 1.28
        coxa = [((x * .92, yy, .66), .054 * k, .074 * k, (H, a, .55)), ((x, yy + j * .3, .47), .046 * k, .056 * k, (a, a, 1)), ((x, yy + j, .32), .034, .040, (a, b, .5))]
        canela = [((x, yy + j, .32), .034, .040, (a, b, .5)), ((x, yy + j * .8, .27), .030, .034, (b, a, .75)), ((x, yy + j * .2, .10 if m.nivel < 2 else .02), .025, .028, (b, c, .6))]
        m.tubo(coxa if m.nivel == 0 else coxa[::2], 'liso', pelo, 7)
        m.tubo(canela if m.nivel == 0 else canela[::2], 'liso', cana, 7)
        if m.nivel == 2: continue
        with m.osso(c): m.tubo([((x, yy - .004, .105), .027, .030, (b, c, .4)), ((x, yy - .012, .0), .037, .043, (c, c, 1))], 'liso', mult(crina, 1.3), 7)
    # sela, manta do bando e loros
    with m.osso(H):
        with m.bando(1.0):
            tubo_y(m, [anel(-.155, .652, .166, .172, (H, H, 1)), anel(.185, .650, .168, .172, (H, H, 1))], 'pano', (.5, .5, .5), 10, parcial=True)
            # o peitoral de pano: de frente e de longe, e ele que diz de que bando e o cavaleiro
            n = (4, 2, 1)[m.nivel]
            for i in range(n):
                a, b = (-1.15 + 2.30 * k / n for k in (i, i + 1))
                X = lambda t, z: Vector((.156 * math.sin(t), -.30 - .172 * math.cos(t), z))
                m.face([X(a, .585), X(b, .585), X(b, .775), X(a, .775)], 'pano', tom=(.5, .5, .5), normais=[(math.sin(t), -math.cos(t), .25) for t in (a, b, b, a)], pesos=[(H, H, 1)] * 4)
        m.bola((0, .03, .800), (.088, .150, .040), 'couro', mult(COR['couro'], 1.19), 9, 4, .3, 1.0)
        if m.nivel < 2: m.caixa(-.030, .030, -.125, -.085, .800, .870, 'couro', tom=mult(COR['couro_escuro'], 1.26), chanfro=.012)
        m.caixa(-.075, .075, .150, .182, .800, .868, 'couro', tom=mult(COR['couro_escuro'], 1.26), chanfro=.012)
        if m.nivel < 2:
            for x in (-1, 1) if m.nivel == 0 else (): m.vara((.120 * x, -.03, .76), (.160 * x, -.06, .46), .008, mat='couro', lados=4, tom=mult(COR['couro_escuro'], 1.26))
        if m.nivel == 0:
            for x in (-1, 1): m.caixa(.165 * x - .035, .165 * x + .035, .20, .33, .60, .73, 'couro', tom=mult(COR['couro_claro'], 1.06), chanfro=.016)


def tubo_y(m, aneis, mat, tom, lados, eixo=None, fecha=False, parcial=False):
    """Como `Corpo.tubo`, com aneis de pe: raio x na horizontal e raio 'alto' na perpendicular ao eixo do corpo."""
    eixo = Vector((0, 1, 0)) if eixo is None else eixo
    n = lados if m.nivel == 0 else max(5, round(lados * .55)) if m.nivel == 1 else 4
    if m.nivel == 2 and len(aneis) > 3: aneis = [aneis[0], aneis[len(aneis) // 2], aneis[-1]]
    elif m.nivel == 1 and len(aneis) > 4: aneis = [aneis[0], *aneis[1:-1:2], aneis[-1]]
    ux = Vector((1, 0, 0))
    uz = ux.cross(eixo).normalized()
    if uz.z < 0: uz = -uz
    de, ate = (-.10, .60) if parcial else (0, 1)
    k = max(4, round(n * .7)) if parcial else n
    def p(i, j):
        c, rx, rz, w = aneis[i]
        a = 2 * math.pi * (de + (ate - de) * j / k)
        fora = ux * math.cos(a) * rx + uz * math.sin(a) * rz
        return Vector(c) + fora, (ux * math.cos(a) / rx + uz * math.sin(a) / rz).normalized(), w
    vira = (Vector(aneis[-1][0]) - Vector(aneis[0][0])).dot(ux.cross(uz)) < 0
    for i in range(len(aneis) - 1):
        for j in range(k):
            q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]
            if vira: q.reverse()
            alto = sum(a.z for a, _, _ in q) / 4
            m.face([a for a, _, _ in q], mat, tom=tom if parcial else mult(tom, .82 + .36 * max(0, min(1, (alto - .45) / .4)) if mat == 'liso' else 1), normais=[b for _, b, _ in q], pesos=[c for _, _, c in q])


def montar(ident, nivel):
    r = {**CIVIS, **MILITARES, **MERCENARIOS}[ident]
    m = Corpo(ident, nivel)
    if r.get('cavalo'):
        cavalo(m, r['cavalo'])
        # a pessoa nasce em pe na pose de ligacao, como as que andam: quem a poe na sela e a pose
    corpo(m, r)
    vestir(m, r)
    chapeu(m, r.get('chapeu', 'palha'), r)
    ferramenta(m, r.get('arma'), ident)
    return m, r
