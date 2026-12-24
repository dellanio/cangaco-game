# resolve conflito ficando com o lado do rascunho (theirs) e trocando `...cor` por tres numeros
import re,sys
for p in sys.argv[1:]:
    b=open(p,'rb').read().decode('utf8'); nl='\r\n' if '\r\n' in b else '\n'; s=b.replace('\r\n','\n')
    s=re.sub(r'<<<<<<< [^\n]*\n.*?=======\n(.*?)>>>>>>> [^\n]*\n',r'\1',s,flags=re.S)
    if p.endswith('.ts') and 'three/sertao/s' in p: s=re.sub(r'\.\.\.(cor|tinta|COR\.\w+)\b',r'\1[0], \1[1], \1[2]',s)
    open(p,'wb').write(s.replace('\n',nl).encode('utf8'))
