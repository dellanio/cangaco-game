"""Quem transforma: carne, couro, gibao, metal e arma. Cada casa tem a sua chamine ou a sua armacao, para nao se confundir com a vizinha."""

from mathutils import Matrix

from casa import (palha_quatro_aguas, alicerce, andaime, bandeira, barril, caixote, empena, entulho, fumaca, liso, parede,
                  telhado_duas_aguas, telhado_uma_agua)
from oficio import (bigorna, chamine, couraca, couro_na_armacao, fole, fornalha, gibao_no_cabide, lados, mesa, monte, tacho)
from predios import predio

OCRE = (1.02, 0.80, 0.50)
TIJOLO = (1.24, 0.72, 0.52)
CARVAO = (0.14, 0.13, 0.13)
CARNE = '#8f3a2a'


def arma_no_cavalete(m, x, y, z, comp, ponta, tom=1.3, inclina=0.18):
    """Uma haste encostada, com a ponta de metal: aguilhada, ferrao, lamina."""
    m.vara((x, y, z), (x + inclina * 0.3, y + inclina, z + comp), 0.014, lados=lados(m, 4, 3, 3), tom=(tom,) * 3, pontas=False)
    if ponta: m.vara((x + inclina * 0.3, y + inclina, z + comp), (x + inclina * 0.33, y + inclina * 1.12, z + comp + 0.14), 0.026, 0.002, 'metal', lados=4, tom=(1.25,) * 3)


def lamina(m, x, y, z, comp, giro=0.0, larg=0.028):
    """Peixeira pendurada pelo cabo, de ponta para baixo."""
    with m.em(Matrix.Translation((x, y, z)) @ Matrix.Rotation(giro, 4, 'Z')):
        m.face([(-larg, -0.006, -comp * 0.72), (0.0, -0.006, -comp), (larg, -0.006, -comp * 0.72), (larg, -0.006, 0), (-larg, -0.006, 0)], 'metal', tom=(1.35,) * 3)
        m.caixa(-0.014, 0.014, -0.014, 0.004, 0, 0.10, 'liso', tom=liso('#4a3020'))


@predio('butchers', 3, 3)
def casa_de_carne(m):
    """Casa de Carne com três vãos, balcões de taipa e mesa sob a empena."""
    from producao_rural import traves
    m.alto=1.52
    x0,x1,y0,y1=-1.28,1.28,-.44,.84
    alicerce(m,x0,x1,y0,y1,.09)
    for a,b in [((x0,y0),(x0,y1)),((x1,y1),(x1,y0)),((x1,y1),(x0,y1))]:
        parede(m,a,b,.09,1.31,'cal',tom=OCRE)
    with m.fase('esqueleto'):
        for x in (x0,-.46,.46,x1):
            m.caixa(x-.058,x+.058,y0-.065,y0+.06,0,1.34,'tronco')
            if m.nivel<2:
                m.caixa(x-.09,x+.09,y0-.095,y0+.087,.02,.25,'pedra_seca')
                m.vara((x,y1,.06),(x,y1,1.31),.05,lados=4,pontas=False)
        if m.nivel<2:
            for x in (x0,x1): m.vara((x,y0,1.29),(x,y1,1.29),.06,lados=4)
    traves(m,x0,x1,y0-.10,1.31,1.98)
    empena(m,(x0,y0),(x1,y0),1.31,1.98,'cal',tom=OCRE)
    telhado_duas_aguas(m,x0,x1,y0,y1,1.31,1.98,'telha',beiral=.14,oitao=.15,eixo='y',tom=1.09)
    with m.fase('parede'):
        for a,b in [(x0,-.46),(.46,x1)]:
            m.caixa(a,b,y0-.038,y0+.08,.06,.42,'taipa')
            if m.nivel<2: m.caixa(a,b,y0-.095,y0+.19,.41,.47,'tabua')
    if m.nivel<2:
        with m.fase('acabamento'):
            m.caixa(-.6,.6,-.635,-.56,1.085,1.37,'tabua',tom=(1.7,1.49,1.23))
            for x in (-.52,.52): m.vara((x,-.63,1.34),(x,-.63,1.47),.016,lados=4)
            m.vara((-.15,-.66,1.19),(.15,-.66,1.28),.066,.038,lados=5,mat='metal')
            m.vara((-.24,-.66,1.18),(-.11,-.66,1.21),.031,lados=5)
            for x in (.13,.62):
                m.caixa(x-.04,x+.04,-.89,-.77,0,.43,'tronco')
            m.caixa(.036,.72,-.985,-.695,.40,.475,'tabua',tom=(1.44,1.33,1.08))
            m.torno((.32,-.86,.475),[(.138,0),(.134,.04),(0,.043)],'tabua',lados=9)
        with m.fase('objeto'),m.parte(4,(.32,-.86,.52),(1,0,0),'corte'):
            m.torno((.32,-.86,.52),[(.095,0),(.085,.056),(0,.063)],'liso',lados=8,tom=liso(CARNE))
        if not m.nivel:
            with m.fase('objeto'):
                for i in range(5):
                    x=-1.11+i*.126
                    m.vara((x,-.30,1.21),(x,-.30,.99),.011,mat='metal',lados=5)
                    m.vara((x,-.30,.99),(x,-.32,.71+.045*(i%2)),.035,.062,mat='liso',lados=7,tom=liso(CARNE))
                for h in (.59,.86):
                    m.caixa(.52,1.21,-.29,.04,h,h+.045,'tabua')
                for x in (-.7,.71): caixote(m,x,.56,.10,.47,.28)
                for x in (x0,x1):
                    for y in (.04,.65):
                        m.caixa(x-.06,x+.06,y-.031,y+.031,.13,1.29,'tabua')
    bandeira(m,-1.3,.84,0,2.15)
    andaime(m,x0,x1,y0,y1,1.3)
    entulho(m,-1.18,1.18,-.44,.84)
    m.ancora('porta',-.21,-.49,0)
    m.ancora('entrada0',-1.1,-.91,0)
    m.ancora('saida0',.92,-1.11,0)
    m.ancora('trabalho',.32,-.86,.52)


def galpao(m, largura, frente, fundo, altura, topo, telha, tom, parede_mat, cor, vao, centro=0):
    """Baias abertas. A estrutura de madeira aparece antes das paredes e da cobertura."""
    from producao_rural import traves
    m.alto=altura
    a,b=centro-largura/2,centro+largura/2
    if m.nivel<2: alicerce(m,a,b,frente,fundo,.07)
    for p,q in [((a,frente),(a,fundo)),((a,fundo),(b,fundo)),((b,fundo),(b,frente))]:
        parede(m,p,q,.07,altura,parede_mat,tom=cor)
    if m.nome != 'weapons_workshop':
        empena(m,(a,frente),(b,frente),altura,topo,parede_mat,tom=cor)
        if not m.nivel: empena(m,(b,fundo),(a,fundo),altura,topo,parede_mat,tom=cor)
        traves(m,a,b,frente-.053,altura,topo)
    with m.fase('esqueleto'):
        for x in (a,centro-vao,centro+vao,b):
            m.caixa(x-.059,x+.059,frente-.06,frente+.06,0,altura+.015,'tronco')
            if m.nivel<2:
                m.caixa(x-.09,x+.09,frente-.09,frente+.09,0,.25,'pedra_seca')
                m.vara((x,frente,altura),(x,fundo,altura),.046,lados=4,pontas=False)
                if not m.nivel:
                    for h in (.26,altura-.15):
                        m.caixa(x-.067,x+.067,frente-.07,frente+.07,h,h+.054,'metal',tom=(.64,)*3)
                    m.vara((x,fundo,0),(x,fundo,altura),.061,lados=4)
        if not m.nivel:
            for s in (-1,1):
                x=centro+s*vao
                m.vara((x,frente-.045,altura-.31),(x+s*.31,frente-.045,altura),.053,lados=4)
            # Travessas de apoio e amarrações dão espessura à empena.
            m.caixa(centro-vao,centro+vao,frente-.105,frente-.022,altura-.064,altura+.029,'tabua')
            for x in (centro-vao,centro+vao):
                m.vara((x,frente-.128,altura),(x,frente-.093,altura),.031,lados=6,mat='metal')
                if m.nome != 'weapons_workshop': m.vara((x,frente-.065,altura),(x,frente-.065,topo-vao*(topo-altura)/(largura/2)),.038,lados=4)
    if m.nome == 'weapons_workshop':
        palha_quatro_aguas(m,a,b,frente,fundo,altura+.10,topo,.09,tom)
    else: telhado_duas_aguas(m,a,b,frente,fundo,altura,topo,telha,beiral=.12,oitao=.12,eixo='y',tom=tom)
    bandeira(m,a-.045,fundo+.03,0,topo+.16)
    andaime(m,a,b,frente,fundo,altura)
    entulho(m,a+.12,b-.12,frente,fundo,9)


def prateleira(m,a,b,y):
    if m.nivel==2: return
    with m.fase('acabamento'):
        for h in (.15,.49,.83):
            m.caixa(a,b,y-.14,y+.16,h,h+.046,'tabua',tom=(1.35,1.21,1.02))
        if not m.nivel:
            for x in (a,b): m.caixa(x-.024,x+.024,y-.13,y+.14,.03,1.03,'tabua')


def posto(m,x,y,nome):
    """O eixo da bancada e o pivô do objeto usam a mesma origem."""
    m.ancora('trabalho',x,y,.42)
    if m.nivel==2: return
    with m.fase('objeto'):
        if nome in ('gume','peito'):
            bigorna(m,x,y)
        else:
            raio = .211 if nome == 'pele' else .285
            mesa(m,x-raio,x+raio,y-.107,y+.11,.42)
        with m.parte(4,(x,y,.42),(1,0,0),nome):
            if nome=='pele':
                m.caixa(x-.19,x+.18,y-.095,y+.09,.42,.44,'couro',tom=(1.55,1.3,1.12))
            elif nome=='tira':
                for i in range(3):
                    m.caixa(x-.15,x+.15,y-.08+i*.06,y-.027+i*.06,.42,.46,'couro')
            elif nome=='haste':
                m.vara((x-.32,y,.46),(x+.32,y,.46),.036,mat='tabua',lados=7)
            elif nome=='cadinho':
                tacho(m,x,y,.42,.108,.112,'#ffad3e')
            elif nome=='peito':
                m.torno((x,y,.42),[(.139,0),(.114,.054),(.055,.079),(0,.08)],'metal',lados=9)
            else:
                m.caixa(x-.165,x+.165,y-.042,y+.042,.42,.468,'liso',tom=liso('#f58338' if nome=='barra' else '#d7ab76'))


@predio('tannery', 3, 2)
def curtume(m):
    galpao(m,2.55,-.25,.75,1.20,2.08,'palha',1.18,'taipa',OCRE,.51)
    with m.fase('objeto'):
        if m.nivel<2:
            tacho(m,-.92,-.46,0,.254,.38,'#65452b','tabua',(1.3,1.1,.85))
            couro_na_armacao(m,.94,-.18,.06,.59,.95,(1.55,1.18,.85))
        if not m.nivel:
            for h in (.07,.33):
                m.torno((-.92,-.46,h),[(.262,0),(.262,.032)],'metal',lados=12)
            barril(m,-.54,-.56,0,.105,.34)
            mesa(m,.58,1.32,-.79,-.53,.32)
            for s in (-1,1):
                x=s*.45
                m.vara((x,-.265,0),(x,-.265,1.14),.032,lados=5)
                for j in range(4):
                    y=-.28-j*.086
                    m.caixa(x-.037,x+.037,y-.083,y,.06,1.05,'tabua')
                for h in (.21,.90): m.caixa(x-.044,x+.044,-.63,-.27,h,h+.04,'metal')
    posto(m,.242,-.69,'pele')
    m.ancora('porta',-.219,-.25,0)
    m.ancora('entrada0',-1.30,-.62,0)
    m.ancora('saida0',.62,-.80,0)


@predio('armory_workshop', 3, 3)
def casa_do_gibao(m):
    galpao(m,2.54,-.52,1.19,1.23,2.01,'telha',1.13,'cal',(1.16,.96,.73),.55)
    prateleira(m,.66,1.18,-.36)
    if m.nivel<2:
        for a,b in ((-1.26,-.56),(.56,1.26)):
            telhado_uma_agua(m,a,b,-.91,-.48,.93,1.13,'palha',beiral=.02,oitao=.02)
        with m.fase('objeto'):
            gibao_no_cabide(m,-.86,-.37,.12,(1.36,1.06,.79),.83)
            if not m.nivel:
                for x in (.79,1.04):
                    m.torno((x,-.41,.54),[(.094,0),(.094,.085),(0,.086)],'couro',lados=9)
                for x in (-.55,.55):
                    for h in (.29,1.02):
                        for i in range(3): m.torno((x,-.52,h+.032*i),[(.094,0),(.093,.028)],'tabua',lados=9)
    posto(m,.15,-.97,'tira')
    m.ancora('porta',-.33,-.52,0)
    for i,y in enumerate((-.62,-.96)): m.ancora(f'entrada{i}',-1.28,y,0)
    for i,x in enumerate((.30,.82)): m.ancora(f'saida{i}',x,-1.24,0)


@predio('weapons_workshop', 4, 2)
def casa_de_armas(m):
    galpao(m,3.51,-.27,.75,1.25,2.27,'palha',.83,'tabua',(1.15,1.07,.91),.73)
    prateleira(m,.8,1.67,-.24)
    with m.fase('objeto'):
        if m.nivel<2:
            mesa(m,-.6,.57,.08,.41,.44)
            for j in range(5 if not m.nivel else 2):
                arma_no_cavalete(m,-1.56+.145*j,-.17,.08,.84,True)
            m.vara((-1.66,-.15,.53),(-.78,-.15,.53),.043,lados=5)
            if not m.nivel:
                for j in range(7):
                    x=-.43+j*.13
                    m.vara((x,.23,.47),(x,.23,.95),.024,lados=5)
                for h in (.245,.585):
                    for i in range(3):
                        y=-.31+i*.083
                        m.vara((.88,y,h),(1.63,y,h),.04,lados=6,mat='tronco')
    posto(m,.08,-.68,'haste')
    m.ancora('porta',-.49,-.27,0)
    m.ancora('entrada0',-1.8,-.66,0)
    for i,x in enumerate((.72,1.18,1.64)): m.ancora(f'saida{i}',x,-.72,0)


def forno(m,x,y,topo):
    with m.fase('esqueleto'):
        if not m.nivel:
            for s in (-1,1):
                for r in (-1,1):
                    m.vara((x+s*.24,y+r*.24,.06),(x+s*.145,y+r*.145,topo),.032,lados=4)
    with m.fase('acabamento'):
        chamine(m,x,y,.12,1.65,.35,tom=TIJOLO,boca=False)
        chamine(m,x,y,1.68,topo,.225,tom=TIJOLO)
        if not m.nivel:
            for h in (1.64,topo-.23,topo):
                r=.257 if h<1.7 else .214
                m.caixa(x-r,x+r,y-r,y+r,h,h+.056,'pedra_seca')
    fumaca(m,x,y,topo+.11)


@predio('metallurgists', 3, 3)
def fundicao(m):
    galpao(m,2.34,-.37,1.01,1.27,2.16,'telha',.92,'pedra_seca',TIJOLO,.51,-.13)
    forno(m,.89,.65,2.55)
    with m.fase('objeto'):
        fole(m,-1.08,-.39,.38,.5)
        n=lados(m,16,10,7)
        m.torno((.66,-.06,.22),[(.66,0),(.66,.26),(.52,.56),(.25,.79)],'pedra_seca',lados=n,tom=TIJOLO)
        if m.nivel<2:
            m.torno((.66,-.06,0),[(.68,0),(.68,.22)],'pedra_seca',lados=n)
            fornalha(m,.66,-.06,.27,.37,.29,-.74)
            m.caixa(-.69,.40,-.51,-.40,1.14,1.44,'tabua',tom=(1.69,1.54,1.32))
        if not m.nivel:
            tacho(m,.66,-.08,1.01,.18,.22,'#fe9731')
            for x in (-.54,.25):
                m.vara((x,-.53,1.28),(x,-.53,1.53),.022,mat='metal',lados=5)
            for j in range(3):
                x=-.34+j*.126
                m.caixa(x,x+.10,-.54,-.51,1.22,1.29+.04*(j%2),'metal')
    m.ancora('brasa',.66,-.78,.40)
    posto(m,-.24,-.88,'cadinho')
    m.ancora('porta',-.76,-.38,0)
    for i,y in enumerate((-.60,-.96)): m.ancora(f'entrada{i}',-1.30,y,0)
    m.ancora('saida0',.24,-1.26,0)


@predio('iron_smithy', 4, 2)
def forja(m):
    galpao(m,2.84,-.25,.72,1.26,1.88,'telha',.78,'pedra_seca',TIJOLO,.78,.24)
    forno(m,1.27,.36,2.32)
    telhado_uma_agua(m,-1.8,-1.12,-.41,.58,.81,1.11,'telha',beiral=.05,oitao=.04)
    with m.fase('objeto'):
        fole(m,-1.51,-.31,.38,.44)
        if m.nivel<2:
            m.torno((.35,.04,0),[(.42,0),(.42,.5),(.34,.85),(.20,.94)],'pedra_seca',lados=lados(m,14,8,5),tom=TIJOLO)
            fornalha(m,.35,.04,.21,.35,.26,-.39)
            m.vara((.35,.04,.9),(.35,.04,1.59),.135,mat='metal',lados=7)
            for x in (-1.76,-1.21): m.vara((x,-.39,.02),(x,-.39,.86),.06,lados=4)
            if not m.nivel:
                for h in (.54,.79): m.torno((.35,.04,h),[(.43-.25*(h-.5),0),(.43-.25*(h-.5),.05)],'metal',lados=14)
                monte(m,1.38,-.53,.21,.15,'pedra',CARVAO,5)
    m.ancora('brasa',.35,-.43,.34)
    posto(m,-.35,-.69,'barra')
    m.ancora('porta',-.87,-.25,0)
    for i,y in enumerate((-.52,-.80)): m.ancora(f'entrada{i}',-1.80,y,0)
    m.ancora('saida0',1.10,-.76,0)


def ferragens(m,armadura):
    prateleira(m,.87,1.62,-.43 if armadura else -.17)
    with m.fase('objeto'):
        if m.nivel<2:
            for x in (-1.55,-1.12):
                m.caixa(x-.215,x+.215,-.61,-.21,0,.32,'tabua' if armadura else 'pedra_seca',tom=TIJOLO)
                m.caixa(x-.18,x+.18,-.58,-.24,.32,.33,'liso',tom=liso('#35231c'))
            fornalha(m,.31,.74,.18,.41,.38,.67)
        if armadura:
            # A insígnia permanece sobre o reboco mesmo na última distância.
            for s in (-1,1):
                m.vara((s*.24,-.68,1.43),(-s*.21,-.68,1.88),.042,lados=4,mat='metal',pontas=False,tom=(.38,)*3)
                m.vara((-s*.31,-.68,1.79),(-s*.11,-.68,1.97),.075,lados=4,mat='metal',tom=(.38,)*3)
            if m.nivel<2:
                with m.em(Matrix.Translation((1.20,-.68,.54)) @ Matrix.Scale(1.35,4)):
                    couraca(m,0,0,0)
        else:
            # Travessa à frente das prateleiras, cabos acima da madeira.
            m.caixa(.86,1.61,-.435,-.35,.84,.93,'tronco')
            for j in range(3):
                x=.99+.245*j
                lamina(m,x,-.46,.87,.65,larg=.065)
                m.caixa(x-.09,x+.09,-.49,-.44,.85,.90,'liso',tom=liso('#f4be68'))
        if not m.nivel:
            m.caixa(-.03,.66,.73,.96,.08,1.02,'pedra_seca',tom=TIJOLO)
            if not armadura:
                m.vara((.51,.05,.45),(.63,.05,.45),.238,lados=16,mat='pedra')
                for x in (.49,.65): m.vara((x,.05,0),(x,.05,.45),.035,lados=5)
            for x in (-1.74,-1.31,-.91):
                m.caixa(x-.035,x+.035,-.64,-.19,0,.392,'tronco')
            for h in (.105,.304):
                m.caixa(-1.77,-.88,-.649,-.62,h,h+.039,'tabua')
    m.ancora('brasa',.31,.63,.34)
    fumaca(m,.31,.74,1.58)


@predio('weapon_smithy', 4, 2)
def ferraria(m):
    galpao(m,3.28,-.24,.73,1.12,1.71,'telha',1.13,'pedra_seca',TIJOLO,.81)
    ferragens(m,False)
    posto(m,.18,-.69,'gume')
    m.ancora('porta',-.37,-.24,0)
    for i,y in enumerate((-.46,-.78)): m.ancora(f'entrada{i}',-1.76,y,0)
    for i,x in enumerate((.60,1.10,1.60)): m.ancora(f'saida{i}',x,-.76,0)


@predio('armor_smithy', 4, 3)
def casa_do_ferro(m):
    galpao(m,3.57,-.54,1.21,1.37,2.36,'telha',1.32,'pedra_seca',TIJOLO,.77)
    with m.fase('parede'):
        m.caixa(-.57,.57,-.61,-.54,1.39,1.96,'cal',tom=(1.55,1.32,.95))
    ferragens(m,True)
    posto(m,.14,-1,'peito')
    m.ancora('porta',-.39,-.54,0)
    for i,y in enumerate((-.86,-1.20)): m.ancora(f'entrada{i}',-1.70,y,0)
    for i,x in enumerate((.70,1.26)): m.ancora(f'saida{i}',x,-1.16,0)
