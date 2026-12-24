#!/bin/bash
# plantas e pecas novas do B7 no clone b6 (ramo b8), manifesto, tipos, lint e os testes da paisagem
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd $S/b6 || exit 9; export MSYS_NO_PATHCONV=1
B="C:/Program Files/Blender Foundation/Blender 5.2/blender"
"$B" -b --factory-startup --python-exit-code 5 -P tools/sertao/blender/gerar_plantas.py -- carnauba coqueiro bananeira embauba milho-restolho cana-restolho > $S/g7-plantas.log 2>&1; echo "plantas: $?"; grep -aE "PLANTA|ESTOURO|Error" $S/g7-plantas.log | cut -c1-200
"$B" -b --factory-startup --python-exit-code 5 -P tools/sertao/blender/gerar_cenario.py > $S/g7-cenario.log 2>&1; echo "cenario: $?"; grep -aE "PECA|CENARIO|ESTOURO|Error" $S/g7-cenario.log | cut -c1-200
node tools/sertao/manifesto.mjs > $S/g7-manifesto.log 2>&1; echo "manifesto: $?"; tail -2 $S/g7-manifesto.log
npx tsc --noEmit > $S/g7-tsc.log 2>&1; echo "tsc: $?"; head -5 $S/g7-tsc.log
npx eslint src tests tools --max-warnings 0 > $S/g7-eslint.log 2>&1; echo "eslint: $?"; tail -8 $S/g7-eslint.log
CANGACO_TEST_WORKERS=2 node tools/trava-de-testes.js npx vitest run tests/sertao/K-ARTE-PAISAGEM-DAS-DEZ-FASES.test.ts tests/sertao/K-ARTE-MODELOS.test.ts tests/sertao/K-ARTE-MANIFESTO-DA-ENTREGA.test.ts > $S/g7-testes.log 2>&1; echo "testes: $?"; grep -aE "×|FAIL|Error:|Tests " $S/g7-testes.log | cut -c1-240 | head -30
