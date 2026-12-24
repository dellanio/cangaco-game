#!/bin/bash
# um portao para a arvore toda do B5; verde, quatro commits, cada um com a versao do PROGRESS e do manifesto que lhe cabe
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
antes=$(git status --short -uall | sha256sum); bash $S/commitar.sh ""; r=$?
[ $r = 0 ] || exit $r
[ "$antes" = "$(git status --short -uall | sha256sum)" ] || { echo "a arvore mudou durante o portao"; exit 5; }
c() { git -c user.email=1160254+dellanio@users.noreply.github.com commit -q -m "$1

Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>" && git log -1 --format='%h %s'; }
poe() { git update-index --add --cacheinfo "100644,$(git hash-object -w --path "$2" "$1"),$2"; }
{ git reset -q
git add src/three/sertao/materia/retalho.ts src/three/sertao/mundo/alturas.ts src/three/sertao/mundo/solo.ts src/three/sertao/nucleo/resumo.ts src/three/sertao/palco.ts tests/sertao/K-TELA-LOTE-UNICO.test.ts
poe $S/base-PROGRESS.md PROGRESS.md
c "fix(K-TELA-CHAO-NA-PLACA): o retalho do chao conta como o Three conta, e a pagina le a textura de volta"
xargs git add -- < $S/b5-casas.txt
poe $S/meio-PROGRESS.md PROGRESS.md; poe $S/meio-manifesto.json public/sertao-novo/manifesto.json
c "feat(K-ARTE-TRINTA-PREDIOS): trinta casas do sertao, os estados, o ciclo a vista e as 28 mercadorias da roca ao armazem"
xargs git add -- < $S/b5-pele.txt; git add PROGRESS.md public/sertao-novo/manifesto.json
c "feat(K-TELA-PELE-DE-CORDEL): as 37 imagens da interface novas, e todo rotulo inteiro"
git add BUILD_PLAN.md
c "docs(K-ARTE-VINTE-E-NOVE-UNIDADES): aceite do bloco B6, antes do codigo"; } 2>&1 | grep -v "^warning"
echo "sobrou:"; git status --short -uall | head
