#!/bin/bash
# aceites (posto + B7) e, verde, o codigo do posto. Cada commit pelo portao.
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
bash $S/porta-b7.sh aceites; r=$?; [ $r = 0 ] || exit $r
python $S/patch-posto.py "$PWD" || exit 5
cp $S/b6/tests/K-OBRA-POSTO-ONDE-SE-CHEGA.test.ts tests/ || exit 6
python $S/prog.py $S/p-posto.md || exit 6
bash $S/commitar.sh "fix(K-OBRA-POSTO-ONDE-SE-CHEGA): o obreiro so escolhe posto aonde consegue chegar" src/sim/jobs.ts tests/K-OBRA-POSTO-ONDE-SE-CHEGA.test.ts PROGRESS.md; r=$?; echo "posto: codigo $r"; git status --short | head; exit $r
