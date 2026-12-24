#!/bin/bash
# roda DEPOIS do portao da linha principal: espera o vr.log parar de crescer pelo proprio aviso da tarefa, nao aqui
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd $S/b1 || exit 9
export CANGACO_TEST_WORKERS=2
passo() { local n=$1; shift; "$@" > $S/est-$n.log 2>&1; local r=$?; echo "$(date +%H:%M:%S) $n: codigo $r"; return $r; }
passo retratos node tools/trava-de-testes.js node tools/sertao/retratos.mjs
passo manifesto node tools/sertao/manifesto.mjs
passo tsc npx tsc --noEmit
passo eslint npx eslint src tests tools --max-warnings 0
passo testes node tools/trava-de-testes.js npx vitest run tests/sertao
passo node node tools/sertao/cadeias.mjs --sem-tela
passo build npm run build:sertao
passo ciclo node tools/trava-de-testes.js node tools/sertao/ciclo.mjs
passo cadeias node tools/trava-de-testes.js node tools/sertao/cadeias.mjs
