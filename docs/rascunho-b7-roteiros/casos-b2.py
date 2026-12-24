import json,re
p='tools/sertao/casos.json'
raw=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in raw else '\n'
d=json.loads(raw)
SIM=['src/sim','data']
def caso(id,testes=(),entradas=(),comando=(),provas=()):
    assert not any(c['id']==id for c in d['casos']),id
    d['casos'].append({'id':id,'entradas':[*SIM,*testes,*entradas],'comando':list(comando),'testes':list(testes),'provas':list(provas)})
def dado(id,arquivo,*exige): return {'id':id,'tipo':'dados','arquivo':arquivo,'exige':list(exige)}
def e(campo,**k): return {'campo':campo,**k}
t=lambda n:f'tests/{n}.test.ts'
LONGO=['node','tools/trava-de-testes.js','npx','vitest','run','--config','vitest.longo.config.mts']
g='test-output/K-COMBATE-FECHO-DA-BATALHA-GRANDE.json'
caso('b2-batalhas-ate-o-fim',[t('K-COMBATE-FECHO-DA-BATALHA')],['tests/helpers/batalha-ate-o-fim.ts',t('K-COMBATE-FECHO-DA-BATALHA-GRANDE.longo')],[*LONGO,'tests/K-COMBATE-FECHO-DA-BATALHA-GRANDE'],
  [dado('cento-e-cinquenta',g,e('150 cabras.maisParado.passos',max=200),e('150 cabras.golpes',min=1),e('150 misturados.maisParado.passos',max=200),e('150 misturados.tiros',min=1))])
caso('b2-rede-com-ordens-da-batalha',[t('K-COMBATE-FECHO-DA-BATALHA-rede')],['server/src','src/rede','tests/helpers/ambiente-de-sala.ts'],(),
  [dado('dois-jogadores','test-output/K-COMBATE-FECHO-DA-BATALHA-rede-0.json',e('hashes',min=36),e('eventos.unit-struck',min=1)),
   dado('com-ia','test-output/K-COMBATE-FECHO-DA-BATALHA-rede-1.json',e('hashes',min=44),e('vistos.golpesDaIA',min=1))])
caso('b2-save-e-versao',[t('D-SAVE-VILA-PRONTA'),t('J-ENTREGA-SERVIDOR-DE-SALA-servidor')],['server/src','src/rede','src/arquivo-da-partida.ts','tests/fixtures'])
for item,arqs in {'atirar-por-ordem':['K-COMBATE-ATIRAR-POR-ORDEM'],'grupo-permanente':['K-COMBATE-GRUPO-PERMANENTE'],'parar-dividir-juntar':['K-COMBATE-PARAR-DIVIDIR-JUNTAR','K-COMBATE-BANDO-NA-MAO'],
  'socorro':['K-COMBATE-SOCORRO'],'perseguicao':['K-COMBATE-PERSEGUICAO'],'recomposicao':['K-COMBATE-RECOMPOSICAO'],'ia-em-formacao':['K-IA-ATAQUE-EM-FORMACAO'],'investida-por-fileiras':['K-COMBATE-INVESTIDA-POR-FILEIRAS']}.items():
    extra=['src/ui','src/input'] if item=='parar-dividir-juntar' else []
    if item=='ia-em-formacao':
        caso(f'b2-{item}',[t(a) for a in arqs],[t('K-IA-DIFICULDADES-LADO-A-LADO.longo')],[*LONGO,'tests/K-IA-DIFICULDADES'])
    else: caso(f'b2-{item}',[t(a) for a in arqs],extra)
caso('b2-bando-na-tela',(),['src/ui','src/input','src/three/sertao','public/sertao-novo','sertao.html','tools/shots/K-COMBATE-BANDO-NA-TELA.js'],['npm','run','shot','--','K-COMBATE-BANDO-NA-TELA'],
  [dado('roteiro','test-output/K-COMBATE-BANDO-NA-TELA.json',e('tiro.disparos.length',min=6),e('socorro.acudiram',min=4),e('socorro.arrumou',igual=True),e('fileira.bandos.length',igual=1),e('fimDaLuta',min=1))])
d['casos'].append({'id':'b2-fechamento-rodado','entradas':['docs/propostas/evidencias/b2-fechamento-rodado/fechamento.json'],'comando':[],'testes':[],'provas':[
  {'id':'comandos','tipo':'dados','gerada':False,'arquivo':'docs/propostas/evidencias/b2-fechamento-rodado/fechamento.json','exige':[e('arvoreLimpa',igual=True),e('comandos.length',igual=6),*[e(f'comandos.{i}.saida',igual=0) for i in range(6)]]}]})
open(p,'w',encoding='utf8',newline='').write((json.dumps(d,ensure_ascii=False,indent=2)+'\n').replace('\n',nl))
p='docs/propostas/placar-reconstrucao.json'
raw=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in raw else '\n'; d=json.loads(raw)
def linha(grupo,id,provas):
    l=next(x for x in d['linhas'][grupo] if x['id']==id); l['provas']=provas
R='npm run shot -- K-COMBATE-BANDO-NA-TELA: '
onde={'atirar-por-ordem':'capitulo 3, captura 3-tiro-por-ordem','grupo-permanente':'capitulo 1, captura 1-barra','parar-dividir-juntar':'capitulo 2, captura 2-dividido','socorro':'capitulo 4, captura 4-socorro','recomposicao':'capitulo 5, captura 5-fileira-refeita'}
for i in ['atirar-por-ordem','grupo-permanente','parar-dividir-juntar','socorro','perseguicao','recomposicao','ia-em-formacao','investida-por-fileiras']:
    pr=[{'caso':f'b2-{i}','onde':'os casos do arquivo de teste do item, na simulacao'}]
    if i in onde: pr.append({'caso':'b2-bando-na-tela','prova':'roteiro','onde':onde[i]})
    linha('batalha',i,pr)
linha('aceites','b2-batalhas-20-60-150',[{'caso':'b2-batalhas-ate-o-fim'}])
linha('aceites','b2-duas-partidas-em-rede',[{'caso':'b2-rede-com-ordens-da-batalha'}])
linha('aceites','b2-saves-antigos',[{'caso':'b2-save-e-versao'}])
linha('aceites','b2-fechamento',[{'caso':'b2-fechamento-rodado'}])
open(p,'w',encoding='utf8',newline='').write((json.dumps(d,ensure_ascii=False,indent=2)+'\n').replace('\n',nl))
