#!/bin/bash
# no clone b6 (ramo b8): a campanha sem tela (20 partidas), os testes das regras e do roteiro, e os alvos A a F
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd $S/b6 || exit 9; export CANGACO_TEST_WORKERS=2
date +%H:%M
node tools/trava-de-testes.js npx vitest run tests/K-COMBATE-FASE-COM-MARCOS.test.ts tests/sertao/K-TELA-ROTEIRO-DA-CAMPANHA.test.ts tests/sertao/K-ENTREGA-PLACAR.test.ts tests/LONGO-lista.test.ts > $S/g7-regras.log 2>&1; echo "regras e roteiro: codigo $?"; grep -aE "FAIL|Error:|Tests " $S/g7-regras.log | cut -c1-240 | head -20
node tools/trava-de-testes.js npx vitest run --config vitest.longo.config.mts tests/K-ENTREGA-CAMPANHA-PELA-INTERFACE.longo.test.ts > $S/g7-longo.log 2>&1; echo "campanha sem tela: codigo $?"; grep -aE "FAIL|Error:|Tests " $S/g7-longo.log | cut -c1-300 | head -40
date +%H:%M
python - <<'P'
import json
d=json.load(open('test-output/K-ENTREGA-CAMPANHA-SEM-TELA.json',encoding='utf8')); d=d.get('dados',d)
for k,v in sorted(d.items()):
    if isinstance(v,dict) and 'fim' in v: print(k,v['fim'],v['tick'],v['motivo'],'ordens',sum(v['ordens'].values()),'recusas',v['recusas'])
P
node tools/trava-de-testes.js node tools/jogar-campanha.js > $S/g7-alvos.log 2>&1; echo "alvos: codigo $?"; tail -45 $S/g7-alvos.log | cut -c1-240; date +%H:%M
