"""python tools/sertao/capa.py <desenho.png> — o acabamento da capa do menu: brilho e raios do sol, cor, o lado do menu mais escuro, e o JPEG.

Grava public/sertao-novo/ui/menu/capa.jpg. O desenho vem de tools/sertao/blender/gerar_capa.py."""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

SOL = (.47, .11)  # onde ele esta no quadro
im = Image.open(sys.argv[1]).convert('RGB'); L, A = im.size
c = np.asarray(im, np.float32) / 255
y, x = np.mgrid[0:A, 0:L].astype(np.float32); dx, dy = (x / L - SOL[0]) * L / A, y / A - SOL[1]; d = np.hypot(dx, dy); a = np.arctan2(dy, dx)
# raios largos e macios, que so descem
sorte = np.random.default_rng(3); raios = sum(np.sin(a * f + sorte.uniform(0, 6.28)) * w for f, w in ((9, .5), (17, .35), (29, .25))); raios = np.clip(raios, 0, 1) * np.clip(dy * 5, 0, 1) * np.exp(-d * 2.1)
luz = (.62 * np.exp(-(d / .20) ** 1.3) + .30 * np.exp(-d * 2.4) + .20 * raios)[..., None] * np.array([1, .72, .36], np.float32)
c = 1 - (1 - c) * (1 - np.clip(luz, 0, 1))
cinza = (c @ np.array([.3, .59, .11], np.float32))[..., None]; c = cinza + (c - cinza) * 1.28
c = np.clip(c, 0, 1); c = c * c * (3 - 2 * c) * .35 + c * .65
# o lado do menu (a pagina ainda escurece por cima)
k = np.clip((x / L - .17) / .27, 0, 1); veu = (.42 * (1 - k * k * (3 - 2 * k)))[..., None]; c = c * (1 - veu) + np.array([.085, .050, .030], np.float32) * veu
saida = Path(__file__).resolve().parents[2] / 'public/sertao-novo/ui/menu/capa.jpg'
c += np.random.default_rng(1).normal(0, .004, c.shape)
for q in range(88, 60, -3):
    Image.fromarray((np.clip(c, 0, 1) * 255).astype('uint8')).save(saida, quality=q, progressive=True, optimize=True)
    if saida.stat().st_size <= 590_000: break
print(saida, im.size, q, saida.stat().st_size)
