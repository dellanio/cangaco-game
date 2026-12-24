#!/bin/bash
# duracao contra limite na SUITE LONGA, nas duas passadas, com os 2 processos do fechamento. ALVO opcional: arquivos.
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
export CANGACO_TEST_WORKERS=2; P=${PREFIXO:-longo}
for m in comum deslocado; do
  [ $m = comum ] && c=vitest.longo.config.mts || c=vitest.longo.transladado.config.mts
  t=$(date +%s); LIMITES_SAIDA=test-output/$P-$m.json node tools/trava-de-testes.js npx vitest run -c $c --reporter=dot --reporter=$S/limites-reporter.mjs $ALVO > test-output/$P-$m.log 2>&1; r=$?
  echo "$m: codigo $r em $(( $(date +%s)-t )) s; $(grep -aE ' Tests ' test-output/$P-$m.log | tail -1)"
done
tail -6 C:/Users/della/AppData/Local/cpu-guard/cpu-guard.log | cut -c1-170
