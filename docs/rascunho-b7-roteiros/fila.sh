#!/bin/bash
# fila.sh saida "mensagem" arquivos... : commitar.sh em segundo plano, com saida e codigo gravados
o=$1; shift; export CANGACO_TEST_WORKERS=${CANGACO_TEST_WORKERS:-4}
bash C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/commitar.sh "$@" > "$o" 2>&1; echo "codigo ${PIPESTATUS[0]}" >> "$o"; grep -v "^warning" "$o"
