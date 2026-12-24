#!/bin/bash
# passada deslocada e suite longa sobre a arvore com o conserto; depois o portao do commit
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd /d/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
export CANGACO_TEST_WORKERS=4; date +%H:%M
npm run test:transladado > test-output/toda-t.log 2>&1; r1=$?; echo "deslocado: codigo $r1; $(grep -aE '^ +Tests ' test-output/toda-t.log)"; grep -aE "^ FAIL|AssertionError|timed out" test-output/toda-t.log | cut -c1-230 | head -20
npm run test:longo > test-output/longo-quina.log 2>&1; r2=$?; echo "longa: codigo $r2; $(grep -aE '^ +Tests ' test-output/longo-quina.log | tr '\n' ';')"; grep -aE "^ FAIL|AssertionError|timed out" test-output/longo-quina.log | cut -c1-230 | head -20
date +%H:%M; [ $r1 = 0 ] && [ $r2 = 0 ] || { echo "sem commit"; exit 1; }
rm -f test-output/_antes-depois.mjs
bash $S/commitar.sh "fix(K-MOVIMENTO-PASSO-SEM-CORTAR-QUINA): nenhum passo atravessa a quina fechada" $(git status --short | cut -c4-); r=$?; echo "commit: codigo $r"; date +%H:%M; exit $r
