#!/bin/bash
# varreduras de numeros das fases, no clone, uma depois da outra
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd $S/b6 || exit 9; pior=0
for f in "$@"; do date +%H:%M; node tools/trava-de-testes.js node test-output/_semear.mjs $S/$f.json 3 > $S/$f.txt 2>&1; r=$?; echo "== $f: codigo $r"; [ $r = 0 ] || pior=1; cut -c1-400 $S/$f.txt; done; date +%H:%M; exit $pior
