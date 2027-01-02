"""Quem tira da terra, do mato e da agua: pedreira, canavial, pescador e as tres minas."""
import math

from mathutils import Matrix, Vector

from casa import (ESCURO, alicerce, andaime, bandeira, barril, caixote, cerca, empena, entulho, esqueleto, faixa_do_bando, liso, palha_quatro_aguas, parede, pote,
                  saco, telhado_duas_aguas, telhado_uma_agua, toras)
from malha import linear
from oficio import bloco, corda, monte, penedo
from predios import casa, predio


def boca_de_mina(m, x, y, largo, alto, fundo=0.5, mat='tronco'):
    """Portal de esteios com o escuro la dentro."""
    e = 0.065
    with m.fase('esqueleto'):
        for s in (-1, 1): m.vara((x + s * largo / 2, y, 0), (x + s * (largo / 2 - 0.05), y, alto), e, mat=mat, lados=6 if m.nivel == 0 else 4, tom=(1.05,) * 3)
        m.vara((x - largo / 2 - 0.12, y, alto), (x + largo / 2 + 0.12, y, alto), e * 1.05, mat=mat, lados=6 if m.nivel == 0 else 4, tom=(1.1,) * 3)
    with m.fase('parede'):
        m.quadro((x - largo / 2, y + 0.05, 0), (x + largo / 2, y + 0.05, 0), (x + largo / 2 - 0.05, y + 0.05, alto), (x - largo / 2 + 0.05, y + 0.05, alto), 'liso', tom=tuple(k * 0.35 for k in ESCURO))


def morro(m, x0, x1, y0, y1, alto, frente, tom=1.0, mat='pedra'):
    """O pe da serra: um costado de rocha em degraus, com a face sul cortada em `frente`."""
    nx = (6, 4, 2)[m.nivel]; ny = (4, 2, 1)[m.nivel]
    pts = {}
    for i in range(nx + 1):
        for j in range(ny + 1):
            u, v = i / nx, j / ny
            x = x0 + (x1 - x0) * u; y = y0 + (y1 - y0) * v
            borda = min(1.0, 3.2 * min(u, 1 - u) + 0.12)
            h = alto * (0.70 + 0.30 * math.sin(math.pi * u)) * borda * (1.0 if v < 0.75 else 0.75)
            if m.nivel < 2: x += m.acaso(-0.05, 0.05); y += m.acaso(-0.04, 0.04) if j else 0; h *= m.acaso(0.86, 1.1)
            pts[i, j] = Vector((x, y, h))
    with m.fase('alicerce'):
        for i in range(nx):
            for j in range(ny):
                a, b, c, d = pts[i, j], pts[i + 1, j], pts[i + 1, j + 1], pts[i, j + 1]
                m.face([a, b, c], mat, tom=m.tom(tom * 1.08, 0.08)); m.face([a, c, d], mat, tom=m.tom(tom * 1.08, 0.08))
            a, b = pts[i, 0], pts[i + 1, 0]
            m.face([(a.x, a.y - 0.04, 0), (b.x, b.y - 0.04, 0), b, a], mat, tom=m.tom(tom * 0.92, 0.1))
        for lado, ordem in ((0, 1), (nx, -1)):
            for j in range(ny):
                a, b = pts[lado, j], pts[lado, j + 1]
                q = [(b.x, b.y, 0), (a.x, a.y, 0), a, b]
                m.face(q if ordem > 0 else q[::-1], mat, tom=m.tom(tom * 0.9, 0.1))


def roda_de_carro(m, x, y, z, r, lados=9, grosso=0.03):
    with m.em(Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.pi / 2, 4, 'X')):
        m.torno((0, 0, -grosso / 2), [(r, 0), (r, grosso), (0.0, grosso)], 'metal', lados=lados, tom=(0.75,) * 3)
        if m.nivel == 0: m.torno((0, 0, -grosso / 2 - 0.001), [(0.0, 0), (r, 0.001)], 'metal', lados=lados, tom=(0.55,) * 3)


def carrinho(m, x, y, carga, tom, giro=0.0):
    """A vagoneta de tabua da mina, com o minerio ate a boca."""
    with m.em(Matrix.Translation((x, y, 0)) @ Matrix.Rotation(giro, 4, 'Z')):
        a, b = 0.19, 0.27
        for i, (p, q) in enumerate((((-a, -b), (a, -b)), ((a, -b), (a, b)), ((a, b), (-a, b)), ((-a, b), (-a, -b)))):
            m.face([(p[0] * 0.8, p[1] * 0.8, 0.12), (q[0] * 0.8, q[1] * 0.8, 0.12), (*q, 0.36), (*p, 0.36)], 'tabua', tom=m.tom(1.05, 0.08), eixo_u=(0, 0, 1))
        m.torno((0, 0, 0.30), [(0.19, 0), (0.12, 0.10), (0.0, 0.14)], carga, lados=6, tom=tom)
        if m.nivel < 2:
            for sx in (-1, 1):
                for sy in (-1, 1):
                    with m.em(Matrix.Translation((sx * 0.17, sy * 0.15, 0.075)) @ Matrix.Rotation(math.pi / 2, 4, 'Z')): roda_de_carro(m, 0, 0, 0, 0.075, 7)


@predio('quarry', 3, 2)
def pedreira(m):
    """Telheiro de palha sobre pedra bruta e, no terreiro, a lança de madeira e a bancada."""
    m.alto = 1.2
    x0, x1, y0, y1, z0, z1 = -1.34, -0.12, -0.2, 0.84, 0.1, 1.08
    alicerce(m, x0, x1, y0, y1, z0)
    t = casa(m, x0, x1, y0, y1, z0, z1, 'pedra_seca', tom=(1.12, 1.06, 0.98), sul=[(0.36, 0.86, 0.0, 0.84, 'porta-crua')], leste=[(0.4, 0.72, 0.36, 0.7, 'janela-crua')])
    # Oitão sul de pedra com óculo e verga de laje sobre a porta.
    for a, b in (((x0, y0), (x1, y0)), ((x1, y1), (x0, y1))):
        empena(m, a, b, z1, 1.80, 'pedra_seca', tom=t, furo=(0.105, 1.35))
    telhado_duas_aguas(m, x0, x1, y0, y1, z1, 1.80, 'palha', beiral=0.11, oitao=0.095, eixo='y', tom=1.06)
    with m.fase('parede'):
        m.caixa(-1.09, -0.35, y0 - 0.075, y0, 0.94, 0.99, 'pedra', tom=(1.26, 1.15, 1.06))
    if m.nivel == 1:
        with m.fase('acabamento'):
            m.quadro((-0.84, y0 - 0.012, 1.24), (-0.62, y0 - 0.012, 1.24),
                     (-0.62, y0 - 0.012, 1.44), (-0.84, y0 - 0.012, 1.44), 'liso', tom=ESCURO)
    faixa_do_bando(m, -0.98, -0.48, y0 - 0.02, 0.99, 1.06)
    # Alpendre sobre a bancada de corte e lança lateral com roldana.
    if m.nivel<2:
        telhado_uma_agua(m,-1.37,-.43,-.68,-.16,1.04,1.28,'palha',beiral=.055,oitao=.08)
        with m.fase('esqueleto'):
            for x in (-1.34,-.42):
                m.vara((x,-.68,0),(x,-.68,1.08),.052,lados=6)
    with m.fase('esqueleto',dano=.67):
        m.vara((.28,0,0),(.28,0,1.88),.095,lados=6)
        m.vara((.18,0,1.69),(1.34,0,1.69),.078,lados=5)
        if m.nivel < 2: m.vara((.27,0,.93),(.86,0,1.68),.056,lados=5)
    with m.fase('acabamento',dano=.67):
        m.vara((1.14,0,1.63),(1.14,0,.69),.018,lados=4,mat='palha')
        m.vara((1.14,-.08,1.6),(1.14,.08,1.6),.102,lados=8,mat='metal')
        if m.nivel<2:
            m.caixa(.49,1.41,-.62,.54,0,.105,'pedra_seca')
            for j in range(3):
                for y in (-.49,.43): bloco(m,.65+j*.30,y,.10,.28,.19,.21,0)
            for x in (.60,1.32): bloco(m,x,0,.10,.19,.70,.21,0)
            for i in range(8):
                def gancho(j):
                    a=j*math.pi/5
                    return (1.14+.07*math.sin(a),0,.62+.07*math.cos(a))
                m.vara(gancho(i),gancho(i+1),.016,lados=4,mat='metal',pontas=False)
            for x in (-.36,-.10):
                m.caixa(x-.038,x+.038,-.86,-.63,0,.23,'tronco')
            m.caixa(-.45,.01,-.94,-.58,.20,.25,'tabua')
            bloco(m,-.29,-.76,.25,.29,.28,.17,0,(1.44,1.38,1.26))
            if not m.nivel:
                for j in range(12):
                    penedo(m,m.acaso(-1.35,-.97),m.acaso(-.84,-.4),0,.066,.075,5)
    bandeira(m, x0 - 0.04, y1 + 0.06, 0.0, 2.0)
    andaime(m, x0, x1, y0, y1, 1.0)
    entulho(m, -1.2, 0.2, -0.2, 0.8, 9)
    m.ancora('porta', -0.73, -0.2, 0)
    for i, (x, y) in enumerate([(.83, -.77), (1.23, -.77)]): m.ancora(f'saida{i}', x, y, 0)
    m.ancora('trabalho', -.29, -.76, .42)


@predio('wineyard', 3, 2)
def canavial(m):
    """Engenho de cana com moenda no vão esquerdo e estrado de embarque."""
    from producao_rural import estrado
    m.alto=1.25
    x0,x1,y0,y1=-1.28,1.19,-.12,.78
    alicerce(m,x0,x1,y0,y1,.065)
    t=casa(m,x0,x1,y0,y1,.065,1.17,'cal',sul=[(.12,.92,0,.93,'vao'),(1.05,1.57,0,.92,'vao')],leste=[(.27,.62,.38,.74,'janela-crua')])
    for a,b in (((x1,y0),(x1,y1)),((x0,y1),(x0,y0))): empena(m,a,b,1.17,1.83,'cal',tom=t)
    telhado_duas_aguas(m,x0,x1,y0,y1,1.17,1.83,'palha',beiral=.12,oitao=.11,tom=1.05)
    estrado(m,.44,1.26,-.76,-.15,.275)
    cx,cy=-.84,-.32
    with m.fase('esqueleto'):
        if m.nivel<2:
            for x in (-1.29,-.43,-.22,.31,1.16):
                m.caixa(x-.045,x+.045,-.21,-.11,0,1.16,'tronco')
                m.caixa(x-.074,x+.074,-.24,-.06,0,.16,'pedra_seca')
    with m.fase('acabamento'):
        m.caixa(-1.15,-.53,-.52,-.14,.01,.27,'tabua')
        for u in (-1.12,-.56):
            m.caixa(u-.04,u+.04,-.40,-.18,.27,.88,'tronco')
        if m.nivel<2:
            m.caixa(-1.18,-.5,-.42,-.21,.85,.925,'tabua')
            for u in (-1.,-.68): m.vara((u,cy,.27),(u,cy,.83),.09,mat='tronco',lados=7)
            m.caixa(-1.05,-.64,-.85,-.51,0,.18,'pedra_seca')
            m.quadro((-1,-.81,.19),(-.69,-.81,.19),(-.69,-.54,.19),(-1,-.54,.19),'liso',tom=liso('#b59045'))
    with m.fase('objeto'), m.parte(2,(cx,cy,.54),(0,0,1),'moenda'):
        m.vara((cx,cy,.27),(cx,cy,.88),.109,lados=9 if not m.nivel else 5)
        m.vara((cx-.12,cy,.74),(cx+.12,cy,.74),.027,lados=4)
    if m.nivel<2:
        with m.fase('objeto'), m.parte(4,(-.57,-.49,.49),(1,0,0),'cana'):
            for i in range(3):
                m.vara((-.91,-.43,.45+i*.04),(-.34,-.61,.49+i*.04),.025,mat='liso',tom=liso('#b1be49'),lados=5,pontas=False)
        with m.fase('objeto'):
            for i in range(8 if not m.nivel else 3):
                x=-1.42+.043*(i%3)
                y=.01+.1*i
                h=1.02+.09*(i%4)
                m.vara((x,y,0),(x,y,h),.03,lados=4,mat='liso',tom=liso('#99a33f'))
                for lado in (-1,1):
                    m.vara((x,y,h-.18),(x+lado*.17,y-.12,h+.15),.042,.003,mat='liso',tom=liso('#7c9633'),lados=4)
    if not m.nivel:
        with m.fase('telhado',dano=.57):
            m.vara((-1.42,.33,1.934),(1.33,.33,1.934),.056,lados=7)
            for x in (-1.24,-.67,-.05,.56,1.12):
                m.vara((x,-.26,1.13),(x,.33,1.96),.036,lados=5)
                m.vara((x,.33,1.96),(x,.91,1.13),.036,lados=5)
            for j in range(30):
                x=-1.33+j*.087
                m.vara((x,-.26,1.13),(x,.32,1.95),.027,mat='liso',tom=liso('#69803a' if j%2 else '#94a552'),lados=3,pontas=False)
    bandeira(m,-1.32,.78,0,2.09)
    andaime(m,x0,x1,y0,y1,1.13)
    entulho(m,-1.02,.96,-.17,.44,9)
    m.ancora('porta',.05,-.13,0)
    for i,x in enumerate([.65,1.02]): m.ancora(f'saida{i}',x,-.47,.28)
    m.ancora('trabalho',-.64,-.46,.49)


@predio('fishermans', 3, 2)
def pescador(m):
    """Casa azul com rede suspensa no alpendre, bancada baixa e casco lateral."""
    from producao_rural import estrado, traves
    m.alto=1.36
    x0,x1,y0,y1=-.53,.83,-.19,.82
    alicerce(m,x0,x1,y0,y1,.12)
    t=casa(m,x0,x1,y0,y1,.12,1.31,'cal',tom=(1.29,1.57,1.76),
           sul=[(.21,.81,0,1,'vao'),(.95,1.25,.49,.87,'janela-crua')])
    empena(m,(x0,y0),(x1,y0),1.31,1.97,'cal',tom=t)
    telhado_duas_aguas(m,x0,x1,y0,y1,1.31,1.97,'palha',beiral=.105,oitao=.105,eixo='y',tom=1.11)
    traves(m,x0,x1,-.245,1.31,1.97)
    telhado_uma_agua(m,-1.36,-.46,-.61,.77,.98,1.17,'palha',beiral=.04,oitao=.05,tom=1.09)
    estrado(m,-1.28,-.77,-.74,-.12,.26)
    with m.fase('esqueleto'):
        for x in (-1.34,-.57):
            m.vara((x,-.61,0),(x,-.61,.99),.054,lados=5)
        if m.nivel<2:
            for x in (-.52,.34,.81):
                m.vara((x,-.25,0),(x,-.25,1.31),.046,lados=5)
                m.caixa(x-.076,x+.076,-.33,-.16,0,.19,'pedra_seca')
    with m.fase('acabamento',dano=.62):
        if m.nivel<2:
            for s in (-1,1):
                x=.15+.745*s
                m.vara((x,-.32,1.29),(.15,-.32,2.09),.071,lados=7,mat='telha')
                m.vara((x,.89,1.29),(.15,.89,2.09),.062,lados=5,mat='telha')
            m.vara((.15,-.37,2.09),(.15,.925,2.09),.074,lados=7,mat='telha')
            for y in (-.37,.46): m.caixa(.90,1.42,y-.043,y+.043,.02,.23,'tronco')
        # Costado azul por fora e madeira clara na borda.
        n=(10,6,3)[m.nivel]
        def casco(i,lado,alto):
            u=i/n
            r=.205*math.sin(math.pi*u)
            return (1.16+lado*r*(.32 if not alto else 1),-.61+1.41*u,.21+.20*alto+.14*(2*u-1)**2)
        for j in range(n):
            for lado in (-1,1):
                a,b,c,d=casco(j,lado,0),casco(j+1,lado,0),casco(j+1,lado,1),casco(j,lado,1)
                m.face([a,b,c,d] if lado>0 else [d,c,b,a],'tabua')
                if m.nivel==0:
                    m.vara(c,d,.02,lados=4,pontas=False)
                    m.face([d,c,b,a] if lado>0 else [a,b,c,d],'tronco')
            if not m.nivel and j in (2,5,8): m.vara(casco(j,-1,1),casco(j,1,1),.037,lados=4)
    if m.nivel<2:
        with m.fase('objeto'),m.parte(4,(-.84,-.69,.93),(1,0,0),'rede'):
            n=7 if not m.nivel else 3
            def no(i,j):
                u=i/n
                return (-1.29+.74*u,-.67-.045*math.sin(u*math.pi),.95-.52*j/n-.09*math.sin(u*math.pi))
            for j in range(n):
                for i in range(n+1):
                    k=i+(1 if j%2 else -1)
                    if 0<=k<=n: corda(m,no(i,j),no(k,j+1),.009,'#dbbf8d')
            for j in (0,n):
                for i in range(n): corda(m,no(i,j),no(i+1,j),.014)
        if not m.nivel:
            with m.fase('objeto'):
                barril(m,.53,-.46,0,.13,.31)
                for x in (.42,.68):
                    m.vara((x,-.43,.03),(x+.08,-.27,1.09),.019,lados=5)
                for y,h in ((-.22,1.37),(.20,1.77),(.62,1.55)):
                    m.vara((-.65,y,h),(.15,y,2.09),.027,lados=5)
    bandeira(m,x0-.04,y1,0,2.27)
    andaime(m,x0,x1,-.21,y1,1.15)
    entulho(m,-1.05,.95,-.21,.48,8)
    m.ancora('porta',.02,-.19,0)
    for i,x in enumerate([.51,.86]): m.ancora(f'saida{i}',x,-.82,0)


def galeria(m, tipo):
    """O túnel ocupa o eixo central. Os dois flancos são áreas de serviço."""
    ouro, ferro = tipo == 'ouro', tipo == 'ferro'
    carvao = not (ouro or ferro)
    perto, medio = m.nivel == 0, m.nivel < 2
    largura = .95 if ouro else 1.46
    frente, fundo = (-.35,.77) if carvao else (-.14,.42)
    x = -.05 if ouro else 0
    r = .51 if ouro else .69
    h = 1.11 if ouro else 1.56 if ferro else 1.35
    topo = h + (.36 if ouro else .52)
    m.alto = h
    with m.fase('alicerce'):
        m.caixa(-largura,largura,frente,fundo,0,.075,'pedra_seca')
    boca_de_mina(m,x,frente,.65 if ouro else .82,.90 if ouro else 1.02)
    with m.fase('esqueleto'):
        if medio:
            for u in (x-r,x+r):
                for y in (frente,fundo):
                    m.caixa(u-.057,u+.057,y-.055,y+.055,.04,h,'tronco')
                m.caixa(u-.09,u+.09,frente-.09,frente+.09,0,.24,'pedra_seca')
                m.vara((u,frente-.05,h-.34),(u+(x-u)*.5,frente-.05,h),.045,lados=4)
                if perto:
                    for z in (.26,.29,h-.12,h-.09):
                        m.vara((u,frente,z),(u,frente,z+.025),.087,mat='palha',lados=8,pontas=False)
            m.caixa(x-r-.07,x+r+.07,frente-.08,frente+.05,h-.10,h,'tabua')
        if carvao:
            for y in ([frente,.17,fundo] if medio else [frente,fundo]):
                for lado in (-1,1):
                    m.vara((x+lado*(r+.09),y,h-.07),(x,y,topo),.052,lados=4,pontas=False)
            for j in range(-3,4,1 if medio else 3):
                z=topo-abs(j)*.173
                m.vara((x+j*r/3,frente-.13,z),(x+j*r/3,fundo+.1,z),.048,lados=4,pontas=False)
    with m.fase('parede'):
        if not carvao:
            m.face([(x-r,frente,h),(x+r,frente,h),(x,frente,topo)],'tabua')
        if medio:
            for lado in (-1,1):
                for i in range(5 if perto else 1):
                    u=x+lado*(r-.11)
                    a=h/(5 if perto else 1)
                    m.caixa(u-.105,u+.105,frente+.02,fundo,i*a,(i+1)*a-.009,'pedra_seca',tom=m.tom(1,.22))
            if not carvao: m.caixa(x-r,x+r,frente+.03,fundo,.89,h,'tabua',tom=(.55,)*3)
    if not carvao:
        telhado_duas_aguas(m,x-r,x+r,frente,fundo,h,topo,'palha' if ouro else 'telha',eixo='y',beiral=.09,oitao=.08)
    if medio:
        with m.fase('acabamento',dano=.58):
            # Pranchado com guarda-corpo a leste, independente do minério em estoque.
            fim = -.66 if carvao else -.44
            for j in range(5):
                a=x+r+.01+j*(largura-x-r)/5
                m.caixa(a,a+(largura-x-r)/5-.014,fim,fundo,.11,.18,'tabua',tom=m.tom(1.18,.16))
            for y in (fim,fundo):
                m.vara((largura-.04,y,0),(largura-.04,y,.55),.052,lados=5)
            m.vara((largura-.04,fim,.46),(largura-.04,fundo,.46),.04,lados=4)
            if not ouro:
                for i in range(6):
                    y=fim+i*(.055 if ferro else .12)
                    m.caixa(-.32,.32,y,y+.043,.025,.075,'tabua')
                for u in (-.225,.225): m.caixa(u-.025,u+.025,fim,.02,.075,.103,'metal')
    if ouro:
        with m.fase('objeto'):
            with m.parte(4,(-.74,-.25,.38),(1,0,0),'bateia'):
                m.torno((-.74,-.25,.32),[(.105,0),(.219,.095),(.19,.11),(.15,.056),(0,.055)],'metal',lados=(16,9,5)[m.nivel])
            if medio:
                for u in (-.88,-.60): m.caixa(u-.024,u+.024,-.53,.23,.24,.34,'tabua')
                m.caixa(-.90,-.58,-.51,.27,.12,.24,'tabua')
                with m.parte(4,(-.74,-.25,.38),(1,0,0),'bateia'):
                    for i in range(6 if perto else 2):
                        penedo(m,-.82+.038*i,-.32+.04*(i%2),.38,.035,.046,4,mat='liso',cor=liso('#ffc34b'))
                telhado_uma_agua(m,-.94,-.54,-.28,.36,.85,1.03,'palha',beiral=.03,oitao=.04)
    else:
        with m.fase('acabamento',dano=.65):
            cor = liso('#994422' if ferro else '#323139')
            if medio:
                # Fragmentos angulosos empilhados em fiadas de largura decrescente.
                escala = Matrix.Identity(4) if perto else Matrix.Diagonal((1.32,1.52,1.55,1))
                for nivel in range(5 if perto else 3):
                    colunas=(4 if perto else 3)-nivel//2
                    for j in range(colunas):
                        for i in range(colunas-1):
                            u=-1.07+(j-(colunas-1)*.5)*(.178 if perto else .255)+m.acaso(-.045,.045)
                            y=(.13 if carvao else .09)-i*(.37 if carvao else .216)*(1 if perto else 1.46)+m.acaso(-.045,.045)
                            z=nivel*(.156 if perto else .245)-.025
                            t=m.acaso(.55,2.0)
                            v=tuple(q*t for q in cor)
                            with m.em(Matrix.Translation((u,y,z)) @ Matrix.Rotation(m.acaso(0,6),4,'Z') @ escala):
                                base=[(-.14,-.10,0),(.115,-.14,0),(.154,.10,0),(-.10,.145,0)]
                                crista=[(-.09,-.06,.17),(.057,-.09,.23),(.096,.06,.157),(-.04,.077,.21)]
                                for k in range(4):
                                    m.quadro(base[k-1],base[k],crista[k],crista[k-1],'liso',tom=v)
                                m.face(crista[:3],'liso',tom=v)
                                m.face([crista[0],crista[2],crista[3]],'liso',tom=tuple(q*1.32 for q in v))
                for j in range(14 if perto else 2):
                    penedo(m,m.acaso(-1.37,-.8),m.acaso(-.84,-.59) if carvao else m.acaso(-.46,-.3),0,.088,.13,5,mat='liso',cor=cor)
            else:
                penedo(m,-1.08,.07,0,.335,.89,6,mat='liso',cor=cor)
    # O sarilho de carvão gira no eixo do tambor. As roldanas giram de frente.
    c=Vector((x,frente-.085,h-.28 if not ouro else h+.07))
    if carvao:
        with m.fase('objeto'),m.parte(3,c,(1,0,0),'sarilho'):
            m.vara(c-Vector((.33,0,0)),c+Vector((.33,0,0)),.081,lados=7)
            if medio: m.vara(c+Vector((.33,0,0)),c+Vector((.33,0,.15)),.032,lados=4)
    else:
        with m.fase('objeto'),m.parte(1,c,(0,1,0),'roldana'):
            m.vara(c,c-Vector((0,.07,0)),.108,lados=(12,8,5)[m.nivel],mat='metal')
            if medio: m.vara(c-Vector((.12,.08,0)),c+Vector((.12,-.08,0)),.025,lados=4)
    bandeira(m,r,fundo,0,topo+.23)
    entulho(m,-largura+.32,largura-.32,frente+.1,fundo-.25,8)
    m.ancora('porta',x,frente,0)
    for i,u in enumerate([.59,.83] if ouro else [.91,1.23]):
        m.ancora(f'saida{i}',u,-.29,.18)


@predio('gold_mine', 2, 1)
def garimpo(m):
    galeria(m,'ouro')


@predio('coal_mine', 3, 2)
def carvoeira(m):
    galeria(m,'carvao')


@predio('iron_mine', 3, 1)
def mina_de_ferro(m):
    galeria(m,'ferro')
