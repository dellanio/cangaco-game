#!/bin/bash
# duracao contra limite, nas duas passadas do verify, com 4 processos (o pior caso que o fechamento usou)
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
export CANGACO_TEST_WORKERS=4
for m in comum deslocado; do
  [ $m = comum ] && c="" || c="--config vitest.transladado.config.mts"
  t=$(date +%s); LIMITES_SAIDA=test-output/limites-$m.json node tools/trava-de-testes.js npx vitest run $c --reporter=dot --reporter=$S/limites-reporter.mjs $ALVO > test-output/limites-$m.log 2>&1; r=$?
  echo "$m: codigo $r em $(( $(date +%s)-t )) s; $(grep -aE ' Tests ' test-output/limites-$m.log | tail -1)"
done
