import sys; sys.path.insert(0,'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad')
from ed import ed
ed('data/paisagem-da-campanha.json',[('"vira": "bananeira", "aguaAte": 8 }] },\n    "fase-09','"vira": "bananeira", "aguaAte": 8 }], "vico": 0.4 },\n    "fase-09')])
C='tools/sertao/blender/cenario.py'
b=open(C,'rb').read().decode('utf8'); crlf='\r\n' in b; b=b.replace('\r\n','\n')
i=b.index('def pano_de_muro('); j=b.index("@peca('quina', (900, 300, 90))")
b=b[:i]+'''def pano_de_muro(m, x0, x1, y0, y1, alto, gasto=False):
    """Alvenaria caiada com o pe de pedra; no alto, o passeio de tijoleira entre dois parapeitos, que e o que se ve de cima. O pe
    desce fundo: as pecas de um mesmo pano ficam na altura do ponto mais alto do chao dele."""
    grosso = min(0.20, (y1 - y0) * 0.24)
    passeio, beira = alto - 0.16, alto + 0.08
    with m.fase('objeto'):
        m.caixa(x0, x1, y0, y1, FUNDO_DO_MURO, 0.26, 'pedra_seca', tom=m.tom(0.95, 0.05), sem=('x-', 'x+', 'z-', 'z+') if m.nivel == 2 else ('z-', 'z+'))
        m.caixa(x0, x1, y0 + 0.05, y1 - 0.05, 0.26, passeio, 'cal', tom=(0.96, 0.93, 0.86), sem=('z-', 'z+'))
        m.face([(x0, y0 + grosso, passeio), (x1, y0 + grosso, passeio), (x1, y1 - grosso, passeio), (x0, y1 - grosso, passeio)], 'taipa', tom=(0.62, 0.56, 0.50))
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
            m.caixa(-0.17, 0.17, a, b, 0.90, 1.30, 'cal', tom=(1.10, 1.06, 0.98), sem=('z-', 'z+'))
            c = Vector((0, s * 0.76, 1.42))
            cantos = [(-0.20, a - 0.03, 1.30), (0.20, a - 0.03, 1.30), (0.20, b + 0.03, 1.30), (-0.20, b + 0.03, 1.30)]
            for i in range(4): m.face([cantos[i], cantos[(i + 1) % 4], c], 'pedra', tom=(1.16, 1.12, 1.04))


@peca('muro-fino', (240, 80, 40))
def muro_fino(m): pano_de_muro(m, -0.5, 0.5, -0.42, 0.42, 1.06)


'''+b[j:]
b=b.replace("FUNDO = -0.35\n","FUNDO = -0.35\nFUNDO_DO_MURO = -1.1\n",1)
b=b.replace("""        for y in (-0.09, 0.09): saco(m, 0, y, 0, 1.0, giro=m.acaso(-0.08, 0.08))
        saco(m, 0.0, 0.0, 0.13, 1.0, giro=m.acaso(-0.3, 0.3))
""","""        if m.nivel == 1:
            # no zoom de trabalho a saca ainda tem barriga: a caixa do saco simples parecia caixote
            t = tuple(k * 0.98 for k in linear('#d9bd86'))
            for y, z, g in ((-0.09, 0.0, 0.05), (0.09, 0.0, -0.05), (0.0, 0.13, 0.2)):
                with m.em(Matrix.Translation((0, y, z + 0.075)) @ Matrix.Rotation(g, 4, 'Z') @ Matrix.Diagonal((1, 1, 0.85, 1)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')):
                    m.torno((0, 0, 0), [(0.0, -0.2), (0.09, -0.10), (0.085, 0.09), (0.0, 0.22)], 'liso', lados=5, tom=t)
            return
        for y in (-0.09, 0.09): saco(m, 0, y, 0, 1.0, giro=m.acaso(-0.08, 0.08))
        saco(m, 0.0, 0.0, 0.13, 1.0, giro=m.acaso(-0.3, 0.3))
        for y, z in ((-0.09, 0.0), (0.09, 0.0), (0.0, 0.13)): m.caixa(-0.012, 0.012, y - 0.07, y + 0.07, z + 0.136, z + 0.148, 'liso', tom=linear('#8a4a34'), sem=('z-', 'x-', 'x+'))
""",1)
if crlf: b=b.replace('\n','\r\n')
open(C,'wb').write(b.encode('utf8'))
P='tools/sertao/blender/plantas.py'
b=open(P,'rb').read().decode('utf8'); crlf='\r\n' in b; b=b.replace('\r\n','\n')
i=b.index("@planta('carnauba')"); j=b.index("@planta('coqueiro')")
b=b[:i]+'''def leque(m, c, d, longe, r, dedos, abre, cor, avesso):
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
        quantas, dedos = ((18, 7), (11, 6), (6, 3))[m.nivel]
        for i in range(quantas):
            z = 0.96 - 1.42 * (i + 0.5) / quantas
            a = 2.39996 * i + m.acaso(-0.2, 0.2); s = math.sqrt(1 - z * z)
            d = Vector((s * math.cos(a), s * math.sin(a), z))
            claro = 0.58 + 0.42 * (z + 0.46) / 1.42
            cor = tuple(k * claro * m.acaso(0.90, 1.12) for k in linear('#8fa886' if z > -0.1 else '#a39a68'))
            leque(m, c, d, 0.16, m.acaso(0.40, 0.48) * (1.0, 1.05, 1.2)[m.nivel], dedos, 1.25, cor, m.nivel == 0 and z > 0.1)


'''+b[j:]
k=b.index("def veio(m, cor, brilho):")
b=b[:k]+'''def matacao(m, x, y, r, alto, z=0.0, tom=1.0, tomba=(0.0, 0.0), gomos=8):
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


'''+b[k:]
if crlf: b=b.replace('\n','\r\n')
open(P,'wb').write(b.encode('utf8'))
