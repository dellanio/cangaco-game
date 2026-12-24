# confere o dado da paisagem contra os mapas: caminho que passa por onde nao se anda
import json
P=json.load(open('data/paisagem-da-campanha.json',encoding='utf8'))
fech=set(json.load(open('data/terrain.json',encoding='utf8'))['intransponivel'])
for id,p in P['fases'].items():
    m=json.load(open(f'data/campanha/{id}.json',encoding='utf8'))['mapa']; L=[list(l) for l in m['linhas']]; leg=m['legenda']
    if id.endswith('cabedelo'):
        for x0,y0,x1,y1 in [(98,46,100,47),(98,54,99,59),(100,58,103,59)]:
            for y in range(y0,y1+1):
                for x in range(x0,x1+1): L[y][x]='r'
    ter=lambda x,z: leg[L[int(z)][int(x)]]
    for i,t in enumerate(p.get('trilhas',[])):
        bad={}
        for (ax,az),(bx,bz) in zip(t,t[1:]):
            n=int(max(abs(bx-ax),abs(bz-az))*4)+1
            for k in range(n+1):
                x=min(ax+(bx-ax)*k/n,m['largura']-0.01); z=min(az+(bz-az)*k/n,m['altura']-0.01)
                if ter(x,z) in fech: bad[(int(x),int(z))]=ter(x,z)
        print(id,'trilha',i,'ok' if not bad else ('RUIM',list(bad.items())[:8]))
    for q in p.get('quinas',[]): print(id,'quina',q,{ter(q[0]+i,q[1]+j) for i in (0,1) for j in (0,1)})
    for q in p.get('umbrais',[]): print(id,'umbral',q,{ter(q[0]+i,q[1]) for i in (0,1)})
