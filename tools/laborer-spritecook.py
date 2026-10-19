"""Monta o builder (laborer) do SpriteCook, em pixel art, no atlas do jogo.

Teste da branch teste-spritecook. Le as folhas baixadas em assets/base/units/laborer-spritecook/
(walk_<dir>.png: 8 quadros de 94x94; prep_<dir>.png e base.png: a vista em pe, 82x82) e substitui
no atlas assets/sprites/units/laborer/ os quadros de `andar` (8) e `parado` (4) nas 5 direcoes do
jogo (s, se, l, ne, n). Os demais (morrer, trabalhar, martelar, assentar, arar) ficam como estavam.
O JSON do atlas nao muda: os retangulos dos quadros sao os mesmos (64x96).

Limpeza: o modelo larga grumos soltos acima da cabeca e "aproxima a camera" no meio do passo (a
figura vai de 80 a 90 px). Cada quadro tem os grumos isolados apagados, e e reduzido (ou ampliado)
para ALTURA_DO_BUILDER; depois as cores voltam para a paleta da folha (nada de borrao) e o alfa
fica 0 ou 255. Pe em y=91; o centro do tronco em x=32 (a caixa do quadro oscila com a perna e o
braco, o tronco nao).

Uso: python tools/laborer-spritecook.py
"""
import json
import shutil
from pathlib import Path

import numpy as np
from PIL import Image

RAIZ = Path(__file__).resolve().parent.parent
BASE = RAIZ / 'assets/base/units/laborer-spritecook'
ATLAS = RAIZ / 'assets/sprites/units/laborer'

LARGURA, ALTURA = 64, 96
ALTURA_DO_BUILDER = 81   # cabeca ate o pe, a do obreiro de antes (80-83)
PE_Y = 91                # linha do pe no quadro
QUADRO = 94              # lado de cada quadro da folha do andar
QUADROS_ANDAR = 8
ESCALA_MIN, ESCALA_MAX = 0.85, 1.10
AREA_MINIMA = 40         # componente isolado menor que isto e grumo, nao membro
FRACAO_DO_TRONCO = 0.55  # acima disto o corpo respira
RESPIRACAO = [0, 1, 1, 0]  # px que o tronco sobe em cada um dos 4 quadros do parado

# direcao do jogo -> (folha do andar, imagem em pe)
DIRECOES = {
    's': ('walk_s', 'base'),
    'se': ('walk_se', 'prep_se'),
    'l': ('walk_e', 'prep_e'),
    'ne': ('walk_ne', 'prep_ne'),
    'n': ('walk_n', 'prep_n'),
}


def quadros_da_folha(caminho):
    folha = Image.open(caminho).convert('RGBA')
    return [folha.crop((i * QUADRO, 0, (i + 1) * QUADRO, QUADRO)) for i in range(QUADROS_ANDAR)]


def sem_grumos(img):
    """Apaga os componentes conexos pequenos que nao tocam o maior (8 vizinhos)."""
    a = np.array(img)
    opaco = a[:, :, 3] > 0
    rotulo = np.zeros(opaco.shape, dtype=int)
    areas = [0]
    for y, x in zip(*np.nonzero(opaco)):
        if rotulo[y, x]:
            continue
        n = len(areas)
        pilha, area = [(y, x)], 0
        rotulo[y, x] = n
        while pilha:
            cy, cx = pilha.pop()
            area += 1
            for dy in (-1, 0, 1):
                for dx in (-1, 0, 1):
                    ny, nx = cy + dy, cx + dx
                    if 0 <= ny < opaco.shape[0] and 0 <= nx < opaco.shape[1] and opaco[ny, nx] and not rotulo[ny, nx]:
                        rotulo[ny, nx] = n
                        pilha.append((ny, nx))
        areas.append(area)
    maior = int(np.argmax(areas))
    for n, area in enumerate(areas):
        if n and n != maior and area < AREA_MINIMA:
            a[rotulo == n] = 0
    return Image.fromarray(a)


def sem_grumos_no_capacete(img):
    """Apaga o que sobra acima do capacete (laranja vivo) colado a ele; 2 px de folga p/ o contorno."""
    a = np.array(img)
    r, g, b = (a[:, :, k].astype(int) for k in range(3))
    capacete = (a[:, :, 3] > 0) & (r >= 170) & (r - b >= 100) & (g >= 80)
    if not capacete.any():
        return img
    topo = np.nonzero(capacete.any(axis=1))[0].min()
    a[: max(0, topo - 2)] = 0
    return Image.fromarray(a)


def paleta(imagens):
    cores = set()
    for im in imagens:
        a = np.array(im)
        cores |= {tuple(c) for c in a[a[:, :, 3] > 0][:, :3]}
    return np.array(sorted(cores), dtype=int)


def ajustar_paleta(img, cores):
    """Alfa 0 ou 255 e cada pixel opaco na cor mais proxima da paleta."""
    a = np.array(img)
    opaco = a[:, :, 3] >= 128
    saida = np.zeros_like(a)
    px = a[opaco][:, :3].astype(int)
    perto = ((px[:, None, :] - cores[None, :, :]) ** 2).sum(axis=2).argmin(axis=1)
    saida[opaco, :3] = cores[perto]
    saida[opaco, 3] = 255
    return Image.fromarray(saida)


def centro_do_tronco(img):
    """x medio dos pixels dos 45% de cima (cabeca e tronco), que nao oscilam com o passo."""
    a = np.array(img)[:, :, 3] > 0
    ys, xs = np.nonzero(a)
    corte = ys.min() + (ys.max() - ys.min()) * 0.45
    return xs[ys <= corte].mean()


def encaixar(img, cores, escala_fixa=None):
    """Poe `img` (ja sem grumos) no quadro 64x96: altura ALTURA_DO_BUILDER, pe em PE_Y, tronco em x=32."""
    caixa = img.getbbox()
    img = img.crop(caixa)
    cx = centro_do_tronco(img)
    esc = escala_fixa or min(ESCALA_MAX, max(ESCALA_MIN, ALTURA_DO_BUILDER / img.height))
    if abs(esc - 1) > 0.005:
        novo = (max(1, round(img.width * esc)), max(1, round(img.height * esc)))
        img = ajustar_paleta(img.resize(novo, Image.LANCZOS), cores)
    margem = 200
    tela = Image.new('RGBA', (LARGURA + 2 * margem, ALTURA + 2 * margem), (0, 0, 0, 0))
    x = round(32 - cx * esc)
    y = PE_Y + 1 - img.height
    tela.alpha_composite(img, (margem + x, margem + y))
    return tela.crop((margem, margem, margem + LARGURA, margem + ALTURA))


def respirar(quadro, sobe):
    """Sobe o tronco `sobe` px, de leve; da cintura para baixo nada se mexe."""
    if sobe == 0:
        return quadro
    caixa = quadro.getbbox()
    topo, pe = caixa[1], caixa[3]
    corte = topo + round((pe - topo) * FRACAO_DO_TRONCO)
    saida = quadro.copy()
    tronco = quadro.crop((0, topo, LARGURA, corte))
    saida.paste((0, 0, 0, 0), (0, topo, LARGURA, corte))
    saida.alpha_composite(tronco, (0, topo - sobe))
    # a fresta da cintura repete a linha de baixo, para nao abrir um buraco
    linha = quadro.crop((0, corte, LARGURA, corte + 1))
    for k in range(sobe):
        saida.alpha_composite(linha, (0, corte - 1 - k))
    return saida


def main():
    antes = BASE / 'antes'
    if not antes.exists():
        antes.mkdir(parents=True)
        shutil.copy(ATLAS / 'laborer.png', antes / 'laborer.png')
        shutil.copy(ATLAS / 'laborer.json', antes / 'laborer.json')

    atlas = Image.open(antes / 'laborer.png').convert('RGBA')
    quadros = json.load(open(antes / 'laborer.json'))['frames']

    def pintar(chave, novo):
        r = quadros[chave]['frame']
        atlas.paste((0, 0, 0, 0), (r['x'], r['y'], r['x'] + r['w'], r['y'] + r['h']))
        atlas.paste(novo, (r['x'], r['y']), novo)

    for direcao, (andar, em_pe) in DIRECOES.items():
        frames = [sem_grumos_no_capacete(sem_grumos(f)) for f in quadros_da_folha(BASE / (andar + '.png'))]
        pe_img = sem_grumos_no_capacete(sem_grumos(Image.open(BASE / (em_pe + '.png')).convert('RGBA')))
        cores = paleta(frames + [pe_img])
        for i, f in enumerate(frames):
            pintar(f'laborer/andar/{direcao}/{i:04d}', encaixar(f, cores))
        # parado: a vista em pe, no tamanho em que ela veio (82 px de folha, 81 de figura)
        base = encaixar(pe_img, cores, escala_fixa=1.0)
        for i, sobe in enumerate(RESPIRACAO):
            pintar(f'laborer/parado/{direcao}/{i:04d}', respirar(base, sobe))

    atlas.save(ATLAS / 'laborer.png')
    print('builder montado em', ATLAS)


if __name__ == '__main__':
    main()
