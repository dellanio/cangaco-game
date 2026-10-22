"""Empacota somente os derivados revisados do piloto Cabra; nao cria anatomia."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
W = H = 320

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--fontes', type=Path, required=True)
    parser.add_argument('--substituir', action='store_true')
    args = parser.parse_args()
    source = args.fontes.resolve()
    dest = ROOT / 'assets/sprites/previas/cabra-pintado'
    if (dest / 'militia.png').exists() and not args.substituir:
        raise FileExistsError('Previa existente; substituicao exige --substituir.')
    original = Image.open(source / 'base-s.png').convert('RGBA')
    box = original.getchannel('A').point(lambda a: 255 if a >= 128 else 0).getbbox()
    if not box:
        raise ValueError('Base vazia')
    scale = 172 / (box[3] - box[1])
    resized = original.resize((round(original.width * scale), round(original.height * scale)), Image.Resampling.LANCZOS)
    idle = Image.new('RGBA', (W, H))
    idle.alpha_composite(resized, (round(160 - original.width * scale / 2), round(276 - box[3] * scale)))
    pieces = [('militia/parado/s/0000', idle)]
    hashes = set()
    sources = []
    for i in range(8):
        file = source / f'atacar-s-{i + 1:02d}-derivado.png'
        im = Image.open(file).convert('RGBA')
        if im.size != (W, H):
            raise ValueError(f'Quadro com tamanho incorreto: {file}')
        hashes.add(hashlib.sha256(im.tobytes()).hexdigest())
        pieces.append((f'militia/atacar/s/{i:04d}', im))
        sources.append({'file': str(file), 'sha256': hashlib.sha256(file.read_bytes()).hexdigest()})
    if len(hashes) != 8:
        raise ValueError('O ataque exige oito quadros distintos')
    atlas = Image.new('RGBA', (8 * W, 2 * H))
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
    png = dest / 'militia.png'
    atlas.save(png)
    data = {'frames': frames, 'meta': {'app': 'Pianco - piloto Cabra', 'version': '1', 'image': png.name,
            'format': 'RGBA8888', 'size': {'w': atlas.width, 'h': atlas.height}, 'scale': '1'}}
    (dest / 'militia.json').write_text(json.dumps(data, indent=2), encoding='utf8')
    record = {'id': 'militia', 'visualApproval': False, 'status': 'previa DEV parcial; conferencia humana pendente',
              'frameSize': [W, H], 'foot': [160, 276], 'displayScale': .5, 'frames': 9,
              'states': {'parado': ['s'], 'atacar': ['s']}, 'walk': 'legado; primeira metade nova reprovada',
              'sourceRoot': str(source), 'sources': sources, 'idleSourceSha256': hashlib.sha256((source / 'base-s.png').read_bytes()).hexdigest(),
              'atlasBytes': png.stat().st_size, 'atlasSha256': hashlib.sha256(png.read_bytes()).hexdigest(),
              'nativeAttempts': 4, 'nativeBudget': 24, 'attackCorrectionsUsed': 1,
              'contactCorrection': json.loads((source / 'reparo-derivacao.json').read_text(encoding='utf8'))}
    (ROOT / 'assets/base/militia/ciclos-guiados-previa.json').write_text(json.dumps(record, indent=2), encoding='utf8')
    print(json.dumps({'frames': len(frames), 'bytes': png.stat().st_size, 'size': atlas.size}))

if __name__ == '__main__':
    main()
