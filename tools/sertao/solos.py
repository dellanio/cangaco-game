# K-ARTE-CLIMA-DO-SERTAO (aceite 2) - os seis solos da regra, lidos em cinza nas fotos dos mapas inteiros que o mundo.mjs tira:
# claridade media de cada um e a aspereza (desvio dentro da celula). Dois solos se distinguem por uma das duas.
#   python tools/sertao/solos.py <pasta das fotos> <saida.json>
import glob, json, math, os, sys
import numpy as np
from PIL import Image

PASTA, SAIDA = sys.argv[1], sys.argv[2]
# numa tela de 0 a 255: ou a claridade media separa, ou a aspereza de um e bem maior que a do outro
CLARIDADE, ASPEREZA = 12, 1.6
SENO = math.sin(math.radians(52))
por = {}
for foto in sorted(glob.glob(os.path.join(PASTA, 'fase-*-inteiro.jpg'))):
    nome = os.path.basename(foto).replace('-inteiro.jpg', '')
    dados = json.load(open(os.path.join('data/campanha', nome + '.json'), encoding='utf8'))
    m = dados.get('mapa', dados)
    camera = json.load(open(foto + '.json', encoding='utf8'))['camera']
    img = np.asarray(Image.open(foto).convert('RGB'), dtype=np.float32) @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    H, W = img.shape
    px = camera['pxPorCelula']; cx, cz = camera['centro']
    soltos = [tuple(c[:2]) for lista in m['recursos'].values() for c in lista]
    com_coisa = {(x + dx, y + dy) for x, y in soltos for dx in (-1, 0, 1) for dy in (-1, 0, 1, 2)}
    L = m['linhas']
    for gy in range(2, m['altura'] - 2):
        for gx in range(2, m['largura'] - 2):
            t = L[gy][gx]
            if (gx, gy) in com_coisa or any(L[gy + dy][gx + dx] != t for dx in (-1, 0, 1) for dy in (-1, 0, 1)):
                continue
            x = W / 2 + (gx - cx) * px; y = H / 2 + (gy - cz) * px * SENO
            q = img[int(y):int(y + px * SENO), int(x):int(x + px)]
            if q.size < 200: continue
            por.setdefault(m['legenda'].get(t, t), []).append((float(q.mean()), float(q.std())))
solos = {k: {'celulas': len(v), 'claridade': round(float(np.mean([a for a, _ in v])), 1), 'variaEntreCelulas': round(float(np.std([a for a, _ in v])), 1), 'aspereza': round(float(np.mean([b for _, b in v])), 1)} for k, v in sorted(por.items())}
pares = []
nomes = sorted(solos)
for i, a in enumerate(nomes):
    for b in nomes[i + 1:]:
        A, B = solos[a], solos[b]
        pares.append({'par': f'{a}/{b}', 'claridade': round(abs(A['claridade'] - B['claridade']), 1), 'aspereza': round(max(A['aspereza'], B['aspereza']) / max(0.1, min(A['aspereza'], B['aspereza'])), 2)})
iguais = [p['par'] for p in pares if p['claridade'] < CLARIDADE and p['aspereza'] < ASPEREZA]
json.dump({'passou': len(solos) == 6 and not iguais, 'exige': {'claridade': CLARIDADE, 'ouAspereza': ASPEREZA}, 'iguais': iguais, 'solos': solos, 'pares': pares}, open(SAIDA, 'w', encoding='utf8'), indent=2, ensure_ascii=False)
for k, v in solos.items(): print(k, v)
for p in pares: print(p)
if iguais or len(solos) != 6: print('nao se distinguem em cinza:', iguais); sys.exit(1)
