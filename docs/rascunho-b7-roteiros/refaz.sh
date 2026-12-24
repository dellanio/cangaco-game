#!/bin/bash
# refaz.sh <bloco> "<motivo>": retomada do fechamento no mesmo HEAD (fechar.mjs --refazer), depois de esperar calma. O log da corrida anterior fica em fechar-<bloco>-1.log
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
export CANGACO_TEST_WORKERS=2; [ -z "$(git status --short)" ] || { echo "arvore suja"; exit 5; }
F=test-output/fechar-$1.log; n=1; while [ -f test-output/fechar-$1-$n.log ]; do n=$((n+1)); done; mv $F test-output/fechar-$1-$n.log
powershell -NoProfile -ExecutionPolicy Bypass -File $S/calma.ps1; echo "HEAD $(git rev-parse HEAD), retomada $(date +%H:%M)"
node tools/sertao/fechar.mjs --refazer --motivo "$2" > $F 2>&1; r=$?; echo "codigo $r" >> $F; cat $F; date +%H:%M; exit $r
