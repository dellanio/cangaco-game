#!/bin/bash
# aceite -> teste que falha -> conserto -> teste verde -> os tres roteiros de verdade; para na primeira surpresa
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
export CANGACO_TEST_WORKERS=4; T=tests/K-ENTREGA-ESPERA-PELO-PASSO.test.ts
[ -z "$(git status --short)" ] || { echo "arvore suja"; git status --short; exit 5; }
python - <<'P'
S='C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad'
b=open('BUILD_PLAN.md','rb').read().decode('utf8'); n=open(S+'/espera-aceite.md',encoding='utf8').read()
assert 'K-ENTREGA-ESPERA-PELO-PASSO' not in b
if '\r\n' in b: n=n.replace('\r\n','\n').replace('\n','\r\n')
open('BUILD_PLAN.md','wb').write((b.rstrip('\r\n')+('\r\n' if '\r\n' in b else '\n')+n).encode('utf8'))
P
bash $S/commitar.sh "docs(K-ENTREGA-ESPERA-PELO-PASSO): o aceite da espera pelo passo do jogo nos roteiros da sala" BUILD_PLAN.md; r=$?; [ $r = 0 ] || { echo "aceite: codigo $r"; exit $r; }
cp $S/K-ENTREGA-ESPERA-PELO-PASSO.test.ts $T; cp $S/_sala.d.ts tools/shots/_sala.d.ts
node tools/trava-de-testes.js npx vitest run $T > test-output/espera-vermelho.log 2>&1; r=$?; echo "teste antes do conserto: codigo $r"; grep -E 'Tests |TypeError|AssertionError' test-output/espera-vermelho.log | head -4; [ $r != 0 ] || { echo "o teste deveria falhar antes"; exit 6; }
python $S/conserta-espera.py || exit 7
for f in tools/shots/_sala.js tools/shots/J-SAVE-VOLTAR-PARA-A-PARTIDA.js tools/shots/J-TERRENO-MAPAS-PARA-QUATRO.js tools/shots/J-TELA-PAUSA-E-DESISTENCIA.js; do node --check $f || exit 7; done
node tools/trava-de-testes.js npx vitest run $T > test-output/espera-verde.log 2>&1; r=$?; echo "teste depois: codigo $r"; grep -E 'Tests ' test-output/espera-verde.log; [ $r = 0 ] || exit 8
pior=0
for n in J-TELA-PAUSA-E-DESISTENCIA J-SAVE-VOLTAR-PARA-A-PARTIDA J-TERRENO-MAPAS-PARA-QUATRO; do t=$(date +%s); npm run shot -- $n > test-output/espera-$n.log 2>&1; r=$?; echo "$n: codigo $r em $(( $(date +%s)-t )) s"; tail -1 test-output/espera-$n.log | cut -c1-220; [ $r = 0 ] || pior=$r; done
grep -ho '"esperas":.*' test-output/J-SAVE-VOLTAR-PARA-A-PARTIDA.json test-output/J-TELA-PAUSA-E-DESISTENCIA.json; date +%H:%M; exit $pior
