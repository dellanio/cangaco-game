"""python tools/sertao/mascaras.py — os icones da HUD como mascara: o traco escuro da gravura fica opaco e o miolo claro fura.

Le public/sertao-novo/ui/{tab-*-premium,menu/subaba-*,menu/ferramenta-rua}.png e grava public/sertao-novo/ui/mascaras/mascara-<nome>.webp. A folha da HUD pinta por ela."""
from pathlib import Path

import numpy as np
from PIL import Image

UI = Path(__file__).resolve().parents[2] / 'public/sertao-novo/ui'
SAIDA = UI / 'mascaras'
SAIDA.mkdir(exist_ok=True)
for arq in [*sorted(UI.glob('tab-*-premium.png')), *sorted((UI / 'menu').glob('subaba-*.png')), UI / 'menu/ferramenta-rua.png']:
    im = np.asarray(Image.open(arq).convert('RGBA'), np.float32) / 255
    escuro = 1 - im[..., :3] @ np.array([.3, .59, .11], np.float32)
    alfa = np.clip((escuro - .35) / .3, 0, 1) * im[..., 3]
    fora = np.full((*alfa.shape, 4), 255, np.uint8); fora[..., 3] = (alfa * 255).astype(np.uint8)
    nome = arq.stem.replace('-premium', ''); Image.fromarray(fora).save(SAIDA / f'mascara-{nome}.webp', lossless=True)
    print(nome, im.shape[:2], round(float(alfa.mean()), 2))
