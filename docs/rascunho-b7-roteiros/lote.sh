# uso: lote.sh <saida> <fase> <teto> ; le pares FASE|PLANO da entrada
out=$1; f=$2; t=$3; : > $out
while IFS='|' read -r nome fase plano; do echo "$nome :: $(FASE="$fase" PLANO="$plano" node ../vilas.mjs $f $t 99999 2>&1 | tail -1)" >> $out; done
echo fim >> $out
