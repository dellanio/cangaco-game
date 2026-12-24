import sys, os
d='C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b1/tools/sertao/blender'
sys.path.insert(0,d)
from casa import marcos
from malha import Malha
from acervo_de_predios import PREDIOS
from mathutils import noise, Vector
saida=sys.argv[-1]
with open(saida,'w') as a:
    a.write(f'noise {tuple(noise.noise_vector(Vector((1.3,2.7,.4))))}\n')
    largo,fundo,desenhar=PREDIOS['iron_mine']
    for nivel in (0,1):
        m=Malha('iron_mine',nivel)
        velho=m.face
        import traceback
        def face(pontos,mat,*r,**k):
            velho(pontos,mat,*r,**k)
            f=m.faces[-1]
            onde=[f'{os.path.basename(x.filename)}:{x.lineno}' for x in traceback.extract_stack()[-6:-1]]
            a.write(f"{nivel} {len(m.faces)} {mat} {[tuple(round(c,5) for c in p) for p in f['p']]} tom {[round(c,4) for c in f['tom']]} {onde}\n")
        m.face=face
        desenhar(m); a.write(f'{nivel} depois do desenho {m.sorte.random()}\n')
        marcos(m,largo,fundo); m.poupar(); m.entortar()
        for i,f in enumerate(m.faces): a.write(f"torto {nivel} {i} {[tuple(round(c,5) for c in p) for p in f['p']]}\n")
        m.oclusao(raios=24)
        for i,f in enumerate(m.faces): a.write(f"ao {nivel} {i} {[round(x,4) for x in f['ao']]}\n")
