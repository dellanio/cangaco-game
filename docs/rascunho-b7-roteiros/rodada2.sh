#!/bin/bash
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd $S/b6 || exit 9
echo "== Areia, sorteio 4"; node tools/trava-de-testes.js node test-output/_linha.mjs fase-06-areia '{"k":4,"guarda":[7,4,7,3],"ate":18000,"cada":2000,"retrato":true}' 2>&1 | cut -c1-900
bash $S/sweep.sh s5 s4
