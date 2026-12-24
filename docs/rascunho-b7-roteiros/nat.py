from PIL import Image
import sys
P=sys.argv[1]; S='C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/'
def c(n,x,y,w=800,h=600):
    im=Image.open(P+n+'-inteiro.jpg'); W,H=im.size; return im.crop((int(x*W),int(y*H),int(x*W)+w,int(y*H)+h))
ps=[c('fase-04-boqueirao',.35,.2),c('livre',.03,.18),c('livre',.62,.6),c('fase-08-santa-rita',.12,.42),c('fase-03-soledade',.3,.1),c('fase-06-areia',.1,.7)]
W=Image.new('RGB',(2410,1210))
for i,p in enumerate(ps): W.paste(p,((i%3)*805,(i//3)*605))
W.save(S+'nat.jpg',quality=88)
