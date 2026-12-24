#!/bin/bash
# leva o conserto do clone b6 para a arvore principal, em dois commits (tela; medidores), cada um com o portao
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; M=D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja; cd $M || exit 9
[ -z "$(git status --short)" ] || { echo "arvore suja"; git status --short | head; exit 5; }
T="src/three/sertao/nucleo/camada.ts src/three/sertao/palco.ts src/three/sertao/partida.ts src/three/sertao/sinais/luta.ts src/three/sertao/sinais/sinais.ts tests/sertao/apoio.ts tests/sertao/K-TELA-SIGILO-E-ALIADOS.test.ts"
F="tools/sertao/arvore-limpa.mjs tools/sertao/arvore-limpa.d.mts tools/sertao/navegador.d.mts tools/sertao/navegador.mjs tools/sertao/alocacao.mjs tools/sertao/medir-tela.mjs tools/shots/K-TELA-SERTAO-PAGINA.js tests/K-ENTREGA-PROVA-SE-REPETE.test.ts"
for f in $T; do cp $S/b6/$f $f; done
# o que mudou aqui tem de ser so o conserto: a base dos dois lados e a mesma
git diff --stat | cat
bash $S/commitar.sh "fix(K-TELA-SIGILO-DA-PREVIA): a marca que dura a marcha nao denuncia a casa escondida" $T; r=$?; echo "tela: codigo $r"; [ $r = 0 ] || exit $r
for f in $F; do cp $S/b6/$f $f; done
python - <<'P'
import json
p='tools/sertao/casos.json'; t=open(p,encoding='utf8',newline='').read()
a='"tools/sertao/alocacao.mjs"'; assert t.count(a)>=1
i=t.index(a); j=t.index(']',i)
assert 'arvore-limpa' not in t
nl='\r\n' if '\r\n' in t else '\n'
t=t[:i]+a+','+nl+'        "tools/sertao/arvore-limpa.mjs"'+t[i+len(a):]
json.loads(t); open(p,'w',encoding='utf8',newline='').write(t)
P
git diff --stat | cat
bash $S/commitar.sh "fix(K-ENTREGA-PROVA-SE-REPETE): a prova que passou passa de novo, e a medida so vale na placa pedida" $F tools/sertao/casos.json; r=$?; echo "medidores: codigo $r"; exit $r
