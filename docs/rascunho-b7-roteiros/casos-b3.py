import json
S='C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/'
novos=json.loads(open(S+'casos-b3.json',encoding='utf8').read().replace('recorte/rodada-2/','recorte/rodada-3/'))
V=json.load(open('docs/propostas/evidencias/recorte/rodada-3/vila/vistas.json',encoding='utf8'))['cena']['tick']
L=json.load(open('docs/propostas/evidencias/recorte/rodada-3/luta/vistas.json',encoding='utf8'))['cena']['tick']
por={c['id']:c for c in novos}
for c in novos:
    for q in c['provas']:
        if q['tipo']=='imagem' and 'recorte/rodada-3/' in q['arquivo']: q['estado']['tick']=V if '/vila/' in q['arquivo'] else L
tres=['b3-percurso-obra-na-tela','b3-percurso-pao-na-tela','b3-percurso-tropa-na-tela']
um={**por[tres[0]],'id':'b3-percursos-na-tela','aceite':None}
um['testes']=[t for i in tres for t in por[i]['testes']]; um['provas']=[{**por[i]['provas'][0],'id':n} for i,n in zip(tres,['obra','pao','tropa'])]
novos=[um]+[c for c in novos if c['id'] not in tres]
p='tools/sertao/casos.json'; raw=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in raw else '\n'; d=json.loads(raw)
liga={'b3-percurso-'+n:[{'caso':'b3-percursos-na-tela','prova':n}] for n in ['obra','pao','tropa']}
for c in novos:
    a=c.pop('aceite'); assert not any(x['id']==c['id'] for x in d['casos']),c['id']
    d['casos'].append(c); liga.setdefault(a,[]).append({'caso':c['id']}) if a else None
open(p,'w',encoding='utf8',newline='').write((json.dumps(d,ensure_ascii=False,indent=2)+'\n').replace('\n',nl))
p='docs/propostas/placar-reconstrucao.json'; raw=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in raw else '\n'; d=json.loads(raw)
for a,pr in liga.items(): next(x for x in d['linhas']['aceites'] if x['id']==a)['provas']=pr
print(liga)
open(p,'w',encoding='utf8',newline='').write((json.dumps(d,ensure_ascii=False,indent=2)+'\n').replace('\n',nl))
