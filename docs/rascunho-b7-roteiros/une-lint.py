# junta as duas listas de roteiros do eslint.config.mjs num conflito
import re,sys
s=open('eslint.config.mjs',encoding='utf8',newline='').read()
def junta(m):
    a=re.findall(r"'([^']+)'",m.group(1)); b=re.findall(r"'([^']+)'",m.group(2)); l=list(dict.fromkeys(a+b)); print(len(a),len(b),len(l))
    ind=re.match(r'\s*',m.group(1)).group(0); assert m.group(1).strip().startswith('files:') and m.group(1).count('\n')<=1,m.group(1)
    return ind+'files: ['+', '.join(f"'{x}'" for x in l)+'],'+('\r\n' if '\r\n' in m.group(1) else '\n')
s,n=re.subn(r'<<<<<<< [^\n]*\n(.*?)=======\r?\n(.*?)>>>>>>> [^\n]*\n',junta,s,flags=re.S); assert n==1,n
open('eslint.config.mjs','w',encoding='utf8',newline='').write(s)
