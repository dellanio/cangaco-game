def ed(p, trocas):
    b=open(p,'rb').read().decode('utf8'); crlf='\r\n' in b; b=b.replace('\r\n','\n')
    for a,n in trocas:
        assert b.count(a)==1,(p,a[:90],b.count(a)); b=b.replace(a,n)
    if crlf: b=b.replace('\n','\r\n')
    open(p,'wb').write(b.encode('utf8'))
