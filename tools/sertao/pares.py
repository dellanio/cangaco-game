"""Prancha antes/depois do recorte: a primeira rodada ao lado da ultima, no mesmo enquadramento e em tamanho nativo.
   python tools/sertao/pares.py [docs/propostas/evidencias/recorte]"""
import pathlib, re, sys
from PIL import Image

pasta = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'docs/propostas/evidencias/recorte')
rodadas = sorted((p for p in pasta.iterdir() if re.fullmatch(r'rodada-\d+', p.name)), key=lambda p: int(p.name[7:]))
# o miolo de cada vista, em pixels da captura: o mesmo corte nas duas rodadas
CORTE = {'vila': {80: (230, 80, 1330, 860), 44: (140, 140, 1240, 700), 22: (400, 260, 1060, 640)},
         'luta': {80: (230, 240, 1460, 700), 44: (560, 400, 1300, 700), 22: (760, 480, 1180, 680)}}
for situacao, cortes in CORTE.items():
    for leitura in ('cor', 'cinza'):
        linhas = []
        for clima in ('seca', 'chuva'):
            for px, caixa in cortes.items():
                a, b = (Image.open(r / situacao / f'{clima}-{px}px-{leitura}.jpg').convert('RGB').crop(caixa) for r in (rodadas[0], rodadas[-1]))
                linha = Image.new('RGB', (a.width * 2 + 12, a.height + 12), (24, 20, 16))
                linha.paste(a, (0, 0)); linha.paste(b, (a.width + 12, 0))
                linhas.append(linha)
        folha = Image.new('RGB', (max(l.width for l in linhas), sum(l.height for l in linhas)), (24, 20, 16))
        y = 0
        for l in linhas:
            folha.paste(l, ((folha.width - l.width) // 2, y)); y += l.height
        destino = pasta / f'antes-depois-{situacao}-{leitura}.jpg'
        folha.save(destino, quality=80)
        print(destino, folha.size)
