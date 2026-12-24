#!/bin/bash
# poe na arvore principal: o aceite das duas regras, a correcao com os testes, o texto do PROGRESS e os casos do B5
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
[ -z "$(git status --short)" ] || { echo "arvore suja"; git status --short | head; exit 5; }
python - <<'P' || exit 6
s=open('BUILD_PLAN.md','rb').read().decode('utf8'); nl='\r\n' if '\r\n' in s else '\n'; s=s.replace('\r\n','\n')
t=open('C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/aceite-obreiro.md',encoding='utf8').read().strip('\n')
m='### Bloco B6 — as unidades e o combate na tela'; assert s.count(m)==1
open('BUILD_PLAN.md','wb').write(s.replace(m,t+'\n\n'+m).replace('\n',nl).encode('utf8'))
P
for f in src/sim/jobs.ts src/sim/colisao.ts tests/K-OBRA-CADA-VILA-COM-SEU-OBREIRO.test.ts tests/K-MOVIMENTO-PLANTA-NO-MEIO-DO-PASSO.test.ts; do cp $S/b1/$f $f || exit 7; done
grep -q "@" $S/pr-obreiro.md && { echo "falta preencher o texto do PROGRESS"; exit 8; }
python $S/prog.py $S/pr-obreiro.md; python $S/casos-b5.py; npx tsc --noEmit; echo "tsc $?"; git status --short
