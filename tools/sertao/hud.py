# K-TELA-PELE-DE-CORDEL — a pele do HUD do sertao novo, das gravuras (tools/sertao/arte/hud/*.webp) e de tabua, papel e quadro feitos aqui.
# Nada vem de assets/sprites: cada arquivo tem o nome que `src/ui/estilo.css` pede, e o tamanho e o do lugar dele na tela, em dobro.
#   python tools/sertao/hud.py [--prancha saida.png]
import sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

RAIZ = Path(__file__).resolve().parents[2]
ORIGEM = RAIZ / 'tools/sertao/arte/hud'
SAIDA = RAIZ / 'public/sertao-novo/ui'
TINTA, PAPEL = np.array([26, 20, 16.0]), np.array([237, 227, 208.0])
acaso = np.random.default_rng(1930)


def cor(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)


def gravura(nome):
    """Quanto de tinta ha em cada ponto (0 a 1), sem o papel vazio em volta."""
    im = np.asarray(Image.open(ORIGEM / f'{nome}.webp').convert('L'), float)
    t = np.clip((200 - im) / 130, 0, 1)
    linhas, colunas = np.where(t.max(axis=1) > 0.5)[0], np.where(t.max(axis=0) > 0.5)[0]
    return t[linhas[0]:linhas[-1] + 1, colunas[0]:colunas[-1] + 1]


def cabe(t, largo, alto, folga=0.0, encosta=(0.5, 0.5)):
    """A gravura inteira dentro do quadro, sem deformar; `encosta` diz para que lado ela se apoia."""
    lw, la = largo * (1 - 2 * folga), alto * (1 - 2 * folga)
    k = min(lw / t.shape[1], la / t.shape[0])
    w, h = max(1, round(t.shape[1] * k)), max(1, round(t.shape[0] * k))
    pequena = np.asarray(Image.fromarray((t * 255).astype('uint8')).resize((w, h), Image.LANCZOS), float) / 255
    quadro = np.zeros((alto, largo))
    x, y = round((largo - w) * encosta[0]), round((alto - h) * encosta[1])
    quadro[y:y + h, x:x + w] = pequena
    return quadro


def dentro(t):
    """O que a tinta cerca: tudo menos o papel ligado a borda."""
    # a copia e precisa: a imagem feita do vetor e so de leitura, e o balde de tinta pintaria outra
    papel = Image.fromarray(np.where(np.pad(t, 1) > 0.35, 255, 0).astype('uint8')).copy()
    ImageDraw.floodfill(papel, (0, 0), 128)
    return (np.asarray(papel)[1:-1, 1:-1] != 128).astype(float)


def pintar(t, tinta=TINTA, papel=None, fundo=None):
    """So a tinta (o resto transparente) ou, com `papel`, tambem o que ela cerca."""
    base = np.zeros((*t.shape, 4))
    base[..., :3] = tinta
    base[..., 3] = t
    if papel is not None:
        cheio = dentro(t) if fundo is None else fundo
        cheio = np.asarray(Image.fromarray((cheio * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.6)), float) / 255
        base[..., :3] = papel + (tinta - papel) * t[..., None]
        base[..., 3] = np.maximum(t, cheio)
    return Image.fromarray(np.round(base * [1, 1, 1, 255]).clip(0, 255).astype('uint8'), 'RGBA')


def gravar(nome, im, **mais):
    destino = SAIDA / nome
    destino.parent.mkdir(parents=True, exist_ok=True)
    im.save(destino, optimize=True, **mais)
    feitos.append(nome)


def ruido(alto, largo, grao, enrola=True):
    """Ruido liso que emenda nas bordas."""
    r = acaso.random((max(2, round(alto / grao[0])), max(2, round(largo / grao[1]))))
    if enrola: r = np.pad(r, 2, mode='wrap')
    im = Image.fromarray((r * 255).astype('uint8'))
    k = (alto / (r.shape[0] - 4), largo / (r.shape[1] - 4)) if enrola else (alto / r.shape[0], largo / r.shape[1])
    im = np.asarray(im.resize((round(r.shape[1] * k[1]), round(r.shape[0] * k[0])), Image.BICUBIC), float) / 255
    if enrola: im = im[round(2 * k[0]):round(2 * k[0]) + alto, round(2 * k[1]):round(2 * k[1]) + largo]
    return im


def talho(mascara, forca=1.3, grao=5):
    """A borda cortada a goiva: a forma lisa ganha entalhes pequenos e fica com duas cores so."""
    m = np.asarray(Image.fromarray((mascara * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(forca)), float) / 255
    n = ruido(*m.shape, (grao, grao), False)
    return np.clip((m + (n - 0.5) * 0.55 - 0.5) * 6 + 0.5, 0, 1)


def quadro(largo, alto, borda, vazio=True, dupla=True):
    im = Image.new('L', (largo, alto), 0)
    d = ImageDraw.Draw(im)
    d.rectangle((2, 2, largo - 3, alto - 3), fill=255)
    d.rectangle((2 + borda, 2 + borda, largo - 3 - borda, alto - 3 - borda), fill=0)
    if dupla:
        f = borda + 4
        d.rectangle((f + 2, f + 2, largo - 3 - f, alto - 3 - f), outline=255, width=2)
    return talho(np.asarray(im, float) / 255)


# ------------------------------------------------------------------ madeira e papel
def tabua(largo, alto, claro, escuro, tabuas):
    """Tabuas deitadas: cada uma com o tom dela, veios longos cortados a goiva e a fresta embaixo."""
    y = np.arange(alto)
    n = np.minimum((y * tabuas) // alto, tabuas - 1)
    tom = acaso.random(tabuas)[n][:, None] * 0.35 + 0.25
    onda = ruido(alto, largo, (alto / tabuas / 5, largo / 2.0))
    veio = ruido(alto, largo, (1.6, largo / 3.0))
    v = tom + (onda - 0.5) * 0.5
    im = escuro + (claro - escuro) * np.clip(v, 0, 1)[..., None]
    risco = np.clip((veio - 0.62) * 9, 0, 1) * 0.62
    fresta = np.zeros(alto); passo = alto / tabuas
    for k in range(tabuas): fresta[int(k * passo)] = 0.95; fresta[(int(k * passo) + 1) % alto] = 0.5
    t = np.maximum(risco, fresta[:, None])[..., None]
    return Image.fromarray((im * (1 - t) + TINTA * 0.55 * t).clip(0, 255).astype('uint8'), 'RGB')


def grao():
    """O papel: fibra e pinta de tinta, quase nada, transparente para valer sobre qualquer cor de papel."""
    t = np.zeros((64, 64, 4)); t[..., :3] = cor('#5a3f2b')
    fibra = np.clip((ruido(64, 64, (1.4, 7)) - 0.66) * 3, 0, 1) * 0.16
    pinta = (acaso.random((64, 64)) > 0.991) * 0.22
    mancha = np.clip(ruido(64, 64, (20, 20)) - 0.5, 0, 1) * 0.10
    t[..., 3] = np.maximum(np.maximum(fibra, pinta), mancha)
    return Image.fromarray((t * [1, 1, 1, 255]).round().astype('uint8'), 'RGBA')


# ------------------------------------------------------------------ o letreiro
# cada letra num quadro de 5 x 7: barras (x0, y0, x1, y1) e hastes inclinadas (x0, y0, x1, y1, grossura)
B = 1.55
LETRAS = {
    'P': [(0.4, 0, 0.4 + B, 7), (0, 0, 2.4, 1), (0, 6, 2.4, 7), ('anel', 0.9, 0, 4.9, 4.2)],
    'I': [(0.8, 0, 0.8 + B, 7), (0, 0, 3.15, 1), (0, 6, 3.15, 7)],
    'A': [('v', 2.6, 0, 0.7, 7, B), ('v', 2.6, 0, 4.5, 7, B), (1.3, 4.1, 4.0, 5.1), (-0.2, 6, 2.0, 7), (3.2, 6, 5.4, 7), (1.6, 0, 3.4, 1)],
    'N': [(0.4, 0, 0.4 + 1.3, 7), (3.7, 0, 3.7 + 1.3, 7), ('v', 1.1, 0.2, 4.3, 6.8, 1.6), (-0.1, 0, 1.6, 1), (-0.1, 6, 2.2, 7), (3.2, 0, 5.5, 1)],
    'C': [('arco', 0, 0, 5, 7), (3.7, 0.3, 4.8, 2.5)],
    'O': [('anel', 0, 0, 5.2, 7)],
    'F': [(0.4, 0, 0.4 + B, 7), (0, 0, 4.7, 1.1), (0, 6, 2.6, 7), (1.6, 3, 3.6, 4), (3.7, 0, 4.7, 2.2)],
    'E': [(0.4, 0, 0.4 + B, 7), (0, 0, 4.7, 1.1), (0, 5.9, 4.8, 7), (1.6, 3, 3.6, 4), (3.7, 0, 4.7, 2.1), (3.8, 4.9, 4.8, 7)],
    'R': [(0.4, 0, 0.4 + B, 7), (0, 0, 2.4, 1), (0, 6, 2.5, 7), ('anel', 0.9, 0, 4.8, 4), ('v', 2.6, 3.7, 4.4, 6.9, B), (3.6, 6, 5.5, 7)],
    'M': [(0.4, 0, 1.7, 7), (5.0, 0, 6.3, 7), ('v', 1.1, 0.2, 3.35, 5, 1.5), ('v', 5.6, 0.2, 3.35, 5, 1.5), (-0.1, 6, 2.2, 7), (4.5, 6, 6.8, 7), (-0.1, 0, 1.6, 1), (5.1, 0, 6.8, 1)],
    'D': [(0.4, 0, 0.4 + B, 7), (0, 0, 2.6, 1), (0, 6, 2.6, 7), ('anel', 0.2, 0, 5.2, 7)],
    'U': [(0.5, 0, 0.5 + B, 4.6), (3.6, 0, 3.6 + 1.3, 4.6), ('fundo', 0.5, 2.0, 4.9, 7), (-0.1, 0, 2.6, 1), (3.0, 0, 5.4, 1)],
}
LARGO = {'I': 3.2, 'M': 6.8, 'N': 5.5, 'A': 5.2, 'R': 5.4}


def escrever(texto, alto, espaco=0.55, acento=()):
    """Uma linha de letra gorda de serifa reta, cortada a goiva. Devolve quanto de tinta ha em cada ponto."""
    k = alto / 7
    larguras = [LARGO.get(c, 5.0) if c != ' ' else 2.6 for c in texto]
    total = round((sum(larguras) + espaco * (len(texto) - 1)) * k + 8)
    im = Image.new('L', (total, round(alto * 1.42) + 8), 0); d = ImageDraw.Draw(im)
    x0, y0 = 4.0, alto * 0.42 + 4
    for i, (c, w) in enumerate(zip(texto, larguras)):
        X, Y = (lambda x: x0 + x * k), (lambda y: y0 + y * k)
        for p in LETRAS.get(c, []):
            if p[0] == 'anel' or p[0] == 'arco' or p[0] == 'fundo':
                _, a, b, e, f = p
                g = B * k
                caixa = (X(a), Y(b), X(e), Y(f)); miolo = (X(a) + g, Y(b) + k, X(e) - g, Y(f) - k)
                m = Image.new('L', im.size, 0); q = ImageDraw.Draw(m)
                q.ellipse(caixa, fill=255); q.ellipse(miolo, fill=0)
                if p[0] == 'arco': q.rectangle((X(3.2), Y(2.5), X(5.4), Y(4.9)), fill=0)
                if p[0] == 'fundo': q.rectangle((X(a) - 2, Y(b) - 2, X(e) + 2, Y(4.5)), fill=0)
                if c == 'D' : q.rectangle((X(a) - 2, Y(b) - 2, X(0.4), Y(f) + 2), fill=0)
                im.paste(255, mask=m)
            elif p[0] == 'v':
                _, a, b, e, f, g = p
                d.polygon([(X(a - g / 2), Y(b)), (X(a + g / 2), Y(b)), (X(e + g / 2), Y(f)), (X(e - g / 2), Y(f))], fill=255)
            else: d.rectangle((X(p[0]), Y(p[1]), X(p[2]), Y(p[3])), fill=255)
        if i in acento: d.polygon([(X(2.0), Y(-0.7)), (X(3.3), Y(-0.7)), (X(4.5), Y(-2.5)), (X(2.9), Y(-2.5))], fill=255)
        x0 += (w + espaco) * k
    return talho(np.asarray(im, float) / 255, max(0.6, alto / 60), max(3, alto / 16))


def letreiro():
    """O brasao a esquerda, o nome gordo e o subtitulo, numa placa de papel cortado."""
    L, A = 1008, 336
    placa = Image.new('L', (L, A), 0); d = ImageDraw.Draw(placa)
    d.polygon([(10, 26), (L - 14, 12), (L - 26, A - 22), (22, A - 10)], fill=255)
    fora = talho(np.asarray(placa, float) / 255, 3, 14)
    miolo = np.asarray(Image.fromarray((fora * 255).astype('uint8')).filter(ImageFilter.MinFilter(15)), float) / 255
    t = fora - miolo
    def por(g, x, y): t[y:y + g.shape[0], x:x + g.shape[1]] = np.maximum(t[y:y + g.shape[0], x:x + g.shape[1]], g)
    por(cabe(gravura('brasao'), 270, 278), 34, 30)
    nome = escrever('PIANCO', 150, acento=(5,)); nome = cabe(nome, 640, 190, 0, (0.5, 1))
    por(nome, 322, 26)
    sub = cabe(escrever('FERRO E MANDACARU', 60, 0.9), 640, 62)
    por(sub, 322, 240)
    im = pintar(t, TINTA, cor('#ead3a1'), fora)
    # o nome em telha com a sombra de tinta: a segunda cor da gravura
    cheio = np.asarray(im, float).copy()
    telha = np.zeros((A, L)); telha[26:26 + nome.shape[0], 322:322 + nome.shape[1]] = nome
    sombra = np.roll(np.roll(telha, 5, axis=0), 5, axis=1)
    base = cheio[..., :3]
    limpo = (cor('#ead3a1') + (TINTA - cor('#ead3a1')) * np.clip(t - telha, 0, 1)[..., None])
    limpo = limpo + (TINTA - limpo) * sombra[..., None]
    cheio[..., :3] = limpo + (cor('#a83a1c') - limpo) * telha[..., None]
    return Image.fromarray(cheio.clip(0, 255).astype('uint8'), 'RGBA')


feitos = []
if __name__ == '__main__':
    BARRO = cor('#a8472a')
    gravar('resource-plank.png', tabua(504, 192, cor('#4a2f1f'), cor('#26180f'), 6))
    gravar('parchment-grain.png', grao())
    gravar('logo-pianco-completo.png', letreiro())
    # as quatro abas, as quatro divisoes do Construir, a rua e a campanha
    for nome, de in {'tab-construir-premium': 'construir', 'tab-distribuicao-premium': 'distribuicao', 'tab-estatisticas-premium': 'estatisticas', 'tab-opcoes-premium': 'opcoes',
                     'menu/subaba-vila': 'vila', 'menu/subaba-comer': 'comida', 'menu/subaba-materia': 'materia', 'menu/subaba-guerra': 'guerra',
                     'menu/ferramenta-rua': 'rua', 'menu/campanha': 'campanha'}.items():
        gravar(f'{nome}.png', pintar(cabe(gravura(de), 96, 96, 0.03), papel=PAPEL if nome.startswith('tab-') or 'rua' in nome else None))
    gravar('tab-cadeado.png', pintar(cabe(gravura('cadeado'), 48, 48)))
    # os recursos da aba Estatisticas: a mesma peca fotografada do modelo que o resto do jogo mostra
    for nome, de in {'hud-gold': 'gold', 'hud-timber': 'timber', 'hud-stone': 'stone', 'hud-comida': 'loaves'}.items():
        gravar(f'{nome}.png', Image.open(RAIZ / f'public/sertao-novo/icones-mercadorias/{de}.webp').convert('RGBA').resize((48, 48), Image.LANCZOS))
    gravar('hud-populacao.png', pintar(cabe(gravura('gente'), 48, 48), papel=cor('#d9ae6c')))
    # quadros
    gravar('build-icon-frame.png', pintar(quadro(128, 128, 5)))
    trava = quadro(128, 128, 5); lin = np.add.outer(np.arange(128), np.arange(128)) % 18 < 4
    trava[14:-14, 14:-14] = np.maximum(trava[14:-14, 14:-14], talho(lin.astype(float), 0.8, 4)[14:-14, 14:-14] * 0.35)
    gravar('locked-icon-frame.png', pintar(trava))
    cartao = quadro(332, 486, 7)
    gravar('menu/cartao.png', pintar(cartao, cor('#6b4226')))
    for nome, fundo in {'tab-idle': cor('#ead3a1'), 'tab-active': BARRO}.items():
        q = quadro(192, 192, 9); cheio = np.zeros((192, 192)); cheio[4:-4, 4:-4] = 1
        gravar(f'{nome}.png', pintar(q, TINTA, fundo, cheio))
    # a moldura do minimapa: tabua com o vao do mapa
    L, A = 504, 256
    tab = tabua(L, A, cor('#7a5232'), cor('#4a2f1c'), 7).convert('RGBA'); m = np.asarray(tab, float).copy()
    vao = np.zeros((A, L)); vao[20:-20, 20:-20] = 1
    fio = np.maximum(quadro(L, A, 5, dupla=False), np.pad(quadro(L - 28, A - 28, 5, dupla=False), 14))
    m[..., :3] += (TINTA - m[..., :3]) * fio[..., None]
    m[..., 3] = 255 * (1 - vao * (1 - fio))
    gravar('minimap-frame.png', Image.fromarray(m.clip(0, 255).astype('uint8'), 'RGBA'))
    enfeite = cabe(gravura('enfeite'), 140, 288, 0.02)
    gravar('menu/enfeite-minimapa-esquerdo.png', pintar(enfeite, papel=cor('#c9974b')))
    gravar('menu/enfeite-minimapa-direito.png', pintar(enfeite[:, ::-1], papel=cor('#c9974b')))
    gravar('minimap-compass-panel.png', pintar(cabe(gravura('enfeite'), 64, 160, 0.04), papel=cor('#c9974b')))
    # faixas
    gravar('divider.png', pintar(cabe(gravura('divisor'), 504, 96), cor('#c9974b')))
    gravar('menu/divisor-mandacaru.png', pintar(cabe(gravura('divisor'), 870, 74), cor('#c9974b')))
    gravar('menu/titulo-mandacaru.png', pintar(cabe(gravura('ramo'), 188, 84), cor('#6b2412')))
    gravar('menu/cidade.png', pintar(cabe(gravura('cidade'), 1134, 351, 0, (0.5, 1)), cor('#5a2c18')))
    # o rodape: a tabua com o sol
    pe = np.asarray(tabua(1156, 142, cor('#6b4428'), cor('#43291a'), 3).convert('RGB'), float)
    sol = cabe(gravura('sol'), 1156, 142, 0.06, (0.5, 1))
    pe += (cor('#e0a94e') - pe) * sol[..., None]
    fio = quadro(1156, 142, 6, dupla=False)
    gravar('menu/rodape-sol.png', Image.fromarray((pe + (TINTA - pe) * fio[..., None]).clip(0, 255).astype('uint8'), 'RGB'))
    # o relogio do sol: o disco entalhado, cada quarto com a tinta da estacao, e o ponteiro
    disco = cabe(gravura('mostrador'), 288, 288, 0.01)
    yy, xx = np.mgrid[0:288, 0:288] - 143.5
    papel = np.where(((xx > 0) & (yy <= 0))[..., None], cor('#a9bfae'), np.where((xx > 0)[..., None], cor('#dcc58f'), np.where((yy > 0)[..., None], cor('#e0a35c'), cor('#c8cbb0'))))
    gravar('clima/relogio-mostrador.png', pintar(disco, TINTA, papel))
    p = gravura('ponteiro'); p = cabe(p, 60, 118, 0, (0.5, 1))
    agulha = np.zeros((288, 288)); botao = 13
    agulha[144 + botao - 118:144 + botao, 114:174] = p
    gravar('clima/relogio-ponteiro.png', pintar(agulha, cor('#8c2413')))
    # o jornal
    jornal = np.ones((1024, 1536, 1)) * cor('#eadcb8')
    jornal -= (np.clip(ruido(1024, 1536, (90, 120), False) - 0.45, 0, 1) * 34)[..., None]
    jornal -= (np.clip(ruido(1024, 1536, (3, 26), False) - 0.7, 0, 1) * 60)[..., None]
    folha = Image.new('L', (1536, 1024), 0); ImageDraw.Draw(folha).rectangle((12, 12, 1523, 1011), fill=255)
    beira = talho(np.asarray(folha, float) / 255, 4, 16)
    fio = quadro(1536, 1024, 0, dupla=False); f = quadro(1536 - 72, 1024 - 72, 4)
    jornal[36:-36, 36:-36] += (TINTA - jornal[36:-36, 36:-36]) * f[..., None] * 0.9
    gravar('newspaper_paper/normal.png', Image.fromarray(np.dstack([jornal, beira * 255]).clip(0, 255).astype('uint8'), 'RGBA').quantize(64, method=Image.Quantize.FASTOCTREE))
    # a capa do menu: tinta e papel ao entardecer
    t = np.clip((205 - np.asarray(Image.open(ORIGEM / 'capa.webp').convert('L').resize((1920, 1280), Image.LANCZOS), float)) / 140, 0, 1)
    ceu = np.linspace(0, 1, 1280)[:, None, None]
    luz = cor('#d9994e') * (1 - ceu) + cor('#c06a38') * ceu
    capa = luz + (cor('#1c110b') - luz) * t[..., None]
    gravar('menu/capa.jpg', Image.fromarray(capa.clip(0, 255).astype('uint8'), 'RGB'), quality=86, progressive=True)
    print(f'hud: {len(feitos)} imagens, {sum((SAIDA / n).stat().st_size for n in feitos) // 1024} KiB')
    if '--prancha' in sys.argv:
        quadro_todo = Image.new('RGB', (1500, 1500), (120, 84, 54)); x = y = 8; linha = 0
        for n in feitos:
            im = Image.open(SAIDA / n).convert('RGBA'); im.thumbnail((290, 190))
            if x + im.width > 1490: x, y, linha = 8, y + linha + 8, 0
            quadro_todo.paste(im, (x, y), im); x += im.width + 8; linha = max(linha, im.height)
        quadro_todo.save(sys.argv[sys.argv.index('--prancha') + 1])
