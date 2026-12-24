# os casos do B5 no placar; roda na raiz do projeto, depois de uma corrida de casas.mjs (a grade das pranchas sai dela)
import json
p='tools/sertao/casos.json'
raw=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in raw else '\n'
d=json.loads(raw)
PAG=["src/sim","data","src/three/sertao","public/sertao-novo","sertao.html","src/ui","src/input","src/render","src/campanha.ts","vite.sertao.config.mts","tools/sertao/navegador.mjs","tools/sertao/foto.mjs"]
EV='docs/propostas/evidencias'
t=lambda n:f'tests/{n}.test.ts'
def e(campo,**k): return {'campo':campo,**k}
def dado(id,arquivo,*exige): return {'id':id,'tipo':'dados','arquivo':arquivo,'exige':list(exige)}
def foto(id,arquivo,px,clima,resolucao,tick,**mais): return {'id':id,'tipo':'imagem','arquivo':arquivo,'estado':{'camera':{'pxPorCelula':px},'lado':0,'semente':1,'tick':tick,'clima':clima,'resolucao':resolucao,**mais}}
def caso(id,testes,entradas,comando,provas):
    d['casos']=[c for c in d['casos'] if c['id']!=id]
    d['casos'].append({'id':id,'entradas':[*entradas],'comando':list(comando),'testes':list(testes),'provas':list(provas)})
TRAVA=['node','tools/trava-de-testes.js','node']
LIMPO=[e('falhas.length',igual=0),e('erros.length',igual=0),e('arvoreLimpa',igual=True)]
HD=[1920,1080]; T={'min':0,'max':200}
caso('b5-casas-no-build',[t('sertao/K-ARTE-TRINTA-PREDIOS'),t('sertao/K-OBRA-ESTADOS-DO-PREDIO')],[*PAG,'tools/sertao/casas.mjs'],[*TRAVA,'tools/sertao/casas.mjs'],
  [dado('casas',f'{EV}/casas/casas.json',*LIMPO,e('casas',igual=30),e('mercadorias',igual=28)),
   foto('trinta-contorno-44px',f'{EV}/casas/trinta-contorno-44px.jpg',44,'seca',HD,T,desenho='contorno'),
   foto('trinta-chuva-44px',f'{EV}/casas/trinta-chuva-44px.jpg',44,'chuva',HD,T,desenho='luz do jogo'),
   foto('trinta-seca-44px',f'{EV}/casas/trinta-seca-44px.jpg',44,'seca',HD,T,desenho='luz do jogo'),
   *[foto(f'estado-{s}',f'{EV}/casas/estado-{s}-44px.jpg',44,'seca',HD,T,estado=s) for s in ['planta','nivelando','obra','pronto','avariado','em-chamas','ruina']],
   foto('mercadorias-44px',f'{EV}/casas/mercadorias-44px.jpg',44,'seca',HD,T)])
caso('b5-golpe-na-obra',[t('K-COMBATE-GOLPE-NA-OBRA-FICA')],['src/sim','data'],(),())
caso('b5-ciclo-no-build',[t('sertao/K-PRODUCAO-CICLO-VISIVEL')],[*PAG,'tools/sertao/ciclo.mjs'],[*TRAVA,'tools/sertao/ciclo.mjs'],
  [dado('ciclo',f'{EV}/ciclo/ciclo.json',*LIMPO,e('parou.fuba',igual=5),e('parou.causa',igual='saida-cheia'),e('fotos.length',igual=4))])
caso('b5-cadeias-no-build',(),[*PAG,'tools/sertao/cadeias.mjs','tests/helpers/jogador-da-vila.ts'],[*TRAVA,'tools/sertao/cadeias.mjs'],
  [dado('cadeias',f'{EV}/cadeias/cadeias.json',*LIMPO,e('mercadorias',igual=28),e('portas.conferidas',min=100),e('portas.tapadas.length',igual=0))])
caso('b5-pele-no-build',[t('sertao/K-TELA-SERTAO-ISOLAMENTO')],[*PAG,'tools/sertao/pele-na-tela.mjs','tools/sertao/pele.mjs','tools/sertao/pele-pendente.json'],[*TRAVA,'tools/sertao/pele-na-tela.mjs'],
  [dado('pele',f'{EV}/pele/pele.json',*LIMPO,e('rotulos',min=300),e('fotos.length',igual=28))])
open(p,'w',encoding='utf8',newline='').write((json.dumps(d,ensure_ascii=False,indent=2)+'\n').replace('\n',nl))
p='docs/propostas/placar-reconstrucao.json'
raw=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in raw else '\n'; d=json.loads(raw)
def linha(grupo,id,provas): next(x for x in d['linhas'][grupo] if x['id']==id)['provas']=provas
C='b5-casas-no-build'
grade=json.load(open(f'{EV}/casas/casas.json',encoding='utf8'))['grade']
assert len(d['linhas']['predios'])==30==len(grade) and len(d['linhas']['mercadorias'])==28
for l in d['linhas']['predios']:
    g=grade[l['id']]; onde=f"casa {g['numero']} da prancha, linha {g['linha']}, coluna {g['coluna']}: {g['nome']}"
    l['provas']=[{'caso':C,'prova':q,'onde':onde} for q in ('trinta-contorno-44px','trinta-seca-44px')]
merc=json.load(open(f'{EV}/casas/mercadorias-44px.jpg.json',encoding='utf8'))['onde']
cad=json.load(open(f'{EV}/cadeias/cadeias.json',encoding='utf8'))
de={m:x['cadeia'] for x in cad['tiras'] for m in x['elos']}
for l in d['linhas']['mercadorias']:
    x,y=merc[l['id']]
    l['provas']=[{'caso':C,'prova':'mercadorias-44px','onde':f"nas costas do carregador em ({x}, {y}) da prancha, com o icone embaixo e a pilha na casa logo acima"},{'caso':'b5-cadeias-no-build','prova':'cadeias','onde':f"tira cadeia-{de[l['id']]}.jpg"}]
linha('aceites','b5-prancha-em-silhueta',[{'caso':C,'prova':'trinta-contorno-44px'},{'caso':C,'prova':'casas'}])
linha('aceites','b5-estados-do-predio',[*[{'caso':C,'prova':f'estado-{s}'} for s in ['planta','nivelando','obra','pronto','avariado','em-chamas','ruina']],{'caso':'b5-golpe-na-obra'}])
linha('aceites','b5-ciclo-visivel',[{'caso':'b5-ciclo-no-build','prova':'ciclo'}])
linha('aceites','b5-cadeias-produtivas',[{'caso':'b5-cadeias-no-build','prova':'cadeias'}])
linha('aceites','b5-porta-livre',[{'caso':C,'prova':'casas'},{'caso':'b5-cadeias-no-build','prova':'cadeias'}])
open(p,'w',encoding='utf8',newline='').write((json.dumps(d,ensure_ascii=False,indent=2)+'\n').replace('\n',nl))
