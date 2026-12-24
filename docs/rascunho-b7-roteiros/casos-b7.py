# os casos do B7 no placar; roda na raiz do projeto DEPOIS de uma corrida completa de paisagens.mjs e campanha.mjs.
# O estado declarado de cada foto sai da corrida anterior; o registro roda tudo de novo e confere se o jogo confirma o declarado.
import json
p='tools/sertao/casos.json'
raw=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in raw else '\n'
d=json.loads(raw)
PAG=["src/sim","data","src/three/sertao","public/sertao-novo","sertao.html","src/ui","src/input","src/render","src/campanha.ts","src/roteiro-da-campanha.ts","vite.sertao.config.mts","tools/sertao/navegador.mjs","tools/sertao/foto.mjs"]
EV='docs/propostas/evidencias'
t=lambda n:f'tests/{n}.test.ts'
def e(campo,**k): return {'campo':campo,**k}
def dado(id,arquivo,*exige): return {'id':id,'tipo':'dados','arquivo':arquivo,'exige':list(exige)}
ESTACOES={'umDe':[c['id'] for c in json.load(open('data/clima.json',encoding='utf8'))['ciclo']]}
def foto(id,arquivo,folga=0,clima=True):
    v=json.load(open(f'{EV}/{arquivo}.json',encoding='utf8')); k=v['tick']
    return {'id':id,'tipo':'imagem','arquivo':f'{EV}/{arquivo}','estado':{'camera':{'pxPorCelula':round(v['camera']['pxPorCelula'])},'lado':v['lado'],'semente':v['semente'],
      'tick':k if folga==0 else {'min':max(0,k-folga),'max':k+folga},'clima':v['clima'] if clima else ESTACOES,'resolucao':v['resolucao'],**({'fase':v['fase']} if 'fase' in v else {})}}
def caso(id,testes,entradas,comando,provas):
    d['casos']=[c for c in d['casos'] if c['id']!=id]
    d['casos'].append({'id':id,'entradas':[*entradas],'comando':list(comando),'testes':list(testes),'provas':list(provas)})
TRAVA=['node','tools/trava-de-testes.js','node']; LIMPO=[e('falhas.length',igual=0),e('erros.length',igual=0),e('arvoreLimpa',igual=True)]
FASES=[x['id'] for x in json.load(open('docs/propostas/placar-reconstrucao.json',encoding='utf8'))['linhas']['fases']]; assert len(FASES)==10
AJUDA=['tests/helpers/jogador-da-campanha.ts','tests/helpers/jogador-da-vila.ts','tests/helpers/estrategias-da-campanha.ts','tests/helpers/planos-da-campanha.json']
caso('b7-alvos-sem-tela',[t('K-COMBATE-FASE-COM-MARCOS')],['src/sim','data','tools/jogar-campanha.js',AJUDA[0]],[*TRAVA,'tools/jogar-campanha.js'],
  [dado('alvos','test-output/I-COMBATE-CAMPANHA-JOGADA.json',e('falhas.length',igual=0),e('fases.length',igual=10),*[e(f'fases.{i}.alvos.length',min=3) for i in range(10)])])
caso('b7-regras-novas',[t('K-COMBATE-FASE-COM-MARCOS')],['src/sim','data','tools/data-rules.js','tools/gerar-fases.mjs','tools/roteiros-da-ia.mjs','tools/tiled/fases'],['node','tools/gerar-fases.mjs','--conferir'],
  [dado('fuga','test-output/K-COMBATE-FASE-COM-MARCOS-fuga.json',e('fim',min=1),e('marcos.length',min=2)),dado('portao','test-output/K-COMBATE-FASE-COM-MARCOS-portao.json',e('trancado',min=61),e('aberto',max=12))])
caso('b7-roteiro-na-tela',[t('sertao/K-TELA-ROTEIRO-DA-CAMPANHA')],[*PAG,'tools/shots/K-TELA-ROTEIRO-DA-CAMPANHA.js'],['npm','run','shot','--','K-TELA-ROTEIRO-DA-CAMPANHA'],
  [dado('roteiro','test-output/K-TELA-ROTEIRO-DA-CAMPANHA.json',e('ateOFim',igual=True),e('aberturaParou',igual=True),e('andouDepoisDaAbertura',min=1),e('retrato.largura',min=1),e('cliquePorBaixoDaFala',igual='CANVAS'),e('relidas',min=4),
    e('objetivosFeitos.1',igual='true'),e('motivoDaDerrota.length',min=20),e('desfecho.chuva',min=0.9))])
pa=json.load(open(f'{EV}/paisagens/paisagens.json',encoding='utf8'))
import glob,os
fotos={f:sorted(os.path.basename(x).removesuffix('.jpg') for x in glob.glob(f'{EV}/paisagens/{f}-*.jpg')) for f in FASES}
assert all(len(v)>=2 for v in fotos.values()), fotos
caso('b7-paisagens-no-build',[t('sertao/K-ARTE-PAISAGEM-DAS-DEZ-FASES')],[*PAG,'tools/sertao/paisagens.mjs'],[*TRAVA,'tools/sertao/paisagens.mjs'],
  [dado('paisagens',f'{EV}/paisagens/paisagens.json',e('falhas.length',igual=0),e('arvoreLimpa',igual=True),e('fases.length',igual=10),*[e(f'fases.{i}.erros.length',igual=0) for i in range(10)]),
   {**dado('critica',f'{EV}/paisagens/critica.json',*[e(f'fases.{f}.reconhece.length',min=20) for f in FASES],*[e(f'fases.{f}.defeitoQueImpede',igual=None) for f in FASES]),'gerada':False},
   *[foto(n,f'paisagens/{n}.jpg') for v in fotos.values() for n in v]])
caso('b7-campanha-sem-tela',[],['src/sim','data','tests/K-ENTREGA-CAMPANHA-PELA-INTERFACE.longo.test.ts',*AJUDA],['node','tools/trava-de-testes.js','npx','vitest','run','--config','vitest.longo.config.mts','tests/K-ENTREGA-CAMPANHA-PELA-INTERFACE.longo.test.ts'],
  [dado('campanha','test-output/K-ENTREGA-CAMPANHA-SEM-TELA.json',*[e(f'{f}:vencer.fim',igual='vitoria') for f in FASES],*[e(f'{f}:perder.fim',igual='derrota') for f in FASES])])
ca=json.load(open(f'{EV}/campanha/campanha.json',encoding='utf8')); assert not ca['falhas'] and not ca['ensaio'] and len(ca['vitorias'])==10==len(ca['derrotas'])
# o passo de cada captura e o que o jogo decidiu com a mao andando: varia entre corridas
caso('b7-campanha-no-build',[],[*PAG,'tools/sertao/campanha.mjs','tools/sertao/mao.mjs',*AJUDA],[*TRAVA,'tools/sertao/campanha.mjs'],
  [dado('campanha',f'{EV}/campanha/campanha.json',*LIMPO,e('ensaio',igual=False),e('vitorias.length',igual=10),e('derrotas.length',igual=10)),
   *[foto(f'{f}-abertura',f'campanha/{f}/abertura.jpg',folga=60) for f in FASES],
   *[foto(f'{f}-{m}',f'campanha/{f}/{m}.jpg',folga=6000,clima=False) for f in FASES for m in ('meio','fecho','derrota')],
   foto('desfecho','campanha/desfecho/cena.jpg',folga=200,clima=False)])
open(p,'w',encoding='utf8',newline='').write((json.dumps(d,ensure_ascii=False,indent=2)+'\n').replace('\n',nl))
p='docs/propostas/placar-reconstrucao.json'
raw=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in raw else '\n'; d=json.loads(raw)
def linha(id,provas): next(x for x in d['linhas']['aceites'] if x['id']==id)['provas']=[{'caso':c,**({'prova':q} if q else {})} for c,q in provas]
for l in d['linhas']['fases']:
    f=l['id']; l['provas']=[{'caso':'b7-campanha-no-build','prova':f'{f}-{m}'} for m in ('abertura','meio','fecho','derrota')]+[{'caso':'b7-paisagens-no-build','prova':n} for n in fotos[f]]
linha('b7-alvos-da-campanha',[('b7-alvos-sem-tela','alvos')])
linha('b7-campanha-pela-interface',[('b7-campanha-no-build','campanha'),('b7-campanha-no-build','desfecho'),('b7-campanha-sem-tela','campanha')])
linha('b7-derrotas-e-reinicio',[('b7-campanha-no-build','campanha'),('b7-campanha-sem-tela','campanha')]+[('b7-campanha-no-build',f'{f}-derrota') for f in FASES])
linha('b7-regras-novas',[('b7-regras-novas','fuga'),('b7-regras-novas','portao')])
linha('b7-abertura-fecho-retratos',[('b7-roteiro-na-tela','roteiro'),('b7-paisagens-no-build','paisagens'),('b7-paisagens-no-build','critica')]+[('b7-campanha-no-build',f'{f}-{m}') for f in FASES for m in ('abertura','fecho')])
open(p,'w',encoding='utf8',newline='').write((json.dumps(d,ensure_ascii=False,indent=2)+'\n').replace('\n',nl))
