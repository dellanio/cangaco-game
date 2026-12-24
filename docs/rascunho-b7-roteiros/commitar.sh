#!/bin/bash
# uso: commitar.sh "mensagem" arquivo...  -> verify:rapido verde, depois commit so dos arquivos dados.
# Se TODA falha for tempo esgotado (maquina ocupada por outras sessoes), espera a calma e repete a mesma corrida, ate 4 vezes. Nenhum limite muda.
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad
cd /d/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
m="$1"; shift; exec 2> >(grep -v "^warning: in the working copy" >&2); for f in "$@"; do if [ -e "$f" ]; then git add -- "$f"; else git rm -q --cached --ignore-unmatch -- "$f"; fi; done || exit 7
export CANGACO_TEST_WORKERS=${CANGACO_TEST_WORKERS:-2}
for vez in 1 2 3 4; do
  [ -e AGENT_STOP ] && { echo AGENT_STOP; exit 8; }; [ -e STEER.md ] && { echo "=== STEER.md ==="; cat STEER.md; }
  powershell -NoProfile -ExecutionPolicy Bypass -File $S/calma.ps1
  t0=$(date +%s); npm run verify:rapido > test-output/vr.log 2>&1; r=$?
  echo "corrida $vez: codigo $r em $(( $(date +%s) - t0 )) s; $(grep -aE '^ +Tests ' test-output/vr.log)"
  [ $r = 0 ] && break
  tempo=$(grep -acE "Error: ((Test|Hook) timed out|spawnSync .* ETIMEDOUT)" test-output/vr.log); outras=$(grep -aE "AssertionError|error TS|✖ [0-9]+ problem|TypeError|ReferenceError|Error:" test-output/vr.log | grep -avcE "(Test|Hook) timed out|spawnSync .* ETIMEDOUT")
  echo "tempo esgotado: $tempo; outras falhas: $outras"
  [ "$tempo" -gt 0 ] && [ "$outras" = 0 ] || break
done
[ $r = 0 ] || { grep -aE "FAIL|error TS|✖|FALHOU|AssertionError" test-output/vr.log | cut -c1-260 | head -25; echo "saida=$r, sem commit"; exit $r; }
if [ -n "$m" ]; then git -c user.email=1160254+dellanio@users.noreply.github.com commit -q -m "$m

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" -- "$@" || exit 6; fi
git log -1 --format='%h %s'; git status --short | head -5
