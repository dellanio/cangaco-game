import re,sys
def junta(p, escolhas):
    """Resolve os conflitos de um arquivo: 'n' o de cima, 'd' o de baixo, 'nd' os dois, ou uma funcao (cima, baixo) -> texto."""
    r=open(p,encoding='utf8',newline='').read(); nl='\r\n' if '\r\n' in r else '\n'; t=r.replace('\r\n','\n')
    it=iter(escolhas); n=[0]
    def f(m):
        n[0]+=1; e=next(it); a,b=m.group(1),m.group(2)
        return e(a,b) if callable(e) else {'n':a,'d':b,'nd':a+b,'dn':b+a}[e]
    t=re.sub(r'<<<<<<< [^\n]*\n(.*?)=======\n(.*?)>>>>>>> [^\n]*\n',f,t,flags=re.S)
    assert n[0]==len(escolhas),(p,n[0]); assert '<<<<<<<' not in t and '>>>>>>>' not in t
    open(p,'w',encoding='utf8',newline='').write(t.replace('\n',nl))
