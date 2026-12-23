# K-TELA-ROTEIRO-DA-CAMPANHA — os retratos de quem fala: do quadro gerado (tools/sertao/arte/retratos-da-campanha/) ao arquivo do jogo.
# Corta no busto (a base do busto encosta na borda de baixo), reduz e grava com paleta. uso: python tools/sertao/retratos-da-campanha.py
from pathlib import Path
from PIL import Image

RAIZ = Path(__file__).resolve().parents[2]
ORIGEM = RAIZ / 'tools/sertao/arte/retratos-da-campanha'
SAIDA = RAIZ / 'public/sertao-novo/retratos-da-campanha'
LADO = 384
FOLGA = 24

SAIDA.mkdir(parents=True, exist_ok=True)
for nome in ('severino', 'esperanca', 'januaria', 'vicente', 'antonio'):
    im = Image.open(ORIGEM / f'{nome}.webp').convert('RGB')
    escuro = im.convert('L').point(lambda v: 255 if v < 110 else 0)
    x0, y0, x1, y1 = escuro.getbbox()
    lado = max(x1 - x0, y1 - y0) + FOLGA
    meio = (x0 + x1) // 2
    # a linha que fecha o busto embaixo fica de fora
    corte = (meio - lado // 2, y1 - 6 - lado, meio - lado // 2 + lado, y1 - 6)
    papel = Image.new('RGB', (lado, lado), im.getpixel((4, 4)))
    papel.paste(im.crop(corte), (0, 0))
    papel.resize((LADO, LADO), Image.LANCZOS).quantize(48).save(SAIDA / f'{nome}.png', optimize=True)
    print(nome, corte, (SAIDA / f'{nome}.png').stat().st_size)
