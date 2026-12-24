#!/bin/bash
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd $S/b6 || exit 9; date +%H:%M
node tools/trava-de-testes.js node test-output/_preso.mjs fase-01-pianco fase-02-patos; echo "preso: codigo $?"
node tools/trava-de-testes.js node tools/jogar-campanha.js > $S/alvos.log 2>&1; echo "alvos: codigo $?"; grep -aE "FALH|falh|NAO|não|x |alvo" $S/alvos.log | cut -c1-220 | tail -30
CANGACO_TEST_WORKERS=4 node tools/trava-de-testes.js npx vitest run --config vitest.longo.config.mts tests/K-ENTREGA-CAMPANHA-PELA-INTERFACE.longo.test.ts > $S/longo-b7.log 2>&1; echo "campanha sem tela: codigo $?"; grep -aE "×|Tests |AssertionError|timed out" $S/longo-b7.log | cut -c1-240 | head -30; date +%H:%M
