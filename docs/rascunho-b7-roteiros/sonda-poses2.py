import sys, math; sys.path.insert(0, sys.argv[sys.argv.index('--')+1])
import poses as P
from mathutils import Vector
filho={3:4,4:5,6:7,7:8,9:10,10:11,12:13,13:14}
for familia, montar in ((P.PE, P.ossos_da_pose), (P.MONTADO, lambda m: m)):
    for nome,(f,q,seg,laco,_) in familia.items():
        L=[montar(f((i/q)%1 if laco else i/q)) for i in range(q+1)]
        for o in (3,4,6,7):
            c=filho[o]
            d=[(m[c].translation-m[o].translation).normalized() for m in L]
            dirv=[a.angle(b)/P.GRAU/(seg/q) for a,b in zip(d,d[1:])]
            qs=[m[o].to_3x3().to_quaternion() for m in L]
            tot=[]
            for a,b in zip(qs,qs[1:]):
                g=a.rotation_difference(b).angle; tot.append(min(g,2*math.pi-g)/P.GRAU/(seg/q))
            k=max(range(q),key=lambda i:tot[i])
            if tot[k]>1000: print(f'{nome} osso {o}: total {tot[k]:.0f} direcao {dirv[k]:.0f} em {k/q:.2f}; pior direcao {max(dirv):.0f}')
t=.0
for nome in ('monta.correr',):
    f=P.MONTADO[nome][0]
    for i in range(4):
        pior=(0,0)
        for k in range(96):
            m=f(k/96); a,b,e=22+3*i,23+3*i,24+3*i
            pes,_=P.cascos(k/96,1.75,.19,.28,(.12,0,.62,.50))
            falta=(Vector(pes[i])-m[a].translation).length-((P.PIVO_CAVALO[b-18]-P.PIVO_CAVALO[a-18]).length+(P.PIVO_CAVALO[e-18]-P.PIVO_CAVALO[b-18]).length)
            if falta>pior[0]: pior=(falta,k/96)
        print('perna',i,'falta',pior)
