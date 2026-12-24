# a conferencia do B5 no clone, um passo de cada vez; cada codigo fica escrito
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd $S/b1; mkdir -p test-output; export CANGACO_TEST_WORKERS=2
passo() { nome=$1; shift; "$@" > $S/est-$nome.log 2>&1; local r=$?; echo "$(date +%H:%M:%S) $nome: codigo $r"; }
T="node tools/trava-de-testes.js"
passo cadeias-node $T node tools/sertao/cadeias.mjs --sem-tela
passo manifesto1 node tools/sertao/manifesto.mjs
passo retratos $T node tools/sertao/retratos.mjs
passo manifesto2 node tools/sertao/manifesto.mjs
passo tsc npx tsc --noEmit
passo eslint npx eslint src tests tools --max-warnings 0
passo testes $T npx vitest run tests/sertao tests/K-COMBATE-GOLPE-NA-OBRA-FICA.test.ts
passo build npm run build:sertao
passo casas $T node tools/sertao/casas.mjs
passo ciclo $T node tools/sertao/ciclo.mjs
passo hud $T node $S/hud-fotos.mjs $S/b1 $S/hud-fotos
