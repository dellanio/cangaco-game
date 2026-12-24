# confere-porte.py: arquivos que monta-b7/monta-b8 trazem por ref e que a principal mudou desde a base do rascunho (o porte desfaria a mudanca). So le.
import subprocess
S='C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad'; M='D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja'; C=S+'/b6'
def g(d,*a):
    r=subprocess.run(['git',*a],cwd=d,capture_output=True); return r.stdout if r.returncode==0 else None
n=lambda b: None if b is None else b.replace(b'\r\n',b'\n')
def confere(base,ponta):
    fs=g(C,'diff','--name-only',base,ponta).decode().split(); d=[]
    for f in fs:
        if f.startswith('docs/propostas/evidencias/') or f in ('BUILD_PLAN.md','PROGRESS.md','public/sertao-novo/manifesto.json','docs/propostas/placar-reconstrucao.json','tools/sertao/casos.json'): continue
        a=n(g(M,'show','HEAD:'+f)); b=n(g(C,'show',f'{base}:{f}')); p=n(g(C,'show',f'{ponta}:{f}'))
        if a!=b: d.append((f,'ja igual a ponta' if a==p else 'MUDOU NA PRINCIPAL' if a is not None and b is not None else 'so de um lado'))
    print(f'{base}..{ponta}: {len(fs)} arquivos, {len(d)} a olhar'); [print('  ',*x) for x in d]
confere('b6','b7'); confere('b7','b8')
