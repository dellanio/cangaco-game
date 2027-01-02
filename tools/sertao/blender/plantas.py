"""A caatinga: juazeiro, umbuzeiro, mandacaru, facheiro, xique-xique, macambira, capim, lavouras e pedras soltas.

A origem de cada planta e o pe dela. Parte 10 e o que o vento balanca.
"""
import math

from mathutils import Matrix, Vector, noise

from malha import linear

PLANTAS = {}
VENTO = 10


def planta(ident, balanca=True, teto=(520, 160, 40)):
    def guardar(f):
        PLANTAS[ident] = (f, balanca, teto)
        return f
    return guardar


def massa(m, c, r, achata=0.8, tom=1.0, fiapos=14, rugoso=0.28, mat='folha', aneis=5, gomos=8):
    """Uma touceira de folhas: bolha torta com fiapos na borda, para o recorte sair folhudo e nao liso."""
    c = Vector(c)
    if m.nivel == 1: aneis, gomos, fiapos = 3, 6, fiapos // 5
    if m.nivel == 2: aneis, gomos, fiapos = 3, 6 if r > 0.45 else 4, 0
    s = Vector((m.acaso(0, 40), m.acaso(0, 40), m.acaso(0, 40)))
    giro = m.acaso(0, 6.28)

    def ponto(i, j):
        t = math.pi * (i / aneis)
        a = giro + 2 * math.pi * (j % gomos) / gomos + (0.35 if i % 2 else 0)
        d = Vector((math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), -math.cos(t)))
        k = r * (1 + rugoso * noise.noise(d * 2.1 + s) + rugoso * 0.5 * noise.noise(d * 4.7 + s))
        return c + Vector((d.x * k, d.y * k, d.z * k * achata)), Vector((d.x, d.y, d.z / achata)).normalized()

    def cor(z):
        h = (z - c.z) / (r * achata) * 0.5 + 0.5
        return tuple(tom * (0.55 + 0.62 * h) * k for k in ((1.0, 1.0, 0.94) if h < 0.6 else (1.08, 1.05, 0.86)))

    for i in range(aneis):
        for j in range(gomos):
            q = [ponto(i, j), ponto(i, j + 1), ponto(i + 1, j + 1), ponto(i + 1, j)]
            if i == 0: q = [q[0], q[2], q[3]]
            elif i == aneis - 1: q = [q[0], q[1], q[2]]
            m.face([p for p, _ in q], mat, tom=cor(sum(p.z for p, _ in q) / len(q)), normais=[n for _, n in q])
    for _ in range(fiapos):
        t, a = math.acos(m.acaso(-0.55, 0.98)), m.acaso(0, 6.28)
        d = Vector((math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t)))
        p = c + Vector((d.x, d.y, d.z * achata)) * r * m.acaso(0.92, 1.08)
        u = d.cross(Vector((m.acaso(-1, 1), m.acaso(-1, 1), m.acaso(-1, 1)))).normalized()
        k = r * m.acaso(0.20, 0.34)
        fora = (d + Vector((0, 0, 0.25))).normalized()
        q = [p - u * k * 0.55 - fora * k * 0.4, p + u * k * 0.55 - fora * k * 0.4, p + fora * k]
        t2 = tuple(k2 * m.acaso(0.95, 1.2) for k2 in cor(p.z))
        m.face(q, mat, tom=t2, normais=[d] * 3)
        m.face([q[1], q[0], q[2]], mat, tom=t2, normais=[d] * 3)


def galho(m, a, b, r0, r1, curva=0.08, passos=3, tom=None):
    a, b = Vector(a), Vector(b)
    if m.nivel > 0: passos = 1
    lado = (b - a).orthogonal().normalized() * curva * (b - a).length
    pts = [a.lerp(b, i / passos) + lado * math.sin(math.pi * i / passos) for i in range(passos + 1)]
    t = tom or m.tom(1.0, 0.08)
    for i in range(passos):
        k0, k1 = r0 + (r1 - r0) * i / passos, r0 + (r1 - r0) * (i + 1) / passos
        m.vara(pts[i], pts[i + 1], k0, k1, 'tronco', lados=6 if m.nivel == 0 else 4 if m.nivel == 1 else 3, tom=t, pontas=False)
    return pts[-1]


def movel(m):
    return m.parte(VENTO, (0, 0, 0), (0, 0, 1), 'vento')


def copa(m, bolas, quantas, tamanho, quarto=0, tom=1.0, achata=0.78, miolo=0.80, claro=(1.10, 1.06, 0.90)):
    """Copa de folha recortada: miolo escuro que fecha os vaos e tufos virados para fora em volta de cada bola (x, y, z, r)."""
    meio = sum((Vector(b[:3]) * b[3] for b in bolas), Vector((0, 0, 0))) / sum(b[3] for b in bolas)
    baixo, alto = min(b[2] - b[3] * achata for b in bolas), max(b[2] + b[3] * achata for b in bolas)
    for x, y, z, r in bolas if m.nivel < 2 else bolas[:1]:
        k = 1.0 if m.nivel < 2 else 1.25
        massa(m, (x, y, z), r * miolo * k, achata, 0.50 * tom, 0, 0.12, aneis=4 if m.nivel == 0 and r > 0.3 else 3, gomos=6 if m.nivel == 0 else 5 if m.nivel == 1 else 4)
    area = sum(b[3] ** 2 for b in bolas)
    postas, i, tentativas = 0, 0, 0
    fila = [b for b in bolas for _ in range(max(1, round(100 * b[3] ** 2 / area)))]
    m.sorte.shuffle(fila)
    while postas < quantas and tentativas < quantas * 12:
        tentativas += 1
        x, y, z, r = fila[tentativas % len(fila)]
        i += 1
        t = math.acos(m.acaso(-0.35, 1.0))
        a = i * 2.39996
        d = Vector((math.sin(t) * math.cos(a), math.sin(t) * math.sin(a), math.cos(t)))
        p = Vector((x, y, z)) + Vector((d.x, d.y, d.z * achata)) * r * m.acaso(0.86, 1.04)
        if any((p - Vector(b[:3])).length < b[3] * 0.80 for b in bolas if b[:3] != (x, y, z)): continue
        fora = (d + Vector((m.acaso(-1, 1), m.acaso(-1, 1), m.acaso(-0.4, 0.9))) * 0.42).normalized()
        luz = (d * 0.55 + (p - meio).normalized() * 0.6 + Vector((0, 0, 0.35))).normalized()
        h = (p.z - baixo) / (alto - baixo)
        k = tom * (0.66 + 0.50 * h) * m.acaso(0.88, 1.12)
        g = tamanho * m.acaso(0.85, 1.18)
        m.carta(p, fora, g, g, quarto, tuple(k * (1 + (c - 1) * h) for c in claro), luz, m.acaso(0, 6.28))
        postas += 1


@planta('juazeiro')
def juazeiro(m):
    """Copa redonda, fechada e verde o ano todo, sobre um tronco curto que se abre cedo."""
    with m.fase('objeto'), movel(m):
        f = galho(m, (0, 0, 0), (0.05, 0.02, 0.48), 0.085, 0.065, passos=2, tom=(0.95,) * 3)
        if m.nivel == 0:
            for a in (0.4, 2.5, 4.5): galho(m, f, (0.3 * math.cos(a), 0.3 * math.sin(a), 0.86), 0.045, 0.02, passos=1)
        bolas = [(0.075, 0.02, 1.22, 0.445)] + [(r * math.cos(a), r * math.sin(a), z, k) for a, r, z, k in ((0.3, 0.45, 1.06, 0.31), (2.0, 0.42, 0.93, 0.30), (3.6, 0.46, 0.83, 0.32), (5.1, 0.34, 1.04, 0.33))]
        copa(m, bolas if m.nivel == 0 else bolas[:1] + bolas[1::2] if m.nivel == 1 else bolas[:1], (146, 40, 5)[m.nivel], (0.41, 0.58, 1.05)[m.nivel])


@planta('umbuzeiro')
def umbuzeiro(m):
    """Guarda-chuva baixo e largo: tronco grosso, galhos abertos e copa achatada, rala na seca."""
    with m.fase('objeto'), movel(m):
        f = galho(m, (0, 0, 0), (0, 0.02, 0.28), 0.13, 0.10, tom=(1.12,) * 3)
        n = 5 if m.nivel == 0 else 2 if m.nivel == 1 else 0
        bolas = [(0, 0, 0.90, 0.44 if m.nivel < 2 else 0.72)]
        for i in range(n):
            a = 6.283 * i / n + 0.4
            # Ramos desencontrados deixam a forquilha visível entre as ilhas de folhas.
            r=(.48,.36,.52,.42,.46)[i]
            p = galho(m, f, (r * math.cos(a), r * math.sin(a), (.72,.80,.61,.71,.57)[i]), 0.05, 0.022, 0.16, passos=2, tom=(1.12,) * 3)
            bolas.append((p.x * 1.2, p.y * 1.2, p.z + 0.08, (.34,.38,.30,.36,.32)[i]))
        copa(m, bolas, (72, 26, 5)[m.nivel], (0.45, 0.68, 1.10)[m.nivel], 1, 1.08, 0.57, 0.71)


def coluna(m, base, topo, r, gomos=7, tom=None):
    """Um braco de cacto: gomos fundos, ponta redonda e a crista clara dos espinhos."""
    base, topo = Vector(base), Vector(topo)
    d = (topo - base)
    alto = d.length
    d.normalize()
    u = d.orthogonal().normalized()
    v = d.cross(u)
    verde = tom or tuple(k * m.acaso(0.92, 1.08) for k in linear('#6f8a55'))
    k = gomos if m.nivel == 0 else 5 if m.nivel == 1 else 4
    aneis = [(0, 1.0), (alto - r * 0.9, 1.02), (alto - r * 0.25, 0.72), (alto, 0.0)] if m.nivel < 2 else [(0, 1.0), (alto, 0.7)]
    n = k * 2 if m.nivel == 0 else k
    def p(i, j):
        z, e = aneis[i]
        a = 2 * math.pi * j / n
        c = (1.0 if j % 2 == 0 else 0.72) if m.nivel == 0 else 0.9
        dr = u * math.cos(a) + v * math.sin(a)
        return base + d * z + dr * r * e * c, (dr + d * (0.0 if i < 2 else 0.8)).normalized()
    for i in range(len(aneis) - 1):
        for j in range(n):
            q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]
            if aneis[i + 1][1] == 0: q = q[:3]
            m.face([a for a, _ in q], 'liso', tom=tuple(c * (1.0 if j % 2 else 1.12) for c in verde), normais=[b for _, b in q])


@planta('mandacaru', balanca=False)
def mandacaru(m):
    """O candelabro: tronco e bracos que saem de lado e sobem retos."""
    with m.fase('objeto'):
        coluna(m, (0, 0, 0), (0.0, 0.0, 1.5), 0.085)
        bracos = [(0.0, 0.42, 0.30, 1.22), (2.4, 0.62, 0.26, 1.36), (4.1, 0.36, 0.33, 0.98), (5.2, 0.74, 0.2, 1.28)]
        for a, z, r, topo in bracos[:4 if m.nivel == 0 else 2]:
            x, y = r * math.cos(a), r * math.sin(a)
            if m.nivel < 2: coluna(m, (0, 0, z), (x, y, z + 0.1), 0.055, 4 if m.nivel == 0 else 5)
            coluna(m, (x, y, z + 0.05), (x * 1.06, y * 1.06, topo), 0.066, 5)
        if m.nivel == 0:
            for x, y, z in ((0.0, 0.0, 1.52), (0.33, 0.0, 1.24)):
                m.torno((x, y, z - 0.02), [(0.018, 0), (0.042, 0.035), (0, 0.045)], 'liso', lados=5, tom=linear('#c2456a'))


@planta('facheiro', balanca=False)
def facheiro(m):
    """Feixe alto e fino de colunas, mais azulado que o mandacaru."""
    with m.fase('objeto'):
        verde = tuple(k for k in linear('#5f7f68'))
        for i, (a, r, h) in enumerate([(0, 0, 1.75), (0.7, 0.17, 1.45), (2.3, 0.18, 1.6), (3.9, 0.17, 1.25), (5.3, 0.19, 1.5)][:5 if m.nivel == 0 else 4 if m.nivel == 1 else 2]):
            x, y = r * math.cos(a), r * math.sin(a)
            coluna(m, (x * 0.6, y * 0.6, 0), (x * 1.5, y * 1.5, h), 0.05, 5, tuple(k * m.acaso(0.9, 1.1) for k in verde))


@planta('xique-xique', balanca=False)
def xiquexique(m):
    """Moita rasteira de bracos que deitam e levantam a ponta."""
    with m.fase('objeto'):
        verde = linear('#7d8c5c')
        n = 5 if m.nivel == 0 else 4 if m.nivel == 1 else 3
        for i in range(n):
            a = 6.283 * i / n + m.acaso(-0.3, 0.3)
            r = m.acaso(0.24, 0.42)
            x, y = r * math.cos(a), r * math.sin(a)
            t = tuple(k * m.acaso(0.85, 1.15) for k in verde)
            alto = m.acaso(0.32, 0.55)
            if m.nivel == 0:
                coluna(m, (x * 0.1, y * 0.1, 0.02), (x, y, 0.13), 0.046, 4, t)
                coluna(m, (x * 0.9, y * 0.9, 0.06), (x * 1.12, y * 1.12, alto), 0.047, 4, t)
            else: coluna(m, (x * 0.1, y * 0.1, 0.0), (x * 1.08, y * 1.08, alto), 0.058, 4, t)
        # o miolo em pe fecha a moita: sem ele sobra um anel vazio no chao
        for i in range(3 if m.nivel == 0 else 2 if m.nivel == 1 else 1):
            a = 2.1 * i + m.acaso(-0.3, 0.3)
            x, y = 0.075 * math.cos(a), 0.075 * math.sin(a)
            coluna(m, (x, y, 0.0), (x * 1.9, y * 1.9, m.acaso(0.40, 0.60)), 0.05 if m.nivel < 2 else 0.075, 4, tuple(k * m.acaso(0.9, 1.15) for k in verde))


@planta('macambira', balanca=False)
def macambira(m):
    """Roseta de folhas em espada, arroxeada na ponta."""
    with m.fase('objeto'):
        voltas = [(12, 0.42, 0.14), (9, 0.33, 0.30), (6, 0.2, 0.42)] if m.nivel == 0 else [(8, 0.4, 0.2), (5, 0.25, 0.38)] if m.nivel == 1 else [(6, 0.36, 0.28)]
        for n, r, h in voltas:
            for i in range(n):
                a = 6.283 * i / n + m.acaso(-0.15, 0.15)
                d = Vector((math.cos(a), math.sin(a), 0))
                l = Vector((-d.y, d.x, 0)) * 0.045
                k = m.acaso(0.85, 1.15)
                meio, ponta = d * r * 0.55 * k + Vector((0, 0, h * k)), d * r * 1.15 * k + Vector((0, 0, h * 0.7 * k))
                verde, roxo = tuple(c * m.acaso(0.85, 1.1) for c in linear('#8a9560')), tuple(c * m.acaso(0.9, 1.1) for c in linear('#9a5f52'))
                m.face([d * 0.03 + l, d * 0.03 - l, meio - l * 0.8, meio + l * 0.8], 'liso', tom=verde, normais=[(d * 0.3 + Vector((0, 0, 1))).normalized()] * 4)
                m.face([meio + l * 0.8, meio - l * 0.8, ponta], 'liso', tom=roxo, normais=[(d * 0.5 + Vector((0, 0, 1))).normalized()] * 3)


def palma(m, topo, n, comprido, cai, largo, verde, dobras):
    """Coroa de folhas de palmeira: cada folha sai do topo, arqueia e cai, dobrada na nervura."""
    topo = Vector(topo)
    for i in range(n):
        a = 2.39996 * i + m.acaso(-0.15, 0.15)
        d = Vector((math.cos(a), math.sin(a), 0))
        l = Vector((-d.y, d.x, 0))
        sobe = m.acaso(0.10, 0.75) if i % 2 else m.acaso(-0.25, 0.35)
        c = comprido * m.acaso(0.86, 1.1)
        t = tuple(k * m.acaso(0.86, 1.16) for k in linear(verde))
        def ponto(s): return topo + d * c * s * (1 - 0.18 * s) + Vector((0, 0, c * (sobe * s - cai * s * s)))
        for j in range(dobras):
            s0, s1 = j / dobras, (j + 1) / dobras
            p0, p1 = ponto(s0), ponto(s1)
            w0, w1 = largo * math.sin(math.pi * (0.12 + 0.80 * s0)), largo * math.sin(math.pi * (0.12 + 0.80 * s1))
            for sinal in (-1, 1):
                b = [p0, p0 + l * w0 * sinal - Vector((0, 0, w0 * 0.55)), p1 + l * w1 * sinal - Vector((0, 0, w1 * 0.55)), p1]
                if sinal > 0: b = b[::-1]
                luz = (Vector((0, 0, 1)) + l * sinal * 0.45 + d * 0.3 * s1).normalized()
                k = 0.78 + 0.3 * s1
                m.face(b, 'liso', tom=tuple(x * k for x in t), normais=[luz] * 4)
                if m.nivel == 0: m.face(b[::-1], 'liso', tom=tuple(x * 0.55 for x in t), normais=[luz * 0.4 + Vector((0, 0, -0.6))] * 4)


def leque(m, c, d, longe, r, dedos, abre, cor, avesso):
    """A folha da carnauba: o talo sai do topo e a mao se abre em dedos soltos, com o recorte ate perto da palma."""
    d = d.normalized()
    n = Vector((m.acaso(-0.35, 0.35), m.acaso(-0.35, 0.35), 1.0)); n = n - d * n.dot(d)
    n = n.normalized() if n.length > 0.05 else d.orthogonal().normalized()
    l = n.cross(d)
    palma_da_mao = c + d * longe
    if m.nivel == 0: m.vara(c, palma_da_mao, 0.011, 0.008, 'liso', lados=3, tom=linear('#6f7a4c'), pontas=False)
    for k in range(dedos):
        a = abre * (2 * k / (dedos - 1) - 1)
        meio = abre / (dedos - 1) * 0.72
        def ponta(ang, q): return palma_da_mao + (d * math.cos(ang) + l * math.sin(ang)) * q
        comprido = r * (1.0 - 0.22 * abs(a) / abre)
        bico = ponta(a, comprido) - n * comprido * 0.22
        q = [palma_da_mao, ponta(a - meio, comprido * 0.62), bico, ponta(a + meio, comprido * 0.62)]
        luz = (n + d * 0.35 + Vector((0, 0, 0.25))).normalized()
        t = tuple(x * (0.92 if k % 2 else 1.10) for x in cor)
        # dois panos: o dedo dobra na nervura
        m.face([q[0], q[1], q[2]], 'liso', tom=t, normais=[luz] * 3)
        m.face([q[0], q[2], q[3]], 'liso', tom=tuple(x * 0.86 for x in t), normais=[luz] * 3)
        if avesso: m.face([q[0], q[3], q[1]], 'liso', tom=tuple(x * 0.5 for x in t), normais=[(luz * 0.3 - n).normalized()] * 3)


@planta('carnauba')
def carnauba(m):
    """Carnauba: fuste reto e fino, com a saia de talo velho no meio e a coroa em bola, de leques recortados e azulados de cera."""
    with m.fase('objeto'), movel(m):
        m.vara((0, 0, 0), (0.03, 0.02, 1.62), 0.062, 0.045, 'tronco', lados=(6, 4, 3)[m.nivel], tom=(1.2,) * 3, pontas=False)
        if m.nivel == 0:
            for z in (0.26, 0.52, 0.78): m.torno((0.01, 0.0, z), [(0.058, 0), (0.084, 0.05), (0.056, 0.09)], 'tronco', lados=5, tom=(0.95,) * 3)
        c = Vector((0.03, 0.02, 1.64))
        quantas, dedos = ((18, 7), (11, 6), (5, 3))[m.nivel]
        for i in range(quantas):
            z = 0.96 - 1.42 * (i + 0.5) / quantas
            a = 2.39996 * i + m.acaso(-0.2, 0.2); s = math.sqrt(1 - z * z)
            d = Vector((s * math.cos(a), s * math.sin(a), z))
            claro = 0.58 + 0.42 * (z + 0.46) / 1.42
            cor = tuple(k * claro * m.acaso(0.90, 1.12) for k in linear('#8fa886' if z > -0.1 else '#a39a68'))
            leque(m, c, d, 0.16, m.acaso(0.40, 0.48) * (1.0, 1.05, 1.2)[m.nivel], dedos, 1.25, cor, m.nivel == 0 and z > 0.1)


@planta('coqueiro')
def coqueiro(m):
    """Coqueiro de praia: tronco torto do vento, coroa larga de folha comprida que cai, e o cacho no meio."""
    with m.fase('objeto'), movel(m):
        pts = [Vector((0, 0, 0)), Vector((0.10, 0.03, 0.5)), Vector((0.24, 0.05, 1.0)), Vector((0.34, 0.05, 1.5))]
        if m.nivel == 2: pts = [pts[0], pts[-1]]
        for i in range(len(pts) - 1):
            m.vara(pts[i], pts[i + 1], 0.07 - 0.010 * i, 0.06 - 0.010 * i, 'tronco', lados=(6, 5, 3)[m.nivel], tom=(1.25 - 0.07 * i,) * 3, pontas=False)
        palma(m, pts[-1], (11, 8, 4)[m.nivel], 0.78, 0.72, (0.11, 0.12, 0.17)[m.nivel], '#7f9a4e', (5, 3, 2)[m.nivel])
        if m.nivel == 0:
            for a in (0.4, 1.9, 3.3, 4.8): m.torno(pts[-1] + Vector((0.08 * math.cos(a), 0.08 * math.sin(a), -0.12)), [(0.0, 0.0), (0.045, 0.04), (0.0, 0.09)], 'liso', lados=5, tom=linear('#8b7a3f'))


@planta('bananeira')
def bananeira(m):
    """Touceira de bananeira: tres pes grossos e verdes, folha larga rasgada e o cacho pendurado."""
    with m.fase('objeto'), movel(m):
        for x, y, h in ((0.0, 0.04, 0.72), (0.24, -0.14, 0.54), (-0.22, -0.10, 0.46))[:3 if m.nivel < 2 else 1]:
            m.vara((x, y, 0), (x, y, h), 0.055, 0.035, 'liso', lados=(6, 4, 3)[m.nivel], tom=tuple(k * m.acaso(0.9, 1.1) for k in linear('#8c9a58')), pontas=False)
            palma(m, (x, y, h), (6, 4, 5)[m.nivel], 0.56, 0.62, (0.13, 0.14, 0.18)[m.nivel], '#74984a', (3, 2, 1)[m.nivel])
        if m.nivel == 0: m.torno((0.12, -0.08, 0.44), [(0.0, 0.0), (0.05, 0.04), (0.06, 0.14), (0.0, 0.2)], 'liso', lados=6, tom=linear('#b7b04a'))


@planta('embauba')
def embauba(m):
    """Embauba do brejo: tronco claro, liso e fino, que so abre la em cima, em mesas de folha prateada."""
    with m.fase('objeto'), movel(m):
        cor = tuple(k for k in linear('#b9b19c'))
        m.vara((0, 0, 0), (0.02, 0.0, 1.30), 0.055, 0.035, 'liso', lados=(6, 5, 3)[m.nivel], tom=cor, pontas=False)
        bolas = [(0.02, 0.0, 1.62, 0.30)]
        for a, r, z in ((0.5, 0.42, 1.40), (2.6, 0.40, 1.46), (4.6, 0.44, 1.36))[:3 if m.nivel < 2 else 0]:
            p = (r * math.cos(a), r * math.sin(a), z)
            if m.nivel == 0: m.vara((0.02, 0, 1.05), p, 0.028, 0.016, 'liso', lados=4, tom=cor, pontas=False)
            bolas.append((p[0], p[1], p[2] + 0.06, 0.25))
        copa(m, bolas, (64, 24, 5)[m.nivel], (0.40, 0.58, 0.95)[m.nivel], 0, 1.16, 0.42, 0.66, (1.04, 1.10, 1.02))


@planta('muda')
def muda(m):
    with m.fase('objeto'), movel(m):
        galho(m, (0, 0, 0), (0.01, 0, 0.2), 0.014, 0.01)
        copa(m, [(0, 0, 0.27, 0.12)], (14, 7, 4)[m.nivel], (0.17, 0.22, 0.28)[m.nivel], 0, 1.2, 0.95, 0.7)
        m.vara((0.07, 0.0, 0), (0.06, 0, 0.36), 0.01, lados=3, tom=(1.3,) * 3)


@planta('arvore-seca')
def seca(m):
    """O juazeiro que secou: so a galhada cinza, com um resto de folha."""
    cinza = (1.35, 1.32, 1.28)
    with m.fase('objeto'), movel(m):
        f = galho(m, (0, 0, 0), (0.05, 0.02, 0.46), 0.085, 0.06, tom=cinza)
        n = 6 if m.nivel == 0 else 4
        for i in range(n):
            a = 6.283 * i / n
            p = galho(m, f, (0.34 * math.cos(a), 0.34 * math.sin(a), 0.8 + 0.1 * (i % 2)), 0.04, 0.018, 0.12, tom=cinza)
            if m.nivel == 2: continue
            for s in (-0.5, 0.5)[:2 if m.nivel == 0 else 1]:
                galho(m, p, p + Vector((0.2 * math.cos(a + s), 0.2 * math.sin(a + s), 0.24 + 0.08 * s)), 0.016, 0.005, 0.1, 1 if s < 0 else 2, tom=cinza)


@planta('toco', balanca=False)
def toco(m):
    with m.fase('objeto'):
        m.torno((0, 0, 0), [(0.15, 0), (0.11, 0.05), (0.095, 0.17), (0.0, 0.18)], 'tronco', lados=8, tom=(1.05,) * 3)
        m.face([(0.085 * math.cos(6.283 * i / 7), 0.085 * math.sin(6.283 * i / 7), 0.182) for i in range(7)], 'tabua', tom=(1.9, 1.8, 1.6))
        if m.nivel == 0:
            for x, y, a in ((0.2, 0.1, 0.4), (-0.18, -0.16, 1.9), (0.05, -0.24, 2.9)):
                with m.em(Matrix.Translation((x, y, 0.012)) @ Matrix.Rotation(a, 4, 'Z')): m.caixa(-0.05, 0.05, -0.015, 0.015, 0, 0.02, 'tabua', tom=(1.8, 1.6, 1.3))


@planta('capim', teto=(40, 16, 8))
def capim(m):
    """Um tufo de laminas recortadas em cartas cruzadas, acesas de cima como o chao."""
    n = (5, 3, 1)[m.nivel]
    with m.fase('objeto'), movel(m):
        for i in range(n):
            a = math.pi * i / n + m.acaso(-0.2, 0.2)
            d = Vector((math.cos(a), math.sin(a), 0))
            t, g = m.acaso(0.9, 1.15), m.acaso(0.30, 0.40)
            m.carta(d * m.acaso(-0.06, 0.06), d + Vector((0, 0, 0.35)), g * 1.1, g * 0.85, 2, (t, t, t * 0.92), (d * 0.12 + Vector((0, 0, 1))), dupla=True, pe=True)


def pe_de_milho(m, x, y, h, espiga, seco):
    verde = linear('#7f9148') if not seco else linear('#c0a35a')
    t = tuple(k * m.acaso(0.88, 1.12) for k in verde)
    topo = Vector((x + m.acaso(-0.03, 0.03), y + m.acaso(-0.03, 0.03), h))
    m.vara((x, y, 0), topo, 0.012, 0.006, 'liso', lados=3, tom=t, pontas=False)
    n = max(2, round(h / 0.13)) if m.nivel == 0 else 2 if m.nivel == 1 else 1
    for i in range(n):
        a = math.pi * i + m.acaso(-0.5, 0.5)
        d = Vector((math.cos(a), math.sin(a), 0))
        l = Vector((-d.y, d.x, 0)) * 0.022 * (1 if m.nivel == 0 else 1.7)
        z = h * (0.22 + 0.62 * i / n)
        r = h * m.acaso(0.22, 0.32)
        b, me, p = Vector((x, y, z)), Vector((x, y, z + r * 0.55)) + d * r * 0.6, Vector((x, y, z + r * 0.1)) + d * r * 1.15
        nn = (Vector((0, 0, 1)) + d * 0.2).normalized()
        for q in ([b, me - l, me + l], [me - l, p, me + l]):
            m.face(q, 'liso', tom=t, normais=[nn] * 3)
            if m.nivel == 0: m.face(list(reversed(q)), 'liso', tom=tuple(k * 0.8 for k in t), normais=[nn] * 3)
    if espiga and m.nivel < 2:
        m.torno((x + 0.03, y, h * 0.5), [(0.0, 0), (0.024, 0.03), (0.022, 0.1), (0.0, 0.13)], 'liso', lados=4, tom=linear('#e2b23c'))
        m.vara(topo, topo + Vector((0.01, 0, 0.07)), 0.012, 0.002, 'liso', lados=3, tom=linear('#d6bd77'), pontas=False)


def leira(m, h, espiga=False, seco=False):
    with m.fase('objeto'), movel(m):
        passos = 3 if m.nivel < 2 else 2
        for j in range(3):
            for i in range(passos):
                pe_de_milho(m, -0.34 + 0.68 * i / (passos - 1) + m.acaso(-0.05, 0.05), -0.333 + 0.333 * j + m.acaso(-0.025, 0.025), h * m.acaso(0.88, 1.1), espiga, seco)


@planta('milho-broto', teto=(700, 260, 90))
def milho1(m): leira(m, 0.16)


@planta('milho-verde', teto=(700, 260, 90))
def milho2(m): leira(m, 0.46)


@planta('milho-maduro', teto=(900, 330, 90))
def milho3(m): leira(m, 0.74, True, True)


def touceira(m, h, verde):
    with m.fase('objeto'), movel(m):
        for j in range(3):
            for i in range(3 if m.nivel < 2 else 2):
                x, y = -0.32 + 0.32 * i * (1 if m.nivel < 2 else 2) + m.acaso(-0.05, 0.05), -0.333 + 0.333 * j
                for _ in range(3 if m.nivel == 0 else 1):
                    a = m.acaso(0, 6.28)
                    d = Vector((math.cos(a), math.sin(a), 0))
                    b, t = Vector((x, y, 0)) + d * 0.03, Vector((x, y, h * m.acaso(0.8, 1.05))) + d * h * 0.12
                    m.vara(b, t, 0.017, 0.013, 'liso', lados=3, tom=tuple(k * m.acaso(0.9, 1.1) for k in linear(verde)), pontas=False)
                    for s in range(3 if m.nivel == 0 else 2):
                        a2 = a + 2.1 * s
                        e = Vector((math.cos(a2), math.sin(a2), 0))
                        l = Vector((-e.y, e.x, 0)) * 0.02
                        q = [t - l - Vector((0, 0, 0.05)), t + l - Vector((0, 0, 0.05)), t + e * h * 0.3 + Vector((0, 0, h * 0.12))]
                        c = tuple(k * m.acaso(0.9, 1.15) for k in linear('#8fa352'))
                        m.face(q, 'liso', tom=c, normais=[(0, 0, 1)] * 3)
                        m.face([q[1], q[0], q[2]], 'liso', tom=c, normais=[(0, 0, 1)] * 3)


@planta('cana-broto', teto=(700, 260, 90))
def cana1(m): touceira(m, 0.22, '#8c9c50')


@planta('cana-verde', teto=(700, 260, 90))
def cana2(m): touceira(m, 0.6, '#8c9c50')


@planta('cana-madura', teto=(700, 260, 90))
def cana3(m): touceira(m, 0.98, '#a58a52')


def restolho(m, por_lado, raio, h, talo, palha):
    """O que fica depois do corte: tocos em fila, com o corte claro em cima, e a palha deitada entre eles."""
    with m.fase('objeto'), movel(m):
        lado = por_lado if m.nivel == 0 else max(2, por_lado - 1)
        for j in range(3 if m.nivel < 2 else 0):
            for i in range(lado):
                x, y = -0.34 + 0.68 * i / (lado - 1) + m.acaso(-0.05, 0.05), -0.333 + 0.333 * j + m.acaso(-0.02, 0.02)
                for k in range((2 if m.nivel == 0 else 1)):
                    b = Vector((x + 0.05 * k, y + m.acaso(-0.03, 0.03), 0))
                    topo = b + Vector((m.acaso(-0.02, 0.02), m.acaso(-0.02, 0.02), h * m.acaso(0.7, 1.2)))
                    m.vara(b, topo, raio, raio * 0.9, 'liso', lados=3, tom=tuple(c * m.acaso(0.85, 1.1) for c in linear(talo)), pontas=False)
                    c = topo + Vector((0, 0, 0.004))
                    m.face([c + Vector((raio * 1.3 * math.cos(a), raio * 1.3 * math.sin(a), 0)) for a in (0.0, 2.094, 4.189)], 'liso', tom=linear('#e2cf97'), normais=[(0, 0, 1)] * 3)
        for i in range((22, 12, 8)[m.nivel]):
            a, x, y = m.acaso(0, 6.28), m.acaso(-0.42, 0.42), m.acaso(-0.42, 0.42)
            d = Vector((math.cos(a), math.sin(a), 0)) * m.acaso(0.09, 0.17) * (1, 1.25, 1.7)[m.nivel]
            l = Vector((-d.y, d.x, 0)).normalized() * (0.011, 0.018, 0.034)[m.nivel]
            p, z = Vector((x, y, 0.02 + 0.012 * (i % 3))), Vector((0, 0, m.acaso(0.0, 0.03)))
            m.face([p - d + l, p - d - l, p + d + z], 'liso', tom=tuple(c * m.acaso(0.85, 1.15) for c in linear(palha)), normais=[(0, 0, 1)] * 3)


@planta('milho-restolho', teto=(260, 110, 24))
def restolho_de_milho(m): restolho(m, 4, 0.014, 0.12, '#a08a4d', '#cdb274')


@planta('cana-restolho', teto=(260, 110, 24))
def restolho_de_cana(m): restolho(m, 4, 0.022, 0.1, '#8d8548', '#c2a263')


def bloco(m, x, y, r, mat='pedra', tom=1.0, z=0.0, alto=0.7):
    """Uma pedra: casca convexa facetada, meio enterrada."""
    s = Vector((m.acaso(0, 40),) * 3)
    k = 6 if m.nivel == 0 else 5 if m.nivel == 1 else 4
    aneis = [(0.95, -0.1), (1.0, 0.35), (0.62, 0.8), (0.0, 1.0)] if m.nivel < 2 else [(1.0, 0.0), (0.0, 0.9)]
    a0 = m.acaso(0, 6)
    def p(i, j):
        e, h = aneis[i]
        a = a0 + 2 * math.pi * (j % k) / k
        g = 1 + 0.35 * noise.noise(Vector((math.cos(a), math.sin(a), h)) * 1.7 + s)
        return Vector((x + r * e * g * math.cos(a), y + r * e * g * math.sin(a), z + r * alto * h * (0.8 + 0.4 * noise.noise(s + Vector((a, 0, 0))))))
    t = m.tom(tom, 0.08)
    for i in range(len(aneis) - 1):
        for j in range(k):
            q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]
            if aneis[i + 1][0] == 0: q = q[:3]
            m.face(q, mat, tom=tuple(c * (1.0 + 0.10 * i) for c in t))


@planta('pedras', balanca=False, teto=(220, 90, 30))
def pedras(m):
    with m.fase('objeto'):
        for x, y, r in ((0, 0, 0.2), (0.24, 0.1, 0.12), (-0.16, 0.2, 0.09), (0.1, -0.2, 0.08))[:4 if m.nivel == 0 else 2 if m.nivel == 1 else 1]: bloco(m, x, y, r)


@planta('lajedo', balanca=False, teto=(320, 120, 40))
def lajedo(m):
    """A rocha de cortar: matacoes grandes, o que o cabouqueiro lavra."""
    with m.fase('objeto'):
        for x, y, r, h in ((-0.14, 0.12, 0.36, 0.95), (0.26, -0.08, 0.27, 0.9), (-0.2, -0.28, 0.2, 0.8), (0.24, 0.3, 0.18, 0.7), (0.02, -0.36, 0.1, 0.7))[:5 if m.nivel == 0 else 3 if m.nivel == 1 else 1]:
            bloco(m, x, y, r, 'pedra', 1.05, alto=h)


def matacao(m, x, y, r, alto, z=0.0, tom=1.0, tomba=(0.0, 0.0), gomos=8):
    """Granito em pe, lavrado pela chuva: o corpo em gomos que afina para cima, escuro no pe e claro no topo."""
    s = Vector((m.acaso(0, 40),) * 3)
    k = (gomos, 6, 4)[m.nivel]
    aneis = (((1.0, -0.06), (1.06, 0.18), (0.92, 0.46), (0.74, 0.74), (0.42, 0.94), (0.0, 1.0)), ((1.0, -0.06), (1.04, 0.24), (0.80, 0.66), (0.0, 1.0)), ((1.05, 0.0), (0.74, 0.62), (0.0, 1.0)))[m.nivel]
    a0 = m.acaso(0, 6)
    def p(i, j):
        e, h = aneis[i]
        a = a0 + 2 * math.pi * (j % k) / k + (0.18 if i % 2 else 0.0)
        g = 1 + 0.34 * noise.noise(Vector((math.cos(a) * 1.6, math.sin(a) * 1.6, h * 0.7)) + s) + 0.10 * noise.noise(Vector((math.cos(a) * 4.0, math.sin(a) * 4.0, h * 2.0)) + s)
        return Vector((x + tomba[0] * h + r * e * g * math.cos(a), y + tomba[1] * h + r * e * g * math.sin(a), z + alto * h * (1 + 0.10 * noise.noise(Vector((a, h, 0)) + s))))
    for i in range(len(aneis) - 1):
        for j in range(k):
            q = [p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j)]
            if aneis[i + 1][0] == 0: q = q[:3]
            h = (aneis[i][1] + aneis[i + 1][1]) / 2
            # a agua escorre preta pelo sulco, e o alto fica lavado de sol
            t = tom * (0.62 + 0.62 * max(0.0, h)) * m.acaso(0.90, 1.08)
            m.face(q, 'pedra', tom=(t * 1.05, t * 0.98, t * 0.88))


@planta('penha', balanca=False, teto=(560, 240, 60))
def penha(m):
    """A pedra em pe da serra: um dedo alto, dois ombros e o entulho no pe."""
    with m.fase('objeto'):
        matacao(m, 0.0, 0.06, 0.26, 1.42, tomba=(0.03, 0.02))
        if m.nivel < 2: matacao(m, -0.20, -0.08, 0.20, 0.86, tom=0.96)
        matacao(m, 0.20, -0.14, 0.19, 0.60, tom=1.02)
        if m.nivel == 0:
            for x, y, r in ((-0.30, -0.30, 0.09), (0.05, -0.38, 0.08), (0.36, 0.14, 0.08)): bloco(m, x, y, r, 'pedra', 0.9, alto=0.9)


@planta('penha-larga', balanca=False, teto=(560, 240, 60))
def penha_larga(m):
    """O lombo de granito, mais largo que alto, com o degrau na frente."""
    with m.fase('objeto'):
        matacao(m, 0.0, 0.10, 0.36, 0.86, gomos=9)
        if m.nivel < 2: matacao(m, 0.26, -0.16, 0.22, 0.52, tom=0.98)
        matacao(m, -0.24, -0.20, 0.22, 0.42, tom=1.04)
        if m.nivel == 0:
            for x, y, r in ((0.02, -0.40, 0.09), (-0.44, 0.02, 0.07)): bloco(m, x, y, r, 'pedra', 0.9, alto=0.9)


def veio(m, cor, brilho):
    with m.fase('objeto'):
        for x, y, r, h in ((-0.1, 0.08, 0.32, 0.8), (0.24, -0.12, 0.22, 0.8), (-0.22, -0.26, 0.16, 0.7))[:3 if m.nivel < 2 else 1]:
            bloco(m, x, y, r, 'pedra', 0.8, alto=h)
        for _ in range(12 if m.nivel == 0 else 6 if m.nivel == 1 else 3):
            a, r = m.acaso(0, 6.28), m.acaso(0.08, 0.34)
            bloco(m, r * math.cos(a), r * math.sin(a) - 0.04, m.acaso(0.05, 0.1), brilho, 1.0, z=m.acaso(0.02, 0.22) * (1.2 - r * 2), alto=0.9)
            for f in m.faces[-(24 if m.nivel < 2 else 4):]:
                if f['mat'] == __import__('malha').CAMADA[brilho] and f['tom'][0] <= 1.4 and 'tinto' not in f: f['tom'], f['tinto'] = tuple(k * m.acaso(0.85, 1.2) for k in linear(cor)), True


@planta('carvao', balanca=False, teto=(560, 260, 60))
def carvao(m): veio(m, '#2c2a2b', 'liso')


@planta('ferro', balanca=False, teto=(560, 260, 60))
def ferro(m): veio(m, '#a5502f', 'liso')


@planta('ouro', balanca=False, teto=(560, 260, 60))
def ouro(m): veio(m, '#e0ad36', 'liso')
