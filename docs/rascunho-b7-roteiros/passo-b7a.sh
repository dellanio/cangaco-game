#!/bin/bash
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
bash $S/commitar.sh "test(K-ENTREGA-FECHAMENTO-RETOMAVEL): o corte do toco e os zooms de cada mapa, uma corrida por caso" PROGRESS.md tests/I-ARTE-TOCO-PINTADO.test.ts tests/sertao/K-TERRENO-MUNDO-DE-DEZ-MAPAS.test.ts; r=$?; echo "commit: $r"
node tools/sertao/placar.mjs > test-output/placar-b6.log 2>&1; echo "placar: $?"; grep -aE "B[3-6] aceites" test-output/placar-b6.log | cut -c1-120
date +%H:%M; bash $S/gera-b7.sh; date +%H:%M
