#!/bin/bash
# espera o portao do aceite acabar e confere o conserto no clone
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd $S/b6 || exit 9
for i in $(seq 1 180); do grep -q 'aceite: codigo' C:/Users/della/AppData/Local/Temp/claude/e1ed562b2de6061c/3c41ac28-1dcb-4734-b51b-ef5ea03c12ff/tasks/boslm8xl6.output && break; sleep 10; done; tail -2 C:/Users/della/AppData/Local/Temp/claude/e1ed562b2de6061c/3c41ac28-1dcb-4734-b51b-ef5ea03c12ff/tasks/boslm8xl6.output
npx tsc --noEmit -p . > $S/sig-tsc.log 2>&1; r=$?; echo "tsc $r"; [ $r = 0 ] || { head -12 $S/sig-tsc.log | cut -c1-220; exit $r; }
npx eslint src tests tools --max-warnings 0 > $S/sig-eslint.log 2>&1; r=$?; echo "eslint $r"; [ $r = 0 ] || head -20 $S/sig-eslint.log | cut -c1-200
export CANGACO_TEST_WORKERS=2
node tools/trava-de-testes.js npx vitest run tests/sertao/K-TELA-SIGILO-E-ALIADOS.test.ts tests/sertao/K-TELA-TROPA-LEGIVEL.test.ts tests/K-ENTREGA-PROVA-SE-REPETE.test.ts tests/sertao/K-TELA-SERTAO-ISOLAMENTO.test.ts tests/sertao/K-ARTE-PILOTO-LEITURA.test.ts tests/sertao/K-TELA-LOTE-UNICO.test.ts > $S/sig-testes.log 2>&1; r=$?; echo "testes $r"; grep -aE "Tests |FAIL|Error:|expected" $S/sig-testes.log | cut -c1-240 | head -20
npm run build:sertao > $S/sig-build.log 2>&1; r=$?; echo "build $r"
node tools/trava-de-testes.js node tools/sertao/aliados.mjs --saida $S/sig-aliados > $S/sig-aliados.log 2>&1; r=$?; echo "aliados $r"; grep -a "NAO \|um passo depois" $S/sig-aliados.log | cut -c1-200
node tools/trava-de-testes.js node tools/sertao/medir-tela.mjs --saida $S/sig-tela.json --placas radeon,rtx --casos vila-120 --segundos 5 --corridas 1 > $S/sig-tela.log 2>&1; r=$?; echo "tela $r"; cut -c1-420 $S/sig-tela.log | tail -4
