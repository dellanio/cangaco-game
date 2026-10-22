"""Empacota somente pinturas nativas revisadas do Pescador; nao cria poses."""
import argparse, hashlib, json
from pathlib import Path
from PIL import Image
ROOT=Path(__file__).resolve().parent.parent

def main():
    p=argparse.ArgumentParser();p.add_argument('--fontes',type=Path,required=True);p.add_argument('--substituir',action='store_true');a=p.parse_args();src=a.fontes.resolve();dest=ROOT/'assets/sprites/previas/pescador-pintado';dest.mkdir(parents=True,exist_ok=True);out=dest/'fisherman.png'
    if out.exists() and not a.substituir: raise FileExistsError('Use --substituir')
    base=Image.open(src/'base-l.png').convert('RGBA');b=base.getchannel('A').point(lambda v:255 if v>=128 else 0).getbbox();scale=184/(b[3]-b[1]);resized=base.resize((round(base.width*scale),round(base.height*scale)),Image.Resampling.LANCZOS);idle=Image.new('RGBA',(320,320));idle.alpha_composite(resized,(round(160-base.width*scale/2),round(276-b[3]*scale)))
    pieces=[('fisherman/parado/l/0000',idle)];sources=[]
    for i in range(1,9):
        f=src/f'andar-l-{i:02d}.png';im=Image.open(f).convert('RGBA');assert im.size==(320,320);pieces.append((f'fisherman/andar/l/{i-1:04d}',im));sources.append({'file':str(f),'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'rgbaSha256':hashlib.sha256(im.tobytes()).hexdigest()})
    assert len({s['rgbaSha256'] for s in sources})==8
    atlas=Image.new('RGBA',(2560,640));frames={}
    for i,(key,im) in enumerate(pieces):
        b=im.getchannel('A').getbbox();assert b and min(b[0],b[1],320-b[2],320-b[3])>0
        x=i%8*320;y=i//8*320;atlas.paste(im,(x,y));frames[key]={'frame':{'x':x,'y':y,'w':320,'h':320},'rotated':False,'trimmed':False,'spriteSourceSize':{'x':0,'y':0,'w':320,'h':320},'sourceSize':{'w':320,'h':320}}
    atlas.save(out);meta={'frames':frames,'meta':{'app':'Pianco - Pescador experimental','version':'1','image':out.name,'format':'RGBA8888','size':{'w':2560,'h':640},'scale':'1'}};(dest/'fisherman.json').write_text(json.dumps(meta,indent=2),encoding='utf8')
    rec={'id':'fisherman','visualApproval':False,'status':'DEV parcial L/O; passagem nao identificada; recolhimento4-5/8-1 pendente de homologacao','frames':9,'frameSize':[320,320],'foot':[160,276],'displayScale':.5,'sources':sources,'baseSha256':hashlib.sha256((src/'base-l.png').read_bytes()).hexdigest(),'atlasBytes':out.stat().st_size,'atlasSha256':hashlib.sha256(out.read_bytes()).hexdigest(),'registration':json.loads((src/'andar-l-registro.json').read_text(encoding='utf8')),'generationLedger':json.loads((src/'geracoes.json').read_text(encoding='utf8')),'work':'legado completo; nao convertido','nativeAttempts':3,'nativeBudget':24};d=ROOT/'assets/base/fisherman';d.mkdir(parents=True,exist_ok=True);(d/'ciclos-guiados-previa.json').write_text(json.dumps(rec,indent=2,ensure_ascii=False),encoding='utf8');print(json.dumps({'frames':9,'size':atlas.size,'bytes':out.stat().st_size}))
if __name__=='__main__': main()
