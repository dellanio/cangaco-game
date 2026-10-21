"""Derivação rígida de folhas candidatas: não cria poses nem deforma anatomia.
Pillow é a dependência local do ambiente de arte, sem dependência no jogo.
"""
import hashlib
import json
from pathlib import Path
import sys
from PIL import Image

spec_path = Path(sys.argv[1])
spec = json.loads(spec_path.read_text(encoding='utf-8-sig'))
source = Path(spec['source'])
im = Image.open(source).convert('RGBA')
cols, rows = spec['grid']
frames = []
for index in spec['indices']:
    col, row = index % cols, index // cols
    rect = (round(col * im.width / cols), round(row * im.height / rows),
            round((col + 1) * im.width / cols), round((row + 1) * im.height / rows))
    cell = im.crop(rect)
    mask = cell.getchannel('A').point(lambda v: 255 if v >= 128 else 0)
    box = mask.getbbox()
    if box is None:
        raise ValueError('Quadro vazio')
    if box[0] == 0 or box[1] == 0 or box[2] == cell.width or box[3] == cell.height:
        raise ValueError('Silhueta toca limite da célula; não cortar para passar')
    foot_band = mask.crop((0, round(box[1] + (box[3]-box[1]) * .82), cell.width, cell.height)).getbbox()
    if foot_band is None:
        raise ValueError('Sem banda inferior para registro rígido de layout')
    frames.append({'image': cell, 'rect': rect, 'box': box,
                   'footX': (foot_band[0]+foot_band[2])/2, 'footY': box[3]})
ref = frames[spec.get('bodyReferenceFrame', 0)]['box']
scale = spec['targetBodyHeight'] / (ref[3]-ref[1])
if scale > 1:
    raise ValueError('Fonte insuficiente: ampliação de imagem reduzida proibida')
w, h = spec['frameSize']
footline = spec['footline']
atlas = Image.new('RGBA', (w * len(frames), h))
packed = {}
records = []
for i, f in enumerate(frames):
    cell = f['image']
    scaled = cell.resize((round(cell.width*scale), round(cell.height*scale)), Image.Resampling.LANCZOS)
    root_x = f['footX'] if spec['registration'] == 'fixed-feet-layout' else cell.width/2
    dx = round(w/2-root_x*scale)
    dy = round(footline-f['footY']*scale)
    canvas = Image.new('RGBA', (w, h))
    canvas.paste(scaled, (dx, dy))
    alpha = canvas.getchannel('A').point(lambda v:255 if v>=128 else 0)
    box = alpha.getbbox()
    if box is None or min(box[0],box[1],w-box[2],h-box[3]) < 2:
        raise ValueError('Envelope insuficiente: não reduzir anatomia para caber')
    # O retângulo alfa128 deve caber inteiro antes do paste, sem descartar conteúdo pintado.
    original_box = f['box']
    if min(dx+original_box[0]*scale,dy+original_box[1]*scale) < 1 or dx+original_box[2]*scale>w-1 or dy+original_box[3]*scale>h-1:
        raise ValueError('Conteúdo seria recortado')
    atlas.paste(canvas, (i*w, 0))
    key = f"{spec['id']}/{spec['action']}/{spec['direction']}/{i:04d}"
    packed[key] = {'frame':{'x':i*w,'y':0,'w':w,'h':h},'rotated':False,'trimmed':False,
                   'spriteSourceSize':{'x':0,'y':0,'w':w,'h':h},'sourceSize':{'w':w,'h':h}}
    records.append({'sourceIndex':spec['indices'][i], 'sourceRect':f['rect'],'sourceBox':f['box'],
                    'registration':[dx,dy], 'scale':scale,'alphaBox':box,
                    'sha256RGBA':hashlib.sha256(canvas.tobytes()).hexdigest()})
if len({r['sha256RGBA'] for r in records}) != len(records):
    raise ValueError('Há quadros exatamente duplicados')
output = Path(spec['output']); output.parent.mkdir(parents=True,exist_ok=True)
atlas.save(output,compress_level=9)
output.with_suffix('.json').write_text(json.dumps({'frames':packed,'meta':{'image':output.name,'size':{'w':atlas.width,'h':h},'scale':'1'}},indent=2),encoding='utf-8')
output.with_suffix('.derivacao.json').write_text(json.dumps({'spec':str(spec_path),'sourceSha256':hashlib.sha256(source.read_bytes()).hexdigest(),'scale':scale,'registration':'rigid layout only; not proof of anatomical foot support','frames':records},indent=2),encoding='utf-8')
print(json.dumps({'output':str(output),'frames':len(frames),'scale':scale,'bytes':output.stat().st_size}))
