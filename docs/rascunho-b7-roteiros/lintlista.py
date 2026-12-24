# junta as duas listas de `files` do conflito, sem repetir
import re
p='eslint.config.mjs'; s=open(p,encoding='utf8',newline='').read()
m=re.search(r"<<<<<<< [^\n]*\n(.*?)=======\r?\n(.*?)>>>>>>> [^\n]*\n",s,re.S)
while m:
    a=re.findall(r"'([^']+)'",m.group(1)); b=re.findall(r"'([^']+)'",m.group(2))
    nl='\r\n' if '\r\n' in m.group(1) else '\n'
    junto=a+[x for x in b if x not in a]
    s=s[:m.start()]+"    files: ["+", ".join(f"'{x}'" for x in junto)+"],"+nl+s[m.end():]
    m=re.search(r"<<<<<<< [^\n]*\n(.*?)=======\r?\n(.*?)>>>>>>> [^\n]*\n",s,re.S)
open(p,'w',encoding='utf8',newline='').write(s)
