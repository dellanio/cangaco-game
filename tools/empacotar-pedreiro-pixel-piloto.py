"""Empacota derivados revisados; nao desenha nem altera anatomia."""
import argparse
import hashlib
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
W, H, COLS = 192, 320, 10

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--fontes', type=Path, required=True)
    parser.add_argument('--substituir', action='store_true')
    parser.add_argument('--oficios', nargs='+', choices=['s', 'l', 'se', 'ne', 'n'], default=['s', 'l', 'se'])
    parser.add_argument('--mortes', nargs='*', choices=['s', 'l', 'se', 'ne', 'n'], default=[])
    args = parser.parse_args()
    source = args.fontes.resolve()
    dest = ROOT / 'assets/sprites/previas/pedreiro-pixel'
    png = dest / 'stonemason.png'
    if png.exists() and not args.substituir:
        raise FileExistsError('Previa ja existe; use --substituir para atualizacao deliberada.')
    old = {}
    if png.exists():
        previous = Image.open(png).convert('RGBA')
        meta = json.loads((dest / 'stonemason.json').read_text(encoding='utf8'))
        stable = list(meta['frames'])
        for key in stable:
            r = meta['frames'][key]['frame']
            old[key] = previous.crop((r['x'], r['y'], r['x'] + W, r['y'] + H)).tobytes()
    pieces, origins = [], []
    for direction in ['n', 'ne', 'l', 'se', 's']:
        file = source / f'parado-{direction}-derivado.png'
        im = Image.open(file).convert('RGBA')
        if im.size != (W, H):
            raise ValueError(f'Tamanho inesperado: {file}')
        pieces.append((f'stonemason/parado/{direction}/0000', im))
        origins.append({'file': str(file), 'sha256': hashlib.sha256(file.read_bytes()).hexdigest()})
    def cycle(state, direction, name, count=8):
        file = source / name
        im = Image.open(file).convert('RGBA')
        if im.size != (W * count, H):
            raise ValueError(f'Ciclo sem oito celulas completas: {file}')
        hashes = set()
        for i in range(count):
            frame = im.crop((i * W, 0, (i + 1) * W, H))
            hashes.add(hashlib.sha256(frame.tobytes()).hexdigest())
            pieces.append((f'stonemason/{state}/{direction}/{i:04d}', frame))
        if len(hashes) != count:
            raise ValueError(f'Quadros duplicados: {state}/{direction}')
        origins.append({'file': str(file), 'sha256': hashlib.sha256(file.read_bytes()).hexdigest()})
    for d in ['l', 's', 'se', 'n']:
        cycle('andar', d, f'andar-{d}-candidato-atlas.png')
    work = list(dict.fromkeys(args.oficios))
    for d in work:
        cycle('trabalhar', d, f'oficio-baixo-{d}' + ('-v2' if d == 'n' else '') + '-candidato-atlas.png')
    deaths = list(dict.fromkeys(args.mortes))
    for d in deaths:
        cycle('morrer', d, f'morrer-{d}-12-candidato-atlas.png', 12)
    image = Image.new('RGBA', (W * COLS, ((len(pieces) + COLS - 1) // COLS) * H))
    frames = {}
    for i, (key, frame) in enumerate(pieces):
        threshold = 1 if '/morrer/' in key else 128
        b = frame.getchannel('A').point(lambda a: 255 if a >= threshold else 0).getbbox()
        if not b or min(b[0], b[1], W - b[2], H - b[3]) <= 0:
            raise ValueError(f'Silhueta cortada ou vazia: {key}')
        if key in old and old[key] != frame.tobytes():
            raise ValueError(f'Quadro anterior alterado: {key}')
        x, y = (i % COLS) * W, (i // COLS) * H
        image.paste(frame, (x, y))
        frames[key] = {'frame': {'x': x, 'y': y, 'w': W, 'h': H}, 'rotated': False, 'trimmed': False,
                       'spriteSourceSize': {'x': 0, 'y': 0, 'w': W, 'h': H}, 'sourceSize': {'w': W, 'h': H}}
    if not set(old).issubset(frames):
        raise ValueError('Previa perderia quadros anteriores')
    dest.mkdir(parents=True, exist_ok=True)
    image.save(png)
    atlas = {'frames': frames, 'meta': {'app': 'Pianco - previa parcial', 'version': '1', 'image': png.name,
             'format': 'RGBA8888', 'size': {'w': image.width, 'h': image.height}, 'scale': '1'}}
    (dest / 'stonemason.json').write_text(json.dumps(atlas, indent=2), encoding='utf8')
    missing = ['andar/ne'] + [f'trabalhar/{d}' for d in ['n', 'ne', 'l', 'se', 's'] if d not in work]
    missing += [f'morrer/{d}' for d in ['n', 'ne', 'l', 'se', 's'] if d not in deaths]
    record = {'id': 'stonemason', 'status': 'previa DEV parcial; aprovacao visual pendente',
              'nativeSourceRoot': str(source), 'sourceFiles': origins, 'frames': len(frames),
              'atlasSha256': hashlib.sha256(png.read_bytes()).hexdigest(), 'atlasBytes': png.stat().st_size,
              'size': [image.width, image.height], 'frameSize': [W, H], 'foot': [96, 276], 'displayScale': .5,
              'states': {'parado': ['n', 'ne', 'l', 'se', 's'], 'andar': ['l', 's', 'se', 'n'], 'trabalhar': work, 'morrer': deaths},
              'missing': missing, 'previousFramesPreserved': len(old), 'visualApproval': False}
    (ROOT / 'assets/base/stonemason/pixel-pintado-previa.json').write_text(json.dumps(record, indent=2), encoding='utf8')
    print(json.dumps({'frames': len(frames), 'atlasBytes': record['atlasBytes'], 'size': record['size'], 'previousFramesPreserved': len(old)}))

if __name__ == '__main__':
    main()
