"""A vila em si: a igreja, o acude, a torre, o casarao, a bodega, a feira, quem se contrata, o quartel e os bichos."""
import math

from mathutils import Matrix, Vector

from casa import (ESCURO, alicerce, andaime, bandeira, barril, caixote, cerca, empena, entulho, esqueleto, faixa_do_bando, fumaca, liso, palha_quatro_aguas, parede,
                  pote, saco, telhado_duas_aguas, telhado_quatro_aguas, telhado_uma_agua, toras)
from malha import linear
from oficio import bloco, corda, degraus, lados, mesa, penedo, tacho, toldo
from predios import casa, predio

OCRE = (1.02, 0.80, 0.50)
CAL_AZUL = '#6f8f9c'


def pilar(m, x, y, z0, z1, a=0.07, mat='cal', tom=(1.0,) * 3):
    m.caixa(x - a, x + a, y - a, y + a, z0, z1, mat, tom=tom, chanfro=0.012 if m.nivel == 0 else 0)
    if m.nivel == 0:
        m.caixa(x - a - 0.025, x + a + 0.025, y - a - 0.025, y + a + 0.025, z1 - 0.07, z1, mat, tom=tuple(k * 1.08 for k in tom))
        m.caixa(x - a - 0.02, x + a + 0.02, y - a - 0.02, y + a + 0.02, z0, z0 + 0.07, mat, tom=tuple(k * 0.85 for k in tom))


def cruz(m, x, y, z, h, mat='tabua', tom=(0.7,) * 3, grosso=0.03):
    if m.nivel == 2:
        m.vara((x, y, z), (x, y, z + h), grosso * 1.3, mat=mat, lados=3, tom=tom, pontas=False)
        m.vara((x - h * 0.32, y, z + h * 0.62), (x + h * 0.32, y, z + h * 0.62), grosso * 1.3, mat=mat, lados=3, tom=tom, pontas=False)
        return
    m.caixa(x - grosso, x + grosso, y - grosso * 0.7, y + grosso * 0.7, z, z + h, mat, tom=tom)
    m.caixa(x - h * 0.32, x + h * 0.32, y - grosso * 0.7, y + grosso * 0.7, z + h * 0.58, z + h * 0.58 + grosso * 2, mat, tom=tom)


@predio('church', 3, 3)
def igreja(m):
    """Capela caiada de frontao recortado, nave comprida e o campanario de um lado so, com o sino a vista."""
    m.alto = 1.55
    x0, x1, y0, y1, z0, z1 = -0.98, 0.62, -0.72, 1.3, 0.16, 1.42
    alicerce(m, x0, x1, y0, y1, z0)
    t = casa(m, x0, x1, y0, y1, z0, z1, 'cal', tom=(1.06, 1.05, 1.02), sul=[(0.56, 1.04, 0.0, 0.92, 'porta-crua')],
             leste=[(0.45, 0.72, 0.5, 0.98, 'janela-azul'), (1.25, 1.52, 0.5, 0.98, 'janela-azul')])
    xm = (x0 + x1) / 2
    empena(m, (x1, y1), (x0, y1), z1, 2.02, 'cal', tom=t)
    telhado_duas_aguas(m, x0, x1, y0 + 0.08, y1, z1, 2.02, 'telha', beiral=0.13, oitao=0.02, eixo='y', tom=1.0)
    # o frontao passa por cima do telhado e desce em degraus
    perfil = [(-0.92, 0.0), (0.92, 0.0), (0.92, 0.22), (0.66, 0.30), (0.52, 0.58), (0.24, 0.72), (0.0, 0.92), (-0.24, 0.72), (-0.52, 0.58), (-0.66, 0.30), (-0.92, 0.22)]
    if m.nivel == 2: perfil = [(-0.92, 0.0), (0.92, 0.0), (0.92, 0.22), (0.0, 0.92), (-0.92, 0.22)]
    with m.fase('parede'):
        f = y0 - 0.03
        p = [(xm + u, v) for u, v in perfil]
        m.face([(x, f, z1 + z) for x, z in p], 'cal', tom=(1.1, 1.09, 1.06), ini=0.70)
        if m.nivel < 2: m.face([(x, f + 0.13, z1 + z) for x, z in reversed(p)], 'cal', tom=(0.9,) * 3, ini=0.70)
        for (xa, za), (xb, zb) in zip(p[2:], p[3:] + p[:1]):
            m.face([(xa, f, z1 + za), (xa, f + 0.13, z1 + za), (xb, f + 0.13, z1 + zb), (xb, f, z1 + zb)], 'cal', tom=(1.12, 1.1, 1.05), ini=0.70)
    with m.fase('acabamento'):
        azul = liso('#cfac77')
        m.caixa(xm - 0.94, xm + 0.94, y0 - 0.075, y0 - 0.03, z1 - 0.03, z1 + 0.05, 'liso', tom=azul)
        if m.nivel < 2:
            for x in (x0 + 0.02, x1 - 0.02): m.caixa(x - 0.07, x + 0.07, y0 - 0.06, y0, z0, z1 - 0.03, 'liso', tom=azul)
            # a rosacea
            n = lados(m, 12, 6, 4)
            c = Vector((xm, y0 - 0.045, z1 + 0.38))
            for r, cor, dy in ((0.15, azul, 0.0), (0.10, ESCURO, -0.006)):
                pts = [c + Vector((r * math.cos(2 * math.pi * i / n), dy, r * math.sin(2 * math.pi * i / n))) for i in range(n)]
                m.face(pts, 'liso', tom=cor)
        cruz(m, xm, y0 - 0.065, z1 + 0.88, 0.49, 'cal', (1.45,1.26,.92), .054)
    # o campanario
    a0, a1, b0, b1 = .66, 1.30, -.66, -.02
    if not m.nivel:
        with m.fase('esqueleto'):
            for x in (a0+.07,a1-.07):
                for y in (b0+.07,b1-.07): m.vara((x,y,.05),(x,y,2.41),.046,lados=4)
                for h in (1.11,1.74,2.37): m.vara((x,b0,h),(x,b1,h),.039,lados=4)
            for h in (1.11,1.74,2.37): m.vara((a0,b0,h),(a1,b0,h),.039,lados=4)
    with m.fase('alicerce'): m.caixa(a0 - 0.05, a1, b0 - 0.05, b1 + 0.05, 0, z0, 'pedra_seca', chanfro=0.02 if m.nivel == 0 else 0)
    for p, q, furo in (((a0, b0), (a1, b0), [(0.20, 0.44, 0.75, 1.08, 'vao')]), ((a1, b0), (a1, b1), []), ((a1, b1), (a0, b1), []), ((a0, b1), (a0, b0), [(0.20, 0.44, 0.75, 1.08, 'vao')])):
        parede(m, p, q, z0, 1.78, 'cal', furo if m.nivel < 2 else [], tom=(1.04, 1.03, 1.0), passo_z=0.6)
    with m.fase('acabamento'):
        m.caixa(a0 - 0.06, a1 + 0.06, b0 - 0.06, b1 + 0.06, 1.78, 1.86, 'liso', tom=azul)
        for x in (a0 + 0.07, a1 - 0.07):
            for y in (b0 + 0.07, b1 - 0.07): m.caixa(x - 0.07, x + 0.07, y - 0.07, y + 0.07, 1.86, 2.34, 'cal', tom=(1.06, 1.05, 1.0), sem=('z-', 'z+'))
        m.caixa(a0 - 0.05, a1 + 0.05, b0 - 0.05, b1 + 0.05, 2.34, 2.42, 'cal', tom=(1.1, 1.08, 1.04))
        cx, cy = (a0 + a1) / 2, (b0 + b1) / 2
        # O sino fica no vão frontal para aparecer sob o beiral na câmera alta.
        eixo = b0 + .09
        with m.parte(6,(cx,eixo,2.28),(0,1,0),'sino'):
            m.torno((cx, eixo, 1.93), [(0.17, 0.0), (0.14, 0.07), (0.11, 0.25), (0.05, 0.32), (0.0, 0.35)], 'metal', lados=lados(m, 10, 6, 4), tom=(1.95, 1.36, 0.55))
        if m.nivel < 2: m.vara((a0 + 0.05, eixo, 2.29), (a1 - 0.05, eixo, 2.29), 0.025, lados=4)
    with m.fase('telhado'):
        if m.nivel==2:
            m.torno((cx,cy,2.42),[(.43,0),(.08,.42)],'telha',lados=4)
        else:
            m.torno((cx,cy,2.42),[(.412,0),(.35,.145),(.095,.41)],'telha',lados=12)
            if not m.nivel:
                for i in range(12):
                    a=math.pi*i/6
                    m.vara((cx+.408*math.cos(a),cy+.408*math.sin(a),2.42),(cx+.081*math.cos(a),cy+.081*math.sin(a),2.83),.027,mat='telha',lados=6)
                for x in (a0,a1):
                    for y in (b0,b1):
                        m.torno((x,y,2.42),[(.066,0),(.055,.09),(0,.18)],'cal',lados=6)
    with m.fase('objeto'):
        degraus(m,xm,y0-.05,.72,z0,2)
        if m.nivel<2:
            m.vara((cx,-.71,.4),(cx,-.71,2.26),.014,lados=4,mat='tabua')
            m.vara((cx,-.71,2.26),(cx,eixo,2.26),.017,lados=4)
            for x in (x0,x1):
                m.caixa(x-.106,x+.106,-.87,-.62,0,.34,'pedra_seca')
                m.caixa(x-.085,x+.085,-.84,-.65,.34,1.5,'cal')
    bandeira(m, 1.12, y1 - 0.1, 0.0, 2.35)
    faixa_do_bando(m, xm - 0.32, xm + 0.32, y0 - 0.05, 1.16, 1.22)
    andaime(m, x0, x1, y0, y1, 1.5)
    entulho(m, -1.2, 0.9, -0.7, 1.2)
    m.ancora('porta', xm, -0.72, 0)


@predio('reservoir', 4, 3)
def acude(m):
    """O barreiro de pedra: um espelho d'agua redondo, o dique grosso ao sul, a comporta e os potes de quem veio buscar."""
    m.alto = 0.5
    cx, cy, a, b = 0.0, 0.24, 1.74, 1.02
    n = lados(m, 24, 14, 9)
    P = lambda i, k, z: Vector((cx + a * k * math.cos(2 * math.pi * i / n), cy + b * k * math.sin(2 * math.pi * i / n), z))
    # quanto o muro sobe em cada lado: alto no sul, quase nada no norte, onde a agua entra
    alto = lambda i: 0.18 + 0.26 * max(0.0, -math.sin(2 * math.pi * i / n)) ** 0.7
    with m.fase('alicerce'):
        # a cava: o barro batido que a enxada abre antes do muro
        m.face([P(i, 1.08, 0.03) for i in range(n)], 'lama', tom=(0.95,) * 3)
    with m.fase('acabamento'):
        fundo, meio, margem = liso('#385976'), liso('#466e89'), liso('#799693')
        for i in range(n):
            m.face([P(i, 0.0, 0.10), P(i, 0.52, 0.10), P(i + 1, 0.52, 0.10)], 'liso', tom=fundo)
            m.face([P(i, 0.52, 0.10), P(i, 0.80, 0.10), P(i + 1, 0.80, 0.10), P(i + 1, 0.52, 0.10)], 'liso', tom=meio)
            m.face([P(i, 0.80, 0.10), P(i, 0.90, 0.10), P(i + 1, 0.90, 0.10), P(i + 1, 0.80, 0.10)], 'liso', tom=margem)
    with m.fase('parede'):
        for i in range(n):
            h0, h1 = alto(i), alto(i + 1)
            t = m.tom(1.0, 0.08)
            m.face([P(i + 1, 0.88, 0.02), P(i, 0.88, 0.02), P(i, 0.90, h0), P(i + 1, 0.90, h1)], 'pedra_seca', tom=tuple(k * 0.72 for k in t))
            m.face([P(i, 0.90, h0), P(i, 1.05, h0 + 0.01), P(i + 1, 1.05, h1 + 0.01), P(i + 1, 0.90, h1)], 'pedra_seca', tom=tuple(k * 1.15 for k in t))
            m.face([P(i, 1.05, h0 + 0.01), P(i, 1.12, 0), P(i + 1, 1.12, 0), P(i + 1, 1.05, h1 + 0.01)], 'pedra_seca', tom=t)
    with m.fase('objeto'):
        # pedras grandes na crista do dique
        for i in range(lados(m, 9, 4, 0)):
            ang = math.pi * (1.12 + 0.76 * (i + 0.5) / lados(m, 9, 4, 1))
            if abs(math.cos(ang)) < 0.16: continue
            m._dano = 0.2 + 0.7 * ((i * 4) % 9) / 9
            penedo(m, cx + a * 0.98 * math.cos(ang), cy + b * 0.98 * math.sin(ang), 0.40, m.acaso(0.08, 0.13), m.acaso(0.08, 0.13), 6)
        m._dano = 9
        # a comporta: dois mouroes, a trave e a tabua
        if not m.nivel:
            for j in range(27):
                v=-.46+(j%9)*.16
                u=1.17*math.sin(3.82*j)*(.86-abs(v-.2)*.56)
                m.quadro((u-.093,v,.104),(u+.074,v+.009,.104),(u+.04,v+.025,.104),(u-.06,v+.012,.104),'liso',tom=liso('#68899b'))
        if m.nivel<2:
            # Sangradouro à direita e coroamento de pedra em aduelas.
            for i in range(n//2,n):
                u,v=i+.025,i+.974
                h,k=alto(u),alto(v)
                m.quadro(P(u,.908,h+.018),P(u,1.056,h+.023),P(v,1.056,k+.023),P(v,.908,k+.018),'pedra_seca',tom=m.tom(1.35,.29))
            for x in (1.08,1.37):
                m.vara((x,-.45,.35),(x+.28,-1.17,.11),.077,lados=5,mat='pedra_seca')
            m.quadro((1.08,-.44,.35),(1.36,-1.17,.10),(1.65,-1.17,.10),(1.37,-.44,.35),'liso',tom=liso('#74969d'))
            pote(m,.74,-1.19,0,.116,.275)
            if not m.nivel:
                for i in range(29):
                    a0=2*math.pi*i/29
                    penedo(m,1.74*math.cos(a0),.24+1.065*math.sin(a0),.06,.181,.143,5)
        # taboa na beira rasa
        for i in range(lados(m, 13, 5, 2)):
            ang = math.pi * (0.18 + 0.62 * i / 12)
            x, y = cx + a * 0.84 * math.cos(ang), cy + b * 0.84 * math.sin(ang)
            h = m.acaso(0.32, 0.55)
            m.vara((x, y, 0.08), (x + m.acaso(-0.05, 0.05), y + m.acaso(-0.03, 0.03), h), 0.016, 0.006, 'liso', lados=3, tom=liso('#7c8a4a', m.acaso(0.8, 1.2)), pontas=False)
            if m.nivel == 0 and i % 2 == 0: m.vara((x, y, h - 0.02), (x, y, h + 0.10), 0.018, mat='liso', lados=5, tom=liso('#5d3f28'))
    bandeira(m, -1.72, -0.86, 0.0, 1.9)
    entulho(m, -1.5, 1.5, -0.9, 1.0, 9)
    m.ancora('porta', 0.0, -1.44, 0)


@predio('watchtower', 2, 2)
def torre(m):
    """Torre quadrada de pedra que afina ate a plataforma de madeira, com o vigia no alto e o monte de pedras embaixo."""
    m.alto = 1.8
    a, b, z1 = 0.70, 0.54, 1.86
    cy = 0.10
    if not m.nivel:
        with m.fase('esqueleto'):
            for sx in (-1,1):
                for sy in (-1,1):
                    m.vara((sx*.64,cy+sy*.64,.1),(sx*.50,cy+sy*.50,z1),.055,lados=4)
                    m.vara((sx*.73,cy+sy*.73,z1+.04),(sx*.73,cy+sy*.73,2.93),.048,lados=4)
                    m.vara((sx*.74,cy+sy*.74,2.91),(0,cy,3.36),.034,lados=4)
                for h in (.87,1.58,1.83):
                    m.vara((sx*.53,cy-.53,h),(sx*.53,cy+.53,h),.044,lados=4)
                m.vara((sx*.55,cy-.55,.86),(sx*.55,cy+.55,1.79),.043,lados=4)
        tesouras(m,.74,cy-.74,cy+.74,2.98,3.45)
    alicerce(m, -a, a, cy - a, cy + a, 0.12, 0.05)
    with m.fase('parede'):
        k = lados(m, 5, 2, 1)
        for i in range(k):
            for lado in range(4):
                def canto(q, j):
                    r = a + (b - a) * j / k
                    s = [(-1, -1), (1, -1), (1, 1), (-1, 1)][q % 4]
                    return (s[0] * r, cy + s[1] * r, 0.12 + (z1 - 0.12) * j / k)
                if lado==0 and i<3 and not m.nivel:
                    # Vão aberto no embasamento, com as duas ombreiras em relevo.
                    for sinal in (-1,1):
                        lo,hi=canto(0 if sinal<0 else 1,i),canto(0 if sinal<0 else 1,i+1)
                        pts=[lo,(sinal*.244,*lo[1:]),(sinal*.244,*hi[1:]),hi]
                        m.face(pts if sinal<0 else pts[::-1],'pedra_seca',tom=m.tom(1.12,.09))
                    continue
                m.quadro(canto(lado, i), canto(lado + 1, i), canto(lado + 1, i + 1), canto(lado, i + 1), 'pedra_seca', tom=m.tom(0.98 if i else 0.86, 0.05))
        # cunhais de pedra maior
        if m.nivel == 0:
            for sx in (-1, 1):
                for i in range(6):
                    v = i / 6; r = a + (b - a) * v; z = 0.12 + (z1 - 0.12) * v
                    c = 0.10 + 0.04 * (i % 2)
                    m.caixa(min(sx * r, sx * (r - c)) - 0.01, max(sx * r, sx * (r - c)) + 0.01, cy - r - 0.02, cy - r + 0.08, z, z + 0.22, 'pedra', tom=m.tom(1.12, 0.08), chanfro=0.015)
    with m.fase('acabamento'):
        f = cy - a
        if m.nivel: m.quadro((-0.20, f + 0.005, 0.12), (0.20, f + 0.005, 0.12), (0.20, f + 0.055, 0.86), (-0.20, f + 0.055, 0.86), 'liso', tom=ESCURO)
        m.caixa(-.323,.323,f-.04,f+.13,1.02,1.17, 'tabua', tom=(0.9,) * 3)
        if m.nivel < 2:
            for s in (-1,1):
                x=s*.264
                m.caixa(x-.035,x+.035,f-.036,f+.194,.12,1.045,'tabua')
                m.caixa(x-.023,x+.023,f+.17,f+.44,.13,1.016,'tabua')
                if not m.nivel:
                    for h in (.32,.82): m.caixa(x-.035,x+.035,f+.16,f+.46,h,h+.04,'metal')
            if not m.nivel:
                for h in (1.22,1.56): m.caixa(-.123,.123,cy-.624,cy-.51,h,h+.049,'pedra_seca')
            m.caixa(-.26,.26,f+.483,f+.505,.12,1.17,'liso',tom=ESCURO)
            m.quadro((-0.05, cy - 0.632, 1.26), (0.05, cy - 0.632, 1.26), (0.05, cy - 0.612, 1.56), (-0.05, cy - 0.612, 1.56), 'liso', tom=ESCURO)
        # maos-francesas e o piso
        for s in ((-1, 1) if m.nivel < 2 else ()):
            for yy, d in ((cy - b, -1), (cy + b, 1)): m.vara((s * 0.42, yy, z1 - 0.32), (s * 0.42, yy + d * 0.22, z1 + 0.0), 0.034, lados=4, tom=(0.95,) * 3)
        c = 0.80
        m.caixa(-c, c, cy - c, cy + c, z1, z1 + 0.08, 'tabua', tom=(1.15,) * 3, chanfro=0.012 if m.nivel == 0 else 0, eixo_u=(1, 0, 0))
        for x in (-c + 0.05, c - 0.05):
            for y in (cy - c + 0.05, cy + c - 0.05): m.vara((x, y, z1 + 0.06), (x, y, z1 + 1.15), 0.061, lados=lados(m, 5, 4, 3), tom=(1.05,) * 3)
        if m.nivel<2:
            for s in (-1,1):
                u=s*.745
                m.caixa(u-.044,u+.044,cy-.74,cy+.74,1.94,2.17,'tabua')
                if s>0: m.caixa(-.75,.75,cy+u-.034,cy+u+.034,1.94,2.17,'tabua')
                if not m.nivel:
                    for v in (-.74,.74):
                        m.caixa(u-.091,u+.091,cy+v-.09,cy+v+.09,1.87,2.07,'tronco')
                    for i in range(5):
                        x=s*(.645-.025*i)
                        m.caixa(x-.093,x+.093,cy-.75+.027*i,cy-.527+.027*i,.12+i*.338,.442+i*.338,'pedra_seca',tom=(1.46,1.29,1.10))
            m.caixa(-.813,.813,cy-1.03,cy-.77,1.79,1.94,'tabua')
            m.caixa(-.79,.79,cy-1.008,cy-.948,1.94,2.20,'tabua')
            for x in (-.74,.74):
                m.caixa(x-.047,x+.047,cy-1.04,cy-.704,1.92,2.32,'tronco')
                m.vara((x,cy-.72,2.31),(x,cy-.72,2.96),.073,lados=4)
                m.vara((x*.72,cy-.545,1.48),(x*.72,cy-.982,1.83),.061,lados=4)
            m.caixa(-.81,.81,cy-1.02,cy-.94,2.20,2.25,'tabua',tom=(1.31,1.24,1.15))
        for z in ((0.315, 0.36) if m.nivel == 0 else (0.38,)):
            for p, q in (((-c + 0.05, cy - .98), (c - 0.05, cy - .98)), ((c - 0.05, cy - c + 0.05), (c - 0.05, cy + c - 0.05)), ((-c + 0.05, cy + c - 0.05), (-c + 0.05, cy - c + 0.05))):
                m.vara((*p, z1 + z), (*q, z1 + z), 0.024, lados=lados(m, 4, 3, 3), tom=(1.15,) * 3, pontas=False)
    if m.nivel < 2: telhado_quatro_aguas(m, -0.78, 0.78, cy - 0.78, cy + 0.78, z1 + 1.15, z1 + 1.66, beiral=0.10, tom=0.86)
    else:
        with m.fase('telhado'):
            t = (0, cy, z1 + 1.66); r = 0.9
            q = [(-r, cy - r, z1 + 1.12), (r, cy - r, z1 + 1.12), (r, cy + r, z1 + 1.12), (-r, cy + r, z1 + 1.12)]
            for i in range(4): m.face([q[i], q[(i + 1) % 4], t], 'telha', tom=(0.82,) * 3, ini=0.9)
    with m.fase('objeto'):
        # a escada de mao, no lado leste
        for x in ((0.76, 0.76),) if m.nivel < 2 else ():
            for y in (cy - 0.20, cy + 0.02): m.vara((0.94, y, 0), (0.60, y, z1), 0.022, lados=4, tom=(1.2,) * 3)
            for i in range(lados(m, 9, 4, 0)):
                v = (i + 0.7) / lados(m, 9, 4, 1)
                if v < 1: m.vara((0.94 - 0.34 * v, cy - 0.20, z1 * v), (0.94 - 0.34 * v, cy + 0.02, z1 * v), 0.015, lados=3, tom=(1.25,) * 3, pontas=False)
    bandeira(m, -0.80, cy + 0.80, z1, z1 + 1.86)
    entulho(m, -0.7, 0.7, -0.6, 0.8, 12)
    m.ancora('porta', 0.0, -0.58, 0)
    m.ancora('entrada0', -0.66, -0.80, 0)
    m.ancora('vigia', 0.0, cy - .826, z1 + 0.08)


def tesouras(m,largura,frente,fundo,h,topo):
    if m.nivel: return
    meio=(frente+fundo)/2
    espinha=max(.05,largura-(fundo-frente)/2)
    with m.fase('esqueleto'):
        m.vara((-espinha,meio,topo-.06),(espinha,meio,topo-.06),.042,lados=4,pontas=False)
        for s in (-1,1):
            for j in range(5):
                u=-largura+j*largura/2
                x=max(-espinha,min(espinha,u))
                m.vara((u,frente if s<0 else fundo,h-.06),(x,meio,topo-.06),.036,lados=4,pontas=False)
            for j in range(1,4):
                m.vara((s*largura,frente+(fundo-frente)*j/4,h-.06),(s*espinha,meio,topo-.06),.037,lados=4,pontas=False)


def sacada(m, xs, y, baixo, alto):
    with m.fase('esqueleto'):
        for x in xs:
            m.caixa(x-.048,x+.048,y-.05,y+.05,baixo,alto,'tronco')
            if not m.nivel:
                for h in (baixo,alto-.1):
                    m.caixa(x-.074,x+.074,y-.075,y+.075,h,h+.09,'tabua')
    if m.nivel==2: return
    with m.fase('acabamento'):
        for a,b in zip(xs[::2],xs[1::2]):
            m.caixa(a,b,y-.045,y+.045,baixo+.32,baixo+.38,'tabua')
            if not m.nivel:
                for i in range(1,6):
                    x=a+(b-a)*i/6
                    m.vara((x,y,baixo),(x,y,baixo+.33),.025,lados=5)


def veneziana(m,x,y,z,escolar=False):
    azul=linear('#168aa1' if escolar else '#247379')
    if m.nivel==2:
        if escolar:
            with m.fase('acabamento'):
                m.quadro((x-.32,y-.05,z),(x+.32,y-.05,z),(x+.32,y-.05,z+.39),(x-.32,y-.05,z+.39),'liso',tom=azul)
        return
    with m.fase('acabamento'):
        m.caixa(x-.175,x+.175,y-.032,y,z,z+.34,'liso',tom=ESCURO)
        for s in (-1,1):
            larg=.086 if escolar else .059
            u=x+s*(.176+larg)
            m.caixa(u-larg,u+larg,y-.068,y,z,z+(.39 if escolar else .34),'liso',tom=azul)
        if not m.nivel:
            m.caixa(x-.32,x+.32,y-.078,y,z-.04,z,'tabua')
            for u in (x-.16,x,x+.16): m.vara((u,y-.05,z),(u,y-.05,z+.34),.016,lados=4)
            m.vara((x-.18,y-.05,z+.17),(x+.18,y-.05,z+.17),.015,lados=4)


@predio('schoolhouse', 3, 3)
def escola(m):
    """Dois andares brancos, venezianas azuis e varanda com balaústres."""
    m.alto=1.95
    m.coluna=.31
    a,b,y,f=-1.17,1.17,-.39,1.12
    alicerce(m,a,b,-.94,f,.15)
    casa(m,a,b,y,f,.15,2.04,'cal',sul=[(.9,1.44,0,.86,'porta-azul')])
    tesouras(m,b,-.81,f,2.04,2.68)
    telhado_quatro_aguas(m,a,b,-.81,f,2.04,2.68,beiral=.12)
    for h in (.15,1.15):
        sacada(m,[-1.12,-.43,.43,1.12],-.83,h,h+.91)
        for x in (-.75,.75): veneziana(m,x,y,h+.29,True)
    veneziana(m,0,y,1.44,True)
    with m.fase('acabamento'):
        m.caixa(a,b,-.93,y,1.06,1.15,'tabua')
        # Testeira pintada, visível também de cima.
        m.caixa(a,b,-.97,-.83,1.04,1.16,'liso',tom=linear('#197b91'))
        if m.nivel<2:
            m.caixa(-.46,.46,-.87,-.79,1.47,1.53,'tabua')
            degraus(m,0,-.94,.79,.15,3)
            if not m.nivel:
                for i in range(-2,3): m.vara((i*.15,-.83,1.14),(i*.15,-.83,1.5),.022,lados=4)
                m.caixa(.31,.42,-.58,-.49,.79,.97,'liso',tom=linear('#ffc76a'))
    bandeira(m,1.25,f,0,2.77)
    andaime(m,a,b,y,f,1.99)
    entulho(m,a,b,y,f)
    m.ancora('porta',0,-1.06,0)
    m.ancora('entrada0',-.92,-.64,.15)


@predio('inn', 4, 3)
def bodega(m):
    from oficio import chamine
    m.alto=1.72
    m.coluna=.27
    a,b,y,f=-1.76,1.76,-.08,1.08
    alicerce(m,a,b,-.85,f,.11)
    t=casa(m,a,b,y,f,.11,1.79,'cal',sul=[(1.46,2.06,0,.96,'vao')],tom=(1.16,1.04,.88))
    for x,u,v in ((a,f,y),(b,y,f)): empena(m,(x,u),(x,v),1.79,2.29,'cal',tom=t)
    telhado_duas_aguas(m,a,b,y,f,1.79,2.29,'telha',beiral=.09,oitao=.10)
    telhado_uma_agua(m,a,b,-.91,y,1.02,1.29,'telha',beiral=.03,oitao=.08)
    for x in (-.99,.99): veneziana(m,x,y,1.35)
    sacada(m,[-1.67,-.54,.54,1.67],-.81,.11,1.07)
    if not m.nivel:
        with m.fase('esqueleto'):
            for j in range(9):
                x=-1.69+j*.42
                m.vara((x,-.9,.97),(x,y,1.24),.037,lados=4)
    with m.fase('acabamento'):
        chamine(m,1.31,.64,1.78,2.52,.154,tom=OCRE)
        if m.nivel<2:
            m.caixa(-.73,.73,-.99,-.914,.94,1.24,'tabua',tom=(1.65,1.42,1.21))
            # Duas talhas à direita do balcão, fora das quatro entradas.
            for x,y0,r,h,cor in ((1.49,-1.14,.183,.49,'#ce693a'),(1.18,-1.21,.124,.31,'#edac60')):
                perfil=[(.56*r,0),(r,.46*h),(.64*r,.82*h),(.46*r,.89*h),(.57*r,h),(.39*r,h),(0,.76*h)]
                m.torno((x,y0,0),perfil,'liso',lados=8 if not m.nivel else 5,tom=linear(cor))
                if not m.nivel:
                    m.torno((x,y0,0),[(r*1.01,.45*h),(.952*r,.52*h)],'cal',lados=8)
            for x in (-1.12,1.12):
                mesa(m,x-.45,x+.45,-.73,-.39,.44)
                if not m.nivel:
                    for u in (-.32,.32): pote(m,x+u,-.57,.44,.065,.144)
                    m.caixa(x-.51,x+.51,-.92,-.74,0,.21,'pedra_seca')
            if not m.nivel:
                for j in range(3):
                    m.vara((-.23+j*.23,-1,1.02),(-.23+j*.23,-1,1.17),.063,.05,'tabua',lados=8,tom=(1.92,1.76,1.31))
                telhado_duas_aguas(m,1.1,1.52,.45,.84,2.6,2.77,'telha',beiral=.025,oitao=.02,eixo='y')
    bandeira(m,-1.8,f,0,2.55)
    fumaca(m,1.31,.64,2.78)
    andaime(m,a,b,-.8,f,1.77)
    entulho(m,a,b,-.7,f,10)
    m.ancora('porta',0,-.89,0)
    for i,(x,v) in enumerate([(-1.02,-1.16),(-.72,-1.16),(-1.02,-1.38),(-.72,-1.38)]): m.ancora(f'entrada{i}',x,v,0)


def terreiro(m,raio,sul,norte,h):
    # Amostras internas de oclusão evitam estender a sombra das paredes a todo o piso.
    n=lados(m,8,2,2)
    for i in range(n):
        for j in range(n):
            x=-raio+2*raio*i/n
            y=sul+(norte-sul)*j/n
            u=x+2*raio/n
            v=y+(norte-sul)/n
            m.quadro((x,y,h),(u,y,h),(u,v,h),(x,v,h),'areia',tom=(1.03,.86,.65))


@predio('marketplace', 4, 3)
def feira(m):
    """Quatro toldos de pano em volta do largo, cada banca com o que vende; no meio, o caminho de quem compra."""
    m.alto = 1.0
    with m.fase('alicerce'):
        terreiro(m,1.73,-1.05,1.22,.035)
    from producao_rural import traves
    telhado_duas_aguas(m,-1.65,1.65,-.53,1.19,1.31,2.2,'palha',eixo='y',beiral=.11,oitao=.12)
    traves(m,-1.65,1.65,-.55,1.31,2.2)
    with m.fase('esqueleto'):
        for x in (-1.65,-.56,.56,1.65):
            m.vara((x,-.55,0),(x,-.55,1.34),.068,lados=4,pontas=False)
            if m.nivel<2:
                m.vara((x,1.17,0),(x,1.17,1.32),.063,lados=4,pontas=False)
                m.vara((x,-.57,1.3),(x,1.19,1.3),.052,lados=4,pontas=False)
                if not m.nivel:
                    for h in (.11,.46,1.16):
                        for j in range(3): m.torno((x,-.55,h+.029*j),[(.081,0),(.081,.026)],'tabua',lados=6,tom=(1.8,1.56,1.23))
    for i,(a,b,y) in enumerate([(-1.68,-.55,-1.04),(.55,1.68,-1.04),(-1.92,-1.3,.06),(1.3,1.92,.06)]):
        with m.fase('telhado'),m.parte(i+1,((a+b)/2,y+.54,1.18),(0,0,1),'toldo'):
            n=lados(m,7,4,1)
            for j in range(n):
                u=a+(b-a)*j/n
                v=a+(b-a)*(j+1)/n
                t=linear('#c69352' if j%2 else '#ffdf9a')
                m.quadro((u,y,1),(v,y,1),(v,y+.54,1.18),(u,y+.54,1.18),'pano',tom=t)
                if m.nivel<2: m.quadro((u,y,.91),(v,y,.91),(v,y,1),(u,y,1),'pano',tom=t)
        with m.fase('objeto'):
            m.caixa(a,b,y+.04,y+.38,.035,.368,'tabua')
            if m.nivel<2:
                m.caixa(a,b,y+.04,y+.38,.368,.417,'tabua',tom=(1.4,1.29,1.12))
                for j in range(lados(m,9,3,1)):
                    x=a+.08+(b-a-.16)*(j%3)/2
                    penedo(m,x,y+.105+(j//3)*.104,.443,.066,.067,5,mat='liso',cor=linear(['#d88936','#8d9b46','#ce5632','#e4b35e'][i]))
    with m.fase('objeto'):
        if not m.nivel:
            # rede e corda penduradas entre as bancas
            corda(m, (-0.52, 0.40, 1.0), (0.52, 0.40, 1.0), 0.008)
            with m.parte(5, (0, 0.40, 0.99), (0, 0, 1), 'pendura'):
                for i, cor in enumerate(('#9a6a3c', '#e4d3ab', '#75566a', '#8b7c66', '#e4d3ab')):
                    x = -0.40 + 0.20 * i
                    m.face([(x - 0.07, 0.395, 0.99), (x, 0.395, 0.84), (x + 0.07, 0.395, 0.99)], 'pano', tom=linear(cor))
                    m.face([(x + 0.07, 0.40, 0.99), (x, 0.40, 0.84), (x - 0.07, 0.40, 0.99)], 'pano', tom=linear(cor))
    bandeira(m, 0.0, 1.30, 0.0, 2.0)
    entulho(m, -1.6, 1.6, -0.9, 1.2)
    m.ancora('porta', 0.0, -1.32, 0)
    for i, (x, y) in enumerate([(-1.50, -1.22), (-1.06, -1.22), (-0.62, -1.22)]): m.ancora(f'entrada{i}', x, y, 0.035)
    for i, (x, y) in enumerate([(0.62, -1.22), (1.06, -1.22), (1.50, -1.22)]): m.ancora(f'saida{i}', x, y, 0.035)


def bicho(m, pelo, escuro, comp, alto, chifre, partes=(0, 0)):
    """O bode ou o cavalo do lote: o mesmo bicho da mercadoria de perto, e so o vulto de longe. `partes`: os numeros da cabeca e do rabo."""
    from mercadorias import parte_do_bicho, quadrupede
    if m.nivel < 2:
        quadrupede(m, pelo, escuro, comp, alto, chifre, partes)
        return
    t, k = comp, alto
    m.vara((0, t * 0.42, k * 0.70), (0, -t * 0.34, k * 0.70), k * 0.17, k * 0.19, 'liso', lados=5, tom=pelo)
    with parte_do_bicho(m, partes[0], (0, -t * .34, k * .72), 'cabeca'):
        m.vara((0, -t * 0.30, k * 0.74), (0, -t * 0.54, k * 1.04), k * 0.10, k * 0.07, 'liso', lados=3, tom=pelo, pontas=False)
        m.vara((0, -t * 0.48, k * 1.04), (0, -t * 0.76, k * 0.88), k * 0.07, k * 0.04, 'liso', lados=4, tom=escuro if chifre else pelo)
    for y in (-t * 0.27, t * 0.31): m.vara((0, y, k * 0.62), (0, y, 0), k * 0.11, k * 0.09, 'liso', lados=3, tom=tuple(q * 0.8 for q in pelo) if chifre else escuro, pontas=False)


@predio('town_hall', 4, 3)
def prefeitura(m):
    """Pórtico de cantaria, arco pleno e telhado baixo de quatro águas."""
    m.alto=1.63
    m.coluna=.31
    a,b,y,f=-1.57,1.57,-.21,1.19
    alicerce(m,a,b,-1,f,.15)
    casa(m,a,b,y,f,.15,1.66,'cal',sul=[(1.2,1.94,0,1.11,'vao')],tom=(1.05,.95,.81))
    tesouras(m,b,-1.01,f,1.67,2.31)
    telhado_quatro_aguas(m,a,b,-1.01,f,1.67,2.31,beiral=.105,tom=1.10)
    with m.fase('esqueleto'):
        for x in (-1.44,-.61,.61,1.44):
            m.caixa(x-.078,x+.078,-1,-.83,.10,1.68,'cal',tom=(1.15,1.06,.89))
            if m.nivel<2:
                for h in (.14,.30,1.52):
                    m.caixa(x-.131,x+.131,-1.04,-.79,h,h+.12,'pedra_seca')
    with m.fase('acabamento'):
        if m.nivel<2:
            degraus(m,0,-1,1.01,.15,3)
            for x in (-1.01,1.01):
                m.caixa(x-.286,x+.286,-.30,-.21,.53,.98,'tabua')
                m.caixa(x-.22,x+.22,-.32,-.30,.59,.92,'cal',tom=OCRE)
                m.caixa(x-.35,x+.35,-.98,-.82,.15,.34,'pedra_seca')
        # O arco liga os dois pilares centrais, à frente da galeria.
        n=lados(m,13,7,4)
        for i in range(n):
            def ponto(j,r,y=-1.015):
                ang=j*math.pi/n
                return (r*math.cos(ang),y,.98+r*math.sin(ang))
            m.quadro(ponto(i,.49),ponto(i,.65),ponto(i+.97,.65),ponto(i+.97,.49),'pedra_seca',tom=(1.42,1.25,.98))
            if m.nivel<2:
                m.quadro(ponto(i,.65),ponto(i,.65,-.83),ponto(i+.97,.65,-.83),ponto(i+.97,.65),'pedra_seca')
                m.quadro(ponto(i,.49),ponto(i+.97,.49),ponto(i+.97,.49,-.83),ponto(i,.49,-.83),'pedra_seca')
        if not m.nivel:
            for x in (-.5,.5):
                m.caixa(x-.06,x+.06,-.48,-.37,.87,1.07,'liso',tom=linear('#ffca75'))
                m.vara((x,-.42,1.07),(x,-.42,1.16),.12,.025,'metal',lados=4)
    bandeira(m,-1.63,f,0,2.4)
    andaime(m,a,b,-.91,f,1.66)
    entulho(m,a,b,-.77,f)
    m.ancora('porta',0,-1,0)
    m.ancora('entrada0',-1.23,-1.21,0)


@predio('barracks', 4, 4)
def quartel(m):
    """Praça de armas entre quatro guaritas, galeria de fundo e portão em arco."""
    m.alto=1.22
    t=(1.18,1.07,.91)
    m.coluna=.23
    def guarita(x,y):
        a,b=x-.316,x+.316
        c,d=y-.31,y+.31
        with m.fase('parede'):
            m.caixa(a,b,c,d,0,1.10,'pedra_seca',tom=t)
            if not m.nivel:
                m.caixa(a-.028,b+.028,c-.025,d+.025,0,.35,'pedra')
                m.caixa(a-.035,b+.035,c-.03,d+.03,1.04,1.14,'pedra_seca',tom=(1.48,)*3)
                m.caixa(x-.029,x+.029,c-.012,c,.58,.82,'liso',tom=ESCURO)
        if not m.nivel:
            with m.fase('esqueleto'):
                for u in (a+.05,b-.05):
                    for v in (c+.04,d-.04):
                        m.vara((u,v,1.1),(u,v,1.48),.046,lados=4,pontas=False)
                m.caixa(a,b,c,d,1.12,1.23,'tabua')
        else:
            with m.fase('parede'): m.caixa(a,b,c,d,1.1,1.47,'tabua')
        if not m.nivel:
            with m.fase('esqueleto'):
                for u in (a,b):
                    m.vara((u,c,1.47),(x,c,1.73),.037,lados=4,pontas=False)
        with m.fase('telhado'):
            for s in (-1,1):
                u=x+s*.385
                p=[(u,c-.07,1.44),(u,d+.07,1.44),(x,d+.07,1.76),(x,c-.07,1.76)]
                m.face(p if s>0 else p[::-1],'telha',tom=(1.28,1.18,1.05))
                if not m.nivel:
                    for j in range(6):
                        v=c-.06+j*(.148 if not m.nivel else .72)
                        m.vara((u,v,1.44),(x,v,1.76),.032,mat='telha',lados=5,pontas=False)
            if not m.nivel: m.vara((x,c-.09,1.78),(x,d+.09,1.78),.052,mat='telha',lados=6)
    with m.fase('alicerce'):
        terreiro(m,1.78,-1.26,1.68,.055)
    for s in (-1,1):
        for y in (-1.06,1.49): guarita(s*1.53,y)
        with m.fase('parede'):
            u=1.68*s
            m.caixa(u-.107,u+.107,-.79,1.20,.015,1.07,'pedra_seca',tom=t)
            a,b=sorted((s*.37,s*1.28))
            m.caixa(a,b,-1.29,-1.09,0,.86,'pedra_seca',tom=t)
            if m.nivel<2:
                m.caixa(a,b,-1.32,-1.067,.81,.89,'pedra_seca',tom=(1.52,)*3)
                for j in range(4):
                    x=s*(.45+j*.232)
                    m.caixa(x-.064,x+.064,-1.292,-1.086,.89,1.015,'pedra_seca',tom=t)
                for j in range(7 if not m.nivel else 0):
                    v=-.66+j*.28
                    m.caixa(u-.105,u+.105,v,v+.155,1.07,1.18,'pedra_seca')
                m.caixa(.84*s-.026,.84*s+.026,-1.303,-1.29,.41,.68,'liso',tom=ESCURO)
                m.caixa(.42*s-.089,.42*s+.089,-1.345,-1.03,0,1.071,'tronco')
                m.caixa(.42*s-.107,.42*s+.107,-1.36,-1.01,0,.24,'pedra')
        with m.fase('telhado'):
            u,v=1.14*s,1.61*s
            q=[(u,-.78,.76),(v,-.78,1.024),(v,1.21,1.024),(u,1.21,.76)]
            m.face(q if s>0 else q[::-1],'telha')
            if not m.nivel:
                for j in range(15):
                    y=-.76+.14*j
                    m.vara((u,y,.76),(v,y,1.024),.034,mat='telha',lados=5,pontas=False)
        if m.nivel<2:
            with m.fase('esqueleto'):
                for y in (-.7,.20,1.1):
                    m.vara((s*1.21,y,0),(s*1.21,y,.81),.05,lados=4)
                    m.vara((s*1.21,y,.742),(s*1.64,y,.984),.04,lados=4)
            with m.fase('acabamento'):
                x=s*.342
                m.caixa(x-.03,x+.03,-1.23,-.93,.026,.72,'tabua')
                for h in (.16,.57): m.caixa(x-.038,x+.038,-1.245,-.915,h,h+.04,'metal')
    with m.fase('parede'):
        m.caixa(-1.27,1.27,1.61,1.77,0,1.19,'pedra_seca',tom=t)
        m.caixa(-1.26,1.26,1.03,1.64,.76,1.21,'pedra_seca',tom=t)
        m.caixa(-.286,.286,1.015,1.64,0,.78,'pedra_seca',tom=t)
        m.caixa(-.42,.42,-1.29,-1.09,.865,1.01,'pedra_seca',tom=t)
        if m.nivel<2:
            for x in (-.78,0,.78): m.caixa(x-.033,x+.033,1.011,1.04,.88,1.08,'liso',tom=ESCURO)
            for j in range(3):
                x=(j-1)*.236
                m.caixa(x-.064,x+.064,-1.29,-1.09,1.01,1.13,'pedra_seca',tom=t)
    if m.nivel<2:
        with m.fase('esqueleto'):
            for x in (-1.18,-.31,.31,1.18):
                m.caixa(x-.05,x+.05,.94,1.04,0,1.25,'tronco')
            m.caixa(-1.21,1.21,.93,1.035,.72,.81,'tabua')
        with m.fase('acabamento'):
            for i in range(13):
                def arco(j,r):
                    a=j*math.pi/13
                    return (r*math.cos(a),-1.36,.591+r*math.sin(a))
                m.quadro(arco(i,.31),arco(i,.426),arco(i+.98,.426),arco(i+.98,.31),'pedra_seca',tom=m.tom(1.39,.16))
    telhado_duas_aguas(m,-1.24,1.24,1.02,1.74,1.21,1.55,'telha',beiral=.07,oitao=.02,forro=False)
    if not m.nivel:
        telhado_duas_aguas(m,-.34,.34,.87,1.75,1.34,1.68,'telha',beiral=.04,oitao=.04,eixo='y')
        with m.fase('esqueleto'):
            for x in (-.32,.32): m.vara((x,.87,1.28),(0,.87,1.62),.041,lados=4)
    with m.fase('objeto'):
        if m.nivel<2:
            x,y=.57,.19
            for s in (-1,1):
                m.vara((x-.152,y-.132*s,.055),(x+.152,y+.132*s,.055),.033,lados=4)
            m.vara((x,y,.026),(x,y,.64),.036,lados=5)
            with m.parte(6,(x,y,.19),(0,1,0),'alvo'):
                m.vara((x,y-.198,.544),(x,y+.198,.544),.043,lados=5)
                m.torno((x,y,.255),[(.083,0),(.102,.216),(.09,.307),(0,.33)],'palha',lados=8)
                m.torno((x,y,.59),[(.069,0),(.081,.075),(0,.151)],'palha',lados=7)
                if not m.nivel:
                    for h in (.31,.48,.555): m.torno((x,y,h),[(.106,0),(.106,.028)],'couro',lados=8)
    bandeira(m,-1.8,1.76,0,2.08)
    entulho(m,-1.7,1.7,-1.2,1.7,14)
    m.ancora('porta',0,-1.40,0)
    m.ancora('instrutor',-.555,.14,.055)
    n = 0
    for x in (-1.60, -1.28, -0.96, 0.92, 1.24):
        m.ancora(f'entrada{n}', x, -1.46, 0); n += 1
    for x in (-0.70, -0.40, 0.40, 0.70):
        for y in (0.78,): m.ancora(f'entrada{n}', x, y, 0); n += 1
    for x, y in ((0.76, 0.46), (0.76, -0.24), (-0.70, 0.54)): m.ancora(f'entrada{n}', x, y, 0); n += 1


@predio('swine_farm', 4, 3)
def curral(m):
    """O curral dos bodes: cerca de varas em volta, o chiqueiro baixo de palha no fundo, o cocho e tres bodes soltos."""
    from producao_rural import cocho, traves
    m.alto=1.35
    x0,x1,y0,y1=-1.76,.24,-.07,1.25
    if m.nivel<2: alicerce(m,x0,x1,y0,y1,.08)
    t=casa(m,x0,x1,y0,y1,.08,1.12,'taipa',sul=[(.62,1.43,0,.90,'vao')],tom=(1.14,1.02,.85))
    empena(m,(x0,y0),(x1,y0),1.12,1.85,'taipa',tom=t)
    traves(m,x0,x1,-.12,1.12,1.85)
    telhado_duas_aguas(m,x0,x1,y0,y1,1.12,1.85,'palha',eixo='y',beiral=.12,oitao=.08,tom=.85)
    if m.nivel<2:
        telhado_uma_agua(m,.26,1.79,.49,1.23,.91,1.07,'palha',beiral=.06,oitao=.06,tom=.88)
        with m.fase('esqueleto'):
            for x in (.34,1.72):
                m.vara((x,.5,0),(x,.5,.95),.057,lados=5)
                m.vara((x,1.18,0),(x,1.18,1.1),.054,lados=5)
            for x in (-1.16,-.33): m.caixa(x-.054,x+.054,-.17,-.04,.02,1.14,'tronco')
    with m.fase('parede'):
        cerca(m,[(.35,1.22),(1.82,1.22),(1.82,-.97),(.32,-.97)],.53,3,.63)
        if not m.nivel:
            cerca(m,[(-.35,-.97),(-1.81,-.97),(-1.81,.07)],.52,3,.54)
            for x in (-1.46,-.035):
                m.caixa(x-.13,x+.13,-.13,-.06,.54,.81,'liso',tom=ESCURO)
                for i in range(3): m.vara((x-.09+.09*i,-.14,.52),(x-.09+.09*i,-.14,.84),.018,lados=5)
            m.vara((.32,-.27,0),(.32,-.27,.67),.049,lados=6)
    cocho(m,-.28,-.62,.51)
    if not m.nivel:
        cocho(m,-1.51,-.44,.42)
        cocho(m,1.19,.75,.71)
        telhado_uma_agua(m,-1.81,-1.19,-.53,-.04,.64,.86,'palha',beiral=.035,oitao=.025)
    with m.fase('objeto'):
        escuro=linear('#3c2a20')
        if m.nivel==2:
            m.caixa(-.55,-.01,-.76,-.48,0,.22,'tabua')
        m.caixa(-.51,-.05,-.72,-.52,.205,.24,'liso',tom=linear('#f4c365'))
        for x,y,g,cor in ((.10,-.56,-1.57,'#f1d29b'),(1.03,.22,3.14,'#a25429'),(1.32,-.45,-.9,'#fff4dc')):
            with m.em(Matrix.Translation((x,y,0)) @ Matrix.Rotation(g,4,'Z')):
                pelo=linear(cor)
                if not m.nivel:
                    bicho(m,pelo,escuro,.45,.49,True)
                elif m.nivel==1:
                    m.vara((0,.20,.29),(0,-.17,.29),.12,.11,'liso',lados=7,tom=pelo)
                    m.vara((0,-.12,.31),(0,-.24,.50),.081,.064,'liso',lados=5,tom=pelo)
                    m.vara((0,-.23,.49),(0,-.37,.40),.076,.04,'liso',lados=5,tom=pelo)
                    for v in (-.13,.13):
                        for u in (-.065,.065):
                            m.vara((u,v,0),(u,v,.25),.024,.04,'liso',lados=3,tom=escuro,pontas=False)
                else:
                    # Corpo, pescoço e dois pares de patas em volumes compactos.
                    m.caixa(-.109,.109,-.17,.20,.17,.395,'liso',tom=pelo)
                    m.caixa(-.074,.074,-.33,-.125,.34,.515,'liso',tom=pelo)
                    for v in (-.13,.13):
                        m.caixa(-.081,.081,v-.034,v+.034,0,.18,'liso',tom=escuro)
        if m.nivel<2:
            with m.parte(4,(-.30,-.61,.23),(0,0,1),'racao'):
                for i in range(6):
                    m.vara((-.42+i*.04,-.62,.22),(-.40+i*.04,-.60,.28+.018*(i%2)),.028,mat='palha',lados=4,pontas=False)
    bandeira(m, x0 - 0.08, y1 + 0.02, 0.0, 1.95)
    andaime(m, x0, x1, y0, y1, 0.9)
    entulho(m, -1.6, 0.0, 0.3, 1.2, 10)
    m.ancora('porta', 0.0, -0.92, 0)
    m.ancora('entrada0', -0.62, -1.18, 0)
    for i, (x, y) in enumerate([(0.66, -1.18), (1.10, -1.18)]): m.ancora(f'saida{i}', x, y, 0)


@predio('stables', 4, 3)
def cocheira(m):
    """D do ZIP: três vãos a sul, piquete aberto a leste, cochos de tábua."""
    m.alto = 1.65
    x0, x1, y0, y1 = -1.76, .82, -.40, 1.22
    z, topo = 1.27, 2.01
    meio = (x0+x1)/2
    perto = m.nivel == 0
    com = m.nivel < 2
    pilares = (x0, -.92, -.02, x1)
    with m.fase('alicerce'):
        m.caixa(x0-.06, x1+.05, y0-.06, y1+.04, 0, .055, 'terra')
    with m.fase('esqueleto'):
        for x in pilares:
            m.vara((x,y0,0),(x,y0,z),.074,lados=lados(m,9,5,3),pontas=False)
            if com:
                m.caixa(x-.085,x+.085,y0-.085,y0+.085,0,.18,'pedra_seca')
                m.vara((x,y1,0),(x,y1,z),.06,lados=4,pontas=False)
                if perto:
                    for h in (.19,.23,1.1,1.14,1.18):
                        m.vara((x,y0,h),(x,y0,h+.031),.083,mat='palha',lados=8,pontas=False)
        m.caixa(x0-.06,x1+.06,y0-.066,y0+.05,z-.09,z+.02,'tabua')
        if com:
            for x in (x0,x1):
                m.vara((x,y0,z),(meio,y0,topo),.065,lados=5)
            m.vara((meio,y0,z),(meio,y0,topo),.063,lados=5)
    with m.fase('parede'):
        if perto:
            for j in range(17):
                u=x0+.15*j
                m.caixa(u,u+.143,.26,.33,.04,1.21,'tabua',tom=m.tom(1.12,.25))
            for h in (.28,.85):
                m.caixa(x0,x1,.20,.26,h,h+.072,'tronco')
            for x in (-1.3,.38):
                m.torno((x,-.11,.21),[(.31,0),(.29,.32),(.18,.45),(0,.46)],'palha',lados=8)
        m.quadro((x0,y1,0),(x1,y1,0),(x1,y1,z),(x0,y1,z),'tabua',tom=(.42,)*3)
        for x in pilares:
            h = z if x in (x0,x1) else .61
            if perto:
                for j in range(5):
                    m.caixa(x-.033,x+.033,y0,y1,.04+h*j/5,h*(j+1)/5+.033,'tabua',tom=m.tom(.82,.13))
            elif com:
                m.caixa(x-.03,x+.03,y0,y1,.05,h,'tabua')
        if com:
            empena(m,(x0,y0+.07),(x1,y0+.07),z,topo,'tabua',tom=(.74,)*3)
        else:
            m.face([(x0,y0,z),(x1,y0,z),(meio,y0,topo)],'tabua')
        for a,b in ((x0,-.92),(-.02,x1)):
            m.caixa(a+.05,b-.05,y0-.05,y0,.09,.48,'tabua')
            if com:
                m.caixa(a+.04,b-.04,y0-.075,y0+.02,.45,.51,'tronco')
            if perto:
                for j in range(7):
                    x = a+.11+j*.1
                    m.caixa(x,x+.091,y0-.06,y0-.048,.11,.45,'tabua',tom=m.tom(1.1,.24))
    telhado_duas_aguas(m,x0,x1,y0,y1,z,topo,'palha',eixo='y',beiral=.135,oitao=.115,tom=.72)
    if com:
        with m.fase('telhado',dano=.59):
            m.vara((meio,y0-.18,topo+.10),(meio,y1+.15,topo+.10),.084,lados=7)
            if perto:
                for x in (x0,x1):
                    for i in range(38):
                        t=i/38
                        a=meio+(x-meio)*t
                        h=topo+(z-topo)*t
                        m.vara((a,y0-.124,h+.136),(a+(x-meio)*.12,y0-.14,h+.014),.021,.013,mat='palha',lados=3,tom=m.tom(.90,.25),pontas=False)
                for y in (-.44,.10,.62,1.15):
                    for x in (x0-.12,x1+.12):
                        m.vara((x,y,z+.05),(meio,y,topo+.15),.034,lados=5)
                    m.vara((meio,y,topo+.10),(meio,y+.046,topo+.10),.097,mat='palha',lados=8)
    with m.fase('esqueleto'):
        # Curral com porteira diagonal e travessas em três alturas.
        for x,y in ((1.84,y0),(1.84,y1),(1.84,.39)):
            if com or y==y0: m.vara((x,y,0),(x,y,.78),.065,lados=lados(m,8,4,3))
        for h in ((.15,.4,.65) if perto else (.33,.66) if com else (.48,)):
            for y in (y0,y1):
                m.vara((x1,y,h),(1.84,y,h),.046,lados=4,pontas=False)
            m.vara((1.84,y0,h),(1.84,y1,h),.046,lados=4,pontas=False)
        if com: m.vara((x1,y0-.04,.13),(1.84,y0-.04,.7),.045,lados=4)
    with m.fase('objeto'):
        with m.em(Matrix.Translation((-1.47,-.71,0)) @ Matrix.Rotation(math.pi/2,4,'Z')):
            bicho(m,linear('#99502b'),linear('#372216'),.78,.81,False,(6,7))
            if perto:
                from mercadorias import parte_do_bicho
                with parte_do_bicho(m,6,(0,-.78*.34,.81*.72),'cabeca'):
                    for lado in (-1,1):
                        m.vara((lado*.04,-.46,.811),(lado*.061,-.46,.811),.016,mat='liso',tom=linear('#1a1010'),lados=6)
                        m.vara((lado*.05,-.38,.87),(lado*.05,-.54,.74),.011,mat='tabua',lados=4)
                    m.vara((0,-.52,.765),(0,-.585,.71),.049,.034,mat='liso',tom=linear('#462614'),lados=7)
                    for j in range(6):
                        m.vara((0,-.36+j*.019,.89-j*.024),(-.05,-.34+j*.019,.80-j*.024),.03,.011,mat='liso',tom=linear('#301913'),lados=5)
                for u in (-.081,.081):
                    for v in (-.218,.234):
                        m.vara((u,v,0),(u,v,.073),.04,.03,mat='liso',tom=linear('#261818'),lados=6)


        if com:
            for x,r in ((-.83,.19),(.40,.35)):
                m.caixa(x-r,x+r,-.99,-.66,.03,.22,'tabua')
                m.quadro((x-r,-.98,.23),(x+r,-.98,.23),(x+r,-.67,.23),(x-r,-.67,.23),'liso',tom=liso('#442815'))
                if perto:
                    for u in (x-r,x+r): m.caixa(u-.024,u+.024,-1,-.65,0,.27,'tronco')
            with m.parte(5,(-.74,-.81,.43),(0,0,1),'feixe'):
                for j in range(4):
                    m.vara((-.79,-.73,.41),(-.68,-.90,.43+j*.024),.024,mat='palha',tom=(.67,1.12,.25),lados=4,pontas=False)
            for j in range(9 if perto else 4):
                x=-.97+j*(.037 if perto else .085)
                m.vara((x,-.8,.22),(x+.045,-.82,.38+.045*(j%3)),.038,mat='palha',tom=(.55,.85,.27),lados=4,pontas=False)
            if perto:
                for x in (-.92,-.02):
                    for j in range(10):
                        def elo(i):
                            a=i*math.pi/5
                            return (x+.052*math.sin(a),y0-.085,.68+.07*math.cos(a))
                        m.vara(elo(j),elo(j+1),.014,lados=4,mat='metal',pontas=False)
    bandeira(m,x0-.08,y1+.02,0,2.39)
    andaime(m,x0,x1,y0,y1,1.16)
    entulho(m,-1.7,1.7,-.1,1.2)
    m.ancora('porta',-.4,-.4,0)
    m.ancora('entrada0',-1.36,-1.18,0)
    for i,x in enumerate([.62,1.14]): m.ancora(f'saida{i}',x,-1.16,0)
