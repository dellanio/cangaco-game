"""Os predios do sertao, um por funcao. Lote centrado na origem; a porta da para o sul (-y), e a faixa sul fica livre."""
import math

from mathutils import Matrix, Vector

from casa import (ESCURO, alicerce, andaime, bandeira, barril, caixote, cerca, empena, entulho, esqueleto, faixa_do_bando, fumaca,
                  liso, palha_quatro_aguas, parede, pote, saco, telhado_duas_aguas, telhado_quatro_aguas, telhado_uma_agua, toras)
from producao_rural import estrado, traves
from malha import lados_da_volta, linear

PREDIOS = {}


def predio(ident, largo, fundo):
    def guardar(f):
        PREDIOS[ident] = (largo, fundo, f)
        return f
    return guardar


def casa(m, x0, x1, y0, y1, z0, z1, mat, sul=(), leste=(), norte=(), oeste=(), tom=None):
    """As quatro paredes de uma casa, com o esqueleto por dentro."""
    esqueleto(m, x0 + 0.02, x1 - 0.02, y0 + 0.02, y1 - 0.02, z0, z1)
    t = m.tom(1.0, 0.03) if tom is None else tom
    parede(m, (x0, y0), (x1, y0), z0, z1, mat, sul, tom=t)
    parede(m, (x1, y0), (x1, y1), z0, z1, mat, leste, tom=t)
    parede(m, (x1, y1), (x0, y1), z0, z1, mat, norte, tom=t)
    parede(m, (x0, y1), (x0, y0), z0, z1, mat, oeste, tom=t)
    return t


def balanca(m):
    """A balanca de dois pratos do armazem."""
    m.vara((-1.2, -0.98, 0), (-1.2, -0.98, 0.72), 0.03, tom=(0.8,) * 3)
    m.vara((-1.4, -0.98, 0.68), (-1.0, -0.98, 0.7), 0.018, tom=(0.8,) * 3)
    for x in (-1.38, -1.02): m.torno((x, -0.98, 0.42), [(0.0, 0.0), (0.075, 0.015), (0.085, 0.04)], 'metal', lados=8, tom=(0.9,) * 3)
    if m.nivel == 0:
        for x in (-1.38, -1.02):
            for s in (-1, 1): m.vara((x + s * 0.07, -0.98, 0.46), (x, -0.98, 0.68), 0.005, mat='liso', lados=3, tom=liso('#3b2a1e'), pontas=False)


@predio('storehouse', 3, 3)
def armazem(m):
    """Sobrado de tábuas, portão de duas folhas e roldana no mezanino."""
    m.alto=1.95
    a,b,y,f=-1.12,1.12,-.57,1.03
    alicerce(m,a,b,y,f,.14)
    t=casa(m,a,b,y,f,.14,1.96,'tabua',sul=[(.49,1.75,0,.99,'vao')],tom=(1.45,1.28,1.04))
    for x,u,v in ((a,f,y),(b,y,f)): empena(m,(x,u),(x,v),1.96,2.57,'tabua',tom=t)
    telhado_duas_aguas(m,a,b,y,f,1.96,2.57,'tabua',beiral=.17,oitao=.13)
    with m.fase('esqueleto'):
        for x in (a,b,-.61,.61):
            m.vara((x,y-.064,0),(x,y-.064,1.99),.072,lados=4,pontas=False)
            if not m.nivel:
                for h in (.18,1.13,1.84):
                    for j in range(3):
                        m.torno((x,y-.064,h+.029*j),[(.077,0),(.077,.023)],'tabua',tom=(1.76,1.54,1.18),lados=7)
    with m.fase('acabamento'):
        m.caixa(a-.04,b+.04,-.82,y,1.07,1.16,'tabua')
        if m.nivel<2:
            for s in (-1,1):
                x=s*.59
                m.caixa(x-.038,x+.038,-1.045,y,.14,1.07,'tabua')
                for h in (.25,.86): m.caixa(x-.046,x+.046,-1.05,y,h,h+.05,'metal')
                m.vara((s*1.11,y-.11,.76),(s*.74,y-.11,1.10),.045,lados=4)
            m.vara((0,-.59,1.94),(0,-.96,1.94),.05,lados=5)
            m.vara((-.06,-.86,1.81),(.06,-.86,1.81),.114,lados=10)
            m.vara((0,-.95,1.81),(0,-.95,1.44),.024,mat='liso',lados=5,tom=linear('#e0ab65'))
        if not m.nivel:
            # Esteios avançados, sapatas, ferros e travamento por baixo da sacada.
            for lado in (-1,1):
                u=lado*1.105
                m.caixa(u-.124,u+.124,-.902,-.62,0,.226,'pedra_seca',tom=(1.85,1.61,1.33))
                m.vara((u,-.78,.21),(u,-.78,1.834),.084,lados=8,tom=(2.15,1.82,1.37))
                m.vara((u,-.78,.64),(lado*.697,-.78,1.046),.062,lados=4,tom=(1.86,1.42,1.18))
                for h in (.22,.93,1.57):
                    for j in range(3):
                        m.torno((u,-.78,h+.027*j),[(.091,0),(.091,.021)],'liso',lados=8,tom=linear('#d9a566'))
                for h in (.26,.88):
                    m.vara((lado*.59,-1.058,h),(lado*.59,-1.087,h),.029,mat='metal',lados=6)
                for h in (.25,.86):
                    m.caixa(lado*.59-.056,lado*.59+.056,-1.065,-1.045,h-.01,h+.06,'metal')
            # Vãos recuados e balaustrada do mezanino sob a roldana.
            for lado in (-1,1):
                x=lado*.862
                m.caixa(x-.178,x+.178,-.595,y,1.22,1.69,'liso',tom=linear('#312217'))
                for h in (1.18,1.68):
                    m.caixa(x-.218,x+.218,-.725,y,h,h+.052,'tabua',tom=(2.1,1.7,1.24))
                for dx in (-.18,0,.18):
                    m.caixa(x+dx-.021,x+dx+.021,-.667,-.599,1.22,1.69,'tabua')
                m.caixa(x-.224,x+.224,-.758,-.597,0,.205,'pedra_seca')
                m.vara((lado*.61,-.8,1.11),(lado*.61,-.8,1.54),.048,lados=6)
                m.vara((lado*.61,-.8,1.51),(lado*.10,-.8,1.51),.04,lados=5)
                for i in range(3):
                    u=lado*(.13+.153*i)
                    m.vara((u,-.8,1.14),(u,-.8,1.5),.026,lados=4)
            m.caixa(-1.18,1.18,-.855,-.81,1.043,1.116,'tronco',tom=(1.72,1.35,1.02))
            for j in range(10):
                u=j*.48
                m.vara((.066*math.cos(u),-.95,1.41+.068*math.sin(u)),(.066*math.cos(u+.48),-.95,1.41+.068*math.sin(u+.48)),.014,lados=4)
    with m.fase('objeto'):
        m.caixa(.25,1.36,-1.32,-.74,0,.16,'tabua')
    bandeira(m,1.25,1.1,0,2.68)
    andaime(m,a,b,y,f,1.94)
    entulho(m,a,b,y,f,10)
    m.ancora('porta',0,y,0)
    for i,(x,v) in enumerate([(.58,-1.19),(1.08,-1.19),(.58,-.88),(1.08,-.88)]): m.ancora(f'estoque{i}',x,v,.16)


@predio('mill', 3, 3)
def moinho(m):
    """Casa de moagem alta e estreita, com torre, roda de transmissão e mó pela porta."""
    m.alto = 2.2
    x0,x1,y0,y1 = -1.24,.18,-.51,.44
    if m.nivel < 2: alicerce(m,x0,x1,y0,y1,.10)
    t = casa(m,x0,x1,y0,y1,.10,1.17,'cal',sul=[(.22,1.20,0,.94,'vao')])
    empena(m,(x0,y0),(x1,y0),1.17,1.71,'cal',tom=t)
    telhado_duas_aguas(m,x0,x1,y0,y1,1.17,1.71,'telha',eixo='y',beiral=.105,oitao=.035)
    traves(m,x0,x1,-.61,1.17,1.71)
    # Torre caiada atrás da loja de moagem e eixo de transmissão lateral.
    with m.fase('esqueleto'):
        if m.nivel<2:
            for x in (-.52,.59):
                for y in (.15,1.18):
                    m.vara((x,y,0),(x,y,2.31),.054,lados=4,pontas=False)
            for x in (-1.10,.03):
                m.caixa(x-.06,x+.06,-.67,-.51,.02,1.17,'tronco')
    with m.fase('parede'):
        m.caixa(-.54,.61,.12,1.2,.01,2.31,'taipa',tom=(1.38,1.32,1.21))
        if m.nivel < 2: m.caixa(.33,1.29,-.28,.37,.02,.22,'pedra_seca')
        if m.nivel < 2: m.caixa(.70,.98,-.26,.14,.20,.84,'tabua')
    telhado_quatro_aguas(m,-.54,.61,.12,1.2,2.31,2.82,.12,1.18)
    if m.nivel<2:
        with m.fase('acabamento'):
            m.caixa(-.15,.19,.055,.13,1.76,2.1,'tabua')
            m.caixa(-.10,.14,.04,.06,1.81,2.05,'liso',tom=ESCURO)
            for h in (1.74,2.09): m.caixa(-.20,.24,.01,.14,h,h+.054,'tronco')
            for x in (-.47,.54): m.caixa(x-.05,x+.05,.035,.13,2.01,2.31,'tronco')
            for x in (-1.02,-.07):
                m.caixa(x-.047,x+.047,-.93,-.61,.10,.96,'tabua')
                if not m.nivel:
                    for h in (.21,.77): m.caixa(x-.061,x+.061,-.94,-.60,h,h+.048,'metal')
            m.torno((-.11,-1.06,.02),[(.214,0),(.212,.33),(0,.33)],'pedra',lados=12)
        with m.fase('objeto'), m.parte(4,(-.11,-1.06,.36),(0,0,1),'mo'):
            m.torno((-.11,-1.06,.36),[(.216,0),(.214,.10),(.078,.12),(.052,.04)],'pedra_seca',lados=14)
            m.vara((-.23,-1.06,.46),(-.23,-1.06,.56),.021,lados=5)
    if not m.nivel:
        with m.fase('acabamento'):
            for j in range(9):
                x=-.46+j*.118
                h=.93+(j%4)*.161
                m.caixa(x,x+.085,.104,.137,h,h+.11,'pedra_seca')
            for j in range(6):
                m.caixa(-1.44,-1.16,-.54+j*.142,-.414+j*.142,.22,.29,'tabua')
            caixote(m,-1.3,-.16,.29,.26,.28)
    # a roda: gira so quando o ciclo anda
    c = Vector((0.84, -0.56, 0.72))
    with m.fase('objeto'), m.parte(1, c, (0, 1, 0), 'roda'):
        R, r = 0.6, 0.5
        lados = lados_da_volta(m.nivel, 14, R)
        for i in range(lados):
            a0, a1 = 2 * math.pi * i / lados, 2 * math.pi * (i + 1) / lados
            P = lambda a, q, y: (c.x + q * math.cos(a), c.y + y, c.z + q * math.sin(a))
            tw = m.tom(1.05, 0.1)
            m.face([P(a1, r, -0.06), P(a0, r, -0.06), P(a0, R, -0.06), P(a1, R, -0.06)][::-1], 'tabua', tom=tw)
            m.face([P(a0, R, -0.06), P(a0, R, 0.06), P(a1, R, 0.06), P(a1, R, -0.06)][::-1], 'tabua', tom=tuple(k * 1.1 for k in tw))
            if m.nivel < 2: m.face([P(a0, r, -0.06), P(a0, r, 0.06), P(a1, r, 0.06), P(a1, r, -0.06)], 'tabua', tom=tuple(k * 0.7 for k in tw))
            if m.nivel == 0:
                am = (a0 + a1) / 2
                d = Vector((math.cos(am), 0, math.sin(am)))
                with m.em(Matrix.Translation(c) @ Matrix.Rotation(-am,4,'Y')):
                    m.caixa(.574,.683,-.124,.124,-.031,.031,'tabua',tom=m.tom(1.4,.12))
                m.vara(c+d*.55-Vector((0,.067,0)),c+d*.55-Vector((0,.092,0)),.024,mat='metal',lados=5)
        for i in range(4 if m.nivel < 2 else 2):
            a = math.pi * i / (4 if m.nivel < 2 else 2)
            d = Vector((math.cos(a), 0, math.sin(a)))
            m.vara(c - d * (r + 0.03), c + d * (r + 0.03), 0.032, mat='tronco', lados=4, tom=(1.1,) * 3)
        m.vara(c - Vector((0, 0.11, 0)), c + Vector((0, 0.3, 0)), 0.075, mat='tronco', lados=7 if m.nivel < 2 else 4, tom=(0.75,) * 3)
    bandeira(m, x0 - 0.02, y1 + 0.04, 0.0, 2.9)
    andaime(m, x0, x1, y0, y1, 1.55)
    entulho(m, -1.2, 0.9, -0.6, 1.2)
    m.ancora('porta', -0.54, -0.62, 0)
    for i, (x, y) in enumerate([(-1.18, -0.98), (-1.18, -1.28)]): m.ancora(f'entrada{i}', x, y, 0)
    for i, (x, y) in enumerate([(0.12, -1.0), (0.12, -1.28)]): m.ancora(f'saida{i}', x, y, 0)
    m.ancora('trabalho', -.11,-1.06,.46)


@predio('bakery', 3, 3)
def padaria(m):
    """Referência do operador: oitão para a rua, porta à esquerda e janela de venda sob lona."""
    m.alto = 1.65
    m.lance = .29
    x0, x1, y0, y1 = -1.15, 1.15, -.48, 1.04
    z, topo = 1.38, 2.19
    alicerce(m, x0, x1, y0, y1, .11)
    t = casa(m, x0, x1, y0, y1, .11, z, 'cal',
             sul=[(.13, .80, 0, 1.11, 'vao'), (.96, 2.15, .33, 1.1, 'vao')],
             oeste=[(.58, .92, .46, .85, 'janela-crua')])
    empena(m, (x0, y0), (x1, y0), z, topo, 'cal', tom=t)
    empena(m, (x1, y1), (x0, y1), z, topo, 'cal', tom=t)
    telhado_duas_aguas(m, x0, x1, y0, y1, z, topo, eixo='y', beiral=.11, oitao=.04, tom=1.16)
    with m.fase('esqueleto'):
        for x in [-1.06, -.27, 1.06]:
            m.caixa(x-.05, x+.05, -.58, -.46, .08, z, 'tabua')
        if m.nivel < 2:
            m.caixa(x0, x1, -.57, -.46, 1.21, 1.33, 'tabua')
            for s in [-1,1]:
                m.vara((s*1.14,-.57,z),(0,-.57,topo),.065,lados=4)
    with m.fase('acabamento'):
        inicio_forno = len(m.faces)
        # Forno abobadado sob a chaminé, atrás da prateleira.
        m.caixa(.34,1.34,-.56,.44,.04,.34,'pedra_seca')
        m.torno((.84,-.07,.34),[(.50,0),(.48,.19),(.35,.40),(0,.55)] if m.nivel < 2 else [(.50,0),(0,.55)],'cal',lados=(18,16,11)[m.nivel])
        # O fundo da vitrine recua, deixando uma abertura real para o forneiro.
        m.quadro((x0,.12,.10),(x1,.12,.10),(x1,.12,1.36),(x0,.12,1.36),'liso',tom=ESCURO)
        m.caixa(.56,.93,.29,.68,1.45,2.40,'cal')
        m.caixa(.50,.99,.23,.74,2.39,2.45,'pedra_seca')
        if m.nivel < 2:
            for x in [.56,.85]:
                for y in [.28,.60]: m.caixa(x,x+.085,y,y+.085,2.45,2.63,'cal')
            for i in range(5):
                x=.49+i*.125
                m.vara((x,.19,2.61),(x,.79,2.67),.075,lados=6,mat='telha')
            m.caixa(.59,.90,.33,.64,2.45,2.61,'liso',tom=ESCURO)
        if m.nivel < 2:
            # Moldura e soleira da boca de forno pelo vão da esquerda.
            m.caixa(-.92,-.39,-.54,-.40,.12,.25,'terra',tom=(1.22,.76,.42))
            m.caixa(-.91,-.41,-.51,-.39,.25,.72,'terra',tom=(1.5,.85,.58))
            m.caixa(-.82,-.50,-.52,-.51,.26,.45,'liso',tom=ESCURO)
            for i in range(8):
                def arco(j,r):
                    a=math.pi*j/8
                    return (-.66+r*math.cos(a),-.54,.45+r*math.sin(a))
                m.face([arco(i,0),arco(i,.16),arco(i+1,.16)],'liso',tom=ESCURO)
                m.quadro(arco(i,.16),arco(i,.24),arco(i+.95,.24),arco(i+.95,.16),'telha')
            m.caixa(-.78,-.53,-.55,-.52,.26,.298,'liso',tom=liso('#ed6622'))

            for x in (-1.13,1.13):
                m.caixa(x-.09,x+.09,-.62,-.36,.015,.39,'pedra_seca')
            for x in (-.95,-.32,.99):
                m.vara((x,-.55,1.05),(x,-.81,1.105),.026,lados=4)
            m.caixa(-.19,1.12,-1.17,-1.12,.32,.42,'tronco')
            m.caixa(-.68,.68,-.62,-.50,1.40,1.70,'tabua')
            m.caixa(-.16,1.09,-1.13,-.88,.34,.41,'tabua')
            for x in [-.10,1.02]: m.caixa(x-.04,x+.04,-1.09,-.97,0,.34,'tabua')
        if not m.nivel:
            for x in (-1.12,1.12):
                for h in [.05,.22,.39]:
                    m.caixa(x-.094,x+.094,-.65,-.50,h,h+.167,'pedra_seca',tom=m.tom(1.26,.18),chanfro=.012)
            for x in (-.19,.98):
                m.vara((x,-.55,1.34),(x,-.82,1.13),.033,lados=5)
        for face in m.faces[inicio_forno:]:
            face['obra'] = (.69,9)
        for i in range(11):
            inicio_lona = len(m.faces)
            a = -.98 + i*.18
            cor = liso('#b73420' if i%2==0 else '#ffe7aa')
            m.quadro((a,-.80,1.12),(a+.18,-.80,1.12),(a+.18,-.55,1.32),(a,-.55,1.32),'pano',tom=cor)
            if m.nivel == 0:
                m.face([(a,-.80,1.12),(a+.02,-.80,1.05),(a+.09,-.80,1.02),(a+.16,-.80,1.05),(a+.18,-.80,1.12)],'pano',tom=cor)
            for face in m.faces[inicio_lona:]:
                face['obra'] = (.78 + i*.017,9)
    if m.nivel < 2:
        with m.fase('objeto'):
            # Pães de barro dourado na prateleira e massa clara à altura das mãos.
            with m.parte(4,(.31,-1,.41),(0,0,1),'massa'):
                m.torno((.31,-1,.41),[(.126,0),(.122,.06),(.083,.099),(0,.11)],'liso',lados=10,tom=liso('#ffdfae'))
            for x,y,h,r in [(.79,-1,.41,.10),(.96,-1,.41,.07)]:
                m.torno((x,y,h),[(r,0),(r*.75,.06),(0,.082)],'liso',lados=8,tom=liso('#ffdfae' if x<.5 else '#c67028'))
            if not m.nivel:
                for h in [.50,.69,.88]:
                    m.caixa(.54,1.05,-.68,-.54,h-.04,h,'tabua')
                    for x in [.66,.80,.94]:
                        m.torno((x,-.62,h),[(.072,0),(.071,.056),(.05,.091),(0,.104)],'liso',lados=7,tom=liso('#e58c36' if x==.8 else '#ffc570'))
                        m.vara((x-.03,-.68,h+.053),(x+.02,-.66,h+.09),.009,mat='liso',tom=liso('#a85720'),lados=3,pontas=False)
                for x in (.54,1.05): m.caixa(x-.022,x+.022,-.69,-.58,.42,1.09,'tabua')
                # Folha aberta com ferragens, inclinada para fora da passagem.
                for j in range(4):
                    m.caixa(-1.065,-.995,-.55-j*.09,-.465-j*.09,.095,1.055,'tabua',tom=m.tom(1.23,.14))
                for h in (.24,.9): m.caixa(-1.08,-.98,-.83,-.48,h,h+.044,'metal')
                for x in (-.61,.61):
                    m.vara((x,-.62,1.56),(x,-.66,1.56),.037,mat='metal',lados=6)
                for x in (-.12,1.07):
                    m.caixa(x-.024,x+.024,-1.17,-.88,.41,.458,'tronco')
                for x in [-.92,-.40]: m.caixa(x-.03,x+.03,-.63,-.54,.1,1.18,'tabua')
                # Pão inciso, legível sem palavras na tabuleta.
                m.vara((-.19,-.64,1.56),(.19,-.64,1.56),.115,mat='liso',tom=liso('#eaa048'),lados=9)
                for lado in (-1,1): m.vara((lado*.19,-.64,1.56),(lado*.31,-.64,1.56),.115,.035,mat='liso',tom=liso('#eaa048'),lados=9)
                for x in [-.14,0,.14]: m.vara((x-.035,-.76,1.54),(x+.035,-.76,1.63),.014,mat='liso',tom=ESCURO,lados=4)
    bandeira(m, -1.15, 1.04, 0, 2.48)
    fumaca(m,.745,.48,2.76)
    m.ancora('brasa',-.68,-.56,.29)
    andaime(m,x0,x1,y0,y1,1.36)
    entulho(m,-1.12,1.12,-.56,1)
    m.ancora('porta',-.68,-.55,0)
    for i,x in enumerate([-1.32,-1.04]): m.ancora(f'entrada{i}',x,-1.20,0)
    for i,x in enumerate([.68,1.04]): m.ancora(f'saida{i}',x,-1.34,0)
    m.ancora('trabalho',.31,-.72,0)


@predio('farm', 4, 3)
def rocado(m):
    """Alpendre baixo e comprido de palha, espigas no varal e, na ponta, o paiol de ripas suspenso."""
    m.alto = 1.05
    x0, x1, y0, y1, z0, z1 = -1.8, 0.62, 0.12, 1.26, 0.1, 1.06
    alicerce(m, x0, x1, y0, y1, z0)
    t = casa(m, x0, x1, y0, y1, z0, z1, 'taipa', sul=[(0.42, 0.9, 0.0, 0.9, 'porta-verde'), (1.5, 1.95, 0.36, 0.76, 'janela-verde')])
    yc = (y0 + y1) / 2
    for a, b in (((x1, y0), (x1, y1)), ((x0, y1), (x0, y0))): empena(m, a, b, z1, 1.66, 'taipa', tom=t)
    telhado_duas_aguas(m, x0, x1, y0, y1, z1, 1.66, 'palha', beiral=0.14, oitao=0.16)
    # o alpendre
    telhado_uma_agua(m, x0, x1, -0.62, y0 + 0.02, 0.96, 1.08, 'palha', beiral=0.08, oitao=0.12, tom=0.95)
    with m.fase('esqueleto'):
        for x in (-1.72, -0.84, -0.14, 0.54) if m.nivel < 2 else (-1.72, 0.54): m.vara((x, -0.6, 0), (x, -0.6, 0.98), 0.042, tom=(0.95,) * 3)
        m.vara((-1.86, -0.6, 0.94), (0.68, -0.6, 0.94), 0.034, tom=(0.9,) * 3)
    # Paiol sobre estacas com passarela e degraus.
    with m.fase('esqueleto'):
        for x in (.95,1.76):
            for y in (.12,1.12):
                m.vara((x,y,0),(x,y,1.34),.058,lados=5,pontas=False)
    with m.fase('parede'):
        m.caixa(.95,1.76,.12,1.12,.48,1.32,'tabua')
        m.face([(.95,.12,1.32),(1.76,.12,1.32),(1.355,.12,1.77)],'tabua')
    telhado_duas_aguas(m,.95,1.76,.12,1.12,1.32,1.77,'palha',eixo='y',beiral=.073,oitao=.07)
    estrado(m,.18,1.32,-1.08,.025,.30)
    if m.nivel<2:
        with m.fase('acabamento'):
            for x in (1.13,1.58):
                m.vara((x,-.45,0),(x,.1,.58),.031,lados=4,pontas=False)
            for j in range(4):
                m.vara((1.1,-.34+j*.115,.115+j*.12),(1.61,-.34+j*.115,.115+j*.12),.024,lados=4,pontas=False)
            m.caixa(1.06,1.65,.067,.127,.56,1.22,'tronco')
            m.torno((-.68,-.91,0),[(.152,0),(.211,.32),(.183,.36),(.15,.25),(0,.24)],'palha',lados=8)
        with m.fase('objeto'), m.parte(4,(-.68,-.91,.36),(0,0,1),'espiga'):
            m.vara((-.79,-.91,.36),(-.57,-.91,.36),.046,.036,mat='liso',tom=liso('#ffc135'),lados=7)
    if not m.nivel:
        with m.fase('acabamento'):
            for y,h in ((.69,1.75),(.34,1.44)):
                m.vara((-1.94,y,h),(.76,y,h),.038,lados=6)
                for x in (-1.72,-.96,-.17,.54):
                    m.vara((x,y,h),(x+.045,y,h),.05,mat='palha',lados=6)
            for x in (-1.72,-.84,-.14,.54):
                m.caixa(x-.084,x+.084,-.68,-.51,0,.18,'pedra_seca')
            for j in range(6):
                x=-1.94+.078*j
                y=-.87+.107*(j%3)
                h=.61+.092*(j%3)
                m.vara((x,y,0),(x,y,h),.023,mat='liso',tom=linear('#658239'),lados=4)
                for lado in (-1,1):
                    m.vara((x,y,h*.45),(x+lado*.15,y,h*.85),.047,.004,mat='liso',tom=linear('#719736'),lados=4)
                m.vara((x,y-.023,h*.48),(x+.026,y-.025,h*.72),.04,mat='liso',tom=linear('#ffba28'),lados=6)
            cerca(m,[(-1.96,-1),(-1.49,-1),(-1.49,-.64)],.29,2,.5)
            for h in (.62,1.11): m.caixa(1.03,1.67,.03,.07,h,h+.06,'tabua')
    bandeira(m,-1.9,1.28,0,2.15)
    andaime(m,x0,x1,-.6,y1,1)
    entulho(m,-1.7,1.7,-.5,1.2)
    m.ancora('porta',-1.14,.12,0)
    for i,x in enumerate([.48,.93]): m.ancora(f'saida{i}',x,-.48,.30)


@predio('woodcutters', 3, 2)
def lenhador(m):
    """Cabana de toras com palha escura amarrada, cepo frontal e estrado lateral."""
    m.alto = 1.2
    x0, x1, y0, y1, z0 = -1.3, 0.34, -0.22, 0.84, 0.08
    alicerce(m, x0, x1, y0, y1, z0)
    esqueleto(m, x0, x1, y0, y1, z0, 0.95)
    r = 0.075
    k = 6 if m.nivel == 0 else 3 if m.nivel == 1 else 1
    with m.fase('parede'):
        for i in range(k):
            alto = 0.9 / k
            z = z0 + alto * (i + 0.5)
            rr = alto / 2 * 1.04
            la = 7 if m.nivel == 0 else 4
            # Ao longe uma tora grossa substitui seis. Recuar o eixo para caber no lote.
            fundo = y1 - 0.06 if m.nivel == 2 else y1
            m.vara((x0 - 0.08, fundo, z), (x1 + 0.08, fundo, z), rr, mat='tronco', lados=la, tom=m.tom(1.0, 0.1))
            for x in (x0, x1): m.vara((x, y0 - 0.08, z), (x, y1 + 0.08, z), rr, mat='tronco', lados=la, tom=m.tom(1.0, 0.1))
            m.vara((-0.42, y0, z), (x1 + 0.08, y0, z), rr, mat='tronco', lados=la, tom=m.tom(1.0, 0.1))
            m.vara((x0 - 0.08, y0, z), (-0.98, y0, z), rr, mat='tronco', lados=la, tom=m.tom(1.0, 0.1))
        m.quadro((-0.98, y0 + 0.06, z0), (-0.42, y0 + 0.06, z0), (-0.42, y0 + 0.06, 0.98), (-0.98, y0 + 0.06, 0.98), 'liso', tom=ESCURO)
    with m.fase('esqueleto'):
        for x in (x0,x1):
            m.vara((x,y1,.94),(x,y1,1.68),.057,mat='tronco',lados=4)
            m.vara((x,y0,1.09),(x,y1,1.68),.057,mat='tronco',lados=4)
        # Cavalete de corte à direita com tora inclinada.
        for x in (.72,1.21):
            for s in (-1,1):
                m.vara((x,.14+s*.29,.01),(x,.14-s*.10,.91),.052,mat='tronco',lados=4,pontas=False)
        m.vara((.54,.14,.83),(1.37,.14,1.13),.118,mat='tronco',lados=7 if not m.nivel else 4)
    telhado_uma_agua(m,x0,x1,y0,y1,1.17,1.72,'palha',beiral=.105,oitao=.13,tom=.86)
    with m.fase('acabamento',dano=.56):
        if m.nivel < 2:
            for x in (x0,-1.045,-.37,x1):
                m.caixa(x-.055,x+.055,-.35,-.20,.01,.18,'pedra_seca')
                for j in range(0 if m.nivel else 6):
                    z=.15+.89*(j+.12)/6
                    m.vara((x,-.30,z),(x,-.335,z),.064,mat='tabua',lados=7,tom=(1.98,1.62,1.19))
            for y,h in ((.61,1.69),(.22,1.49),(-.23,1.26)):
                m.vara((-1.44,y,h),(.48,y,h),.036,lados=5)
                if not m.nivel:
                    for x in (-1.23,-.75,-.26,.25):
                        m.vara((x,y,h),(x+.045,y,h),.049,lados=6,mat='palha',tom=(1.98,1.7,1.36))
            for i in range(4):
                m.caixa(-.95+i*.126,-.83+i*.126,-.20,-.17,.08,.95,'tabua',tom=m.tom(.96,.14))
            for z in (.23,.76): m.caixa(-.96,-.43,-.24,-.20,z,z+.044,'metal')
            for x in (.57,1.32):
                for y in (-.27,.68): m.vara((x,y,0),(x,y,.43),.052,lados=5)
            for j in range(5): m.caixa(.57+j*.15,.70+j*.15,-.26,.71,.04,.14,'tabua')
            toras(m,.95,.41,.14,.68,camadas=2,r=.078,largura=3)
    with m.fase('objeto'):
        m.torno((-1.10,-.69,0),[(.215,0),(.16,.286),(0,.286)],'tronco',lados=10 if m.nivel<2 else 5)
        if m.nivel<2:
            m.torno((-1.10,-.69,.286),[(.154,0),(0,.008)],'tabua',lados=9,tom=(2,1.8,1.34))
            for x in (-1.159,-1.041):
                m.vara((x,-.69,.29),(x,-.69,.404),.053,mat='tronco',lados=6)
    bandeira(m, x0 - 0.04, y1 + 0.06, 0.0, 2.1)
    andaime(m, x0, x1, y0, y1, 1.0)
    entulho(m, -1.2, 0.4, -0.3, 0.8, 9)
    m.ancora('porta', -0.7, -0.22, 0)
    for i, (x, y) in enumerate([(-0.02, -0.62), (0.4, -0.78)]): m.ancora(f'saida{i}', x, y, 0)


@predio('sawmill', 4, 2)
def serraria(m):
    """Galpao aberto de telha com a serra de disco no lado do terreiro: toras de um lado, tabuas do outro."""
    m.alto = 1.2
    x0, x1, y0, y1 = -1.12, 0.98, -0.18, 0.86
    with m.fase('alicerce'): m.caixa(x0 - 0.1, x1 + 0.1, y0 - 0.06, y1 + 0.06, 0, 0.06, 'pedra_seca', chanfro=0.02)
    with m.fase('esqueleto'):
        for x in ((x0, -0.42, 0.28, x1) if m.nivel < 2 else (x0, x1)):
            for y in (y0, y1): m.vara((x, y, 0.04), (x, y, 1.12), 0.055, lados=6 if m.nivel == 0 else 4, tom=(1.0,) * 3)
        for y in (y0, y1): m.vara((x0 - 0.1, y, 1.12), (x1 + 0.1, y, 1.12), 0.045, lados=5 if m.nivel == 0 else 4, tom=(0.85,) * 3)
    parede(m, (x1, y1), (x0, y1), 0.06, 1.12, 'tabua', tom=(1.15, 1.08, 1.0))
    parede(m, (x0, y1), (x0, y0 + 0.5), 0.06, 1.12, 'tabua', tom=(1.15, 1.08, 1.0))
    telhado_duas_aguas(m, x0, x1, y0, y1, 1.20, 1.83, 'telha', beiral=.10, oitao=.09, eixo='y', tom=1.10)
    if m.nivel<2:
        with m.fase('esqueleto'):
            for x in (x0,x1):
                m.vara((x,-.235,1.19),(-.07,-.235,1.83),.057,lados=4)
                m.vara((x,-.235,.82),(x*.62,-.235,1.12),.044,lados=4)
            m.vara((-.07,-.235,1.11),(-.07,-.235,1.83),.049,lados=4)
            for x in (-1.89,1.89):
                for y in (-.39,.8): m.caixa(x-.05,x+.05,y-.05,y+.05,0,.85,'tronco')
                m.caixa(x-.09,x+.09,-.46,-.29,0,.18,'pedra_seca')
        for u,v in [(-1.9,x0),(x1,1.9)]:
            telhado_uma_agua(m,u,v,-.34,.83,.82,1.20,'telha',beiral=.055,oitao=.045,tom=1.25,para='o' if u<0 else 'l')
        if not m.nivel:
            with m.fase('acabamento'):
                for x in (x0,x1,-.42,.28):
                    m.caixa(x-.072,x+.072,-.27,-.1,.01,.24,'pedra_seca')
                for x in (-1.86,1.86):
                    m.caixa(x-.04,x+.04,-.45,.8,.29,.34,'tabua')
                for i in range(5):
                    m.caixa(.34+i*.12,.448+i*.12,-.08,.01,.39,.99,'tabua',tom=m.tom(.8,.25))
    with m.fase('objeto'):
        # a bancada comprida sai de baixo do telhado para a serra ficar a vista
        for y in (-0.70, -0.40): m.caixa(-1.0, 0.95, y - 0.035, y + 0.035, 0.32, 0.38, 'tabua', tom=(1.25,) * 3, eixo_u=(0, 1, 0))
        for x in ((-0.9, -0.1, 0.8) if m.nivel < 2 else ()): m.caixa(x - 0.04, x + 0.04, -0.74, -0.36, 0, 0.33, 'tabua', tom=(0.9,) * 3)
        with m.parte(4,(-.57,-.55,.47),(1,0,0),'tora'):
            m.vara((-1.06, -0.55, 0.47), (-.12, -0.55, 0.47), 0.095, 0.088, 'tronco', lados=8 if m.nivel == 0 else 5, tom=(1.05,) * 3)
        if m.nivel < 2: m.caixa(0.20, 0.92, -0.65, -0.47, 0.385, 0.42, 'tabua', tom=(2.0, 1.75, 1.45), eixo_u=(0, 1, 0))
        # tabuas prontas, em duas pilhas com ripas entre as camadas
        for z in range(4 if m.nivel == 0 else 2 if m.nivel == 1 else 1):
            h = 0.075 if m.nivel == 0 else 0.15 if m.nivel == 1 else 0.3
            m.caixa(1.24, 1.80, -0.30, 0.78, z * h, z * h + h * 0.78, 'tabua', tom=tuple(k * m.acaso(0.92, 1.08) for k in (2.0, 1.75, 1.45)), eixo_u=(1, 0, 0), chanfro=0.008 if m.nivel == 0 else 0)
        toras(m, -1.56, 0.30, 0, 0.95, camadas=3, r=0.085, eixo='y', largura=3)
        # o monte de serragem
        if m.nivel < 2: m.torno((0.12, -0.84, 0), [(0.20, 0), (0.13, 0.05), (0.0, 0.10)], 'liso', lados=8 if m.nivel == 0 else 5, tom=liso('#d9b27a'))
    c = Vector((0.11, -0.55, 0.42))
    with m.fase('objeto'), m.parte(1, c, (0, 1, 0), 'serra'):
        lados = lados_da_volta(m.nivel, (16, 9, 6)[m.nivel], 0.31)
        for lado in (-1, 1):
            pts = []
            for i in range(lados):
                a = 2 * math.pi * i / lados
                r = 0.31 * (1.0 if i % 2 == 0 or m.nivel else 0.90)
                pts.append((c.x + r * math.cos(a), c.y + 0.012 * lado, c.z + r * math.sin(a)))
            for i in range(lados):
                q = [(c.x, c.y + 0.012 * lado, c.z), pts[i], pts[(i + 1) % lados]]
                k = 1.35 if i % 4 < 2 else 1.05
                m.face(q if lado < 0 else q[::-1], 'metal', tom=(k,) * 3)
    bandeira(m, x0 - 0.06, y1 + 0.06, 0.0, 2.25)
    # A faixa acompanha a frente da testeira, abaixo das telhas.
    faixa_do_bando(m, -.39, .28, y0 - .055, 1.08, 1.14)
    if m.nivel<2:
        with m.fase('parede'):
            m.caixa(-.82,-.33,-.41,-.08,.04,.16,'tabua')
    andaime(m, x0, x1, y0, y1, 1.1)
    entulho(m, -1.1, 1.0, -0.2, 0.8, 11)
    m.ancora('porta', -0.1, -0.9, 0)
    for i, (x, y) in enumerate([(-1.56, -0.42), (-1.56, -0.74)]): m.ancora(f'entrada{i}', x, y, 0)
    for i, (x, y) in enumerate([(1.36, -0.62), (1.70, -0.62)]): m.ancora(f'saida{i}', x, y, 0)
    m.ancora('trabalho', -0.35, -0.86, 0)
