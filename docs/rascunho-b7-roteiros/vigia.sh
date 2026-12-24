#!/bin/bash
# avisa no PRIMEIRO sinal de falha do fechamento, ou no fim dele. So le os logs.
cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
ref=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/vigia.ref; touch $ref; F=test-output/fechar-b6.log; D=test-output/fechamento
while :; do
  if [ $F -nt $ref ]; then
    grep -aqE -- '-> (null|[1-9])' $F && { echo "COMANDO REPROVADO:"; cat $F; exit 1; }
    grep -aqE '^.?codigo ' $F && { echo "FIM:"; cat $F; exit 0; }
  fi
  for l in verify test-longo; do [ $D/$l.log -nt $ref ] && grep -aE 'Tests +[0-9]+ failed|error TS|✖ [0-9]+ problem' $D/$l.log | head -3 | grep -q . && { echo "FALHA em $l:"; grep -aE '^ FAIL|Error:|Tests ' $D/$l.log | cut -c1-220 | head -20; exit 1; }; done
  [ $D/shot-todos.log -nt $ref ] && grep -aqE 'shot: FALHOU|PAROU' $D/shot-todos.log && { echo "ROTEIRO REPROVADO:"; grep -aE -B4 'shot: FALHOU|PAROU' $D/shot-todos.log | cut -c1-260 | tail -12; exit 1; }
  sleep 15
done
