# registra-fechamento.py b6 : copia o registro do fechamento para as evidencias e declara o caso; recusa se algum comando nao saiu 0
import sys, json, io, os, shutil
b=sys.argv[1]; fonte='test-output/fechamento-sertao.json'
r=json.load(io.open(fonte,encoding='utf8'))
if not (r['arvoreLimpa'] and len(r['comandos'])==6 and all(c['saida']==0 for c in r['comandos'])): sys.exit('fechamento nao esta inteiro: '+json.dumps(r)[:600])
alvo=f'docs/propostas/evidencias/{b}-fechamento-rodado'; os.makedirs(alvo,exist_ok=True); shutil.copyfile(fonte,f'{alvo}/fechamento.json')
def mudar(arq,f):
    t=io.open(arq,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in t else '\n'; d=json.loads(t); f(d)
    io.open(arq,'w',encoding='utf8',newline='').write((json.dumps(d,ensure_ascii=False,indent=2)+'\n').replace('\n',nl))
def caso(d):
    m=json.loads(json.dumps(next(c for c in d['casos'] if c['id']=='b2-fechamento-rodado')).replace('b2-fechamento-rodado',f'{b}-fechamento-rodado'))
    d['casos']=[c for c in d['casos'] if c['id']!=m['id']]+[m]
def linha(d): next(l for l in d['linhas']['aceites'] if l['id']==f'{b}-fechamento')['provas']=[{'caso':f'{b}-fechamento-rodado'}]
mudar('tools/sertao/casos.json',caso); mudar('docs/propostas/placar-reconstrucao.json',linha); print(r['commit'],[(c['comando'][:30],c['segundos']) for c in r['comandos']])
