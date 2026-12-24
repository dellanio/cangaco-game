#!/bin/bash
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd $S/b6 || exit 9
git checkout -q b6 2>/dev/null; echo "ref $(git log --format=%h -1)"
export CANGACO_TEST_WORKERS=2
passo() { local n=$1; shift; "$@" > $S/est6-$n.log 2>&1; local r=$?; echo "$(date +%H:%M:%S) $n: codigo $r"; return $r; }
T="node tools/trava-de-testes.js"
quer() { [ $# = 0 ]; }
for p in ${*:-gente tsc eslint testes build elenco golpes batalha movimento clientes}; do case $p in
  gente) export MSYS_NO_PATHCONV=1; passo gente "C:/Program Files/Blender Foundation/Blender 5.2/blender" -b --factory-startup --python-exit-code 5 -P tools/sertao/blender/gerar_gente.py
    passo manifesto node tools/sertao/manifesto.mjs; passo retratos $T node tools/sertao/retratos.mjs; passo manifesto2 node tools/sertao/manifesto.mjs; git status --short | head -40;;
  tsc) passo tsc npx tsc --noEmit;;
  eslint) passo eslint npx eslint src tests tools --max-warnings 0;;
  testes) passo testes $T npx vitest run tests/sertao tests/K-TELA-MINIMAPA-SEM-ZONA-MORTA.test.ts tests/I-TELA-BARRA-RAPIDA-DE-RECURSOS.test.ts tests/I-TELA-MENU-DA-PROPOSTA.test.ts tests/I-TELA-ABAS-MENORES.test.ts;;
  build) passo build npm run build:sertao || break;;
  elenco) passo elenco $T node tools/sertao/elenco.mjs;;
  golpes) passo golpes $T node tools/sertao/golpes.mjs;;
  batalha) passo batalha $T node tools/sertao/batalha.mjs;;
  movimento) passo movimento $T node tools/sertao/movimento.mjs;;
  clientes) passo clientes $T node tools/sertao/dois-clientes.mjs;;
esac; done
