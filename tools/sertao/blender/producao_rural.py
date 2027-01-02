"""Componentes dos postos internos da RV36. Norte no eixo Y, altura no Z."""
from casa import liso


def estrado(m, a, b, frente, fundo, altura):
    if m.nivel == 2: return
    with m.fase('esqueleto'):
        for x in (a,b):
            for y in (frente,fundo):
                m.vara((x,y,0),(x,y,altura+.19),.043,lados=6,pontas=False)
            m.vara((x,frente,altura+.11),(x,fundo,altura+.11),.032,lados=4,pontas=False)
    with m.fase('parede'):
        n = 8 if not m.nivel else 1
        for j in range(n):
            y=frente+(fundo-frente)*j/n
            m.caixa(a,b,y,y+(fundo-frente)/n-.009,altura-.06,altura,'tabua',tom=m.tom(1.25,.16))
        if not m.nivel:
            x=(a+b)/2
            for j in range(3):
                y=frente-.28+.091*j
                h=(j+1)*altura/4
                m.caixa(x-.21,x+.21,y,y+.094,h-.055,h,'tabua')
            for u in (x-.18,x+.18):
                m.vara((u,frente-.32,0),(u,frente,altura),.029,lados=4)


def cocho(m,x,y,largura):
    if m.nivel==2: return
    with m.fase('acabamento'):
        m.caixa(x-largura/2,x+largura/2,y-.125,y+.125,0,.195,'tabua')
        m.quadro((x-largura/2,y-.13,.20),(x+largura/2,y-.13,.20),(x+largura/2,y+.13,.20),(x-largura/2,y+.13,.20),'liso',tom=liso('#674528'))
        if not m.nivel:
            for s in (-1,1):
                u=x+s*largura/2
                m.caixa(u-.03,u+.03,y-.15,y+.15,0,.265,'tronco')
                v=y+.122*s
                m.caixa(x-largura/2,x+largura/2,v-.018,v+.018,.16,.24,'tabua')


def traves(m,x0,x1,y,z,topo):
    if m.nivel==2: return
    centro=(x0+x1)/2
    with m.fase('esqueleto'):
        for x in (x0,x1):
            m.vara((x,y,z),(centro,y,topo),.054,lados=4,pontas=False)
            m.vara((x,y,z-.32),(x+(centro-x)*.35,y,z),.036,lados=4,pontas=False)
        m.caixa(x0,x1,y-.045,y+.04,z-.08,z+.014,'tabua')
        m.vara((centro,y,z),(centro,y,topo),.046,lados=4,pontas=False)
