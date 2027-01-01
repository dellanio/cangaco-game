"""RV33. Coordenadas locais ao nível do piso, a partir das vistas de buildings.zip.
O posto fica entre o plano da porta e o balcão, independente da âncora de estoque.
"""
import math
from malha import CAMADA, linear
from casa import telhado_duas_aguas

# leste, sul, altura do piso, modulação linear da cobertura
POSTOS = {
    'bakery': (.31,.74,.055,(1.14,1.16,1.20)),
    'woodcutters': (-.69,.51,.03,(.49,.39,.33)),
    'quarry': (.48,.54,.0,(1.12,1.20,1.23)),
    'schoolhouse': (0,1.19,.12,(1.19,1.24,1.12)),
    'inn': (.11,1.01,.06,(1.14,1.11,.85)),
    'storehouse': (-.61,.92,.10,(.74,.95,.93)),
    'mill': (-.54,.86,.07,(1.2,1.21,1.04)),
    'watchtower': (0,.40,1.94,(1.21,1.27,1.04)),
    'farm': (-1.12,.61,.08,(1.1,1.18,1.14)),
    'sawmill': (-.32,.61,0,(.88,1.02,1.19)),
    'wineyard': (.4,.56,0,(.77,1.02,.75)),
    'fishermans': (-.05,.43,.05,(1.05,1.22,1.34)),
    'stables': (-.384,.64,.015,(.59,.51,.45)),
    'swine_farm': (-.49,.63,.02,(.72,.74,.64)),
    'church': (.18,.94,.12,(1.4,1.23,1.01)),
    'coal_mine': (-.55,.39,0,(.40,.48,.51)),
    'iron_mine': (-.59,.33,0,(1.08,.95,.78)),
    'gold_mine': (-.32,.33,0,(1.25,1.16,1.01)),
    'weapons_workshop': (-.15,.50,.02,(.87,.81,.73)),
    'butchers': (-0.17,.42,.04,(1.20,1.02,.93)),
    'tannery': (-.79,.36,.01,(.96,.99,.90)),
    'armory_workshop': (-0.1,.30,.05,(1.34,1.67,1.70)),
    'iron_smithy': (-0.58,.38,.04,(.82,.87,.84)),
    'weapon_smithy': (-.15,.39,0,(1.09,1.0,.81)),
    'armor_smithy': (-.22,.56,0,(1.48,1.83,1.99)),
    'metallurgists': (-0.20,.27,.08,(1.17,1.06,.90)),
    'marketplace': (0,.82,.04,(.95,1.06,.96)),
    'barracks': (0,.27,0,(.96,1.06,.96)),
    'town_hall': (-.60,.37,.04,(1.28,1.26,1.17)),
    'reservoir': (.44,1.22,.04,(.93,.80,.66)),
}


def acabamentos(m):
    k=m.nome
    x,z,h,cor=POSTOS[k]
    m.ancora('posto',x,-z,h)
    # As vigas sobem primeiro. A alvenaria fecha o vão depois da leitura da armação.
    for f in m.faces:
        a,b=f['obra']
        if .36 <= a <= .68 and b==9:
            f['obra']=(.49+(a-.36)*.675,b)
        if f['mat'] in (CAMADA['telha'],CAMADA['palha']):
            f['tom']=tuple(u*v for u,v in zip(f['tom'],cor))
        if k=='reservoir' and f['mat'] in (CAMADA['pedra_seca'],CAMADA['pedra']):
            f['mat']=CAMADA['terra']
            f['tom']=tuple(c*1.18 for c in f['tom'])
        if k=='fishermans' and f['mat']==CAMADA['tabua']:
            f['tom']=tuple(u*v for u,v in zip(f['tom'],(.42,1.37,2.90)))
        if k=='farm' and f['mat'] in (CAMADA['taipa'],CAMADA['cal']):
            f['tom']=tuple(u*v for u,v in zip(f['tom'],(1.36,1.08,.53)))
        if k=='wineyard' and f['mat'] in (CAMADA['taipa'],CAMADA['cal'],CAMADA['tabua']):
            f['tom']=tuple(u*v for u,v in zip(f['tom'],(.77,1.72,.63)))
    if m.nivel==2: return
    if k=='iron_mine':
        telhado_duas_aguas(m,-1.28,.1,-.2,.42,1.54,1.95,eixo='y',beiral=.065,oitao=.065)
    if k=='gold_mine':
        telhado_duas_aguas(m,-.90,.21,-.05,.45,1.04,1.42,'palha',eixo='y',beiral=.05,oitao=.06)
    if k=='coal_mine':
        # A referência é uma tesoura aberta com terças, sem telhas sobre o poço.
        with m.fase('esqueleto', dano=.62):
            for y in (-.21,.22,.68):
                for u in (-1.24,.14):
                    m.vara((u,y,1.01),(-.55,y,1.62),.05,lados=4)
                m.vara((-1.18,y,1.01),(.08,y,1.01),.054,lados=4)
            for u in (-1.19,-.87,-.55,-.23,.09):
                alto=1.65-abs(u+.55)*.9
                m.vara((u,-.31,alto),(u,.83,alto),.042,lados=4)
        with m.fase('acabamento'):
            for u in (-.81,-.29): m.caixa(u-.025,u+.025,-.95,.02,.02,.06,'metal')
    if m.nivel: return
    if k=='church':
        with m.fase('acabamento'):
            # Arquivolta em cunhas e volutas do frontão de cal.
            for j in range(11):
                def p(i,r):
                    a=i*math.pi/11
                    return (.18+math.cos(a)*r,-.86,.94+math.sin(a)*r)
                m.quadro(p(j,.26),p(j,.36),p(j+.94,.36),p(j+.94,.26),'pedra_seca',tom=m.tom(1.55,.14))
            for lado in (-1,1):
                def volta(i):
                    a=i*.36
                    r=.026+.006*i
                    return (.18+lado*(.50+r*math.cos(a)),-.79,1.66+r*math.sin(a))
                for j in range(22): m.vara(volta(j),volta(j+1),.025,lados=4,pontas=False,mat='cal')
    if k=='barracks':
        with m.fase('parede'):
            for s in (-1,1):
                for j in range(3):
                    u=s*(.64+j*.24)
                    m.caixa(u-.07,u+.07,-1.37,-1.17,1.06,1.20,'pedra_seca')
    if k in ('armory_workshop','butchers','armor_smithy','weapon_smithy','metallurgists','iron_smithy'):
        # Bancada sob o vão, com dois pés separados, sem fechar a entrada.
        with m.fase('objeto'):
            y=-z-.22
            m.caixa(x-.33,x+.33,y-.09,y+.09,.36,.425,'tabua',tom=(1.55,1.35,1.12))
            for u in (x-.27,x+.27): m.caixa(u-.032,u+.032,y-.046,y+.046,0,.36,'tabua')
            if k=='armor_smithy':
                for s in (-1,1):
                    m.vara((x-.19*s,y,.46),(x+.19*s,y,.48),.026,mat='metal',lados=6)
    if k=='farm':
        with m.fase('objeto'):
            for j in range(6):
                u=.85+.157*j
                m.vara((u,-.57,.05),(u,-.61,.65+.085*(j%3)),.022,mat='liso',tom=linear('#889132'),lados=4)
                m.vara((u,-.61,.34),(u+.045,-.62,.49),.041,mat='liso',tom=linear('#efbf43'),lados=6)
