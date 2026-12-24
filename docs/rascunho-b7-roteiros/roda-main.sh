#!/bin/bash
# aceites (roda + investida) e, verde, o codigo da roda. Cada commit pelo portao.
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
bash $S/commitar.sh "docs(K-MOVIMENTO-RODA-FECHADA): aceites da roda fechada e da investida que pode sair" BUILD_PLAN.md; r=$?; echo "aceites: codigo $r"; [ $r = 0 ] || exit $r
cp $S/b6/tests/K-MOVIMENTO-RODA-FECHADA.test.ts tests/ || exit 6
python $S/patch-roda.py "$PWD" so-codigo || exit 5
python $S/prog.py $S/p-roda.md || exit 6
npm run -s test:transladado -- tests/K-MOVIMENTO-RODA-FECHADA.test.ts > test-output/roda-transladado.log 2>&1; r=$?; echo "deslocado: codigo $r; $(grep -aE '^ +Tests ' test-output/roda-transladado.log)"; [ $r = 0 ] || exit $r
bash $S/commitar.sh "fix(K-MOVIMENTO-RODA-FECHADA): militares presos em roda entram juntos na celula do seguinte" src/sim/systems/marcha.ts src/sim/tick.ts tests/K-MOVIMENTO-RODA-FECHADA.test.ts PROGRESS.md; r=$?; echo "roda: codigo $r"; git status --short | head; exit $r
