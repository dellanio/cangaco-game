"""Monta o builder (laborer) pintado a mao (SpriteCook, modo detalhado) no atlas do jogo.

Teste da branch teste-spritecook. Le as folhas baixadas em assets/base/units/laborer-spritecook-pintado/
(walk_<dir>.png: 8 quadros de 640x640; prep_<dir>.png: a vista em pe) e substitui no atlas
assets/sprites/units/laborer/ os quadros de `andar` (8) e `parado` (4) nas 5 direcoes do jogo
(s, se, l, ne, n). `carregando` e `morrer` ficam como estavam. O JSON do atlas nao muda: os
retangulos dos quadros sao os mesmos (64x96).

Escala: cada direcao e normalizada para a altura do obreiro de antes (cabeca ate o pe = 82 px), pela
altura da uniao dos quadros do andar; o parado usa a mesma escala da direcao. Pe ancorado em y=91.
A respiracao do parado e a de sempre: so o tronco sobe 1 px, a 1,5 fps (data no manifesto).

Uso: python tools/laborer-pintado.py
"""
import json
import shutil
from pathlib import Path

from PIL import Image, ImageFilter

RAIZ = Path(__file__).resolve().parent.parent
BASE = RAIZ / 'assets/base/units/laborer-spritecook-pintado'
ATLAS = RAIZ / 'assets/sprites/units/laborer'
LARGURA, ALTURA = 64, 96
ALTURA_DO_BUILDER = 86   # cabeca ate o pe: 5% acima dos 82 do obreiro de antes (o operador achou pequeno)
# de lado o corpo e mais estreito (30-50 px contra 60 de frente) e a mesma altura parece menor: um pouco mais alto nas vistas obliquas e no perfil
BONUS_DIRECAO = {'s': 1.0, 'n': 1.0, 'se': 1.04, 'ne': 1.04, 'l': 1.07}
# sem esticar no eixo x: o volume do perfil vem do desenho, nao de deformacao (o serf esticado virava folha de papel)
ALARGA_X = {'s': 1.0, 'n': 1.0, 'se': 1.0, 'l': 1.0, 'ne': 1.0}
PE_Y = 91                # linha do pe no quadro
QUADROS_ANDAR = 8
FRACAO_DO_TRONCO = 0.55  # acima disto o corpo respira
RESPIRACAO = [0, 1, 1, 0]  # px que o tronco sobe em cada um dos 4 quadros do parado

# animacoes de oficio, baixadas como <nome>_<direcao>.png (direcao do jogo: s, se, l, ne, n)
OFICIOS = ['martelar', 'assentar', 'arar']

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
    lado = folha.size[0] // QUADROS_ANDAR
    return [folha.crop((i * lado, 0, (i + 1) * lado, folha.size[1])) for i in range(QUADROS_ANDAR)]


def uniao(caixas):
    return (min(c[0] for c in caixas), min(c[1] for c in caixas),
            max(c[2] for c in caixas), max(c[3] for c in caixas))


def encaixar(img, escala, cx_origem, pe_origem, esc_x=1.0):
    """Reduz `img` pela escala e a poe num quadro 64x96, centro em x=32 e pe em PE_Y."""
    w, h = img.size
    reduzida = img.resize((max(1, round(w * escala * esc_x)), max(1, round(h * escala))), Image.LANCZOS)
    reduzida = reduzida.filter(ImageFilter.UnsharpMask(radius=0.8, percent=130, threshold=2))
    margem = 400  # o quadro de origem e maior que o destino: compoe numa tela larga e recorta
    tela = Image.new('RGBA', (LARGURA + 2 * margem, ALTURA + 2 * margem), (0, 0, 0, 0))
    x = round(32 - cx_origem * escala * esc_x)
    y = round(PE_Y + 1 - pe_origem * escala)
    tela.alpha_composite(reduzida, (margem + x, margem + y))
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
        saida.alpha_composite(linha, (0, corte - 1 - k + 0))
    return saida


def main():
    antes = RAIZ / 'assets/base/units/laborer-spritecook/antes'  # o atlas do obreiro de antes do SpriteCook

    atlas = Image.open(antes / 'laborer.png').convert('RGBA')
    quadros = json.load(open(antes / 'laborer.json'))['frames']

    def pintar(chave, novo):
        r = quadros[chave]['frame']
        atlas.paste((0, 0, 0, 0), (r['x'], r['y'], r['x'] + r['w'], r['y'] + r['h']))
        atlas.paste(novo, (r['x'], r['y']), novo)

    for direcao, (andar, em_pe) in DIRECOES.items():
        frames = quadros_da_folha(BASE / (andar + '.png'))
        caixas = [f.getbbox() for f in frames]
        u = uniao(caixas)
        escala = ALTURA_DO_BUILDER * BONUS_DIRECAO[direcao] / (u[3] - u[1])
        cx = (u[0] + u[2]) / 2
        for i, f in enumerate(frames):
            pintar(f'laborer/andar/{direcao}/{i:04d}', encaixar(f, escala, cx, u[3], ALARGA_X[direcao]))
        # parado: a vista em pe, na mesma escala da direcao (altura mediana dos quadros do andar)
        pe_img = Image.open(BASE / (em_pe + '.png')).convert('RGBA')
        cb = pe_img.getbbox()
        pe_img = pe_img.crop(cb)
        alturas = sorted(c[3] - c[1] for c in caixas)
        altura_em_pe = alturas[len(alturas) // 2] * escala
        esc_pe = altura_em_pe / pe_img.size[1]
        base = encaixar(pe_img, esc_pe, pe_img.size[0] / 2, pe_img.size[1], ALARGA_X[direcao])
        for i, sobe in enumerate(RESPIRACAO):
            pintar(f'laborer/parado/{direcao}/{i:04d}', respirar(base, sobe))

    # oficios (martelar, assentar, arar): o martelo no alto muda a caixa, entao a escala nao sai da uniao dos
    # quadros: o quadro 0 e o corpo em pe, e tem a altura do alvo da direcao. Pe ancorado no mais baixo.
    for nome in OFICIOS:
        for direcao in DIRECOES:
            arq = BASE / f'{nome}_{direcao}.png'
            if not arq.exists():
                continue
            frames = quadros_da_folha(arq)
            caixas = [f.getbbox() for f in frames]
            escala = ALTURA_DO_BUILDER * BONUS_DIRECAO[direcao] / (caixas[0][3] - caixas[0][1])
            cx = sorted((c[0] + c[2]) / 2 for c in caixas)[len(caixas) // 2]
            pe = max(c[3] for c in caixas)
            for i, f in enumerate(frames):
                pintar(f'laborer/{nome}/{direcao}/{i:04d}', encaixar(f, escala, cx, pe, ALARGA_X[direcao]))

    atlas.save(ATLAS / 'laborer.png')
    print('builder pintado montado em', ATLAS)


if __name__ == '__main__':
    main()
