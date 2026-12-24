#!/bin/bash
# envia.sh ["mensagem" arquivos...]: portao + commit (se houver mensagem), depois o portao do HEAD, push e conferencia do SHA remoto
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
if [ $# -gt 0 ]; then bash $S/commitar.sh "$@"; r=$?; [ $r = 0 ] || exit $r; fi
[ -z "$(git status --short)" ] || { echo "arvore suja, nao envio"; git status --short | head -5; exit 5; }
bash $S/commitar.sh ""; r=$?; [ $r = 0 ] || { echo "portao do envio: $r"; exit $r; }
# o portao rapido nao faz a passada do mundo deslocado: a da tela nova roda aqui, antes de subir, para o erro nao esperar o fechamento
CANGACO_TEST_WORKERS=2 node tools/trava-de-testes.js npx vitest run --config vitest.transladado.config.mts tests/sertao > test-output/sertao-transladado.log 2>&1; r=$?
echo "tela nova no mundo deslocado: codigo $r; $(grep -aE '^ +Tests ' test-output/sertao-transladado.log)"; [ $r = 0 ] || { grep -aE "FAIL|Error:" test-output/sertao-transladado.log | cut -c1-200 | head; exit $r; }
git push origin reconstrucao-sertao:3d/reconstrucao-sertao > test-output/push.log 2>&1; r=$?; echo "push: codigo $r"; tail -3 test-output/push.log
echo "local  $(git rev-parse HEAD)"; echo "remoto $(git ls-remote origin refs/heads/3d/reconstrucao-sertao | cut -f1)"; exit $r
