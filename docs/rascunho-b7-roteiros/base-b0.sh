#!/bin/bash
# base de B0: os comandos do fechamento, em serie, com saida e codigo guardados
cd "$1"; L="$2"; mkdir -p "$L"; : > "$L/codigos.txt"
roda(){ n=$1; shift; t=$(date +%s); "$@" > "$L/$n.log" 2>&1; c=$?; echo "$n saida=$c segundos=$(( $(date +%s)-t ))" | tee -a "$L/codigos.txt"; }
roda verify npm run verify
roda test-longo npm run test:longo
roda determinismo npm run determinismo -- tests/fixtures/gravacao-combate-20min.json --ate 12000
roda shot-todos npm run shot:todos
cp test-output/test-longo.json test-output/shot-todos.json "$L/" 2>/dev/null
echo FIM >> "$L/codigos.txt"
