#!/bin/bash
# hashes antes e depois das duas correcoes de regra, nos cenarios e nas gravacoes
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd $S/b1 || exit 9
node tools/trava-de-testes.js node tools/sertao/medir-sim.mjs --raiz $S/antes-obreiro --saida $S/regra-antes.json > $S/regra-antes.log 2>&1; echo "antes: codigo $?"
node tools/trava-de-testes.js node tools/sertao/medir-sim.mjs --saida $S/regra-depois.json > $S/regra-depois.log 2>&1; echo "depois: codigo $?"
node tools/sertao/comparar-sim.mjs $S/regra-antes.json $S/regra-depois.json $S/regra-comparada.json | tail -12; echo "comparar: codigo ${PIPESTATUS[0]}"
