"""Costura três torsos e um lenço comum à milícia depois da exportação.
Cada malha tem índices próprios. O shader lê o molde em _DADOS.w.
"""
import json
import math
from pathlib import Path
import struct

# Altura, meia largura, profundidade e avanço a partir do eixo do corpo.
MOLDES = [
    [(.425,.134,.098,0),(.46,.148,.11,.008),(.515,.151,.119,.018),(.58,.149,.115,.01),(.65,.164,.107,0),(.689,.134,.09,0),(.721,.055,.053,0)],
    [(.425,.114,.084,0),(.505,.096,.076,0),(.625,.126,.098,.015),(.685,.144,.079,.01),(.721,.052,.048,0)],
    [(.425,.121,.089,0),(.46,.125,.091,0),(.532,.106,.08,0),(.652,.17,.11,.01),(.69,.175,.095,0),(.721,.057,.054,0)],
]
# Passos na circunferência e cortes verticais por nível.
CORTES = [
    [(6,[0,1,2,3,4,5,6]), (7,[0,1,2,3,4]), (7,[0,1,2,3,4,5]), (11,[0,1,2])],
    [(5,[0,2,4,6]), (5,[0,2,4]), (4,[0,2,3,5]), (11,[0,1])],
    [(4,[0,4,6]), (4,[0,2]), (5,[0,3]), (8,[0,1])],
]
FORMATOS = ['3f','3bx','2f','4B','4f','2f','3f','3H']


def costurar(v, nivel):
    pontos, normais, uv, tons, dados, marcas, ossos, faces = v
    def torso(i):
        return ossos[i][0] == 1 and dados[i][:2] == (14, 0)
    antigas = len(faces)
    faces[:] = [tri for tri in faces if not all(map(torso, tri))]
    for molde, (passos, cortes) in enumerate(CORTES[nivel]):
        pano = molde == 3
        for fileira, corte in enumerate(cortes):
            for j in range(passos + 1):
                a = j * math.tau / passos
                x, z = math.sin(a), math.cos(a)
                if pano:
                    t = fileira / (len(cortes) - 1)
                    y = (.655 - .096 * abs(z)**3) * (1-t) + .724*t
                    rx, rz, centro = .185-.125*t, .15-.093*t, 0
                    ny = .85
                else:
                    perfil = MOLDES[molde]
                    y, rx, rz, centro = perfil[corte]
                    lo = perfil[cortes[max(0,fileira-1)]]
                    hi = perfil[cortes[min(len(cortes)-1,fileira+1)]]
                    ny = -(x*x*(hi[1]-lo[1])/rx + z*(z*(hi[2]-lo[2])+hi[3]-lo[3])/rz)/(hi[0]-lo[0])
                i = len(pontos)
                pontos.append((rx*x, y, centro+rz*z))
                n = (x/rx, ny if not pano else ny/rx, z/rz)
                normais.append(tuple(round(127*k/math.hypot(*n)) for k in n))
                uv.append((j/passos, (y-.42)*3))
                tons.append([(27,14,6,230),(123,87,47,241),(54,32,17,227),(96,67,33,235)][molde])
                dados.append((14,0,9,9 if pano else -1-molde))
                marcas.append((0,1 if pano else .10))
                ossos.append((1,1,1))
                if j and fileira:
                    k = i-passos-1
                    faces.extend([(k-1,k,i),(k-1,i,i-1)])
    if len(faces) != antigas:
        raise ValueError('Orçamento da milícia mudou. Rever os cortes.')
    # Descarta os vértices do torso antigo.
    ids = sorted({i for tri in faces for i in tri})
    remap = {i:j for j,i in enumerate(ids)}
    faces[:] = [tuple(remap[i] for i in tri) for tri in faces]
    for atributo in v[:-1]:
        atributo[:] = [atributo[i] for i in ids]


def gravar(arquivo):
    caminho = Path(arquivo)
    glb = caminho.read_bytes()
    tamanho = struct.unpack_from('<I', glb, 12)[0]
    doc = json.loads(glb[20:20+tamanho])
    fonte = glb[28+tamanho:]
    saida = bytearray()
    for nivel, mesh in enumerate(doc['meshes']):
        p = mesh['primitives'][0]
        ids = [p['attributes'][k] for k in ('POSITION','NORMAL','TEXCOORD_0','COLOR_0','_DADOS','_MARCA','_OSSOS')] + [p['indices']]
        blocos = [doc['accessors'][i] for i in ids]
        vistas = [doc['bufferViews'][a['bufferView']] for a in blocos]
        valores = []
        for b, fmt, acc in zip(vistas, FORMATOS, blocos):
            inicio = b['byteOffset']
            valores.append(list(struct.iter_unpack('<'+fmt, fonte[inicio:inicio+acc['count']*struct.calcsize('<'+fmt)//(3 if fmt=='3H' else 1)])))
        costurar(valores, nivel)
        for a, b, fmt, lista in zip(blocos, vistas, FORMATOS, valores):
            a['count'] = len(lista)*(3 if fmt == '3H' else 1)
            if 'min' in a:
                a['min'] = list(map(min,zip(*lista)))
                a['max'] = list(map(max,zip(*lista)))
            b['byteOffset'] = len(saida)
            for item in lista:
                saida.extend(struct.pack('<'+fmt,*item))
            b['byteLength'] = len(saida)-b['byteOffset']
            saida.extend(bytes(-len(saida)%4))
    doc['buffers'][0]['byteLength'] = len(saida)
    texto = json.dumps(doc,separators=(',',':')).encode()
    texto += b' '*(-len(texto)%4)
    cab = struct.pack('<4sIII4s', b'glTF', 2, 28+len(texto)+len(saida), len(texto), b'JSON')
    caminho.write_bytes(cab+texto+struct.pack('<I4s',len(saida),b'BIN\0')+saida)
