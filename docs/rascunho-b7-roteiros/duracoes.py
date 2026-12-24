# lista os testes que passam perto do limite padrao de 5 s, e quem falhou
import json,io,sys
d=json.load(io.open('test-output/duracoes.json',encoding='utf8')); l=[]
for f in d['testResults']:
    a=f['name'].replace('\\','/').split('/tests/')[-1]
    for t in f['assertionResults']: l.append((t.get('duration') or 0,t['status'],a,t['title']))
l.sort(reverse=True); teto=float(sys.argv[1]) if len(sys.argv)>1 else 2000
o=io.open('test-output/duracoes.txt','w',encoding='utf8')
print('total',len(l),'reprovados',sum(1 for x in l if x[1]=='failed'),file=o)
for ms,s,a,t in l:
    if ms>=teto or s=='failed': print(f'{ms/1000:6.2f}s {s:7} {a} > {t[:110]}',file=o)
