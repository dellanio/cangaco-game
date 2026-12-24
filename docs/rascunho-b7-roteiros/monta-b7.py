# monta-b7.py <etapa>: traz do clone b6 (ramos b7 e b8) os arquivos de UMA etapa do B7 para a arvore principal, sem commit; escreve a lista em b7-<etapa>.txt
#   aceites | regra | muralha | roteiro | paisagem | campanha
import subprocess, sys, re, os
S='C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad'; M=os.environ.get('MONTA','D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja')
os.chdir(M)
def git(*a, dir=M): return subprocess.run(['git',*a],cwd=dir,capture_output=True).stdout
def clone(ref,f): 
    r=subprocess.run(['git','show',f'{ref}:{f}'],cwd=S+'/b6',capture_output=True); assert r.returncode==0,(ref,f,r.stderr); return r.stdout
def grava(f,b):
    os.makedirs(os.path.dirname(f) or '.',exist_ok=True)
    # quebra de linha do arquivo que ja existe aqui; novo entra com LF (o git desta copia converte)
    if os.path.exists(f) and not f.endswith(('.png','.webp','.glb','.poses')):
        crlf=b'\r\n' in open(f,'rb').read(); b=b.replace(b'\r\n',b'\n'); b=b.replace(b'\n',b'\r\n') if crlf else b
    open(f,'wb').write(b)
mudou=lambda a,b: git('diff','--name-only',f'{a}...{b}',dir=S+'/b6').decode().split()
FASES=[f for f in mudou('b6','b7') if f.startswith(('data/campanha/','tools/tiled/fases/'))]
REGRA=['src/render/eventos-da-sim.ts','tests/I-IA-CAMPANHA.test.ts','tests/I-TERRENO-FASE-NA-SIM.test.ts','BALANCE_LOG.md','tools/gerar-fases.mjs','tools/fase-formato.mjs','tools/fase-formato.d.mts','tools/roteiros-da-ia.mjs','tools/jogar-campanha.js','tests/K-COMBATE-FASE-COM-MARCOS.test.ts','tests/helpers/jogador-da-campanha.ts','tests/helpers/jogador-da-vila.ts','docs/planos/2026-12-22-K-decisoes-por-fase.md']
ROTEIRO=['src/roteiro-da-campanha.ts','src/campanha.ts','data/roteiro-da-campanha.json','src/ui/falas.ts','src/ui/objetivos-da-fase.ts','src/ui/fim-de-partida.ts','src/ui/estilo.css','src/three/sertao/desfecho.ts','src/three/sertao/entrada.ts','src/three/sertao/partida.ts','src/three/sertao/interface/icones.ts','tests/sertao/K-TELA-ROTEIRO-DA-CAMPANHA.test.ts','tools/shots/K-TELA-ROTEIRO-DA-CAMPANHA.js','tools/sertao/retratos-da-campanha.py']
CAMPANHA=['tests/K-ENTREGA-CAMPANHA-PELA-INTERFACE.longo.test.ts','tests/LONGO-lista.test.ts','tests/helpers/estrategias-da-campanha.ts','tests/helpers/planos-da-campanha.json','tools/sertao/campanha.mjs','tools/sertao/tempos-da-campanha.mjs','tools/sertao/placar-regra.mjs','tests/sertao/K-ENTREGA-PLACAR.test.ts']
def corta_regras(t, funcoes):
    """data-rules.js do b7 sem as duas funcoes de tela; `funcoes`: as que ficam"""
    nl='\n'; t=t.replace('\r\n','\n')
    marcos={'validarRoteiroDaCampanha':'/** K-TELA-ROTEIRO-DA-CAMPANHA — a fala mais longa','validarPaisagemDaCampanha':'/**\n * K-ARTE-PAISAGEM-DAS-DEZ-FASES — o dado da paisagem'}
    fim=t.index('module.exports = ')
    ini={k:t.index(v) for k,v in marcos.items()}
    ordem=sorted(ini,key=ini.get)
    pedacos={ordem[0]:t[ini[ordem[0]]:ini[ordem[1]]], ordem[1]:t[ini[ordem[1]]:fim]}
    cab=t[:ini[ordem[0]]]; exp=t[fim:]
    for k in marcos:
        if k not in funcoes: exp=exp.replace(k+', ','')
    return cab+''.join(pedacos[k] for k in ordem if k in funcoes)+exp
# consertos do B7 feitos depois do rascunho, no ramo b8: o arquivo que mudou entre 068d236e e a ponta do b8 vem sempre de la (conferido: antes disso ele era igual nos dois ramos,
# ou ja era trazido do b8)
CONSERTOS=set(git('diff','--name-only','068d236e','b8',dir=S+'/b6').decode().split())
def etapa(e):
    f=[]
    def traz(ref,fs):
        for x in fs: grava(x,clone('b8' if x in CONSERTOS else ref,x)); f.append(x)
    if e=='aceites':
        # o bloco B7 do BUILD_PLAN do clone, no fim do daqui
        de=clone('b8','BUILD_PLAN.md').decode('utf8').replace('\r\n','\n')
        i=de.index('### Bloco B7 — dez fases e roteiro'); j=de.index('### Bloco B8',i); bloco=open(S+'/aceite-posto.md',encoding='utf8').read().replace('\r\n','\n').strip('\n')+'\n\n'+de[i:j].rstrip()+'\n'
        b=open('BUILD_PLAN.md',encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in b else '\n'
        assert '### Bloco B7 —' not in b
        open('BUILD_PLAN.md','w',encoding='utf8',newline='').write(b.rstrip()+nl+nl+bloco.replace('\n',nl)); f.append('BUILD_PLAN.md')
        traz('b8',['docs/planos/2026-12-22-K-decisoes-por-fase.md','pianco-campanha-10-missoes.md'])
    if e=='regra':
        traz('b7',FASES+[x for x in mudou('b6','b7') if x.startswith('src/sim/')]+REGRA)
        grava('tools/data-rules.js',corta_regras(clone('b7','tools/data-rules.js').decode('utf8'),[]).encode('utf8')); f.append('tools/data-rules.js')
    if e=='muralha': traz('b8',['data/campanha/fase-10-cabedelo.json','tools/tiled/fases/fase-10-cabedelo.tmj'])
    if e=='roteiro':
        traz('b7',ROTEIRO+[x for x in mudou('b6','b7') if 'retratos-da-campanha/' in x])
        grava('tools/data-rules.js',corta_regras(clone('b7','tools/data-rules.js').decode('utf8'),['validarRoteiroDaCampanha']).encode('utf8')); f.append('tools/data-rules.js')
        v=clone('b7','tools/validate-data.js').decode('utf8'); v=v.replace(', validarPaisagemDaCampanha }',' }').replace(", ...validarPaisagemDaCampanha(dados, campanha, interfaceUi['paisagem-da-campanha'])",''); assert 'Paisagem' not in v
        grava('tools/validate-data.js',v.encode('utf8'))
        q=clone('b7','tools/data-schema.js').decode('utf8'); assert "'paisagem-da-campanha'" in q; q=re.sub(r", 'paisagem-da-campanha'",'',q); assert 'paisagem-da-campanha' not in q
        grava('tools/data-schema.js',q.encode('utf8'))
        d=clone('b7','tools/data-rules.d.ts').decode('utf8').replace('\r\n','\n'); d='\n'.join(l for l in d.split('\n') if 'validarPaisagemDaCampanha' not in l)
        grava('tools/data-rules.d.ts',d.encode('utf8')); f+=['tools/validate-data.js','tools/data-schema.js','tools/data-rules.d.ts']
    if e=='paisagem':
        feitos=set(FASES+REGRA+ROTEIRO+CAMPANHA+['BUILD_PLAN.md','PROGRESS.md','docs/planos/2026-12-22-K-decisoes-por-fase.md','pianco-campanha-10-missoes.md','public/sertao-novo/manifesto.json','tools/data-rules.js','eslint.config.mjs','tools/sertao/casos.json'])
        resto=[x for x in mudou('b6','b7') if x not in feitos and not x.startswith('src/sim/') and 'retratos-da-campanha/' not in x and x not in ('tools/sertao/retratos-da-campanha.py',)]
        # o restolho da roca do mapa ja e desta etapa: a planta, a vegetacao e o teste vem do b8
        do_b8=['tests/sertao/K-ARTE-PAISAGEM-DAS-DEZ-FASES.test.ts','src/three/sertao/mundo/vegetacao.ts','tools/sertao/blender/plantas.py']
        traz('b7',[x for x in resto if x not in do_b8]+['tools/data-rules.js','tools/validate-data.js','tools/data-schema.js','tools/data-rules.d.ts'])
        traz('b8',do_b8+[x for x in ('tools/sertao/blender/casa.py',) if x in CONSERTOS and x not in resto])
        m=open('src/three/sertao/mundo/mundo.ts',encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in m else '\n'
        for a,b in [("import { criarVegetacao } from './vegetacao';\n","import { criarVegetacao } from './vegetacao';\nimport type { Vegetacao } from './vegetacao';\n"),("  readonly cenario: Cenario;\n","  readonly cenario: Cenario;\n  readonly vegetacao: Vegetacao;\n"),("estoque, cenario, gente, sinais, planos, placas, efeitos, projeteis,\n","estoque, cenario, vegetacao, gente, sinais, planos, placas, efeitos, projeteis,\n")]:
            a,b=a.replace('\n',nl),b.replace('\n',nl); assert m.count(a)==1,a; m=m.replace(a,b)
        open('src/three/sertao/mundo/mundo.ts','w',encoding='utf8',newline='').write(m)
    if e=='aceites' or e=='paisagem': pass
    if e=='paisagem':
        l=open('eslint.config.mjs',encoding='utf8',newline='').read(); a="'tools/sertao/campanha.mjs'"; assert l.count(a)==1
        open('eslint.config.mjs','w',encoding='utf8',newline='').write(l.replace(a,a+", 'tools/sertao/paisagens.mjs'")); f.append('eslint.config.mjs')
    if e=='campanha': traz('b7',[x for x in CAMPANHA if not x.endswith('planos-da-campanha.json')]); traz('b8',['tests/helpers/planos-da-campanha.json'])
    open(f'{S}/b7-{e}.txt','w',encoding='utf8',newline='\n').write('\n'.join(dict.fromkeys(f))+'\n'); print(e,len(f),'arquivos')
etapa(sys.argv[1])
