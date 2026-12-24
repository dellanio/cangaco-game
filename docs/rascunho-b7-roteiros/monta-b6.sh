#!/bin/bash
# traz o B6 do clone para a arvore principal (so depois de limpa); sem BUILD_PLAN, PROGRESS nem placar
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
[ -z "$(git status --short)" ] || { echo "arvore suja"; exit 5; }
git fetch -q $S/b1 +novo:refs/heads/rascunho-b5; for b in b6 b7 b8; do git fetch -q $S/b6 +$b:refs/heads/rascunho-$b; done
git diff --name-only rascunho-b5 rascunho-b6 | grep -v "^BUILD_PLAN.md$\|^PROGRESS.md$\|placar-reconstrucao.json$\|manifesto.json$" > $S/b6-arquivos.txt; wc -l < $S/b6-arquivos.txt
grep "^src/sim/" $S/b6-arquivos.txt && { echo "ha simulacao no meio"; exit 6; }
xargs git checkout rascunho-b6 -- < $S/b6-arquivos.txt; git reset -q; node tools/sertao/manifesto.mjs | tail -2; git diff --quiet --no-index public/sertao-novo/manifesto.json $S/b6/public/sertao-novo/manifesto.json && echo 'manifesto igual ao do clone'
npx tsc --noEmit; echo "tsc $?"; git status --short | head -50
