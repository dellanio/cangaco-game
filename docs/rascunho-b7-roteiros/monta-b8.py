# monta-b8.py <etapa>: traz do clone b6 (ramo b8, por ref) os arquivos de UMA etapa do B8 para a arvore principal, sem commit; escreve a lista em b8-<etapa>.txt
#   aceites | desempenho | telas | audio | efeitos | retrato | entrega      (rodar so depois do B7 inteiro na principal)
import subprocess, sys, os
S='C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad'; M=os.environ.get('MONTA','D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja')
os.chdir(M)
def clone(f):
    r=subprocess.run(['git','show',f'b8:{f}'],cwd=S+'/b6',capture_output=True); assert r.returncode==0,(f,r.stderr); return r.stdout
def grava(f,b):
    os.makedirs(os.path.dirname(f) or '.',exist_ok=True); b=b.replace(b'\r\n',b'\n')
    if os.path.exists(f) and b'\r\n' in open(f,'rb').read(): b=b.replace(b'\n',b'\r\n')
    open(f,'wb').write(b)
X='src/three/sertao/'; T='tests/sertao/'; F='tools/sertao/'
ETAPAS={
 'desempenho':[X+'materia/lote-unico.ts',X+'gente/familia-de-gente.ts',X+'gente/camada.ts',X+'nucleo/detalhe.ts',F+'cenarios-sim.mjs',F+'cenarios-sim.d.mts',F+'medida.mjs',F+'cenas-da-medida.mjs',F+'desempenho.mjs',T+'K-ENTREGA-DESEMPENHO-NAS-DUAS-PLACAS.test.ts',T+'K-TELA-LOTE-UNICO.test.ts','eslint.config.mjs'],
 'telas':['data/theme-sertao.json',X+'nucleo/perfil.ts',X+'palco.ts',X+'entrada.ts',X+'interface/qualidade.ts',X+'mundo/mundo.ts','src/input/atalhos.ts','src/ui/ajuda.ts',F+'telas.mjs','tests/K-TELA-TELAS-E-TECLADO.test.ts',T+'K-TELA-PERFIL-ALTO-E-LEVE.test.ts'],
 'audio':['data/som.json','src/render/vozes.ts','src/render/tocador-de-som.ts',X+'som.ts',X+'diagnostico.ts','tools/data-rules.js',F+'som-da-partida.mjs',T+'K-TELA-AUDIO-DA-PARTIDA.test.ts'],
 'efeitos':[X+'efeitos/efeitos.ts',X+'efeitos/particulas.ts',T+'K-ARTE-EFEITOS-NO-LIMITE.test.ts'],
 'retrato':[X+'interface/icones.ts',X+'partida.ts',F+'retratos/pagina.mjs',F+'dois-clientes.mjs',T+'K-TELA-RETRATO-DO-BANDO.test.ts'],
 'entrega':[F+'paginas.mjs',F+'regua.mjs',F+'sessenta-minutos.mjs',F+'teste-500ms.mjs',F+'teste-500ms.html',F+'herdadas.mjs',F+'herdadas-causas.json',T+'K-ARTE-MANIFESTO-DA-ENTREGA.test.ts'],
}
e=sys.argv[1]; lista=[]
if e=='aceites':
    de=clone('BUILD_PLAN.md').decode('utf8').replace('\r\n','\n'); bloco=de[de.index('### Bloco B8'):].rstrip()+'\n'
    b=open('BUILD_PLAN.md',encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in b else '\n'
    assert '### Bloco B7 —' in b and '### Bloco B8' not in b
    open('BUILD_PLAN.md','w',encoding='utf8',newline='').write(b.rstrip()+nl+nl+bloco.replace('\n',nl)); lista=['BUILD_PLAN.md']
elif e=='conferir':
    # tudo o que o ramo b8 tem e a principal ainda nao tem igual: o que sobrar aqui depois das etapas e esquecimento
    nomes=subprocess.run(['git','diff','--name-only','b7','b8'],cwd=S+'/b6',capture_output=True,text=True).stdout.split()
    for f in nomes:
        a=clone(f).replace(b'\r\n',b'\n'); d=open(f,'rb').read().replace(b'\r\n',b'\n') if os.path.exists(f) else None
        if a!=d: print('difere' if d is not None else 'falta',f)
    raise SystemExit
else:
    for f in ETAPAS[e]: grava(f,clone(f)); lista.append(f)
    if e=='telas':
        # partida.ts e do retrato; daqui so sai a linha que avisa o palco da escolha de movimento
        p=X+'partida.ts'; t=open(p,encoding='utf8',newline='').read(); a='o.perfil.ouvir((e) => { palco.usarPerfil(e); });'; assert t.count(a)==1
        open(p,'w',encoding='utf8',newline='').write(t.replace(a,'o.perfil.ouvir((e, calmo) => { palco.usarPerfil(e, calmo); });')); lista.append(p)
open(f'{S}/b8-{e}.txt','w',encoding='utf8').write('\n'.join(lista)+'\n'); print(e,len(lista),'arquivos')
