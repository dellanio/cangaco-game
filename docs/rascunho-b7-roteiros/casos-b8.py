# os casos do B8 no placar; roda na raiz do projeto DEPOIS de uma corrida de desempenho, telas, som, paginas, regua, sessenta-minutos e herdadas.
import json,glob,os
p='tools/sertao/casos.json'
raw=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in raw else '\n'
d=json.loads(raw)
PAG=["src/sim","data","src/three/sertao","public/sertao-novo","sertao.html","src/ui","src/input","src/render","src/campanha.ts","src/roteiro-da-campanha.ts","vite.sertao.config.mts","tools/sertao/navegador.mjs","tools/sertao/foto.mjs"]
MED=['tools/sertao/medida.mjs','tools/sertao/cenas-da-medida.mjs','tools/sertao/cenarios-sim.mjs']
EV='docs/propostas/evidencias'
t=lambda n:f'tests/{n}.test.ts'
def e(campo,**k): return {'campo':campo,**k}
def dado(id,arquivo,*exige,gerada=True): return {'id':id,'tipo':'dados','arquivo':arquivo,'exige':list(exige),**({} if gerada else {'gerada':False})}
def foto(id,arquivo,folga=0):
    v=json.load(open(f'{EV}/{arquivo}.json',encoding='utf8')); k=v['tick']
    ESTACOES={'umDe':[c['id'] for c in json.load(open('data/clima.json',encoding='utf8'))['ciclo']]}
    return {'id':id,'tipo':'imagem','arquivo':f'{EV}/{arquivo}','estado':{'camera':{'pxPorCelula':round(v['camera']['pxPorCelula'])},'lado':v['lado'],'semente':v['semente'],
      'tick':k if folga==0 else {'min':max(0,k-folga),'max':k+folga},'clima':v['clima'] if folga==0 else ESTACOES,'resolucao':v['resolucao']}}
def caso(id,testes,entradas,comando,provas):
    d['casos']=[c for c in d['casos'] if c['id']!=id]
    d['casos'].append({'id':id,'entradas':[*entradas],'comando':list(comando),'testes':list(testes),'provas':list(provas)})
TRAVA=['node','tools/trava-de-testes.js','node']; BOM=[e('falhas.length',igual=0),e('arvoreLimpa',igual=True)]
D=f'{EV}/desempenho/desempenho.json'
vale=lambda *ks:[e('segundos',igual=60),e('corridas',igual=5),e('velocidade',igual=1),e('arvoreLimpa',igual=True),*[x for k in ks for x in (e(f'resumo.{k}.cumpre',igual=True),e(f'resumo.{k}.corridas',igual=5))]]
caso('b8-desempenho-no-build',[t('sertao/K-ENTREGA-DESEMPENHO-NAS-DUAS-PLACAS'),t('sertao/K-ARTE-EFEITOS-NO-LIMITE')],[*PAG,*MED,'tools/sertao/desempenho.mjs'],[*TRAVA,'tools/sertao/desempenho.mjs'],
  [dado('rtx-120',D,*vale('rtx-vila-120','rtx-vila-viva-120')),dado('rtx-300',D,*vale('rtx-combate-300')),dado('rtx-600',D,e('resumo.rtx-combate-600.corridas',igual=5)),dado('rtx-1000',D,*vale('rtx-desenho-1000')),
   dado('radeon-120',D,*vale('radeon-vila-120','radeon-vila-viva-120')),dado('radeon-300',D,*vale('radeon-combate-300')),
   dado('orcamento',D,*BOM,e('orcamento.length',igual=10),*[x for i in range(10) for x in (e(f'orcamento.{i}.chamadas',max=150),e(f'orcamento.{i}.triangulos',max=1200000),e(f'orcamento.{i}.texturaMiB',max=256))])])
caso('b8-tres-vezes-no-build',[],[*PAG,*MED,'tools/sertao/desempenho.mjs'],[*TRAVA,'tools/sertao/desempenho.mjs','--velocidade','3','--segundos','15','--corridas','2','--casos','vila-viva-120,vila-120,combate-300,combate-600'],
  [dado('tres-vezes',f'{EV}/desempenho/desempenho-3x.json',*BOM,e('velocidade',igual=3),e('linhas.length',igual=16))])
caso('b8-sessenta-minutos',[],[*PAG,*MED,'tools/sertao/sessenta-minutos.mjs'],[*TRAVA,'tools/sertao/sessenta-minutos.mjs'],
  [dado('uma-hora',f'{EV}/sessenta-minutos/sessenta-minutos.json',*BOM,e('minutos',min=60),e('trocas.length',min=10),e('daHora.length',min=12))])
caso('b8-telas-e-teclado',[t('K-TELA-TELAS-E-TECLADO')],[*PAG,'tools/sertao/telas.mjs'],[*TRAVA,'tools/sertao/telas.mjs'],
  [dado(f'telas-{w}',f'{EV}/telas/{w}/telas.json',*BOM,e('erros.length',igual=0),e('telas.length',min=15)) for w in (1366,1920)])
caso('b8-som-da-partida',[t('sertao/K-TELA-AUDIO-DA-PARTIDA')],[*PAG,*MED,'tools/sertao/som-da-partida.mjs'],[*TRAVA,'tools/sertao/som-da-partida.mjs'],[dado('audio',f'{EV}/audio/audio.json',*BOM)])
caso('b8-manifesto',[t('sertao/K-ARTE-MANIFESTO-DA-ENTREGA')],['public/sertao-novo','src/three/sertao','tools/sertao/manifesto.mjs','tools/sertao/arte'],['node','tools/sertao/manifesto.mjs','--conferir'],[])
caso('b8-paginas',[t('K-TELA-HUD-SEM-IMAGEM-ANTIGA')] if os.path.exists(t('K-TELA-HUD-SEM-IMAGEM-ANTIGA')) else [],['src','data','assets','public','index.html','three.html','sertao.html','tools/sertao/paginas.mjs','tools/shots/K-TELA-SERTAO-PAGINA.js'],
  [*TRAVA,'tools/sertao/paginas.mjs'],[dado('paginas',f'{EV}/paginas/paginas.json',*BOM,e('erros.length',igual=0),e('comparadas.iguais',igual=True),e('pedidos',min=50),e('recusa.length',min=10))])
caso('b8-falhas-herdadas',[],['src','data','tests','tools/shots','tools/shot.js','tools/sertao/herdadas.mjs','tools/sertao/herdadas-causas.json'],[*TRAVA,'tools/sertao/herdadas.mjs','--rodar-roteiros'],
  [dado('herdadas',f'{EV}/falhas-herdadas/herdadas.json',*BOM,e('total',igual=57),e('passaram',igual=57))])
CAT=['direcao-de-arte','unidades','ameacas','interacoes','mundo','materiais','luz','movimento-e-efeitos','interface','desempenho']
for perfil in ('alto','leve'):
    fs=sorted(os.path.basename(x).removesuffix('.jpg') for x in glob.glob(f'{EV}/regua/{perfil}/*.jpg')); assert len(fs)==12,(perfil,fs)
    caso(f'b8-regua-{perfil}',[],[*PAG,*MED,'tools/sertao/regua.mjs'],[*TRAVA,'tools/sertao/regua.mjs','--perfis',perfil],
      [dado('regua',f'{EV}/regua/{perfil}/regua.json',*BOM,e('cenas.length',igual=12),e('perfil',igual=perfil)),
       dado('notas',f'{EV}/regua/{perfil}/notas.json',e('media',min=2.3),e('reprovacaoDireta',igual=None),*[x for c in CAT for x in (e(f'categorias.{c}.depois',min=2),e(f'categorias.{c}.prova.length',min=20))],gerada=False),
       # o jogo anda de verdade antes de cada foto: o passo pode variar entre corridas
       *[foto(n,f'regua/{perfil}/{n}.jpg',folga=400) for n in fs]])
open(p,'w',encoding='utf8',newline='').write((json.dumps(d,ensure_ascii=False,indent=2)+'\n').replace('\n',nl))
p='docs/propostas/placar-reconstrucao.json'
raw=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in raw else '\n'; d=json.loads(raw)
def linha(id,*provas): next(x for x in d['linhas']['aceites'] if x['id']==id)['provas']=[{'caso':c,**({'prova':q} if q else {})} for c,q in provas]
for a,q in [('b8-desempenho-rtx-120','rtx-120'),('b8-desempenho-rtx-300','rtx-300'),('b8-desempenho-rtx-1000-desenho','rtx-1000'),('b8-desempenho-radeon-120','radeon-120'),('b8-desempenho-radeon-300','radeon-300')]: linha(a,('b8-desempenho-no-build',q))
linha('b8-orcamento-do-quadro',('b8-desempenho-no-build','orcamento'),('b8-tres-vezes-no-build','tres-vezes'))
linha('b8-sessenta-minutos',('b8-sessenta-minutos','uma-hora'))
linha('b8-telas-e-teclado',('b8-telas-e-teclado','telas-1366'),('b8-telas-e-teclado','telas-1920'))
linha('b8-audio',('b8-som-da-partida','audio'))
for perfil in ('alto','leve'):
    fs=sorted(os.path.basename(x).removesuffix('.jpg') for x in glob.glob(f'{EV}/regua/{perfil}/*.jpg'))
    linha(f'b8-regua-{perfil}',(f'b8-regua-{perfil}','notas'),(f'b8-regua-{perfil}','regua'),*[(f'b8-regua-{perfil}',n) for n in fs])
linha('b8-manifesto-da-arte',('b8-manifesto',None))
linha('b8-paginas-antigas',('b8-paginas','paginas'))
linha('b8-hud-sem-imagem-antiga',('b8-paginas','paginas'))
linha('b8-falhas-herdadas',('b8-falhas-herdadas','herdadas'))
open(p,'w',encoding='utf8',newline='').write((json.dumps(d,ensure_ascii=False,indent=2)+'\n').replace('\n',nl))
