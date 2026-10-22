"""Empacota poses nativas revisadas; nao cria anatomia nem quadros intermediarios."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SIZE = 320

def digest(image):
    return hashlib.sha256(image.tobytes()).hexdigest()

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--fontes', required=True, type=Path)
    parser.add_argument('--substituir', action='store_true')
    args = parser.parse_args()
    source = args.fontes.resolve()
    dest = ROOT / 'assets/sprites/previas/roceiro-pintado'
    png = dest / 'farmer.png'
    if png.exists() and not args.substituir:
        raise FileExistsError('Substituicao exige --substituir')
    base = Image.open(source / 'base-l.png').convert('RGBA')
    box = base.getchannel('A').point(lambda a: 255 if a >= 128 else 0).getbbox()
    if not box:
        raise ValueError('Base vazia')
    scale = 184 / (box[3] - box[1])
    resized = base.resize((round(base.width * scale), round(base.height * scale)), Image.Resampling.LANCZOS)
    idle = Image.new('RGBA', (SIZE, SIZE))
    idle.alpha_composite(resized, (round(160 - base.width * scale / 2), round(276 - box[3] * scale)))
    pieces = [('farmer/parado/l/0000', idle)]
    sources = []
    for i in range(1, 9):
        file = source / ('andar-l-04-v2-derivado.png' if i == 4 else f'andar-l-{i:02d}-derivado.png')
        image = Image.open(file).convert('RGBA')
        if image.size != (SIZE, SIZE):
            raise ValueError('Dimensoes invalidas: ' + str(file))
        pieces.append((f'farmer/andar/l/{i - 1:04d}', image))
        sources.append({'file': str(file), 'sha256': hashlib.sha256(file.read_bytes()).hexdigest(), 'rgbaSha256': digest(image)})
    if len({digest(im) for _, im in pieces[1:]}) != 8:
        raise ValueError('Ciclo precisa de oito imagens distintas')
    atlas = Image.new('RGBA', (SIZE * 8, SIZE * 2))
    frames = {}
    for i, (key, image) in enumerate(pieces):
        b = image.getchannel('A').getbbox()
        if not b or min(b[0], b[1], SIZE - b[2], SIZE - b[3]) <= 0:
            raise ValueError('Quadro vazio ou sem margem: ' + key)
        x, y = i % 8 * SIZE, i // 8 * SIZE
        atlas.paste(image, (x, y))
        frames[key] = {'frame': {'x': x, 'y': y, 'w': SIZE, 'h': SIZE}, 'rotated': False, 'trimmed': False,
                       'spriteSourceSize': {'x': 0, 'y': 0, 'w': SIZE, 'h': SIZE}, 'sourceSize': {'w': SIZE, 'h': SIZE}}
    dest.mkdir(parents=True, exist_ok=True)
    atlas.save(png)
    meta = {'frames': frames, 'meta': {'app': 'Pianco - Roceiro experimental', 'version': '1', 'image': png.name,
            'format': 'RGBA8888', 'size': {'w': atlas.width, 'h': atlas.height}, 'scale': '1'}}
    (dest / 'farmer.json').write_text(json.dumps(meta, indent=2), encoding='utf8')
    generations = json.loads((source / 'geracoes.json').read_text(encoding='utf8'))
    record = {'id': 'farmer', 'visualApproval': False, 'status': 'DEV parcial: repouso e caminhada L/O; passagem7 sob conferencia temporal',
              'frameSize': [SIZE, SIZE], 'foot': [160, 276], 'displayScale': .5, 'frames': len(pieces),
              'states': {'parado': ['l'], 'andar': ['l']}, 'work': 'semear/colher/carregando ainda legados; nao entregues',
              'sourceRoot': str(source), 'sources': sources, 'idleSourceSha256': hashlib.sha256((source / 'base-l.png').read_bytes()).hexdigest(),
              'atlasBytes': png.stat().st_size, 'atlasSha256': hashlib.sha256(png.read_bytes()).hexdigest(),
              'nativeAttempts': generations['attempts'], 'nativeBudget': 20, 'historical16Attempts': 2,
              'correction': json.loads((source / 'andar-l-04-v2-derivacao.json').read_text(encoding='utf8')),
              'firstHalf': json.loads((source / 'andar-l-derivacao-parcial.json').read_text(encoding='utf8')),
              'secondHalf': json.loads((source / 'andar-l-5-8-derivacao.json').read_text(encoding='utf8'))}
    (ROOT / 'assets/base/farmer/ciclos-guiados-previa.json').write_text(json.dumps(record, indent=2), encoding='utf8')
    print(json.dumps({'frames': len(frames), 'bytes': png.stat().st_size, 'size': atlas.size}))

if __name__ == '__main__':
    main()
