"""Empacota somente quadros derivados revisados; nao desenha nem altera anatomia."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
W, H, COLS = 192, 320, 8

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--fontes', type=Path, required=True)
    parser.add_argument('--substituir', action='store_true')
    args = parser.parse_args()
    source = args.fontes.resolve()
    dest = ROOT / 'assets/sprites/previas/pedreiro-pixel'
    if (dest / 'stonemason.png').exists() and not args.substituir:
        raise FileExistsError('Previa ja existe; use --substituir para uma atualizacao deliberada.')
    pieces, origins = [], []
    for direction in ['n', 'ne', 'l', 'se', 's']:
        name = f'parado-{direction}-derivado.png'
        file = source / name
        im = Image.open(file).convert('RGBA')
        if im.size != (W, H):
            raise ValueError(f'Tamanho inesperado: {name}')
        pieces.append((f'stonemason/parado/{direction}/0000', im))
        origins.append({'file': str(file), 'sha256': hashlib.sha256(file.read_bytes()).hexdigest()})
    for direction in ['l', 's', 'se']:
        file = source / f'andar-{direction}-candidato-atlas.png'
        im = Image.open(file).convert('RGBA')
        if im.size != (W * 8, H):
            raise ValueError(f'Atlas nao possui oito celulas completas: {file}')
        cycle_hashes = set()
        for i in range(8):
            frame = im.crop((i * W, 0, (i + 1) * W, H))
            cycle_hashes.add(hashlib.sha256(frame.tobytes()).hexdigest())
            pieces.append((f'stonemason/andar/{direction}/{i:04d}', frame))
        if len(cycle_hashes) != 8:
            raise ValueError(f'Quadros duplicados na caminhada {direction}')
        origins.append({'file': str(file), 'sha256': hashlib.sha256(file.read_bytes()).hexdigest()})
    file = source / 'oficio-baixo-s-candidato-atlas.png'
    work = Image.open(file).convert('RGBA')
    if work.size != (W * 8, H):
        raise ValueError('Oficio deve conter oito celulas completas')
    hashes = set()
    for i in range(8):
        frame = work.crop((i * W, 0, (i + 1) * W, H))
        hashes.add(hashlib.sha256(frame.tobytes()).hexdigest())
        pieces.append((f'stonemason/trabalhar/s/{i:04d}', frame))
    if len(hashes) != 8:
        raise ValueError('Quadros duplicados no oficio')
    origins.append({'file': str(file), 'sha256': hashlib.sha256(file.read_bytes()).hexdigest()})
    height = ((len(pieces) + COLS - 1) // COLS) * H
    image = Image.new('RGBA', (W * COLS, height))
    frames = {}
    for i, (key, frame) in enumerate(pieces):
        b = frame.getchannel('A').point(lambda a: 255 if a >= 128 else 0).getbbox()
        if not b or min(b[0], b[1], W - b[2], H - b[3]) <= 0:
            raise ValueError(f'Silhueta cortada ou vazia: {key}')
        x, y = (i % COLS) * W, (i // COLS) * H
        image.paste(frame, (x, y))
        frames[key] = {'frame': {'x': x, 'y': y, 'w': W, 'h': H}, 'rotated': False,
                       'trimmed': False, 'spriteSourceSize': {'x': 0, 'y': 0, 'w': W, 'h': H},
                       'sourceSize': {'w': W, 'h': H}}
    dest.mkdir(parents=True, exist_ok=True)
    png = dest / 'stonemason.png'
    image.save(png)
    atlas = {'frames': frames, 'meta': {'app': 'Pianco - previa parcial', 'version': '1',
             'image': png.name, 'format': 'RGBA8888', 'size': {'w': image.width, 'h': image.height}, 'scale': '1'}}
    (dest / 'stonemason.json').write_text(json.dumps(atlas, indent=2), encoding='utf8')
    record = {'id': 'stonemason', 'status': 'previa DEV parcial; aprovacao visual pendente',
              'nativeSourceRoot': str(source), 'sourceFiles': origins, 'frames': len(frames),
              'atlasSha256': hashlib.sha256(png.read_bytes()).hexdigest(), 'atlasBytes': png.stat().st_size,
              'size': [image.width, image.height], 'frameSize': [W, H], 'foot': [96, 276],
              'displayScale': 0.5, 'states': {'parado': ['n', 'ne', 'l', 'se', 's'], 'andar': ['l', 's', 'se'], 'trabalhar': ['s']},
              'missing': ['andar/n', 'andar/ne', 'trabalhar/n,ne,l,se', 'morrer/todas'], 'visualApproval': False}
    base = ROOT / 'assets/base/stonemason/pixel-pintado-previa.json'
    base.parent.mkdir(parents=True, exist_ok=True)
    base.write_text(json.dumps(record, indent=2), encoding='utf8')
    print(json.dumps({'frames': len(frames), 'atlasBytes': record['atlasBytes'], 'size': record['size']}))

if __name__ == '__main__':
    main()
