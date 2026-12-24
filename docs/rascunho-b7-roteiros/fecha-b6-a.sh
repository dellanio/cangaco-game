#!/bin/bash
# aceite -> conserto -> provas da rodada + nota -> repete as duas provas afetadas -> placar. Cada commit com o portao rapido.
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
bash $S/commitar.sh "docs(K-ENTREGA-PROVA-SE-REPETE): o aceite da pasta de dependencias propria de cada medidor" BUILD_PLAN.md; r=$?; echo "aceite: codigo $r"; [ $r = 0 ] || exit $r
for f in tools/sertao/servidor-proprio.mjs tools/sertao/servidor-proprio.d.mts tools/sertao/alocacao.mjs tests/K-ENTREGA-PROVA-SE-REPETE.test.ts; do cp $S/b6/$f $f || exit 5; done
python - <<'P'
import sys; sys.path.insert(0,'C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad')
from ed import ed
ed('tools/sertao/casos.json',[('"tools/sertao/arvore-limpa.mjs"\n','"tools/sertao/arvore-limpa.mjs",\n        "tools/sertao/servidor-proprio.mjs"\n')])
P
[ $? = 0 ] || exit 5
bash $S/commitar.sh "fix(K-ENTREGA-PROVA-SE-REPETE): a medida de alocacao nao mexe nas dependencias que os roteiros usam" tools/sertao/servidor-proprio.mjs tools/sertao/servidor-proprio.d.mts tools/sertao/alocacao.mjs tests/K-ENTREGA-PROVA-SE-REPETE.test.ts tools/sertao/casos.json; r=$?; echo "conserto: codigo $r"; [ $r = 0 ] || exit $r
python $S/prog.py $S/n-b6-causas.md || exit 5
git add -A docs/propostas PROGRESS.md 2>&1 | grep -v ^warning
bash $S/commitar.sh "docs(K-ENTREGA-PLACAR): as provas de B0 a B6 repetidas, e a causa das que nao se repetiam" docs/propostas PROGRESS.md; r=$?; echo "provas: codigo $r"; [ $r = 0 ] || exit $r
git status --short | head -5
rm -rf node_modules/.vite/deps
for c in b4-sem-alocacao-por-ator-no-navegador b0-mesma-partida b0-isolamento b6-batalha-no-build; do node tools/sertao/registrar.mjs $c > test-output/reg-$c.log 2>&1; r=$?; echo "$(date +%H:%M:%S) $c: codigo $r"; [ $r = 0 ] || tail -5 test-output/reg-$c.log | cut -c1-300; done
node tools/sertao/placar.mjs | cut -c1-200; git status --short | cut -c1-120 | head -20; echo "fecha-b6-a: fim"
