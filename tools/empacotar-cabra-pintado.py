"""Empacota derivados revisados do Cabra; preserva ciclos anteriores e nao cria poses."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
W = H = 320

def digest(im):
    return hashlib.sha256(im.tobytes()).hexdigest()

def idle(file, height):
    im = Image.open(file).convert('RGBA')
    box = im.getchannel('A').point(lambda a: 255 if a >= 128 else 0).getbbox()
    if not box:
        raise ValueError('Base vazia')
    scale = height / (box[3] - box[1])
    res = im.resize((round(im.width * scale), round(im.height * scale)), Image.Resampling.LANCZOS)
    out = Image.new('RGBA', (W, H))
    out.alpha_composite(res, (round(160 - im.width * scale / 2), round(276 - box[3] * scale)))
    return out

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--fontes', type=Path, required=True)
    parser.add_argument('--substituir', action='store_true')
    args = parser.parse_args()
    source = args.fontes.resolve()
    dest = ROOT / 'assets/sprites/previas/cabra-pintado'
    png = dest / 'militia.png'
    if png.exists() and not args.substituir:
        raise FileExistsError('Previa existente; substituicao exige --substituir.')
    prior = {}
    if png.exists():
        old = Image.open(png).convert('RGBA')
        meta = json.loads((dest / 'militia.json').read_text(encoding='utf8'))
        for key, value in meta['frames'].items():
            if '/atacar/s/' in key or '/parado/s/' in key:
                r = value['frame']
                prior[key] = digest(old.crop((r['x'], r['y'], r['x'] + r['w'], r['y'] + r['h'])))
    pieces = [('militia/parado/s/0000', idle(source / 'base-s.png', 172))]
    sources = []
    def cycle(action, direction):
        hashes = set()
        for i in range(8):
            file = source / f'{action}-{direction}-{i + 1:02d}-derivado.png'
            im = Image.open(file).convert('RGBA')
            if im.size != (W, H):
                raise ValueError(f'Quadro com tamanho incorreto: {file}')
            hashes.add(digest(im))
            pieces.append((f'militia/{action}/{direction}/{i:04d}', im))
            sources.append({'file': str(file), 'sha256': hashlib.sha256(file.read_bytes()).hexdigest()})
        if len(hashes) != 8:
            raise ValueError('Cada ciclo exige oito quadros distintos')
    cycle('atacar', 's')
    walk = (source / 'andar-l-derivacao.json').exists()
    if walk:
        pieces.append(('militia/parado/l/0000', idle(source / 'base-l.png', 184)))
        cycle('andar', 'l')
    for key, im in pieces:
        if key in prior and prior[key] != digest(im):
            raise ValueError('Ciclo anterior foi alterado: ' + key)
    atlas = Image.new('RGBA', (8 * W, ((len(pieces) + 7) // 8) * H))
    frames = {}
    for i, (key, im) in enumerate(pieces):
        b = im.getchannel('A').getbbox()
        if not b or min(b[0], b[1], W - b[2], H - b[3]) <= 0:
            raise ValueError(f'Quadro vazio ou sem margem transparente: {key}')
        x, y = i % 8 * W, i // 8 * H
        atlas.paste(im, (x, y))
        frames[key] = {'frame': {'x': x, 'y': y, 'w': W, 'h': H}, 'rotated': False, 'trimmed': False,
                       'spriteSourceSize': {'x': 0, 'y': 0, 'w': W, 'h': H}, 'sourceSize': {'w': W, 'h': H}}
    dest.mkdir(parents=True, exist_ok=True)
    atlas.save(png)
    data = {'frames': frames, 'meta': {'app': 'Pianco - piloto Cabra', 'version': '1', 'image': png.name,
            'format': 'RGBA8888', 'size': {'w': atlas.width, 'h': atlas.height}, 'scale': '1'}}
    (dest / 'militia.json').write_text(json.dumps(data, indent=2), encoding='utf8')
    generations = json.loads((source / 'geracoes.json').read_text(encoding='utf8'))
    record = {'id': 'militia', 'visualApproval': False, 'status': 'previa DEV parcial; conferencia humana pendente',
              'frameSize': [W, H], 'foot': [160, 276], 'displayScale': .5, 'frames': len(pieces),
              'states': {'parado': ['s', 'l'] if walk else ['s'], 'atacar': ['s'], 'andar': ['l'] if walk else []},
              'walk': 'L/O experimental; pose7 eleva tronco; S reprovado e demais vistas legadas' if walk else 'legado',
              'sourceRoot': str(source), 'sources': sources, 'idleSourceSha256': hashlib.sha256((source / 'base-s.png').read_bytes()).hexdigest(),
              'atlasBytes': png.stat().st_size, 'atlasSha256': hashlib.sha256(png.read_bytes()).hexdigest(),
              'nativeAttempts': generations['attempts'], 'nativeBudget': 24, 'attackCorrectionsUsed': 1,
              'contactCorrection': json.loads((source / 'reparo-derivacao.json').read_text(encoding='utf8')),
              'preservedFramesRgba': prior, 'walkDerivation': json.loads((source / 'andar-l-derivacao.json').read_text(encoding='utf8')) if walk else None}
    (ROOT / 'assets/base/militia/ciclos-guiados-previa.json').write_text(json.dumps(record, indent=2), encoding='utf8')
    print(json.dumps({'frames': len(frames), 'bytes': png.stat().st_size, 'size': atlas.size, 'preserved': len(prior)}))

if __name__ == '__main__':
    main()
