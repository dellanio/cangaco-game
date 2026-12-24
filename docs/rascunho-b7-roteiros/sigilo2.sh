#!/bin/bash
# a versao revisada do conserto, no clone: tipos, lint, testes, build e as telas do sigilo e da pagina
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd $S/b6 || exit 9
npx tsc --noEmit -p . > $S/sig-tsc.log 2>&1; r=$?; echo "tsc $r"; [ $r = 0 ] || { head -12 $S/sig-tsc.log | cut -c1-220; exit $r; }
npx eslint src tests tools --max-warnings 0 > $S/sig-eslint.log 2>&1; r=$?; echo "eslint $r"; [ $r = 0 ] || head -20 $S/sig-eslint.log | cut -c1-200
export CANGACO_TEST_WORKERS=2
node tools/trava-de-testes.js npx vitest run tests/sertao/K-TELA-SIGILO-E-ALIADOS.test.ts tests/sertao/K-TELA-TROPA-LEGIVEL.test.ts tests/K-ENTREGA-PROVA-SE-REPETE.test.ts tests/sertao/K-ARTE-PILOTO-LEITURA.test.ts > $S/sig-testes.log 2>&1; r=$?; echo "testes $r"; grep -aE "Tests |FAIL|Error:|expected" $S/sig-testes.log | cut -c1-240 | head -20
npm run build:sertao > $S/sig-build.log 2>&1; r=$?; echo "build $r"
node tools/trava-de-testes.js node tools/sertao/aliados.mjs --saida $S/sig-aliados > $S/sig-aliados.log 2>&1; r=$?; echo "aliados $r"; grep -a "NAO \|um passo depois" $S/sig-aliados.log | cut -c1-200
npm run shot -- K-TELA-SERTAO-PAGINA > $S/sig-pagina.log 2>&1; r=$?; echo "pagina $r"; tail -12 $S/sig-pagina.log | cut -c1-240
