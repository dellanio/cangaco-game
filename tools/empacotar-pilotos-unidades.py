"""Empacota apenas clipes aptos: recorte, redução uniforme e cópia RGBA, sem poses sintéticas."""
import hashlib,json,sys
from pathlib import Path
from PIL import Image
spec=json.loads(Path(sys.argv[1]).read_text(encoding='utf-8-sig'))
w,h=192,320
frames=[]; records=[]
for item in spec['sources']:
    source=Path(item['path']); im=Image.open(source).convert('RGBA')
    if 'atlas' in item:
        atlas=json.loads(Path(item['atlas']).read_text(encoding='utf-8-sig'))
        for key,info in atlas['frames'].items():
            if not any(key.startswith(p) for p in item['prefixes']):continue
            r=info['frame']; frame=im.crop((r['x'],r['y'],r['x']+r['w'],r['y']+r['h']))
            if frame.size!=(w,h):raise ValueError('Frame incompatível; não ampliar legado')
            frames.append((key,frame)); records.append({'key':key,'source':str(source),'sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'rgba':hashlib.sha256(frame.tobytes()).hexdigest(),'mode':'copy RGBA integral'})
    else:
        cell=im.crop(tuple(item['rect'])) if 'rect' in item else im
        box=cell.getchannel('A').point(lambda a:255 if a>=128 else 0).getbbox()
        if not box or min(box[0],box[1],cell.width-box[2],cell.height-box[3])<2:raise ValueError('Fonte encosta no limite')
        scale=item['bodyHeight']/(box[3]-box[1])
        if scale>1:raise ValueError('Upscale proibido')
        crop=cell.crop((max(0,box[0]-4),max(0,box[1]-4),min(cell.width,box[2]+4),min(cell.height,box[3]+4)))
        reduced=crop.resize((round(crop.width*scale),round(crop.height*scale)),Image.Resampling.LANCZOS)
        bbox=reduced.getchannel('A').point(lambda a:255 if a>=128 else 0).getbbox()
        x=round(w/2-(bbox[0]+bbox[2])/2);y=276-bbox[3]
        if min(x+bbox[0],y+bbox[1],w-x-bbox[2],h-y-bbox[3])<2:raise ValueError('Envelope insuficiente')
        frame=Image.new('RGBA',(w,h));frame.paste(reduced,(x,y));key=item['key'];frames.append((key,frame))
        records.append({'key':key,'source':str(source),'sha256':hashlib.sha256(source.read_bytes()).hexdigest(),'rect':item.get('rect'),'scale':scale,'alphaBox':box,'rgba':hashlib.sha256(frame.tobytes()).hexdigest()})
if len({k for k,_ in frames})!=len(frames):raise ValueError('Chaves duplicadas')
cols=min(8,len(frames));rows=(len(frames)+cols-1)//cols
out=Image.new('RGBA',(cols*w,rows*h));packed={}
for i,(key,frame) in enumerate(frames):
    x=i%cols*w;y=i//cols*h;out.paste(frame,(x,y));packed[key]={'frame':{'x':x,'y':y,'w':w,'h':h},'rotated':False,'trimmed':False,'spriteSourceSize':{'x':0,'y':0,'w':w,'h':h},'sourceSize':{'w':w,'h':h}}
path=Path(spec['output']);path.parent.mkdir(parents=True,exist_ok=True);out.save(path,compress_level=9)
path.with_suffix('.json').write_text(json.dumps({'frames':packed,'meta':{'image':path.name,'size':{'w':out.width,'h':out.height},'scale':'1'}},indent=2),encoding='utf-8')
Path(spec['record']).write_text(json.dumps({'sources':records,'atlasSha256':hashlib.sha256(path.read_bytes()).hexdigest(),'bytes':path.stat().st_size,'frameSize':[w,h],'displayScale':.5,'footline':276,'visualApproval':False},indent=2),encoding='utf-8')
print(json.dumps({'atlas':str(path),'frames':len(frames),'bytes':path.stat().st_size}))
