"""Comparação sprite × HP-C a 73 e 48 px (alfa total normalizado, LANCZOS) ampliada 5× vizinho-mais-próximo, fundo areia. Uso: python scripts/v2c2-pair48.py <sheet-dir pianco34> <saida.png>"""
import sys
import numpy as np
from PIL import Image, ImageDraw
SHEET, OUT = sys.argv[1], sys.argv[2]
REF = "../20-spec/design/sprite-reference/axe_fighter-parado-%s-0000.png"
FR = SHEET + "/rgb-%s-parado-00.png"
def crop(im):
    a = np.array(im.getchannel("A")) >= 128; ys, xs = np.nonzero(a); return im.crop((xs.min(), ys.min(), xs.max() + 1, ys.max() + 1))
def norm(im, H):
    k = H / im.height; return im.resize((max(1, round(im.width * k)), H), Image.LANCZOS)
SAND = (201, 151, 75); sc = 5
out = Image.new("RGB", (1500, 665), (40, 30, 25)); dr = ImageDraw.Draw(out); y = 20; xmax = 0
for H in (73, 48):
    x = 10
    for d in ("S", "SE"):
        for lab, path in (("sprite %s %dpx" % (d, H), REF % d.lower()), ("HP-C %s %dpx" % (d, H), FR % d)):
            im = norm(crop(Image.open(path).convert("RGBA")), H)
            bg = Image.new("RGBA", im.size, SAND + (255,)); bg.alpha_composite(im)
            big = bg.convert("RGB").resize((im.width * sc, im.height * sc), Image.NEAREST)
            out.paste(big, (x, y + 14)); dr.text((x, y), lab, fill=(237, 227, 208)); x += big.width + 16
    xmax = max(xmax, x); y += H * sc + 30
out.crop((0, 0, xmax, y)).save(OUT)
