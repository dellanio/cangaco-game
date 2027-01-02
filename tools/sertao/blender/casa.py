"""O kit regional: alicerce, taipa, esquadria, telha colonial, palha, alpendre, andaime e os objetos de oficio.

Toda funcao recebe a `Malha` e as medidas em celulas. O detalhe de cada peca segue `m.nivel` (0 perto, 1 medio, 2 longe).
"""
import math

from mathutils import Matrix, Vector

from malha import linear

ESCURO = tuple(k * 1.0 for k in linear('#2a211a'))
BANDO = linear('#f1dfb9')


def liso(hexa, forca=1.0):
    return tuple(k * forca for k in linear(hexa))


def alicerce(m, x0, x1, y0, y1, alto=0.13, folga=0.05):
    """Baldrame de pedra seca: um degrau em volta da casa, com pedras maiores nos cantos."""
    with m.fase('alicerce'):
        m.caixa(x0 - folga, x1 + folga, y0 - folga, y1 + folga, 0, alto, 'pedra_seca', chanfro=0.025)
        if m.nivel == 0:
            for x in (x0 - folga, x1 + folga):
                for y in (y0 - folga, y1 + folga):
                    r = m.acaso(0.06, 0.09)
                    m.caixa(x - r, x + r, y - r, y + r, 0, alto + m.acaso(0.01, 0.04), 'pedra', chanfro=0.03, tom=m.tom(1.0, 0.12))


def parede(m, a, b, z0, z1, mat, furos=(), fundo=0.1, tom=None, pe=True, passo_z=0.45):
    """Parede de `a` a `b` (xy) vista pelo lado direito de quem anda; `furos` = (u0, u1, v0, v1, tipo) em celulas."""
    a, b = Vector((*a, 0)), Vector((*b, 0))
    d = b - a
    largo = d.length
    d.normalize()
    n = Vector((d.y, -d.x, 0))
    t = m.tom(1.0, 0.04) if tom is None else tom
    uv0 = (m.sorte.random(), m.sorte.random())
    alto = z1 - z0
    us = sorted({0.0, largo, *(f[0] for f in furos), *(f[1] for f in furos)})
    vs = {0.0, alto, *(f[2] for f in furos), *(f[3] for f in furos)}
    if m.nivel == 0:
        k = max(1, round(alto / passo_z))
        vs |= {alto * i / k for i in range(1, k)}
        cheios = [us[0]]
        for u in us[1:]:
            k2 = max(1, round((u - cheios[-1]) / 0.8))
            base = cheios[-1]
            cheios += [base + (u - base) * i / k2 for i in range(1, k2 + 1)]
        us = cheios
    vs = sorted(vs)
    juntos = [vs[0]]
    for v in vs[1:]:
        if v - juntos[-1] > 0.02: juntos.append(v)
    vs = juntos if juntos[-1] == alto else juntos + [alto]
    P = lambda u, v, w=0.0: a + d * u + n * w + Vector((0, 0, z0 + v))
    if m.nivel == 2:
        # de longe a parede e um pano so, e a porta uma mancha escura por cima
        with m.fase('parede'):
            m.quadro(P(0, 0), P(largo, 0), P(largo, alto), P(0, alto), mat, tom=t, uv0=uv0)
            for u0, u1, v0, v1, *resto in furos:
                tinta = liso('#4a626d') if resto and resto[0] == 'porta-azul' else ESCURO
                with m.bando(0.0): m.quadro(P(u0, v0, 0.012), P(u1, v0, 0.012), P(u1, v1, 0.012), P(u0, v1, 0.012), 'liso', tom=tinta)
        return
    def vazado(u, v): return any(f[0] < u < f[1] and f[2] < v < f[3] for f in furos)
    with m.fase('parede'):
        for i in range(len(us) - 1):
            for j in range(len(vs) - 1):
                u0, u1, v0, v1 = us[i], us[i + 1], vs[j], vs[j + 1]
                if vazado((u0 + u1) / 2, (v0 + v1) / 2): continue
                # o barro respinga na barra da parede: o pe da casa e mais escuro
                sujo = 0.80 if pe and v0 < 0.02 else 1.0
                m.quadro(P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1), mat, tom=tuple(k * sujo for k in t), uv0=uv0)
        for u0, u1, v0, v1, *_ in furos:
            for q in ([P(u0, v0), P(u0, v0, -fundo), P(u0, v1, -fundo), P(u0, v1)], [P(u1, v0, -fundo), P(u1, v0), P(u1, v1), P(u1, v1, -fundo)],
                      [P(u0, v1, -fundo), P(u1, v1, -fundo), P(u1, v1), P(u0, v1)], [P(u0, v0), P(u1, v0), P(u1, v0, -fundo), P(u0, v0, -fundo)]):
                m.face(list(reversed(q)), mat, tom=tuple(k * 0.8 for k in t), uv0=uv0)
            # a tinta e da parede: o vao, a porta e a janela ficam na cor deles
            with m.bando(0.0): m.quadro(P(u0, v0, -fundo), P(u1, v0, -fundo), P(u1, v1, -fundo), P(u0, v1, -fundo), 'liso', tom=ESCURO)
    # esquadrias
    base = Matrix.Translation(a) @ Matrix(((d.x, n.x, 0, 0), (d.y, n.y, 0, 0), (0, 0, 1, z0), (0, 0, 0, 1)))
    # no quadro local: x ao longo da parede, y para FORA (e -y do kit); espelha para manter a mao direita
    base = base @ Matrix.Diagonal((1, -1, 1, 1)) if (Matrix(((d.x, n.x), (d.y, n.y))).determinant() < 0) else base
    fora = -1 if Matrix(((d.x, n.x), (d.y, n.y))).determinant() < 0 else 1
    with m.em(base), m.fase('acabamento'), m.bando(0.0):
        for u0, u1, v0, v1, *resto in furos:
            tipo = resto[0] if resto else 'janela'
            esquadria(m, u0, u1, v0, v1, tipo, fora)


def _cx(m, x0, x1, w0, w1, z0, z1, mat, fora, **k):
    y0, y1 = sorted((w0 * fora, w1 * fora))
    # a casa do cenario e muita e nao se aproxima: sem o chanfro da moldura, que nela tem um ponto de tela, e sem a face encostada na parede
    if getattr(m, 'de_cenario', False):
        k.pop('chanfro', None); k['sem'] = (*k.get('sem', ()), 'y+' if fora < 0 else 'y-')
    m.caixa(x0, x1, y0, y1, z0, z1, mat, **k)


def esquadria(m, u0, u1, v0, v1, tipo, fora):
    """Moldura grossa de madeira e as folhas. Porta de tabua desbotada; janela de folha cega, como na roca."""
    g = 0.055
    madeira = m.tom(0.82, 0.05)
    if tipo == 'vao': return
    _cx(m, u0 - g, u1 + g, -0.02, 0.05, v1 - 0.01, v1 + g + 0.015, 'tabua', fora, tom=madeira, chanfro=0.012, eixo_u=(0, 0, 1))
    for x in (u0 - g, u1):
        _cx(m, x, x + g, -0.02, 0.04, max(0.0, v0 - 0.02), v1, 'tabua', fora, tom=madeira, chanfro=0.01)
    if tipo.startswith('janela'):
        _cx(m, u0 - g - 0.02, u1 + g + 0.02, -0.02, 0.07, v0 - g, v0, 'tabua', fora, tom=madeira, chanfro=0.012, eixo_u=(0, 0, 1))
    if m.nivel > 1:
        return
    pintura = {'azul': liso('#5f7f8c'), 'verde': liso('#6d7f55'), 'crua': None, 'ocre': liso('#a8763f')}
    cor = 'crua'
    for c in pintura:
        if tipo.endswith(c): cor = c
    tinta = pintura[cor]
    mat, tom = ('tabua', m.tom(1.15, 0.08)) if tinta is None else ('liso', tuple(k * m.acaso(0.92, 1.08) for k in tinta))
    meio = (u0 + u1) / 2
    folhas = [(u0 + 0.01, meio - 0.005), (meio + 0.005, u1 - 0.01)] if u1 - u0 > 0.42 else [(u0 + 0.01, u1 - 0.01)]
    if m.nivel == 1:
        # so a folha pintada: e a cor da porta que diz, de longe, por onde se entra
        p, q = folhas[-1]
        cantos = [Vector((x, 0.012 * fora, z)) for x, z in ((p, v0), (q, v0), (q, v1), (p, v1))]
        m.face(cantos if fora < 0 else cantos[::-1], mat, tom=tom)
        return
    for i, (p, q) in enumerate(folhas):
        aberta = tipo.startswith('janela') and i == 0 and len(folhas) > 1
        if aberta:
            # a folha aberta, encostada na parede de fora
            _cx(m, p - (q - p) - 0.02, p - 0.02, 0.012, 0.035, v0 + 0.01, v1 - 0.01, mat, fora, tom=tom, chanfro=0.006)
            continue
        if tipo.startswith('porta') and i == 0 and len(folhas) > 1: continue
        _cx(m, p, q, -0.055, -0.03, v0 + 0.005, v1 - 0.01, mat, fora, tom=tom, chanfro=0.006)
        for z in (v0 + (v1 - v0) * 0.22, v0 + (v1 - v0) * 0.76):
            _cx(m, p + 0.015, q - 0.015, -0.03, -0.018, z, z + 0.045, 'tabua', fora, tom=madeira, eixo_u=(0, 0, 1))


def empena(m, a, b, z0, zc, mat, tom=None, pico=0.5, furo=None):
    """O triangulo da parede sob o telhado, de `a` a `b`."""
    a, b = Vector((*a, 0)), Vector((*b, 0))
    t = m.tom(1.0, 0.04) if tom is None else tom
    c = a.lerp(b, pico)
    with m.fase('parede'):
        m.face([a + Vector((0, 0, z0)), b + Vector((0, 0, z0)), c + Vector((0, 0, zc))], mat, tom=t, ini=0.66 + 0.04 * m.sorte.random())
    if furo and m.nivel == 0:
        d = (b - a).normalized()
        n = Vector((d.y, -d.x, 0))
        r, z = furo
        P = lambda u, v: c + d * u + n * 0.006 + Vector((0, 0, z + v))
        with m.fase('acabamento'):
            m.face([P(-r, -r), P(r, -r), P(r, r * 0.6), P(0, r * 1.3), P(-r, r * 0.6)], 'liso', tom=ESCURO)


def esqueleto(m, x0, x1, y0, y1, z0, z1, vao=0.9):
    """Esteios e frechais de madeira: aparecem na obra e continuam por tras da taipa."""
    if m.nivel == 2: return
    with m.fase('esqueleto'):
        e = 0.05
        nx, ny = max(1, round((x1 - x0) / vao)), max(1, round((y1 - y0) / vao))
        if m.nivel == 1: nx = ny = 1
        xs = [x0 + e + (x1 - x0 - 2 * e) * i / nx for i in range(nx + 1)]
        ys = [y0 + e + (y1 - y0 - 2 * e) * i / ny for i in range(ny + 1)]
        for x in xs:
            for y in (ys[0], ys[-1]): m.caixa(x - e * 0.9, x + e * 0.9, y - e * 0.9, y + e * 0.9, z0, z1 - 0.02, 'tronco')
        for y in ys[1:-1]:
            for x in (xs[0], xs[-1]): m.caixa(x - e * 0.9, x + e * 0.9, y - e * 0.9, y + e * 0.9, z0, z1 - 0.02, 'tronco')


def andaime(m, x0, x1, y0, y1, z1):
    """Varas amarradas e pranchas na frente e na lateral, so durante a obra."""
    if m.nivel > 0: return
    with m.fase('andaime'):
        f = 0.13
        n = max(2, round((x1 - x0) / 1.0))
        for i in range(n + 1):
            x = x0 + (x1 - x0) * i / n
            m.vara((x, y0 - f, 0), (x + m.acaso(-0.03, 0.03), y0 - f, z1 + m.acaso(0.1, 0.3)), 0.022, mat='tronco', lados=4)
        for z in (z1 * 0.55, z1 * 0.98):
            m.vara((x0 - 0.08, y0 - f, z), (x1 + 0.08, y0 - f, z + 0.02), 0.018, mat='tronco', lados=4)
        m.caixa(x0 + 0.05, x1 - 0.35, y0 - f - 0.04, y0 - 0.02, z1 * 0.55 + 0.02, z1 * 0.55 + 0.045, 'tabua', eixo_u=(0, 1, 0), tom=m.tom(1.25))
        m.vara((x1 - 0.1, y0 - f - 0.22, 0), (x1 - 0.22, y0 - f, z1 * 0.62), 0.018, mat='tronco', lados=4)
        m.vara((x1 - 0.32, y0 - f - 0.22, 0), (x1 - 0.42, y0 - f, z1 * 0.62), 0.018, mat='tronco', lados=4)
        for i in range(4):
            k = (i + 0.7) / 5
            m.vara((x1 - 0.1 - 0.12 * k, y0 - f - 0.22 + 0.22 * k, z1 * 0.62 * k), (x1 - 0.32 - 0.1 * k, y0 - f - 0.22 + 0.22 * k, z1 * 0.62 * k), 0.012, mat='tronco', lados=4)


# ---- coberturas
def _barro(k):
    """Telha de barro velha: um passo para o rosa seco, longe do laranja de telha nova."""
    return (k * 0.95, k * 1.04, k * 1.08)


def pano_de_telha(m, a, b, c, d, tom=1.0, coluna=0.17, relevo=0.05):
    """Um pano de telha colonial: `a`-`b` e o beiral (da esquerda para a direita de quem olha de fora), `d`-`c` a cumeeira."""
    a, b, c, d = (Vector(p) for p in (a, b, c, d))
    n = (b - a).cross(d - a).normalized()
    largo = (b - a).length
    coluna = max(coluna, getattr(m, 'coluna', 0.0))
    # sem as telhas em relevo o pano liso pega o sol inteiro: a agua que olha para o sul escurece para casar com a de perto
    cor = tom if m.nivel == 0 else tom * (0.90 if tom > 1.2 else 0.70)
    uv0 = (0.0, m.sorte.random())
    with m.fase('telhado'):
        if m.nivel == 2:
            m.quadro(a, b, c, d, 'telha', tom=_barro(cor), eixo_u=(b - a), uv0=uv0)
            return
        k = max(3, round(largo / (coluna if m.nivel == 0 else max(0.55, coluna * 3.4))))
        lances = max(1, round((d - a).length / getattr(m, 'lance', 0.42))) if m.nivel == 0 else 1
        for i in range(k):
            t0, t1 = i / k, (i + 1) / k
            e0, e1, r0, r1 = a.lerp(b, t0), a.lerp(b, t1), d.lerp(c, t0), d.lerp(c, t1)
            coluna_tom = cor * m.acaso(0.86, 1.12)
            if m.nivel == 1:
                m._dano = m.acaso(0.3, 1.3)
                m.quadro(e0, e1, r1, r0, 'telha', tom=_barro(coluna_tom), eixo_u=(b - a), uv0=uv0)
                continue
            for j in range(lances):
                s0, s1 = j / lances, (j + 1) / lances
                m._dano = m.acaso(0.25, 1.35)
                # cada fiada cavalga a de baixo: a ponta de baixo levanta
                ergue0, ergue1 = 0.028, 0.004
                p0, p1 = e0.lerp(r0, s0) + n * ergue0, e1.lerp(r1, s0) + n * ergue0
                q0, q1 = e0.lerp(r0, s1) + n * ergue1, e1.lerp(r1, s1) + n * ergue1
                x = (p1 - p0)
                tq = coluna_tom * m.acaso(0.94, 1.06)
                if m.sorte.random() < 0.05: tq *= 1.28  # telha de reposicao, mais nova
                perfil = [(0.0, 0.0), (0.26, 1.0), (0.66, 1.0), (0.92, 0.0)]
                lado = x.normalized()
                ns = [(n - lado * 0.9).normalized(), (n - lado * 0.45).normalized(), (n + lado * 0.45).normalized(), (n + lado * 0.9).normalized()]
                y = (q1 - q0)
                for s in range(3):
                    (u0, h0), (u1, h1) = perfil[s], perfil[s + 1]
                    m.face([p0 + x * u0 + n * h0 * relevo, p0 + x * u1 + n * h1 * relevo, q0 + y * u1 + n * h1 * relevo * 0.92, q0 + y * u0 + n * h0 * relevo * 0.92],
                           'telha', tom=_barro(tq), normais=[ns[s], ns[s + 1], ns[s + 1], ns[s]], eixo_u=(b - a), uv0=uv0)
                # a bica, entre uma capa e a outra, mais funda e mais escura
                m.face([p0 + x * 0.92, p0 + x, q0 + y, q0 + y * 0.92], 'telha', tom=_barro(tq * 0.5), eixo_u=(b - a), uv0=uv0)
                m.face([p0 + x * u - n * 0.012 + n * h * relevo for u, h in [(0.0, -0.3), (0.92, -0.3), (0.66, 1.0), (0.26, 1.0)]], 'liso', tom=liso('#5a2c20'))


def cumeeira_de_telha(m, a, b, tom=1.0, raio=0.075):
    """As telhas da cumeeira, emboçadas de cal: o cordao claro no alto da casa."""
    a, b = Vector(a), Vector(b)
    largo = (b - a).length
    with m.fase('telhado'):
        k = max(1, round(largo / 0.3)) if m.nivel == 0 else 1
        d = (b - a).normalized()
        for i in range(k):
            p, q = a.lerp(b, i / k), a.lerp(b, (i + 1) / k)
            m._dano = m.acaso(0.5, 1.2)
            # a ponta de cada capa fica debaixo do cordao de cal: so as duas de fora aparecem
            m.vara(p - d * 0.015, q + d * 0.015, raio * m.acaso(0.95, 1.08), raio * 0.9, 'telha', lados=6 if m.nivel == 0 else 4, tom=(tom * m.acaso(0.95, 1.2),) * 3, pontas=i in (0, k - 1))
            if m.nivel == 0:
                r = raio * 1.15
                m.vara(p - d * 0.022, p + d * 0.022, r, r, 'cal', lados=6, tom=(1.0, 1.0, 1.0), pontas=True)


def pano_de_palha(m, a, b, c, d, tom=1.0, grosso=0.13, fiadas=3):
    """Palha de carnauba em camadas: cada fiada cobre a de baixo e o beiral termina em franja."""
    a, b, c, d = (Vector(p) for p in (a, b, c, d))
    n = (b - a).cross(d - a).normalized()
    if m.nivel == 2: fiadas = 1
    k = max(2, round((b - a).length / 0.34)) if m.nivel == 0 else 1
    uv0 = (m.sorte.random(), m.sorte.random())
    with m.fase('telhado'):
        for j in range(fiadas):
            s0, s1 = j / fiadas, min(1.0, (j + 1.18) / fiadas)
            e = grosso if m.nivel < 2 else grosso * 0.8
            bordas = []
            for i in range(k + 1):
                t = i / k
                p = a.lerp(b, t).lerp(d.lerp(c, t), s0)
                q = a.lerp(b, t).lerp(d.lerp(c, t), s1)
                desce = (a - d).normalized() * (m.acaso(-0.035, 0.05) if m.nivel == 0 else 0)
                # de longe nao ha cumeeira: a borda de cima sobe a prumo, no mesmo plano, e as duas aguas se encontram sem fresta
                alto = q + n * e * 0.42 if m.nivel < 2 or n.z < 0.2 else q + Vector((0, 0, e * 0.42 / n.z))
                bordas.append((p + n * (e * m.acaso(0.9, 1.1)) + desce, alto, p + desce * 0.4 - n * 0.02))
            for i in range(k):
                m._dano = m.acaso(0.3, 1.2) if m.nivel < 2 else 9
                t = tom * m.acaso(0.88, 1.1) * (1 + 0.05 * j)
                (p0, q0, f0), (p1, q1, f1) = bordas[i], bordas[i + 1]
                pano = [p0, p1, q1] if q0 == q1 else [p0, p1, q1, q0]
                m.face(pano, 'palha', tom=(t,) * 3, eixo_u=(b - a), uv0=uv0)
                if m.nivel < 2: m.quadro(f0, f1, p1, p0, 'palha', tom=(t * 0.62,) * 3, eixo_u=(b - a), uv0=uv0)
            if m.nivel < 2:
                (p0, q0, f0), (p1, q1, f1) = bordas[0], bordas[-1]
                m.face([p0, q0, f0], 'palha', tom=(tom * 0.7,) * 3)
                m.face([p1, f1, q1], 'palha', tom=(tom * 0.7,) * 3)


def cumeeira_de_palha(m, a, b, raio=0.12, tom=1.12):
    a, b = Vector(a), Vector(b)
    with m.fase('telhado'):
        m._dano = 0.9
        m.vara(a, b, raio, raio, 'palha', lados=6 if m.nivel < 2 else 4, tom=(tom,) * 3)
        if m.nivel == 0:
            k = max(2, round((b - a).length / 0.5))
            for i in range(k + 1):
                p = a.lerp(b, i / k)
                d = (b - a).normalized() * 0.02
                m.vara(p - d, p + d, raio * 1.12, raio * 1.12, 'tronco', lados=6, tom=(0.8,) * 3)


def caibros(m, x0, x1, y_beiral, z_beiral, y_alto, z_alto, vao=0.42):
    """As pontas dos caibros sob o beiral, e o madeirame que aparece quando a telha cai."""
    # a casa do cenario nao cai: o madeirame dela nunca aparece
    if m.nivel == 2 or getattr(m, 'de_cenario', False): return
    n = max(2, round((x1 - x0) / (vao if m.nivel == 0 else 1.2)))
    with m.fase('esqueleto'):
        for i in range(n + 1):
            x = x0 + 0.05 + (x1 - x0 - 0.1) * i / n
            m.vara((x, y_beiral, z_beiral - 0.035), (x, y_alto, z_alto - 0.045), 0.022, mat='tronco', lados=4, tom=(0.75,) * 3)


def palha_quatro_aguas(m, x0, x1, y0, y1, altura, topo, beiral, tom):
    """Espigões do telheiro. Os quatro panos encontram uma cumeeira curta no paiol e longa nas baias."""
    ym = (y0 + y1) / 2
    raio = min((y1 - y0) / 2, (x1 - x0) / 2 - 0.055)
    baixo = altura - beiral * (topo - altura) / raio
    a = Vector((x0 - beiral, y0 - beiral, baixo))
    b = Vector((x1 + beiral, y0 - beiral, baixo))
    c = Vector((x1 + beiral, y1 + beiral, baixo))
    d = Vector((x0 - beiral, y1 + beiral, baixo))
    e = Vector((x0 + raio, ym, topo))
    f = Vector((x1 - raio, ym, topo))
    for u, v, w, t in ((a, b, f, e), (b, c, f, f), (c, d, e, f), (d, a, e, e)):
        # Forro e caibros permanecem visíveis se o vento arrancar uma fiada.
        if m.nivel < 2:
            forro = [u, v, w] if w == t else [u, v, w, t]
            with m.fase('telhado', dano=9):
                m.face(forro, 'tabua', tom=(0.36,) * 3, ini=0.70)
                m.face(forro[::-1], 'liso', tom=ESCURO, ini=0.70)
            with m.fase('esqueleto'):
                m.vara(u, t, 0.033, lados=4)
        pano_de_palha(m, u, v, w, t, tom=tom, grosso=0.105, fiadas=3 if m.nivel == 0 else 2)
    if m.nivel < 2:
        for u, v in ((a, e), (b, f), (c, f), (d, e), (e, f)):
            cumeeira_de_palha(m, u + Vector((0, 0, 0.065)), v + Vector((0, 0, 0.065)), 0.09, tom)


def pano_de_tabua(m, a, b, c, d, tom=1.0):
    """Pranchas com junta escura, espelho cortado e mata-juntas sobre o forro."""
    a,b,c,d=map(Vector,(a,b,c,d))
    n=(b-a).cross(d-a).normalized()
    with m.fase('telhado'):
        m.quadro(a,b,c,d,'tabua',tom=(.061,.042,.026) if m.nivel<2 else (1.32,1.05,.81))
        if m.nivel==2: return
        for i in range(14):
            # Cada prancha queima inteira, mas em um limiar diferente das vizinhas.
            m._dano=.28+.066*((i*9)%14)
            u,v=(i+.044)/14,(i+.956)/14
            h=.041+.009*((i*7)%5)
            pe=a.lerp(b,u)+n*h
            fim=a.lerp(b,v)+n*h
            alto=d.lerp(c,u)+n*h
            topo=d.lerp(c,v)+n*h
            # O madeiramento fica à vista entre as tábuas mais curtas.
            fracao=(1,.93,.46,.82,.49,1,.26,.81,.52,1,.76,.44,.94,1)[i]
            alto=pe.lerp(alto,fracao)
            topo=fim.lerp(topo,fracao)
            k=(1.07,1.95,1.44,2.13,1.31)[i%5]*tom
            m.quadro(pe,fim,topo,alto,'tabua',tom=(k,k*.89,k*.76),eixo_u=alto-pe)
            m.quadro(pe-n*h,fim-n*h,fim,pe,'tabua',tom=(1.92,1.50,1.04))
            if not m.nivel:
                m.quadro(pe,alto,alto-n*h,pe-n*h,'tabua',tom=(.51,.38,.28))
                m.quadro(fim-n*h,topo-n*h,topo,fim,'tabua',tom=(.51,.38,.28))
            if not m.nivel and i in (0,2,3,6,9,12):
                l,r=(.12,.48) if i%3 else (.61,.95)
                m.quadro(pe.lerp(alto,l)+n*.024,fim.lerp(topo,l)+n*.024,
                         fim.lerp(topo,r)+n*.024,pe.lerp(alto,r)+n*.024,'tabua',tom=(2.33,1.95,1.40))
        m._dano=.85
        for i in range(0,15,2):
            m.vara(a.lerp(b,i/14)+n*.084,d.lerp(c,i/14)+n*.084,.043,lados=5 if not m.nivel else 3,tom=(1.32,1.04,.79),pontas=not m.nivel)
        if not m.nivel:
            for v in (.09,.56,.88):
                m.vara(a.lerp(d,v)+n*.113,b.lerp(c,v)+n*.113,.035,lados=5,tom=(1.78,1.42,1.13))


def telhado_duas_aguas(m, x0, x1, y0, y1, z, zc, mat='telha', beiral=0.2, oitao=0.12, eixo='x', meio=0.5, tom=1.0, forro=True):
    """Cumeeira ao longo de `eixo`. `z` e a altura do frechal (topo da parede) e `zc` a da cumeeira."""
    if eixo == 'y':
        with m.em(Matrix.Rotation(math.pi / 2, 4, 'Z')):
            # agua virada para leste ou oeste pega o sol de raspao: o barro mais claro iguala com as outras casas
            telhado_duas_aguas(m, y0, y1, -x1, -x0, z, zc, mat, beiral, oitao, 'x', 1 - meio, tom * (1.42 if mat == 'telha' else 1.0), forro)
        return
    # Nas empenas geminadas, alongar só na fachada para deixar a calha livre.
    testeira = m.nome in {'storehouse', 'sawmill', 'farm', 'mill', 'inn', 'bakery'}
    if testeira:
        oitao += 0.085
        if m.nome not in {'storehouse', 'farm'}:
            beiral += 0.07
        if m.nome == 'farm':
            # O alpendre já protege a entrada. Recuar a ponta sobre a verga.
            beiral = 0.065
    yc = y0 + (y1 - y0) * meio
    # Frechais e cumeeira sustentam as tesouras enquanto a taipa ainda não subiu.
    if m.nivel == 0 and not getattr(m,'de_cenario',False) and m.nome not in ('storehouse','schoolhouse','inn','barracks'):
        with m.fase('esqueleto'):
            inicio = len(m.faces)
            for y,h in ((y0,z),(yc,zc),(y1,z)):
                m.vara((x0,y,h-.055),(x1,y,h-.055),.044,lados=4,pontas=False)
            for x in (x0+.055,x1-.055):
                for y in (y0+.05,y1-.05):
                    m.vara((x,y,0),(x,y,z-.045),.055,lados=4,pontas=False)
                m.vara((x,y0,z-.055),(x,y1,z-.055),.04,lados=4,pontas=False)
            for f in m.faces[inicio:]: f['obra']=(f['obra'][0],.71)
    cai0 = (zc - z) / (yc - y0) * beiral
    cai1 = (zc - z) / (y1 - yc) * beiral
    X0, X1 = x0 - oitao, x1 + oitao
    s = ((X0, y0 - beiral, z - cai0), (X1, y0 - beiral, z - cai0), (X1, yc, zc), (X0, yc, zc))
    nn = ((X1, y1 + beiral, z - cai1), (X0, y1 + beiral, z - cai1), (X0, yc, zc), (X1, yc, zc))
    pano = pano_de_telha if mat == 'telha' else pano_de_tabua if mat == 'tabua' else pano_de_palha
    if forro and m.nivel < 2:
        with m.fase('telhado', dano=9):
            # por baixo: o escuro que se ve quando a cobertura abre
            m.face([(X0 + 0.02, yc, zc - 0.05), (X1 - 0.02, yc, zc - 0.05), s[1], s[0]], 'tabua', tom=(0.35,) * 3, ini=0.7)
            m.face([(X1 - 0.02, yc, zc - 0.05), (X0 + 0.02, yc, zc - 0.05), nn[1], nn[0]], 'tabua', tom=(0.35,) * 3, ini=0.7)
            if m.nivel < 2:
                m.face([s[0], s[1], (X1 - 0.02, yc, zc - 0.07), (X0 + 0.02, yc, zc - 0.07)], 'liso', tom=liso('#3b2a1e'), ini=0.7)
                m.face([nn[0], nn[1], (X0 + 0.02, yc, zc - 0.07), (X1 - 0.02, yc, zc - 0.07)], 'liso', tom=liso('#3b2a1e'), ini=0.7)
    caibros(m, x0, x1, y0 - beiral, z - cai0, yc, zc)
    caibros(m, x0, x1, y1 + beiral, z - cai1, yc, zc)
    sobe = 0.035 if mat == 'telha' else 0.0
    subir = lambda q: tuple((p[0], p[1], p[2] + sobe) for p in q)
    pano(m, *subir(s), tom=tom)
    pano(m, *subir(nn), tom=tom)
    if testeira and m.nivel < 2:
        # Tábua de frente e espelhos dos oitões, encaixados sob as fiadas.
        with m.fase('telhado', dano=9):
            for a, b, c, d in (s, nn):
                def borda(p, dz):
                    return (p[0], p[1], p[2] + dz)
                arestas = ((a, b),) if m.nivel == 1 and m.nome == 'inn' else ((a, b), (b, c), (d, a))
                for p, q in arestas:
                    m.face([borda(p, -0.095), borda(q, -0.095), borda(q, 0.012), borda(p, 0.012)],
                           'tabua', tom=(0.64, 0.54, 0.43), ini=0.72)
                if m.nivel == 0:
                    # Pontas de caibro em balanço, com topo claro de madeira cortada.
                    fora = -1 if a[1] < yc else 1
                    n = max(2, round((x1 - x0) / 0.42))
                    for i in range(n + 1):
                        x = x0 + 0.05 + (x1 - x0 - 0.1) * i / n
                        m.vara((x, a[1] - fora * 0.14, a[2] - 0.058),
                               (x, a[1] + fora * 0.044, a[2] - 0.092),
                               0.045, mat='tronco', lados=4, tom=(1.25, 1.06, 0.84))
    if m.nivel == 2: pass
    elif mat == 'telha': cumeeira_de_telha(m, (X0, yc, zc + sobe + 0.015), (X1, yc, zc + sobe + 0.015), tom)
    elif mat == 'tabua':
        with m.fase('telhado'):
            m.vara((X0,yc,zc+.086),(X1,yc,zc+.086),.109,lados=8,tom=(1.67,1.35,1.02))
    else: cumeeira_de_palha(m, (X0 + 0.02, yc, zc + 0.05), (X1 - 0.02, yc, zc + 0.05))
    if m.nivel < 2:
        # testeira do oitao
        with m.fase('esqueleto'):
            for x in (X0 + 0.02, X1 - 0.02):
                m.vara((x, y0 - beiral, z - cai0 - 0.01), (x, yc, zc - 0.01), 0.032, mat='tronco', lados=4, tom=(0.8,) * 3)
                m.vara((x, y1 + beiral, z - cai1 - 0.01), (x, yc, zc - 0.01), 0.032, mat='tronco', lados=4, tom=(0.8,) * 3)


def telhado_uma_agua(m, x0, x1, y0, y1, z0, z1, mat='telha', beiral=0.12, oitao=0.08, tom=1.0, para='s'):
    """Uma agua caindo para o sul ('s') de (y1, z1) a (y0, z0), ou para leste/oeste."""
    if para in 'lo':
        giro = math.pi / 2 if para == 'l' else -math.pi / 2
        with m.em(Matrix.Rotation(giro, 4, 'Z')):
            if para == 'l': telhado_uma_agua(m, y0, y1, -x1, -x0, z0, z1, mat, beiral, oitao, tom)
            else: telhado_uma_agua(m, -y1, -y0, x0, x1, z0, z1, mat, beiral, oitao, tom)
        return
    cai = (z1 - z0) / (y1 - y0) * beiral
    X0, X1 = x0 - oitao, x1 + oitao
    q = [(X0, y0 - beiral, z0 - cai), (X1, y0 - beiral, z0 - cai), (X1, y1, z1), (X0, y1, z1)]
    caibros(m, x0, x1, y0 - beiral, z0 - cai, y1, z1)
    if m.nivel < 2:
      with m.fase('telhado', dano=9):
        baixo = [(p[0], p[1], p[2] - 0.02) for p in q]
        m.face(list(reversed(baixo)), 'liso', tom=liso('#3b2a1e'), ini=0.7)
        m.face(baixo, 'tabua', tom=(0.35,) * 3, ini=0.7)
    sobe = 0.03 if mat == 'telha' else 0.0
    q = [(p[0], p[1], p[2] + sobe) for p in q]
    (pano_de_telha if mat == 'telha' else pano_de_palha)(m, *q, tom=tom, **({} if mat == 'telha' else {'fiadas': 2}))


def telhado_quatro_aguas(m, x0, x1, y0, y1, z, zc, beiral=0.22, tom=1.0):
    """Quatro aguas de telha: o casarao."""
    X0, X1, Y0, Y1 = x0 - beiral, x1 + beiral, y0 - beiral, y1 + beiral
    cai = (zc - z) / ((y1 - y0) / 2) * beiral
    ym = (y0 + y1) / 2
    r = min((Y1 - Y0) / 2, (X1 - X0) / 2 - 0.05)
    zb = z - cai
    e, d = (X0 + r, ym, zc), (X1 - r, ym, zc)
    a, b, c, f = (X0, Y0, zb), (X1, Y0, zb), (X1, Y1, zb), (X0, Y1, zb)
    with m.fase('telhado', dano=9):
        for q in ([a, b, d, e], [b, c, d], [c, f, e, d], [f, a, e]):
            m.face([(p[0], p[1], p[2] - 0.03) for p in q], 'tabua', tom=(0.35,) * 3, ini=0.7)
            m.face([(p[0], p[1], p[2] - 0.05) for p in reversed(q)], 'liso', tom=liso('#3b2a1e'), ini=0.7)
    pano_de_telha(m, a, b, d, e, tom)
    pano_de_telha(m, c, f, e, d, tom)
    pano_de_telha(m, b, c, d, d, tom * 0.97)
    pano_de_telha(m, f, a, e, e, tom * 0.97)
    for p, q in ((e, d), (a, e), (f, e), (b, d), (c, d)):
        cumeeira_de_telha(m, Vector(p) + Vector((0, 0, 0.05)), Vector(q) + Vector((0, 0, 0.05)), tom, 0.062)


# ---- miudezas
def saco(m, x, y, z, escala=1.0, tom=None, deitado=True, giro=None):
    t = tuple(k * m.acaso(0.9, 1.08) for k in linear('#d9bd86')) if tom is None else tom
    giro = m.acaso(-0.4, 0.4) if giro is None else giro
    with m.em(Matrix.Translation((x, y, z)) @ Matrix.Rotation(giro, 4, 'Z') @ Matrix.Scale(escala, 4)):
        if deitado:
            if m.nivel == 0:
                perfil = [(0.0, -0.2), (0.055, -0.185), (0.085, -0.1), (0.088, 0.08), (0.06, 0.17), (0.022, 0.19), (0.035, 0.225), (0.0, 0.225)]
                with m.em(Matrix.Translation((0, 0, 0.075)) @ Matrix.Diagonal((1, 1, 0.85, 1)) @ Matrix.Rotation(math.pi / 2, 4, 'Y')):
                    m.torno((0, 0, 0), perfil, 'liso', lados=7, tom=t)
            else: m.caixa(-0.19, 0.19, -0.08, 0.08, 0, 0.13, 'liso', tom=t)
        else:
            if m.nivel == 0:
                m.torno((0, 0, 0), [(0.0, 0.0), (0.095, 0.01), (0.11, 0.09), (0.1, 0.21), (0.045, 0.27), (0.06, 0.31), (0.0, 0.3)], 'liso', lados=8, tom=t)
            else: m.caixa(-0.1, 0.1, -0.1, 0.1, 0, 0.28, 'liso', tom=t)


def barril(m, x, y, z=0.0, r=0.11, h=0.3):
    if m.nivel == 2: return
    t = m.tom(0.95, 0.08)
    m.torno((x, y, z), [(r * 0.82, 0), (r, h * 0.5), (r * 0.82, h), (0, h)], 'tabua', lados=9, tom=t)
    if m.nivel == 0:
        for k in (0.18, 0.78):
            m.torno((x, y, z + h * k), [(r * 0.97, 0), (r * 0.97, 0.025)], 'metal', lados=9, tom=(0.6,) * 3)


def caixote(m, x, y, z, a=0.24, h=0.2, giro=0.0, tom=None):
    with m.em(Matrix.Translation((x, y, z)) @ Matrix.Rotation(giro, 4, 'Z')):
        t = m.tom(1.25, 0.1) if tom is None else tom
        m.caixa(-a / 2, a / 2, -a / 2, a / 2, 0, h, 'tabua', tom=t, chanfro=0.012, eixo_u=(0, 0, 1))
        if m.nivel == 0:
            e = 0.022
            for s in (-1, 1):
                m.caixa(s * a / 2 - e, s * a / 2 + e, -a / 2 - 0.012, -a / 2 + 0.01, 0, h + 0.006, 'tabua', tom=tuple(k * 0.8 for k in t))


def pote(m, x, y, z=0.0, r=0.1, h=0.22, tom='#a55d3c'):
    m.torno((x, y, z), [(r * 0.5, 0), (r, h * 0.45), (r * 0.8, h * 0.78), (r * 0.42, h * 0.9), (r * 0.52, h), (r * 0.36, h * 0.98), (0, h * 0.8)], 'liso', lados=9, tom=tuple(k * m.acaso(0.9, 1.1) for k in linear(tom)))


def toras(m, x, y, z, comprimento, camadas=3, r=0.075, eixo='x', largura=4):
    if m.nivel == 2:
        dx, dy = (comprimento / 2, largura * r) if eixo == 'x' else (largura * r, comprimento / 2)
        m.caixa(x - dx, x + dx, y - dy, y + dy, z, z + camadas * r * 1.75, 'tronco')
        return
    for j in range(camadas):
        for i in range(largura - j):
            w = (i - (largura - j - 1) / 2) * r * 2.02
            alto = z + r + j * r * 1.74
            d = m.acaso(-0.04, 0.04)
            p, q = ((x - comprimento / 2 + d, y + w, alto), (x + comprimento / 2 + d, y + w, alto)) if eixo == 'x' else ((x + w, y - comprimento / 2 + d, alto), (x + w, y + comprimento / 2 + d, alto))
            m.vara(p, q, r * m.acaso(0.92, 1.05), mat='tronco', lados=7 if m.nivel == 0 else 4, tom=m.tom(1.0, 0.12))


def cerca(m, pontos, alto=0.42, varas=2, vao=0.45):
    """Cerca de varas da caatinga, com estacas tortas."""
    for a, b in zip(pontos, pontos[1:]):
        a, b = Vector((*a, 0)), Vector((*b, 0))
        n = max(1, round((b - a).length / (vao if m.nivel == 0 else 1.2 if m.nivel == 1 else 2.0)))
        for i in range(n + 1):
            p = a.lerp(b, i / n)
            m.vara(p, p + Vector((m.acaso(-0.03, 0.03), m.acaso(-0.03, 0.03), alto * m.acaso(0.92, 1.12))), 0.026, 0.02, 'tronco', lados=5 if m.nivel == 0 else 3)
        if m.nivel == 2:
            # uma vara grossa so: sem ela a cerca vira estaca solta
            c = Vector((0, 0, alto * 0.62)); g = Vector((0, 0, 0.05))
            if abs(b.x - a.x) > 0.01:
                if b.x < a.x: a, b = b, a
                m.quadro(a + c - g, b + c - g, b + c + g, a + c + g, 'tronco', tom=(1.1,) * 3)
            else: m.quadro(*(q + c for q in ((a + Vector((-0.03, 0, 0)), a + Vector((0.03, 0, 0)), b + Vector((0.03, 0, 0)), b + Vector((-0.03, 0, 0))) if b.y > a.y else (b + Vector((-0.03, 0, 0)), b + Vector((0.03, 0, 0)), a + Vector((0.03, 0, 0)), a + Vector((-0.03, 0, 0))))), 'tronco', tom=(1.1,) * 3)
            continue
        for j in range(varas):
            z = alto * (0.42 + 0.45 * j / max(1, varas - 1))
            m.vara(a + Vector((0, 0, z + m.acaso(-0.02, 0.02))), b + Vector((0, 0, z + m.acaso(-0.02, 0.02))), 0.016, mat='tronco', lados=4)


def bandeira(m, x, y, z0, z1, parte=9):
    """Mastro com o pano do bando: a unica peca da casa que diz de quem ela e, junto da faixa da porta."""
    with m.fase('objeto'):
        m.vara((x, y, z0), (x, y, z1), 0.02, 0.014, 'tronco', lados=5, tom=(1.1,) * 3)
        with m.bando(1.0), m.parte(parte, (x, y, z1 - 0.18), (0, 0, 1), 'bandeira'):
            k = 4 if m.nivel == 0 else 1
            for i in range(k):
                u0, u1 = 0.44 * i / k, 0.44 * (i + 1) / k
                h0, h1 = 0.26 - 0.05 * i / k, 0.26 - 0.05 * (i + 1) / k
                q = [(x + 0.015 + u0, y, z1 - 0.02 - h0), (x + 0.015 + u1, y, z1 - 0.02 - h1), (x + 0.015 + u1, y, z1 - 0.02), (x + 0.015 + u0, y, z1 - 0.02)]
                m.face(q, 'pano', tom=(1, 1, 1))
                if m.nivel < 2: m.face(list(reversed(q)), 'pano', tom=(0.85,) * 3)


def faixa_do_bando(m, x0, x1, y, z0, z1):
    """A barra pintada sobre a porta, na cor do bando."""
    with m.fase('acabamento'), m.bando(0.85):
        m.caixa(x0, x1, y - 0.012, y + 0.01, z0, z1, 'cal', tom=(1.0,) * 3)


def fumaca(m, x, y, z, nome='fumaca'):
    m.ancora(nome, x, y, z)


def marcos(m, largo, fundo):
    """A planta no chao: estacas de cabeca caiada, o cordao entre elas e a terra tirada do baldrame. So existe na obra."""
    if m.nivel == 2: return
    x, y = largo / 2 - 0.12, fundo / 2 - 0.12
    cantos = [(-x, -y), (x, -y), (x, y), (-x, y)]
    with m.fase('marco'):
        for i, (px, py) in enumerate(cantos):
            m.vara((px, py, 0), (px + m.acaso(-0.02, 0.02), py, 0.34), 0.026, 0.022, 'tronco', lados=4)
            m.caixa(px - 0.028, px + 0.028, py - 0.028, py + 0.028, 0.29, 0.36, 'liso', tom=liso('#e8dcc0'))
            q = cantos[(i + 1) % 4]
            m.vara((px, py, 0.27), (*q, 0.27), 0.008, mat='liso', lados=3, tom=liso('#d9c79a'), pontas=False)
        if m.nivel == 0:
            m.torno((x - 0.55, y - 0.5, 0), [(0.34, 0), (0.22, 0.10), (0.08, 0.17), (0.0, 0.18)], 'terra', lados=6, tom=(0.9, 0.78, 0.66))
            m.vara((x - 0.62, y - 0.62, 0.10), (x - 0.86, y - 0.86, 0.62), 0.014, lados=4, tom=(1.3,) * 3)
            m.caixa(x - 0.68, x - 0.54, y - 0.62, y - 0.60, 0.02, 0.18, 'metal')


def entulho(m, x0, x1, y0, y1, quanto=14):
    """O que sobra no chao quando a casa cai: so existe na ruina."""
    if m.nivel == 2: quanto = 3
    with m.fase('ruina'):
        for _ in range(quanto if m.nivel == 0 else max(4, quanto // 3) if m.nivel == 1 else quanto):
            x, y, r = m.acaso(x0, x1), m.acaso(y0, y1), m.acaso(0.05, 0.15)
            mat = m.sorte.choice(['pedra_seca', 'taipa', 'telha', 'tronco'])
            with m.em(Matrix.Translation((x, y, 0)) @ Matrix.Rotation(m.acaso(0, 6), 4, 'Z') @ Matrix.Rotation(m.acaso(-0.3, 0.3), 4, 'X')):
                if mat == 'tronco': m.vara((-0.4, 0, 0.04), (0.4, 0, m.acaso(0.06, 0.4)), 0.035, tom=(0.4,) * 3)
                elif m.nivel == 2: m.vara((0, 0, 0), (0, 0, r * m.acaso(0.6, 1.2)), r * 1.1, r * 0.5, mat, lados=4, tom=(0.75,) * 3, pontas=False)
                else: m.caixa(-r, r, -r * 0.8, r * 0.8, 0, r * m.acaso(0.5, 1.2), mat, tom=(0.75,) * 3, chanfro=0.02)
