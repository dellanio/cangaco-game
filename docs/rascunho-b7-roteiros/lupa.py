import sys
from PIL import Image
B=sys.argv[1]
def c(a,box,k): return Image.open(B+a).convert('RGB').crop(box).resize(((box[2]-box[0])*k,(box[3]-box[1])*k),Image.LANCZOS if k<3 else Image.NEAREST)
rows=[[c('vila/seca-80px-cor.jpg',(560,680,820,850),2),c('vila/seca-80px-cor.jpg',(1160,660,1300,830),2)],
[c('luta/seca-44px-cor.jpg',(560,440,980,640),2)],
[c('luta/seca-22px-cor.jpg',(790,500,1140,630),3)],[c('luta/seca-22px-cinza.jpg',(790,500,1140,630),3)]]
W=max(sum(i.width for i in r) for r in rows);H=sum(r[0].height for r in rows)
o=Image.new('RGB',(W,H));y=0
for r in rows:
  x=0
  for i in r: o.paste(i,(x,y));x+=i.width
  y+=r[0].height
o.save('test-output/lupa.png')
