"""python tools/sertao/texturas.py [pasta das fontes] [--prova arquivo.png]

Monta as duas colunas de textura do sertao em `public/sertao-novo/texturas/`:
  materia-cor.webp     cor base em sRGB, uma camada de 512 x 512 abaixo da outra, na ordem de CAMADAS;
  materia-relevo.webp  normal (x, y) em RG e rugosidade em B, dados lineares.
As fontes entram quase repetiveis: aqui a borda e costurada, o tom medio vai para a paleta e o relevo sai da propria cor.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter

L = 512
# nome: (fonte, cor media da paleta, contraste, saturacao, forca do relevo, faixa de rugosidade)
CAMADAS = [
    ('terra', 'chao-terra', '#927552', 0.80, 0.9, 0.9, (0.86, 0.95)),
    ('lama', 'chao-lama', '#675745', 0.85, 0.9, 0.8, (0.42, 0.75)),
    ('areia', 'chao-areia', '#BCAB89', 0.75, 0.9, 0.6, (0.88, 0.95)),
    ('capim', 'chao-capim', '#81845D', 0.85, 0.62, 1.2, (0.85, 0.95)),
    ('pedra', 'chao-pedra', '#908D80', 0.85, 0.9, 1.2, (0.70, 0.88)),
    ('estrada', 'chao-estrada', '#C4B497', 0.80, 0.9, 0.9, (0.82, 0.93)),
    ('taipa', 'parede-taipa', '#A5794F', 0.80, 0.9, 1.1, (0.84, 0.95)),
    ('cal', 'parede-cal', '#DAC9A7', 0.70, 0.85, 0.7, (0.80, 0.92)),
    ('pedra_seca', 'parede-pedra', '#908D80', 1.0, 0.9, 1.6, (0.74, 0.92)),
    ('tabua', 'madeira-tabua', '#6E4E37', 1.0, 0.9, 1.3, (0.58, 0.80)),
    ('tronco', 'madeira-tronco', '#66523F', 0.95, 0.85, 1.5, (0.70, 0.88)),
    ('telha', 'telha', '#A45039', 0.75, 0.75, 0.6, (0.62, 0.84)),
    ('palha', 'palha', '#B89155', 0.95, 0.9, 1.4, (0.78, 0.95)),
    ('folha', 'folhagem', '#6E7B45', 0.95, 0.72, 1.4, (0.62, 0.85)),
    ('pano', None, '#BCBCBC', 1.0, 1.0, 1.0, (0.86, 0.94)),
    ('metal', None, '#87939A', 1.0, 1.0, 0.5, (0.30, 0.45)),
    ('couro', None, '#6B4A38', 1.0, 1.0, 0.8, (0.55, 0.75)),
    ('liso', None, '#BCBCBC', 1.0, 1.0, 0.35, (0.78, 0.92)),
    ('ramo', None, '#6E7B45', 1.0, 1.0, 1.0, (0.7, 0.8)),
]


def para_linear(c):
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def para_srgb(c):
    c = np.clip(c, 0, 1)
    return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)


def hexa(h):
    return para_linear(np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)]) / 255)


def ruido(semente, sigma_x, sigma_y):
    """Ruido que fecha nas bordas, de media 0 e desvio 1."""
    r = gaussian_filter(np.random.default_rng(semente).normal(size=(L, L)), (sigma_y, sigma_x), mode='wrap')
    return (r - r.mean()) / r.std()


def proprias(nome):
    """As materias miudas, sem fonte pintada: tecido, metal, couro e o liso que recebe tinta."""
    y, x = np.mgrid[0:L, 0:L] / L * 2 * np.pi
    if nome == 'pano':
        trama = np.sin(x * 48) * 0.5 + np.sin(y * 48) * 0.5
        h = 0.5 + 0.05 * trama + 0.012 * ruido(1, 14, 14)
    elif nome == 'metal':
        h = 0.5 + 0.02 * ruido(2, 22, 0.8) + 0.03 * ruido(3, 26, 26)
    elif nome == 'couro':
        h = 0.5 + 0.035 * ruido(4, 3, 3) + 0.03 * ruido(5, 22, 22)
    else:
        h = 0.5 + 0.012 * ruido(6, 1.4, 1.4) + 0.016 * ruido(7, 18, 18)
    return np.repeat(np.clip(h, 0, 1)[..., None], 3, axis=2)


def costurar(a, faixa=0.14):
    """Fecha a repeticao misturando a imagem com ela mesma deslocada de meia volta, so junto da borda."""
    n = a.shape[0]
    for eixo in (0, 1):
        d = np.roll(a, n // 2, axis=eixo)
        t = np.arange(n) / n
        borda = np.minimum(t, 1 - t) / faixa
        p = np.clip(borda, 0, 1)
        p = p * p * (3 - 2 * p)
        p = p.reshape((n, 1, 1) if eixo == 0 else (1, n, 1))
        # a mistura apaga contraste; a raiz devolve a energia do detalhe
        ma, md = gaussian_filter(a, (n / 16, n / 16, 0), mode='wrap'), gaussian_filter(d, (n / 16, n / 16, 0), mode='wrap')
        a = ma * p + md * (1 - p) + ((a - ma) * np.sqrt(p) + (d - md) * np.sqrt(1 - p))
    return np.clip(a, 0, 1)


def aplainar(a, sigma):
    """Tira a mancha grande de luz que denuncia a repeticao."""
    baixa = gaussian_filter(a, (sigma, sigma, 0), mode='wrap')
    return np.clip(a - 0.75 * (baixa - baixa.mean((0, 1))), 0, 1)


def ramos(media):
    """Quatro recortes de folhagem numa camada: ramo cheio, ramo ralo, tufo de capim e folha de palmeira.

    O recorte vai no verde do relevo (a normal fica no vermelho e no azul): o canvas do navegador perde a cor sob alfa zero.
    """
    k, q = 4, L // 2
    sorte = np.random.default_rng(11)
    cor, rel = np.zeros((L, L, 3)), np.zeros((L, L, 3))
    base = para_srgb(hexa(media))

    def folha(p, c, larg, ang, claro, tomb, veio=True):
        """Uma folha de ponta: `ang` e o rumo, `tomb` o quanto ela vira para o lado da luz."""
        d, n = np.array([np.cos(ang), np.sin(ang)]), np.array([-np.sin(ang), np.cos(ang)])
        perfil = [(0, 0), (.18, .30), (.42, .50), (.68, .40), (.88, .17), (1, 0)]
        esq = [tuple(p + d * c * u + n * larg * v) for u, v in perfil]
        dir_ = [tuple(p + d * c * u - n * larg * v) for u, v in perfil]
        tinta = base * claro * np.array([1 + .10 * tomb, 1, 1 - .14 * tomb])
        for lado, s in ((esq, 1), (dir_, -1)):
            t = np.clip(tinta * (1 + .13 * s * np.sign(n[1] or 1) * -1), 0, 1)
            pincel.polygon(lado, fill=tuple(int(x * 255) for x in t))
            nx, ny = n * s * .34 + d * .22 * tomb
            mapa.polygon(lado, fill=(int((nx * .5 + .5) * 255), 255, int((-ny * .5 + .5) * 255)))
        if veio: pincel.line([tuple(p), tuple(p + d * c * .85)], fill=tuple(int(min(1, x * 1.28) * 255) for x in tinta), width=max(1, int(k * .5)))

    def haste(a, b, w):
        pincel.line([tuple(a), tuple(b)], fill=(96, 78, 58), width=int(w))
        mapa.line([tuple(a), tuple(b)], fill=(128, 255, 128), width=int(w))

    for i in range(4):
        n = q * k
        fundo, chapa = Image.new('RGB', (n, n), tuple(int(x * 200) for x in base)), Image.new('RGB', (n, n), (128, 0, 128))
        pincel, mapa = ImageDraw.Draw(fundo), ImageDraw.Draw(chapa)
        meio = np.array([n / 2, n / 2])
        if i == 0:
            # de dentro para fora e do escuro para o claro: a folha de cima cobre a de baixo
            for j in range(135):
                r = (1 - j / 135) ** .62 * .40 * n * sorte.uniform(.85, 1.05)
                a = j * 2.39996 + sorte.uniform(-.3, .3)
                p = meio + r * np.array([np.cos(a), np.sin(a)])
                rumo = a + sorte.uniform(-1.0, 1.0)
                folha(p - .05 * n * np.array([np.cos(rumo), np.sin(rumo)]), n * sorte.uniform(.095, .135), n * sorte.uniform(.062, .080), rumo, .62 + .62 * j / 135 + sorte.uniform(-.10, .10), sorte.uniform(-1, 1))
        elif i == 1:
            for j in range(11):
                a = j * 2 * np.pi / 11 + sorte.uniform(-.2, .2)
                fim = meio + n * sorte.uniform(.33, .44) * np.array([np.cos(a), np.sin(a)])
                haste(meio, fim, k * 1.4)
                for u in np.linspace(.22, 1, 8):
                    for s in (-1, 1):
                        p = meio + (fim - meio) * u
                        folha(p, n * .075 * sorte.uniform(.8, 1.15), n * .046, a + s * 1.05, sorte.uniform(.80, 1.22), sorte.uniform(-1, 1))
        elif i == 2:
            pe = np.array([n / 2, n * .97])
            for j in range(34):
                a = -np.pi / 2 + (sorte.uniform(-1, 1)) * .78
                c = n * sorte.uniform(.45, .92) * (1 - .30 * abs(a + np.pi / 2))
                p0 = pe + np.array([(a + np.pi / 2) * n * .16, 0])
                curva = np.sign(a + np.pi / 2) * n * sorte.uniform(.0, .10)
                pts = [p0 + np.array([np.cos(a), np.sin(a)]) * c * u + np.array([curva * u * u, n * .05 * u ** 3]) for u in np.linspace(0, 1, 7)]
                w = [n * .013 * (1 - (u / 6) ** 2.2) + 1 for u in range(7)]
                claro = .62 + .60 * j / 34
                pol = [(x - ww, y) for (x, y), ww in zip(pts, w)] + [(x + ww, y) for (x, y), ww in reversed(list(zip(pts, w)))]
                pincel.polygon(pol, fill=tuple(int(np.clip(x * claro * m, 0, 1) * 255) for x, m in zip(base, (1.14, 1.04, .84))))
                mapa.polygon(pol, fill=(int(128 + 60 * np.sin(a * 2)), 255, 150))
        else:
            haste(np.array([n / 2, n * .98]), np.array([n / 2, n * .10]), k * 2.2)
            for u in np.linspace(.04, .97, 30):
                for s in (-1, 1):
                    p = np.array([n / 2, n * (.95 - .82 * u)])
                    folha(p, n * (.40 * np.sin(np.pi * min(1, u * .86 + .12)) + .03), n * .026, -np.pi / 2 + s * (1.20 - .55 * u), sorte.uniform(.78, 1.20), s * .3, False)
        y, x = (i // 2) * q, (i % 2) * q
        cor[y:y + q, x:x + q] = np.asarray(fundo.resize((q, q), Image.LANCZOS)) / 255
        rel[y:y + q, x:x + q] = np.asarray(chapa.resize((q, q), Image.LANCZOS)) / 255
    # a cor escorre para fora do recorte, para a borda reduzida nao puxar o fundo
    dentro = rel[..., 1] > .6
    peso, soma = gaussian_filter(dentro.astype(float), 5), np.stack([gaussian_filter(cor[..., c] * dentro, 5) for c in range(3)], 2)
    cor = np.where(dentro[..., None], cor, np.where(peso[..., None] > 1e-3, soma / np.maximum(peso, 1e-3)[..., None], base))
    c = para_linear(cor)
    c *= hexa(media) / c[dentro].mean(0)
    return para_srgb(c), rel


def camada(fontes, nome, fonte, media, contraste, saturacao, forca, rugosa):
    if nome == 'ramo': return ramos(media)
    if fonte is None:
        a = proprias(nome)
    else:
        im = Image.open(fontes / f'{fonte}.webp').convert('RGB')
        lado = min(im.size)
        im = im.crop(((im.width - lado) // 2, (im.height - lado) // 2, (im.width + lado) // 2, (im.height + lado) // 2))
        a = np.asarray(im.resize((L, L), Image.LANCZOS), dtype=np.float64) / 255
        # telha e palha ja saem em fiadas: a costura larga borraria a fiada
        a = costurar(a, 0.05 if nome in ('telha', 'tabua') else 0.14)
        a = aplainar(a, L / 7)
    luz = a @ np.array([0.2126, 0.7152, 0.0722])
    alto = luz - gaussian_filter(luz, L / 10, mode='wrap')
    c = para_linear(a)
    cinza = (c @ np.array([0.2126, 0.7152, 0.0722]))[..., None]
    c = cinza + (c - cinza) * saturacao
    m = c.mean((0, 1))
    c = hexa(media) * (1 + (c / m - 1) * contraste)
    c = np.clip(c, 0.004, 1)
    c *= hexa(media) / c.mean((0, 1))
    h = gaussian_filter(alto, 0.8, mode='wrap')
    dx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * 6 * forca
    dy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * 6 * forca
    k = 1 / np.sqrt(dx * dx + dy * dy + 1)
    # v cresce para cima na textura e a imagem cresce para baixo
    normal = np.stack([-dx * k, dy * k], 2)
    t = np.clip(0.5 - alto / (4 * alto.std() + 1e-6), 0, 1)
    r = rugosa[0] + (rugosa[1] - rugosa[0]) * t
    relevo = np.concatenate([normal * 0.5 + 0.5, r[..., None]], 2)
    return para_srgb(c), relevo


def main():
    fontes = Path(sys.argv[1]) if len(sys.argv) > 1 and not sys.argv[1].startswith('--') else Path(__file__).resolve().parent / 'arte' / 'texturas'
    saida = Path(__file__).resolve().parents[2] / 'public' / 'sertao-novo' / 'texturas'
    saida.mkdir(parents=True, exist_ok=True)
    cores, relevos = [], []
    for item in CAMADAS:
        c, r = camada(fontes, *item)
        cores.append(c)
        relevos.append(r)
    foto = lambda xs: Image.fromarray((np.concatenate(xs, 0) * 255 + 0.5).astype(np.uint8))
    foto(cores).save(saida / 'materia-cor.webp', quality=88, method=4)
    foto(relevos).save(saida / 'materia-relevo.webp', quality=92, method=4)
    for f in sorted(saida.iterdir()): print(f.name, f.stat().st_size)
    if '--prova' in sys.argv:
        # cada camada repetida 2 x 2: e onde a emenda aparece
        n, cols = 330, 6
        lin = -(-len(cores) // cols)
        folha = Image.new('RGB', (n * cols, n * lin))
        for i, c in enumerate(cores):
            im = Image.fromarray((np.tile(c, (2, 2, 1)) * 255).astype(np.uint8)).resize((n - 6, n - 6), Image.LANCZOS)
            folha.paste(im, (i % cols * n, i // cols * n))
        folha.save(sys.argv[sys.argv.index('--prova') + 1])


main()
