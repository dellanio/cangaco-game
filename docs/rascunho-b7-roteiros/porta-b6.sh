#!/bin/bash
# commits do B6 na arvore principal e os casos do placar; para no primeiro erro
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
passo(){ echo "$(date +%H:%M:%S) $1: codigo $2"; [ "$2" = 0 ] || exit "$2"; }
bash $S/commitar.sh "fix(K-TELA-MINIMAPA-SEM-ZONA-MORTA): o carimbo e o contador da paz deixam o clique passar" src/ui/estilo.css tests/K-TELA-MINIMAPA-SEM-ZONA-MORTA.test.ts; passo minimapa $?
python $S/prog.py $S/n-b6.md; passo nota $?
git status --short 2>/dev/null | cut -c4- | sed 's/^"//;s/"$//' > $S/b6-resto.txt; wc -l < $S/b6-resto.txt
mapfile -t F < $S/b6-resto.txt
bash $S/commitar.sh "feat(K-ARTE-VINTE-E-NOVE-UNIDADES): 29 unidades em movimento e o combate golpe a golpe na tela

Fecha tambem K-TELA-GOLPE-A-GOLPE, K-TELA-TROPA-LEGIVEL, K-TELA-PERFIL-ALTO-E-LEVE e os roteiros da K-TELA-BATALHA-60X60." "${F[@]}"; passo tela $?
for p in elenco golpes batalha-60x60 movimento dois-clientes; do mkdir -p docs/propostas/evidencias/$p; cp $S/b6/docs/propostas/evidencias/$p/* docs/propostas/evidencias/$p/; done
python $S/casos-b6.py; passo casos $?
for p in elenco golpes movimento dois-clientes; do rm -r docs/propostas/evidencias/$p; done
find docs/propostas/evidencias/batalha-60x60 -type f ! -name critica.json -delete
git status --short
bash $S/commitar.sh "test(K-ENTREGA-PLACAR): os casos do B6 no placar" tools/sertao/casos.json docs/propostas/placar-reconstrucao.json docs/propostas/evidencias/batalha-60x60/critica.json; passo placar $?
bash $S/registra-b6.sh
