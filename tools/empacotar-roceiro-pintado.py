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
    parser.add_argument('--incluir-colher', action='store_true')
    args = parser.parse_args()
    source = args.fontes.resolve()
    dest = ROOT / 'assets/sprites/previas/roceiro-pintado'
    png = dest / 'farmer.png'
    if png.exists() and not args.substituir:
        raise FileExistsError('Substituicao exige --substituir')
    preserved = {}
    if png.exists():
        old = Image.open(png).convert('RGBA')
        old_meta = json.loads((dest / 'farmer.json').read_text(encoding='utf8'))
        for key, item in old_meta['frames'].items():
            if not (key.startswith('farmer/andar/l/') or key == 'farmer/parado/l/0000'):
                continue
            f = item['frame']
            preserved[key] = digest(old.crop((f['x'], f['y'], f['x'] + SIZE, f['y'] + SIZE)))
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
    if args.incluir_colher:
        frontal = Image.open(source / 'base-s.png').convert('RGBA')
        b = frontal.getchannel('A').point(lambda a: 255 if a >= 128 else 0).getbbox()
        factor = 172 / (b[3] - b[1])
        image = Image.new('RGBA', (SIZE, SIZE))
        resized = frontal.resize((round(frontal.width * factor), round(frontal.height * factor)), Image.Resampling.LANCZOS)
        image.alpha_composite(resized, (round(160 - frontal.width * factor / 2), round(276 - b[3] * factor)))
        pieces.append(('farmer/parado/s/0000', image))
        harvest = []
        for i in range(1, 9):
            file = source / f'colher-s-{i:02d}-derivado.png'
            image = Image.open(file).convert('RGBA')
            if image.size != (SIZE, SIZE):
                raise ValueError('Dimensoes invalidas: ' + str(file))
            pieces.append((f'farmer/colher/s/{i - 1:04d}', image))
            harvest.append(digest(image))
            sources.append({'file': str(file), 'sha256': hashlib.sha256(file.read_bytes()).hexdigest(), 'rgbaSha256': digest(image)})
        if len(set(harvest)) != 8:
            raise ValueError('Colher precisa de oito imagens distintas')
    for key, image in pieces:
        if key in preserved and digest(image) != preserved[key]:
            raise ValueError('Quadro anterior mudou: ' + key)
    atlas = Image.new('RGBA', (SIZE * 8, SIZE * ((len(pieces) + 7) // 8)))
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
    record = {'id': 'farmer', 'visualApproval': False, 'status': 'DEV parcial: repouso L/S, caminhada L/O e colher S; recuperacao6-7 sob conferencia temporal',
              'frameSize': [SIZE, SIZE], 'foot': [160, 276], 'displayScale': .5, 'frames': len(pieces),
              'states': {'parado': ['l', 's'] if args.incluir_colher else ['l'], 'andar': ['l'], 'colher': ['s'] if args.incluir_colher else []}, 'work': 'colher S experimental; semear/carregando e outros rumos legados; nao completos',
              'sourceRoot': str(source), 'sources': sources, 'idleSourceSha256': hashlib.sha256((source / 'base-l.png').read_bytes()).hexdigest(),
              'idleSouthSourceSha256': hashlib.sha256((source / 'base-s.png').read_bytes()).hexdigest() if args.incluir_colher else None,
              'atlasBytes': png.stat().st_size, 'atlasSha256': hashlib.sha256(png.read_bytes()).hexdigest(),
              'preservedRgba': preserved, 'harvestSources': {name: json.loads((source / name).read_text(encoding='utf8')) for name in ['colher-s-derivacao-parcial.json', 'colher-s-5-8-derivacao.json', 'colher-s-5-6-v2-derivacao.json']} if args.incluir_colher else {},
              'nativeAttempts': generations['attempts'], 'nativeBudget': 20, 'historical16Attempts': 2,
              'correction': json.loads((source / 'andar-l-04-v2-derivacao.json').read_text(encoding='utf8')),
              'firstHalf': json.loads((source / 'andar-l-derivacao-parcial.json').read_text(encoding='utf8')),
              'secondHalf': json.loads((source / 'andar-l-5-8-derivacao.json').read_text(encoding='utf8'))}
    (ROOT / 'assets/base/farmer/ciclos-guiados-previa.json').write_text(json.dumps(record, indent=2), encoding='utf8')
    print(json.dumps({'frames': len(frames), 'bytes': png.stat().st_size, 'size': atlas.size}))

if __name__ == '__main__':
    main()
