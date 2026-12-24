#!/bin/bash
# vigia2.sh <bloco> [falha ja conhecida, ex.: "npm run verify"]: avisa na primeira falha NOVA ou no fim. So le os logs, inclusive os numerados da retomada.
cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; ref=$S/vigia2.ref; touch $ref; F=test-output/fechar-$1.log; D=test-output/fechamento; SABIDA=${2:-nenhuma}
while :; do
  if [ $F -nt $ref ]; then
    grep -aE '^codigo ' $F > /dev/null && { echo "FIM:"; cat $F; exit 0; }
    n=$(grep -aE -- '-> (null|[1-9])' $F | grep -avF "$SABIDA ->"); [ -n "$n" ] && { echo "COMANDO REPROVADO:"; cat $F; exit 1; }
  fi
  for l in $(find $D -newer $ref -name '*.log'); do case $l in
    */verify*|*/test-longo*) case "$SABIDA" in *verify*) [ "$l" = "$D/verify.log" ] && continue;; esac
      grep -aqE 'Tests +[0-9]+ failed|error TS|✖ [0-9]+ problem' $l && { echo "FALHA em $l:"; grep -aE '^ FAIL|Error:|Tests ' $l | cut -c1-220 | head -20; exit 1; };;
    */shot-todos*) grep -aqE 'shot: FALHOU|PAROU' $l && { echo "ROTEIRO REPROVADO:"; grep -aE -B4 'shot: FALHOU|PAROU' $l | cut -c1-260 | tail -12; exit 1; };;
  esac; done
  sleep 15
done
