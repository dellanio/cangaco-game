#!/bin/bash
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
antes=$(git status --short -uall | sha256sum); bash $S/commitar.sh ""; r=$?; [ $r = 0 ] || exit $r
[ "$antes" = "$(git status --short -uall | sha256sum)" ] || { echo "a arvore mudou durante o portao"; exit 5; }
c() { git -c user.email=1160254+dellanio@users.noreply.github.com commit -q -m "$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" && git log -1 --format='%h %s'; }
{ git add BUILD_PLAN.md; c "docs(K-OBRA-CADA-VILA-COM-SEU-OBREIRO): aceite das duas correcoes de regra achadas ao jogar a campanha"
git add src/sim tests PROGRESS.md; c "fix(K-OBRA-CADA-VILA-COM-SEU-OBREIRO): a rua e a roca sao do obreiro do dono, e a planta no meio do passo nao congela o civil"
git add tools/sertao/casos.json docs/propostas/placar-reconstrucao.json; c "test(K-ENTREGA-PLACAR): os casos do bloco B5 e as linhas que eles provam"; } 2>&1 | grep -v "^warning"
echo "sobrou:"; git status --short -uall | head
