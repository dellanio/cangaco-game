#!/bin/bash
# poe na arvore principal os arquivos do B5 em duas camadas, e guarda as versoes do meio do manifesto e do PROGRESS
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
xargs git checkout rascunho-b5 -- < $S/b5-casas.txt 2>&1 | grep -v warning
node tools/sertao/manifesto.mjs | tail -1; cp public/sertao-novo/manifesto.json $S/meio-manifesto.json
python $S/prog.py $S/pr-a.md; cp PROGRESS.md $S/meio-PROGRESS.md
xargs git checkout rascunho-b5 -- < $S/b5-pele.txt 2>&1 | grep -v warning
node tools/sertao/manifesto.mjs | tail -1; git diff --stat rascunho-b5 -- public/sertao-novo tools/sertao src tests eslint.config.mjs | cat
python $S/prog.py $S/pr-b.md
git status --short | awk '{print $1}' | sort | uniq -c
