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
    'schoolhouse': (.61,1.06,.015,(1.19,1.24,1.12)),
    'inn': (.45,1.06,.02,(1.14,1.11,.85)),
    'storehouse': (-.36,.86,.095,(.74,.95,.93)),
    'mill': (-.465,.91,.055,(1.2,1.21,1.04)),
    'watchtower': (0,.40,1.94,(1.21,1.27,1.04)),
    'farm': (-.68,.66,.01,(1.1,1.18,1.14)),
    'sawmill': (-.605,.27,.16,(.88,1.02,1.19)),
    'wineyard': (-.31,.66,.01,(.62,1.08,.66)),
    'fishermans': (-.32,.58,.04,(1.05,1.22,1.34)),
    'stables': (-.384,.64,.015,(.59,.51,.45)),
    'swine_farm': (-.58,.35,.015,(.72,.74,.64)),
    'church': (.99,.98,.015,(1.4,1.23,1.01)),
    'coal_mine': (-.26,.60,0,(.40,.48,.51)),
    'iron_mine': (-.21,.30,0,(1.08,.95,.78)),
    'gold_mine': (-.34,.27,0,(1.25,1.16,1.01)),
    'weapons_workshop': (.08,.41,.015,(.87,.81,.73)),
    'butchers': (.21,.59,.07,(1.20,1.02,.93)),
    'tannery': (.242,.42,.015,(.96,.99,.90)),
    'armory_workshop': (.15,.70,.015,(1.1,1.93,1.49)),
    'iron_smithy': (-.35,.42,.015,(.69,.71,.66)),
    'weapon_smithy': (.18,.42,.015,(1.09,1.0,.81)),
    'armor_smithy': (.14,.73,.015,(.92,1.95,1.99)),
    'metallurgists': (-.24,.61,.015,(1.17,1.06,.90)),
    'marketplace': (-.18,.91,.035,(.95,1.06,.96)),
    'barracks': (0,.27,0,(.96,1.06,.96)),
    'town_hall': (-.585,1.13,.012,(1.28,1.26,1.17)),
    'reservoir': (.29,1.12,.02,(.93,.80,.66)),
}


def acabamentos(m):
    k=m.nome
    x,z,h,cor=POSTOS[k]
    m.ancora('posto',x,-z,h)
    nomes={'storehouse':'caixa','schoolhouse':'livro','inn':'bandeja','marketplace':'cesto','town_hall':'selo','reservoir':'balde'}
    if k in nomes and m.nivel<2:
        from oficio import mesa
        y=-z-.246
        base=h+.43
        if k=='town_hall':
            with m.fase('objeto'):
                mesa(m,x-.26,x+.26,y-.122,y+.111,base)
                m.caixa(x-.18,x+.18,y-.093,y+.09,base,base+.008,'liso',tom=linear('#f7dea5'))
        if k=='reservoir':
            y=-z+.246
            base=.36
        with m.fase('objeto'),m.parte(6,(x,y,base),(1,0,0),nomes[k]):
            if k=='storehouse':
                m.caixa(x-.148,x+.148,y-.10,y+.10,base,base+.184,'tabua',tom=(1.56,1.37,1.10))
                for s in (-1,1):
                    u=x+s*.098
                    m.caixa(u-.013,u+.013,y-.106,y+.106,base,base+.19,'metal')
            elif k=='schoolhouse':
                for s in (-1,1):
                    u=x+s*.161
                    m.quadro((x,y-.09,base+.09),(u,y-.09,base+.14),(u,y+.09,base+.14),(x,y+.09,base+.09),'liso',tom=linear('#fff0c9'))
                    m.vara((x,y-.09,base+.08),(u,y-.09,base+.13),.018,lados=4)
            elif k=='inn':
                m.torno((x,y,base),[(.18,0),(.18,.028),(0,.028)],'tabua',lados=10)
                for s in (-1,1):
                    m.torno((x+s*.083,y,base+.028),[(.041,0),(.048,.115),(.037,.116),(0,.11)],'cal',lados=7)
            elif k=='marketplace':
                m.torno((x,y,base),[(.11,0),(.165,.124),(0,.123)],'tabua',lados=9)
                for j in range(5):
                    u=x+.091*math.cos(j*1.257)
                    v=y+.091*math.sin(j*1.257)
                    m.torno((u,v,base+.1),[(.036,0),(.052,.04),(0,.089)],'liso',lados=5,tom=linear('#e68c38' if j%2 else '#9aaa48'))
            elif k=='reservoir':
                m.torno((x,y,base),[(.092,0),(.121,.174),(.106,.174),(0,.166)],'tabua',lados=10)
                m.torno((x,y,base+.171),[(.105,0),(0,.003)],'liso',tom=linear('#6a9eaf'),lados=10)
            else:
                m.torno((x,y,base),[(.057,.008),(.057,.04),(.02,.05),(.029,.13),(0,.144)],'tronco',lados=7)
    # As vigas sobem primeiro. A alvenaria fecha o vão depois da leitura da armação.
    for f in m.faces:
        a,b=f['obra']
        if .36 <= a <= .68 and b==9:
            f['obra']=(.49+(a-.36)*.675,b)
        if k=='storehouse' and f['mat']==CAMADA['palha']:
            f['mat']=CAMADA['tabua']
            f['tom']=tuple(v*1.08 for v in f['tom'])
        if f['mat'] in (CAMADA['telha'],CAMADA['palha']):
            f['tom']=tuple(u*v for u,v in zip(f['tom'],cor))
        if k=='reservoir' and f['mat']==CAMADA['pedra']:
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
                    return (-.18+math.cos(a)*r,-.86,.94+math.sin(a)*r)
                m.quadro(p(j,.26),p(j,.36),p(j+.94,.36),p(j+.94,.26),'pedra_seca',tom=m.tom(1.55,.14))
            for lado in (-1,1):
                def volta(i):
                    a=i*.36
                    r=.026+.006*i
                    return (-.18+lado*(.50+r*math.cos(a)),-.79,1.66+r*math.sin(a))
                for j in range(22): m.vara(volta(j),volta(j+1),.025,lados=4,pontas=False,mat='cal')
    if k=='barracks':
        with m.fase('parede'):
            for s in (-1,1):
                for j in range(3):
                    u=s*(.64+j*.24)
                    m.caixa(u-.07,u+.07,-1.37,-1.17,1.06,1.20,'pedra_seca')
