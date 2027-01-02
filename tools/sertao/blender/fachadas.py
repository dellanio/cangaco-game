"""RV33. Coordenadas locais ao nível do piso, a partir das vistas de buildings.zip.
O posto fica entre o plano da porta e o balcão, independente da âncora de estoque.
"""
import math
from malha import CAMADA, linear

# leste, sul, altura do piso, modulação linear da cobertura
POSTOS = {
    'bakery': (.31,.74,.055,(1.14,1.16,1.20)),
    'woodcutters': (-.67,.44,.015,(.32,.24,.20)),
    'quarry': (.02,.45,.0,(1.12,1.20,1.23)),
    'schoolhouse': (0,1.19,.12,(1.19,1.24,1.12)),
    'inn': (.11,1.01,.06,(1.14,1.11,.85)),
    'storehouse': (-.61,.92,.10,(.74,.95,.93)),
    'mill': (-.465,.91,.055,(1.2,1.21,1.04)),
    'watchtower': (0,.40,1.94,(1.21,1.27,1.04)),
    'farm': (-.68,.66,.01,(1.1,1.18,1.14)),
    'sawmill': (-.605,.27,.16,(.88,1.02,1.19)),
    'wineyard': (-.31,.66,.01,(.62,1.08,.66)),
    'fishermans': (-.32,.58,.04,(1.05,1.22,1.34)),
    'stables': (-.384,.64,.015,(.59,.51,.45)),
    'swine_farm': (-.58,.35,.015,(.72,.74,.64)),
    'church': (.18,.94,.12,(1.4,1.23,1.01)),
    'coal_mine': (-.26,.60,0,(.40,.48,.51)),
    'iron_mine': (-.21,.30,0,(1.08,.95,.78)),
    'gold_mine': (-.34,.27,0,(1.25,1.16,1.01)),
    'weapons_workshop': (-.15,.50,.02,(.87,.81,.73)),
    'butchers': (.21,.59,.07,(1.20,1.02,.93)),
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
        if k=='fishermans' and f['mat']==CAMADA['cal']:
            f['tom']=tuple(u*v for u,v in zip(f['tom'],(.23,.53,1.36)))
        if k=='farm' and f['mat'] in (CAMADA['taipa'],CAMADA['cal']):
            f['tom']=tuple(u*v for u,v in zip(f['tom'],(1.36,1.08,.53)))
        if k=='wineyard' and f['mat'] in (CAMADA['taipa'],CAMADA['cal']):
            f['tom']=tuple(u*v for u,v in zip(f['tom'],(.38,1.25,.39)))
    contatos = {'woodcutters':(-1.10,-.69,.40), 'quarry':(-.29,-.76,.415),
                'coal_mine':(-.72,-.76,.31), 'iron_mine':(-.70,-.37,.34)}
    if k in contatos and m.nivel < 2:
        a,b,c = contatos[k]
        mat = 'tabua' if k=='woodcutters' else 'pedra'
        if k in ('iron_mine','coal_mine'):
            from oficio import penedo
            with m.fase('objeto'):
                penedo(m,a,b,0,.186,c,7,mat='liso',cor=linear('#b05631' if k=='iron_mine' else '#393843'))
        with m.fase('objeto'), m.parte(4,(a,b,c),(1,0,0),'lasca'):
            for lado in (-1,1):
                m.vara((a+.02*lado,b,c),(a+.068*lado,b,c+.032),.024,.009,lados=4,mat=mat,pontas=False)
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
    if k in ('armory_workshop','armor_smithy','weapon_smithy','metallurgists','iron_smithy'):
        # Bancada sob o vão, com dois pés separados, sem fechar a entrada.
        with m.fase('objeto'):
            y=-z-.22
            m.caixa(x-.33,x+.33,y-.09,y+.09,.36,.425,'tabua',tom=(1.55,1.35,1.12))
            for u in (x-.27,x+.27): m.caixa(u-.032,u+.032,y-.046,y+.046,0,.36,'tabua')
            if k=='armor_smithy':
                for s in (-1,1):
                    m.vara((x-.19*s,y,.46),(x+.19*s,y,.48),.026,mat='metal',lados=6)
