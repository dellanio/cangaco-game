# os casos do B6 no placar; roda na raiz do projeto DEPOIS de uma corrida de elenco, golpes, batalha, movimento e dois-clientes.
# O estado declarado de cada foto sai da corrida anterior; o registro roda tudo de novo e confere se o jogo confirma o declarado.
import json
p='tools/sertao/casos.json'
raw=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in raw else '\n'
d=json.loads(raw)
PAG=["src/sim","data","src/three/sertao","public/sertao-novo","sertao.html","src/ui","src/input","src/render","src/campanha.ts","vite.sertao.config.mts","tools/sertao/navegador.mjs","tools/sertao/foto.mjs"]
EV='docs/propostas/evidencias'
t=lambda n:f'tests/{n}.test.ts'
def e(campo,**k): return {'campo':campo,**k}
def dado(id,arquivo,*exige): return {'id':id,'tipo':'dados','arquivo':arquivo,'exige':list(exige)}
def foto(id,arquivo,folga=0):
    v=json.load(open(f'{EV}/{arquivo}.json',encoding='utf8')); k=v['tick']
    return {'id':id,'tipo':'imagem','arquivo':f'{EV}/{arquivo}','estado':{'camera':{'pxPorCelula':round(v['camera']['pxPorCelula'])},'lado':v['lado'],'semente':v['semente'],
      'tick':k if folga==0 else {'min':max(0,k-folga),'max':k+folga},'clima':v['clima'],'resolucao':v['resolucao'],'leitura':v['leitura']}}
def caso(id,testes,entradas,comando,provas):
    d['casos']=[c for c in d['casos'] if c['id']!=id]
    d['casos'].append({'id':id,'entradas':[*entradas],'comando':list(comando),'testes':list(testes),'provas':list(provas)})
TRAVA=['node','tools/trava-de-testes.js','node']; LIMPO=[e('falhas.length',igual=0),e('erros.length',igual=0),e('arvoreLimpa',igual=True)]
ZOOMS=(80,44,22); LEITURAS=('cor','cinza')
caso('b6-elenco-no-build',[t('sertao/K-ARTE-VINTE-E-NOVE-UNIDADES')],[*PAG,'tools/sertao/elenco.mjs'],[*TRAVA,'tools/sertao/elenco.mjs'],
  [dado('elenco',f'{EV}/elenco/elenco.json',*LIMPO,e('unidades',igual=29)),
   *[foto(f'elenco-{z}px-{l}',f'elenco/elenco-{z}px-{l}.jpg') for z in ZOOMS for l in LEITURAS],
   *[foto(f'rumos-{z}px-cor',f'elenco/rumos-{z}px-cor.jpg') for z in (80,44)]])
caso('b6-golpes-no-build',[t('sertao/K-TELA-GOLPE-A-GOLPE'),t('sertao/K-TELA-PERFIL-ALTO-E-LEVE')],[*PAG,'tools/sertao/golpes.mjs','tests/helpers/batalha-ate-o-fim.ts'],[*TRAVA,'tools/sertao/golpes.mjs'],
  [dado('golpes',f'{EV}/golpes/golpes.json',*LIMPO,e('rodadas.length',igual=4),*[e(f'rodadas.{i}.quadrosTortos',igual=0) for i in range(4)],*[e(f'rodadas.{i}.hashIgual',igual=True) for i in range(4)],e('tiras.length',igual=30))])
caso('b6-batalha-no-build',[t('sertao/K-TELA-TROPA-LEGIVEL')],[*PAG,'tools/sertao/batalha.mjs','tools/sertao/mao.mjs','tests/helpers/batalha-ate-o-fim.ts'],[*TRAVA,'tools/sertao/batalha.mjs'],
  [dado('batalha',f'{EV}/batalha-60x60/batalha.json',*LIMPO,e('hashRefeito',igual=True),e('fotos.length',igual=18),e('fotos.0.tela.destinos',min=1),e('fotos.5.tela.destinos',min=1)),
   # a critica e escrita por quem abriu as fotos: o roteiro nao a gera
   {**dado('critica',f'{EV}/batalha-60x60/critica.json',*[e(f'momentos.{m}.{c}.length',min=20) for m in ('aproximacao','choque','fim') for c in ('lados','frente','ameaca','destino','resultado')],e('ambiguidades.length',igual=0)),'gerada':False},
   # os momentos sao decididos pelo mouse com o jogo andando: o passo pode variar entre corridas
   *[foto(f'{m}-{z}px-{l}',f'batalha-60x60/{m}-{z}px-{l}.jpg',folga=400) for m in ('aproximacao','choque','fim') for z in ZOOMS for l in LEITURAS]])
caso('b6-movimento-no-build',[t('sertao/K-ARTE-VINTE-E-NOVE-UNIDADES')],[*PAG,'tools/sertao/movimento.mjs','tools/sertao/mao.mjs'],[*TRAVA,'tools/sertao/movimento.mjs'],
  [dado('movimento',f'{EV}/movimento/movimento.json',*LIMPO,e('filme.velocidade',igual=1),e('saltos.length',igual=0),e('viradas',min=1))])
caso('b6-lado-local',[t('sertao/K-TELA-LADO-LOCAL')],['src/ui','src/three/sertao','src/sim','data'],(),())
caso('b6-dois-clientes-no-build',[t('K-TELA-MINIMAPA-SEM-ZONA-MORTA')],[*PAG,'src/rede','tools/sertao/dois-clientes.mjs','tools/sertao/sala.mjs'],[*TRAVA,'tools/sertao/dois-clientes.mjs'],
  [dado('dois-clientes',f'{EV}/dois-clientes/dois-clientes.json',*LIMPO,e('passosDiferentes',igual=0),e('passosComparados',min=600),e('fotos.length',igual=6),e('minimapa.length',igual=2),e('lutandoNaFoto.0',min=1),e('lutandoNaFoto.1',min=1))])
open(p,'w',encoding='utf8',newline='').write((json.dumps(d,ensure_ascii=False,indent=2)+'\n').replace('\n',nl))
p='docs/propostas/placar-reconstrucao.json'
raw=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in raw else '\n'; d=json.loads(raw)
def linha(id,provas): next(x for x in d['linhas']['aceites'] if x['id']==id)['provas']=[{'caso':c,**({'prova':q} if q else {})} for c,q in provas]
grade=json.load(open(f'{EV}/elenco/elenco.json',encoding='utf8'))['grade']
assert len(d['linhas']['unidades'])==29==len(grade) and {l['id'] for l in d['linhas']['unidades']}==set(grade)
for l in d['linhas']['unidades']:
    g=grade[l['id']]; onde=f"unidade {g['numero']} da prancha, linha {g['linha']}, coluna {g['coluna']}, de frente e de costas: {g['nome']}"
    l['provas']=[{'caso':'b6-elenco-no-build','prova':f'elenco-{z}px-cor','onde':onde} for z in ZOOMS]
linha('b6-prancha-tres-zooms',[('b6-elenco-no-build',f'elenco-{z}px-{l}') for z in ZOOMS for l in LEITURAS]+[('b6-elenco-no-build','elenco')])
linha('b6-animacao-em-movimento',[('b6-movimento-no-build','movimento')])
linha('b6-batalha-60x60-legivel',[('b6-batalha-no-build','batalha'),('b6-batalha-no-build','critica')]+[('b6-batalha-no-build',f'{m}-{z}px-{l}') for m in ('aproximacao','choque','fim') for z in ZOOMS for l in LEITURAS])
linha('b6-eventos-do-golpe',[('b6-golpes-no-build','golpes')])
linha('b6-lado-local',[('b6-lado-local',None)])
linha('b6-dois-clientes',[('b6-dois-clientes-no-build','dois-clientes')])
open(p,'w',encoding='utf8',newline='').write((json.dumps(d,ensure_ascii=False,indent=2)+'\n').replace('\n',nl))
