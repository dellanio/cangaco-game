import sys,re,io
def resolver(p,escolhas):
    """escolhas: lista de funcoes (nosso, dele) -> texto, uma por conflito, na ordem."""
    s=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in s else '\n'; s=s.replace('\r\n','\n')
    r=re.compile(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n',re.S); it=iter(escolhas); n=len(r.findall(s)); assert n==len(escolhas),(p,n)
    s=r.sub(lambda m: next(it)(m[1],m[2]),s); open(p,'w',encoding='utf8',newline='').write(s.replace('\n',nl))
def sub(t,*pares):
    for a,b in pares:
        assert t.count(a)==1,(t.count(a),a); t=t.replace(a,b)
    return t
nosso=lambda a,b:a
dele=lambda a,b:b
