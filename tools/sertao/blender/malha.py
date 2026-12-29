"""A malha do sertao: acumula faces com material, tom, etapa de obra, limiar de dano e parte movel, e grava GLB.

Eixos do Blender: x = leste, -y = sul (a frente), z = altura. Uma unidade = uma celula do mapa; a origem fica no centro do
lote, no chao. O GLB sai com y para cima e o sul em +z, como o mundo do jogo.

Por vertice, alem de posicao, normal e uv:
  COLOR_0  tom (0,5 = cor da textura) em RGB e a oclusao em A;
  _DADOS   camada da textura, comeco e fim da faixa de obra em que a face existe, limiar de dano em que ela some;
  _MARCA   parte movel (0 = parada) e quanto do tecido recebe a cor do bando.
"""
import json
import math
import random
import struct
from contextlib import contextmanager

from mathutils import Matrix, Vector, noise
from mathutils.bvhtree import BVHTree

CAMADAS = ['terra', 'lama', 'areia', 'capim', 'pedra', 'estrada', 'taipa', 'cal', 'pedra_seca', 'tabua', 'tronco', 'telha',
           'palha', 'folha', 'pano', 'metal', 'couro', 'liso', 'ramo']
CAMADA = {n: i for i, n in enumerate(CAMADAS)}
# quantas celulas do mundo uma repeticao da textura cobre
REPETE = {'pedra': 2.0, 'taipa': 1.7, 'cal': 2.2, 'pedra_seca': 1.25, 'tabua': 0.95, 'tronco': 0.8, 'telha': 1.2, 'palha': 1.1,
          'folha': 0.9, 'pano': 0.5, 'metal': 0.6, 'couro': 0.6, 'liso': 1.0, 'terra': 2.5, 'areia': 2.5, 'lama': 2.5,
          'capim': 2.0, 'estrada': 2.0, 'ramo': 1.0}
SEMPRE = 9.0


def linear(hexa):
    """#rrggbb em sRGB -> linear."""
    def canal(c):
        c /= 255
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return tuple(canal(int(hexa[i:i + 2], 16)) for i in (1, 3, 5))


# onde o empeno le o ruido para leste, norte e alto
DESVIOS = (Vector((9.3, -1.5, -7.9)), Vector((0, 0, 0)), Vector((6.3, 0.2, -2.7)))


def lados_da_volta(nivel, lados, raio):
    """K-ARTE-REDONDO-NO-ZOOM: volta de um quarto de celula para cima se le redonda no zoom de jogo; a menor fica como foi pedida."""
    return max(lados, (14, 14, 9)[nivel]) if raio >= 0.25 - 1e-6 else lados


class Malha:
    def __init__(self, nome, nivel=0, semente=1):
        self.nome, self.nivel = nome, nivel
        self.sorte = random.Random(f'{nome}:{semente}')
        self.faces = []
        self.ancoras = {}
        self.partes = {}
        self._m = Matrix.Identity(4)
        self._fase = ('parede', None)
        self._parte = 0
        self._time = 0.0
        self._dano = SEMPRE
        self.alto = 2.4
        # o monte de fruta e o tacho sao o assunto da peca: no nivel do meio eles seguem redondos
        self.redondo = False

    # ---- contexto
    @contextmanager
    def em(self, m):
        antes, self._m = self._m, self._m @ m
        yield self
        self._m = antes

    @contextmanager
    def fase(self, nome, dano=None):
        antes = (self._fase, self._dano)
        self._fase, self._dano = nome, SEMPRE if dano is None else dano
        yield self
        self._fase, self._dano = antes

    @contextmanager
    def parte(self, numero, pivo, eixo, nome):
        """Uma peca que a tela gira ou move: `pivo` e `eixo` em coordenadas do lote."""
        antes, self._parte = self._parte, numero
        self.partes[numero] = {'nome': nome, 'pivo': list(pivo), 'eixo': list(eixo)}
        yield self
        self._parte = antes

    @contextmanager
    def bando(self, quanto=1.0):
        antes, self._time = self._time, quanto
        yield self
        self._time = antes

    def acaso(self, a, b):
        return self.sorte.uniform(a, b)

    def tom(self, base=1.0, varia=0.06):
        t = base * (1 + self.acaso(-varia, varia))
        return (t, t, t)

    def ancora(self, nome, x, y, z, **extra):
        self.ancoras[nome] = {'x': x, 'y': z, 'z': -y, **extra}

    def _faixa(self, meio):
        f = self._fase
        r = self.sorte.random()
        h = min(1.0, max(0.0, meio.z / self.alto))
        if f == 'alicerce': return (0.03 + 0.1 * r, SEMPRE)
        if f == 'esqueleto': return (0.14 + 0.2 * h, SEMPRE)
        if f == 'parede': return (0.36 + 0.32 * h, SEMPRE)
        if f == 'telhado': return (0.72 + 0.22 * r, SEMPRE)
        if f == 'andaime': return (0.3 + 0.05 * h, 0.995)
        if f == 'acabamento': return (0.95, SEMPRE)
        if f == 'objeto': return (0.995, SEMPRE)
        if f == 'ruina': return (0.0, SEMPRE)
        if f == 'marco': return (0.001, 0.42)
        raise ValueError(f)

    # ---- faces
    def face(self, pontos, mat, tom=(1, 1, 1), normais=None, eixo_u=None, uv0=None, ini=None, pesos=None):
        """Um poligono convexo, no sentido anti-horario visto de fora. `eixo_u` alinha a textura (a fibra corre no v).

        `pesos` so serve ao corpo articulado (`gente.Corpo`); o bicho parado do lote usa a mesma peca e nao tem osso."""
        del pesos
        ps = [self._m @ Vector(p) for p in pontos]
        n = Vector((0, 0, 0))
        for i in range(1, len(ps) - 1):
            n += (ps[i] - ps[0]).cross(ps[i + 1] - ps[0])
        if n.length < 1e-9: return
        n.normalize()
        if eixo_u is None:
            u = Vector((0, 0, 1)).cross(n) if abs(n.z) < 0.97 else Vector((1, 0, 0))
        else:
            u = self._m.to_3x3() @ Vector(eixo_u)
            u = u - n * u.dot(n)
            if u.length < 1e-6: u = Vector((1, 0, 0)) - n * n.x
        u.normalize()
        v = n.cross(u)
        k = 1 / REPETE[mat]
        du, dv = uv0 if uv0 is not None else (0.0, 0.0)
        uv = [(p.dot(u) * k + du, p.dot(v) * k + dv) for p in ps]
        rot = self._m.to_3x3()
        ns = [n] * len(ps) if normais is None else [(rot @ Vector(q)).normalized() for q in normais]
        meio = sum(ps, Vector((0, 0, 0))) / len(ps)
        a, b = self._faixa(meio)
        self.faces.append({'p': ps, 'n': ns, 'uv': uv, 'mat': CAMADA[mat], 'tom': tom, 'obra': (a if ini is None else ini, b),
                           'dano': self._dano, 'parte': self._parte, 'time': self._time, 'plana': normais is None})

    def carta(self, centro, frente, largo, alto, quarto, tom, luz=None, giro=0.0, cima=(0, 0, 1), dupla=False, pe=False):
        """Um recorte de folhagem: `quarto` escolhe o desenho (0 cheio, 1 ralo, 2 capim, 3 palma); `luz` e a normal que o sol ve.

        `pe`: o centro dado e o meio da borda de baixo. `dupla`: a mesma carta vista pelas costas.
        """
        c, n = Vector(centro), Vector(frente).normalized()
        u = Vector(cima).cross(n)
        if u.length < 1e-3: u = Vector((1, 0, 0)).cross(n)
        u = (Matrix.Rotation(giro, 3, n) @ u).normalized() * largo / 2
        v = n.cross(u).normalized() * alto / 2
        if pe: c = c + v
        ps = [c - u - v, c + u - v, c + u + v, c - u + v]
        x, y, f = (quarto % 2) * 0.5, (quarto // 2) * 0.5, 0.004
        uv = [(x + f, -(y + 0.5 - f)), (x + 0.5 - f, -(y + 0.5 - f)), (x + 0.5 - f, -(y + f)), (x + f, -(y + f))]
        ns = [Vector(luz or n).normalized()] * 4
        for ordem in ((0, 1, 2, 3), (1, 0, 3, 2))[:2 if dupla else 1]:
            self.face([ps[i] for i in ordem], 'ramo', tom=tom, normais=[ns[i] for i in ordem])
            self.faces[-1]['uv'] = [uv[i] for i in ordem]
            self.faces[-1]['carta'] = True

    def quadro(self, a, b, c, d, mat, **k):
        self.face([a, b, c, d], mat, **k)

    # ---- solidos
    def caixa(self, x0, x1, y0, y1, z0, z1, mat, tom=None, chanfro=0.0, sem=(), eixo_u=None):
        """Caixa com cantos quebrados. `sem` omite lados: 'x-','x+','y-','y+','z-','z+'."""
        t = self.tom() if tom is None else tom
        uv0 = (self.sorte.random(), self.sorte.random())
        sem = set(sem) | ({'z-'} if z0 <= 0.001 else set())
        c = min(chanfro, (x1 - x0) / 3, (y1 - y0) / 3, (z1 - z0) / 3) if self.nivel == 0 else 0
        lados = {
            'x-': ((-1, 0, 0), [(x0, y1, z0), (x0, y0, z0), (x0, y0, z1), (x0, y1, z1)]),
            'x+': ((1, 0, 0), [(x1, y0, z0), (x1, y1, z0), (x1, y1, z1), (x1, y0, z1)]),
            'y-': ((0, -1, 0), [(x0, y0, z0), (x1, y0, z0), (x1, y0, z1), (x0, y0, z1)]),
            'y+': ((0, 1, 0), [(x1, y1, z0), (x0, y1, z0), (x0, y1, z1), (x1, y1, z1)]),
            'z-': ((0, 0, -1), [(x0, y1, z0), (x1, y1, z0), (x1, y0, z0), (x0, y0, z0)]),
            'z+': ((0, 0, 1), [(x0, y0, z1), (x1, y0, z1), (x1, y1, z1), (x0, y1, z1)]),
        }
        meio = Vector(((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))
        def canto(p, n):
            """O canto da face recolhido do chanfro nos dois eixos que nao sao o da normal."""
            q = Vector(p)
            for i in range(3):
                if abs(n[i]) < 0.5: q[i] += c if q[i] < meio[i] else -c
            return q
        for nome, (n, ps) in lados.items():
            if nome in sem: continue
            self.face([canto(p, n) for p in ps] if c else ps, mat, tom=t, uv0=uv0, eixo_u=eixo_u)
        if not c: return
        claro = tuple(min(1.9, k * 1.12) for k in t)
        eixos = [(1, 0, 0), (-1, 0, 0), (0, 1, 0), (0, -1, 0), (0, 0, 1), (0, 0, -1)]
        lim = {(1, 0, 0): x1, (-1, 0, 0): x0, (0, 1, 0): y1, (0, -1, 0): y0, (0, 0, 1): z1, (0, 0, -1): z0}
        for i, a in enumerate(eixos):
            for b in eixos[i + 1:]:
                if Vector(a).dot(Vector(b)) != 0: continue
                if 'z-' in sem and (a[2] < 0 or b[2] < 0): continue
                e = Vector(a).cross(Vector(b))
                k = 0 if abs(e.x) > 0.5 else 1 if abs(e.y) > 0.5 else 2
                p0, p1 = [x0, y0, z0][k], [x1, y1, z1][k]
                def ponto(alto, na):
                    q = Vector((0, 0, 0))
                    q[k] = (p1 - c) if alto else (p0 + c)
                    for eixo in (a, b):
                        j = 0 if abs(eixo[0]) > 0.5 else 1 if abs(eixo[1]) > 0.5 else 2
                        q[j] = lim[eixo] - (0 if eixo is na else c * eixo[j])
                    return q
                ps, ns = [ponto(0, a), ponto(0, b), ponto(1, b), ponto(1, a)], [a, b, b, a]
                n = (ps[1] - ps[0]).cross(ps[2] - ps[0])
                if n.dot(Vector(a) + Vector(b)) < 0: ps.reverse(); ns.reverse()
                self.face(ps, mat, tom=claro, normais=ns, uv0=uv0)
        for sx in (0, 1):
            for sy in (0, 1):
                for sz in (0, 1):
                    if sz == 0 and 'z-' in sem: continue
                    X, Y, Z = (x1 if sx else x0), (y1 if sy else y0), (z1 if sz else z0)
                    dx, dy, dz = (-c if sx else c), (-c if sy else c), (-c if sz else c)
                    ps = [Vector((X, Y + dy, Z + dz)), Vector((X + dx, Y, Z + dz)), Vector((X + dx, Y + dy, Z))]
                    ns = [(1 if sx else -1, 0, 0), (0, 1 if sy else -1, 0), (0, 0, 1 if sz else -1)]
                    fora = Vector((1 if sx else -1, 1 if sy else -1, 1 if sz else -1))
                    if (ps[1] - ps[0]).cross(ps[2] - ps[0]).dot(fora) < 0: ps.reverse(); ns.reverse()
                    self.face(ps, mat, tom=claro, normais=ns, uv0=uv0)

    def vara(self, a, b, r0, r1=None, mat='tronco', lados=None, tom=None, pontas=True):
        """Um tronco redondo de `a` a `b`."""
        a, b = Vector(a), Vector(b)
        r1 = r0 if r1 is None else r1
        lados = lados or (6 if self.nivel == 0 else 4 if self.nivel == 1 else 3)
        t = self.tom() if tom is None else tom
        if self.nivel == 2 and pontas is True: pontas = r0 > 0.1
        d = (b - a).normalized()
        u = d.orthogonal().normalized()
        v = d.cross(u)
        uv0 = (self.sorte.random(), self.sorte.random())
        anel = [(u * math.cos(2 * math.pi * i / lados) + v * math.sin(2 * math.pi * i / lados)) for i in range(lados)]
        for i in range(lados):
            p, q = anel[i], anel[(i + 1) % lados]
            self.face([a + p * r0, a + q * r0, b + q * r1, b + p * r1], mat, tom=t, normais=[p, q, q, p], eixo_u=(q - p), uv0=uv0)
        if pontas:
            corte = tuple(min(1.9, k * 1.35) for k in t) if mat == 'tronco' else t
            self.face([b + p * r1 for p in anel], mat, tom=corte)
            if a.z > 0.01: self.face([a + p * r0 for p in reversed(anel)], mat, tom=corte)

    def torno(self, centro, perfil, mat, lados=10, tom=None, arco=(0.0, 1.0)):
        """Superficie de revolucao: `perfil` e a lista (raio, altura) de baixo para cima."""
        cx, cy, cz = centro
        lados = max(5, lados if self.nivel == 0 else min(lados, 8) if self.redondo else int(lados * 0.6)) if self.nivel < 2 else 5
        lados = lados_da_volta(self.nivel, lados, max(r for r, _ in perfil))
        if self.nivel == 2 and len(perfil) > 3:
            # de longe bastam a base, o bojo e a boca
            perfil = [perfil[0], max(perfil[1:-1], key=lambda p: p[0]), perfil[-1]]
        t = self.tom() if tom is None else tom
        a0, a1 = arco
        n = lados if a1 - a0 >= 0.999 else max(3, int(lados * (a1 - a0)))
        ang = [2 * math.pi * (a0 + (a1 - a0) * i / n) for i in range(n + 1)]
        ns = []
        for i in range(len(perfil)):
            r0, z0 = perfil[max(0, i - 1)]
            r1, z1 = perfil[min(len(perfil) - 1, i + 1)]
            ns.append(Vector((z1 - z0, r0 - r1)).normalized() if (r0, z0) != (r1, z1) else Vector((1, 0)))
        uv0 = (self.sorte.random(), self.sorte.random())
        for i in range(len(perfil) - 1):
            (r0, z0), (r1, z1) = perfil[i], perfil[i + 1]
            for j in range(n):
                c0, s0, c1, s1 = math.cos(ang[j]), math.sin(ang[j]), math.cos(ang[j + 1]), math.sin(ang[j + 1])
                ps = [(cx + r0 * c0, cy + r0 * s0, cz + z0), (cx + r0 * c1, cy + r0 * s1, cz + z0),
                      (cx + r1 * c1, cy + r1 * s1, cz + z1), (cx + r1 * c0, cy + r1 * s0, cz + z1)]
                nn = [(ns[i].x * c0, ns[i].x * s0, ns[i].y), (ns[i].x * c1, ns[i].x * s1, ns[i].y),
                      (ns[i + 1].x * c1, ns[i + 1].x * s1, ns[i + 1].y), (ns[i + 1].x * c0, ns[i + 1].x * s0, ns[i + 1].y)]
                if r1 < 1e-5: ps, nn = ps[:3], nn[:3]
                elif r0 < 1e-5: ps, nn = [ps[0], ps[2], ps[3]], [nn[0], nn[2], nn[3]]
                self.face(ps, mat, tom=t, normais=nn, uv0=uv0)

    # ---- acabamento de tudo
    def entortar(self, quanto=0.02, passo=1.1):
        """Casa de mao: um empeno suave e unico para o lote inteiro (sem abrir fresta). Peca movel fica reta.

        `noise.noise_vector` faria o mesmo, mas sorteia o deslocamento a cada processo: o mesmo script dava outro arquivo a cada vez."""
        if self.nivel == 2: return
        semente = Vector((self.sorte.uniform(0, 50), self.sorte.uniform(0, 50), 0))
        for f in self.faces:
            if f['parte']: continue
            for i, p in enumerate(f['p']):
                q = p * passo + semente
                d = Vector([noise.noise(q + o) for o in DESVIOS])
                k = min(1.0, max(0.0, p.z) / 0.25)
                f['p'][i] = p + Vector((d.x * k, d.y * k, d.z * k * 0.8)) * quanto

    def oclusao(self, raios=40, alcance=0.9):
        """Oclusao por vertice, com o chao: o assentamento da casa no terreiro e o fundo dos beirais."""
        ps, tris = [], []
        for f in self.faces:
            if f['parte'] or f['obra'][1] < 1 or 'carta' in f: continue
            b = len(ps)
            ps += f['p']
            tris += [(b, b + i, b + i + 1) for i in range(1, len(f['p']) - 1)]
        b = len(ps)
        ps += [Vector((-9, -9, -0.002)), Vector((9, -9, -0.002)), Vector((9, 9, -0.002)), Vector((-9, 9, -0.002))]
        tris += [(b, b + 1, b + 2), (b, b + 2, b + 3)]
        arvore = BVHTree.FromPolygons(ps, tris)
        dirs = []
        for i in range(raios):
            z = (i + 0.5) / raios
            r = math.sqrt(1 - z)
            a = i * 2.399963
            dirs.append((r * math.cos(a), r * math.sin(a), math.sqrt(z)))
        guardado = {}
        for f in self.faces:
            meio = sum(f['p'], Vector((0, 0, 0))) / len(f['p'])
            plano = f['n'][0] if f['plana'] else None
            f['ao'] = []
            for p, n in zip(f['p'], f['n']):
                n = plano or n
                q = p + (meio - p) * 0.06 + n * 0.012
                chave = (round(q.x, 2), round(q.y, 2), round(q.z, 2), round(n.x, 1), round(n.y, 1), round(n.z, 1))
                if chave not in guardado:
                    u = n.orthogonal().normalized()
                    v = n.cross(u)
                    livre = 0.0
                    for a, b2, c in dirs:
                        _, _, _, d = arvore.ray_cast(q, u * a + v * b2 + n * c, alcance)
                        livre += 1.0 if d is None else (d / alcance) ** 1.5
                    guardado[chave] = livre / raios
                f['ao'].append(guardado[chave])

    def poupar(self):
        """Tira do nivel de longe o que nenhuma vista mostra: a camera nao gira e o sol nao tem leste nem oeste, entao parede virada
        para leste ou oeste fica exatamente de perfil para as duas. Em todos os niveis sai a sola deitada no chao."""
        def sobra(f):
            if f['parte']: return False
            ps = f['p']
            n = (ps[1] - ps[0]).cross(ps[2] - ps[0]).normalized()
            if n.z < -0.99 and max(p.z for p in ps) < 0.004: return True
            return self.nivel == 2 and abs(n.x) > 0.9995
        self.faces = [f for f in self.faces if not sobra(f)]

    def triangulos(self):
        return sum(len(f['p']) - 2 for f in self.faces)

    def vertices(self):
        """Vertices soltos por face, com os iguais juntados: (atributos, indices)."""
        visto, linhas, indices = {}, [], []
        for f in self.faces:
            ids = []
            for i, p in enumerate(f['p']):
                n, uv = f['n'][i], f['uv'][i]
                ao = f['ao'][i] if 'ao' in f else 1.0
                linha = (round(p.x, 4), round(p.z, 4), round(-p.y, 4), round(n.x, 2), round(n.z, 2), round(-n.y, 2),
                         round(uv[0], 3), round(-uv[1], 3),
                         *(min(255, max(0, round(k * 127.5))) for k in f['tom']), min(255, max(0, round(ao * 255))),
                         f['mat'], round(f['obra'][0], 3), round(f['obra'][1], 3), round(f['dano'], 3), f['parte'], round(f['time'], 2))
                k = visto.get(linha)
                if k is None:
                    k = visto[linha] = len(linhas)
                    linhas.append(linha)
                ids.append(k)
            for i in range(1, len(ids) - 1):
                if len({ids[0], ids[i], ids[i + 1]}) == 3: indices += [ids[0], ids[i], ids[i + 1]]
        return linhas, indices


def gravar_glb(caminho, niveis, extras):
    """Um GLB com um no por nivel de detalhe (`nivel0`, `nivel1`, ...); as ancoras e partes vao em `extras` da cena."""
    blocos, vistas, acessos, nos, malhas = [], [], [], [], []
    tamanho = 0

    def por(dados, alvo):
        nonlocal tamanho
        sobra = (4 - len(dados) % 4) % 4
        vistas.append({'buffer': 0, 'byteOffset': tamanho, 'byteLength': len(dados), 'target': alvo})
        blocos.append(dados + b'\0' * sobra)
        tamanho += len(dados) + sobra
        return len(vistas) - 1

    def acesso(vista, tipo, comp, n, **k):
        acessos.append({'bufferView': vista, 'componentType': comp, 'count': n, 'type': tipo, **k})
        return len(acessos) - 1

    for nome, m in niveis:
        linhas, indices = m.vertices()
        n = len(linhas)
        cols = list(zip(*linhas))
        pos = struct.pack(f'<{3 * n}f', *(x for l in linhas for x in l[0:3]))
        nor = b''.join(struct.pack('<bbbx', *(max(-127, min(127, round(c * 127))) for c in l[3:6])) for l in linhas)
        uv = struct.pack(f'<{2 * n}f', *(x for l in linhas for x in l[6:8]))
        cor = b''.join(struct.pack('<4B', *l[8:12]) for l in linhas)
        dados = struct.pack(f'<{4 * n}f', *(x for l in linhas for x in l[12:16]))
        marca = struct.pack(f'<{2 * n}f', *(x for l in linhas for x in l[16:18]))
        largo = n > 65535
        ind = struct.pack(f'<{len(indices)}{"I" if largo else "H"}', *indices)
        a = {
            'POSITION': acesso(por(pos, 34962), 'VEC3', 5126, n, min=[min(c) for c in cols[0:3]], max=[max(c) for c in cols[0:3]]),
            'NORMAL': acesso(por(nor, 34962), 'VEC3', 5120, n, normalized=True),
            'TEXCOORD_0': acesso(por(uv, 34962), 'VEC2', 5126, n),
            'COLOR_0': acesso(por(cor, 34962), 'VEC4', 5121, n, normalized=True),
            '_DADOS': acesso(por(dados, 34962), 'VEC4', 5126, n),
            '_MARCA': acesso(por(marca, 34962), 'VEC2', 5126, n),
        }
        if len(linhas[0]) > 18: a['_OSSOS'] = acesso(por(struct.pack(f'<{3 * n}f', *(x for l in linhas for x in l[18:21])), 34962), 'VEC3', 5126, n)
        vistas[acessos[a['NORMAL']]['bufferView']]['byteStride'] = 4
        i = acesso(por(ind, 34963), 'SCALAR', 5125 if largo else 5123, len(indices))
        malhas.append({'name': nome, 'primitives': [{'attributes': a, 'indices': i}]})
        nos.append({'name': nome, 'mesh': len(malhas) - 1})
    doc = {'asset': {'version': '2.0', 'generator': 'pianco tools/sertao/blender'}, 'extensionsUsed': ['KHR_mesh_quantization'],
           'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': list(range(len(nos))), 'extras': extras}],
           'nodes': nos, 'meshes': malhas, 'accessors': acessos, 'bufferViews': vistas, 'buffers': [{'byteLength': tamanho}]}
    texto = json.dumps(doc, separators=(',', ':')).encode()
    texto += b' ' * ((4 - len(texto) % 4) % 4)
    corpo = b''.join(blocos)
    with open(caminho, 'wb') as arq:
        arq.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(texto) + 8 + len(corpo)))
        arq.write(struct.pack('<II', len(texto), 0x4E4F534A) + texto)
        arq.write(struct.pack('<II', len(corpo), 0x004E4942) + corpo)
