#!/bin/bash
# fecha.sh <bloco> ["mensagem" arquivos...]: commit pelo portao (se houver) e, so com ele verde e a arvore limpa, os seis comandos do fechamento
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
b=$1; shift; export CANGACO_TEST_WORKERS=2
if [ $# -gt 0 ]; then bash $S/commitar.sh "$@"; r=$?; [ $r = 0 ] || { echo "commit: codigo $r, fechamento nao comeca"; exit $r; }; fi
[ -z "$(git status --short)" ] || { echo "arvore suja"; git status --short | head; exit 5; }
powershell -NoProfile -ExecutionPolicy Bypass -File $S/calma.ps1; echo "HEAD $(git rev-parse HEAD), inicio $(date +%H:%M)"
node tools/sertao/fechar.mjs > test-output/fechar-$b.log 2>&1; r=$?; echo "codigo $r" >> test-output/fechar-$b.log; cat test-output/fechar-$b.log; date +%H:%M; exit $r
