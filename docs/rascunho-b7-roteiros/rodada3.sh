#!/bin/bash
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd $S/b6 || exit 9
# espera a rodada 2 acabar (a trava so deixa um por vez)
echo "== Santa Rita, vila"; node tools/trava-de-testes.js node test-output/_linha.mjs fase-08-santa-rita '{"guarda":[6,6,6,6],"ate":4001,"cada":500,"retrato":true,"plano":{"obras":["woodcutters","sawmill","weapons_workshop","inn"],"encomendas":{"weapons_workshop":{"hand_axe":20}},"atacarCom":24,"atacarDe":4000,"atacarAte":6500}}' 2>&1 | cut -c1-700
echo "== Areia, diario"; node tools/trava-de-testes.js node test-output/_linha.mjs fase-06-areia '{"k":4,"guarda":[7,4,7,3],"ate":18000,"cada":4000,"diario":[11000,18000]}' 2>&1 | cut -c1-420
