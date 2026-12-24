#!/bin/bash
# registra as provas do B5 e a dos dez mapas do B4, de arvore limpa e com o build do HEAD
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
[ -z "$(git status --short)" ] || { echo "arvore suja"; git status --short | head; exit 5; }
powershell -NoProfile -ExecutionPolicy Bypass -File $S/calma.ps1
export CANGACO_TEST_WORKERS=2
npm run build:sertao > test-output/reg-build.log 2>&1; r=$?; echo "build: codigo $r"; [ $r = 0 ] || exit $r
for c in ${*:-b5-golpe-na-obra b5-casas-no-build b5-ciclo-no-build b5-pele-no-build b4-dez-mapas-e-salas-no-build b5-cadeias-no-build}; do
  [ -e AGENT_STOP ] && exit 8
  node tools/sertao/registrar.mjs $c > test-output/reg-$c.log 2>&1; r=$?; echo "$(date +%H:%M:%S) $c: codigo $r"; [ $r = 0 ] || grep -aE "NAO |Error|error|FAIL|reprov|motivo" test-output/reg-$c.log | cut -c1-240 | tail -8
done
node tools/sertao/placar.mjs | grep -E "B4|B5|predios|mercadorias"; git status --short | head -5
