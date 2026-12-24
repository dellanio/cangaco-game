S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad
cd $S/b1; T="node tools/trava-de-testes.js"
passo() { local nome=$1; shift; "$@" > $S/est-$nome.log 2>&1; local r=$?; echo "$(date +%H:%M:%S) $nome: codigo $r"; }
passo tsc npx tsc --noEmit
passo eslint npx eslint src tests tools --max-warnings 0
passo build npm run build:sertao
passo pele $T node tools/sertao/pele-na-tela.mjs
