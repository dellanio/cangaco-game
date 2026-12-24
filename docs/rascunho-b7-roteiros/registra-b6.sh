#!/bin/bash
# registra as provas do B6, de arvore limpa e com o build do HEAD
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
[ -z "$(git status --short)" ] || { echo "arvore suja"; git status --short | head; exit 5; }
powershell -NoProfile -ExecutionPolicy Bypass -File $S/calma.ps1
export CANGACO_TEST_WORKERS=2
npm run build:sertao > test-output/reg-build.log 2>&1; r=$?; echo "build: codigo $r"; [ $r = 0 ] || exit $r
for c in ${*:-b6-lado-local b6-elenco-no-build b6-golpes-no-build b6-batalha-no-build b6-movimento-no-build b6-dois-clientes-no-build}; do
  [ -e AGENT_STOP ] && exit 8
  node tools/sertao/registrar.mjs $c > test-output/reg-$c.log 2>&1; r=$?; echo "$(date +%H:%M:%S) $c: codigo $r"; [ $r = 0 ] || grep -aE "NAO |Error|error|FAIL|reprov|motivo" test-output/reg-$c.log | cut -c1-240 | tail -8
done
node tools/sertao/placar.mjs | grep -E "B6|unidades"; git status --short | head -5
