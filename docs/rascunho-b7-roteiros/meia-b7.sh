#!/bin/bash
# meia-b7.sh monta <etapa> : traz os arquivos da etapa e para, sem commit, para eu rodar o roteiro e abrir as capturas.
# meia-b7.sh fecha <etapa> : junta o registro S/p-b7-<etapa>.md, confere que so mudou o declarado e passa pelo portao.
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
[ -e AGENT_STOP ] && { echo AGENT_STOP; exit 3; }
q=$1; e=$2
if [ "$q" = monta ]; then
  git status --short | grep -q . && { echo "arvore suja antes de $e"; git status --short | head; exit 4; }
  python $S/monta-b7.py $e || exit 5
  if [ $e = paisagem ]; then
    mkdir -p public/sertao-novo/cenario; cp $S/b6/public/sertao-novo/cenario/*.glb public/sertao-novo/cenario/ || exit 6
    for p in carnauba coqueiro bananeira embauba milho-restolho cana-restolho; do cp $S/b6/public/sertao-novo/plantas/$p.glb public/sertao-novo/plantas/ || exit 6; done
    ls public/sertao-novo/cenario/*.glb public/sertao-novo/plantas/{carnauba,coqueiro,bananeira,embauba,milho-restolho,cana-restolho}.glb >> $S/b7-$e.txt
  fi
  case $e in roteiro|paisagem) node tools/sertao/manifesto.mjs || exit 6; echo public/sertao-novo/manifesto.json >> $S/b7-$e.txt;; esac
  npx tsc --noEmit; r=$?; echo "tsc $r"; [ $r = 0 ] || exit $r
  npx eslint src tests tools --max-warnings 0; r=$?; echo "eslint $r"; [ $r = 0 ] || exit $r
  node tools/validate-data.js | tail -1; exit 0
fi
[ -e $S/p-b7-$e.md ] || { echo "falta o registro de $e"; exit 6; }
grep -qF "$(head -1 $S/p-b7-$e.md | cut -c1-60)" PROGRESS.md || python $S/prog.py $S/p-b7-$e.md || exit 6
echo PROGRESS.md >> $S/b7-$e.txt
git status --short -uall | cut -c4- | sort > $S/x-mudou.txt; sort -u $S/b7-$e.txt $S/b7-$e-mais.txt 2>/dev/null > $S/x-lista.txt
comm -23 $S/x-mudou.txt $S/x-lista.txt | grep . && { echo "mudou fora da lista em $e"; exit 8; }
m=$(sed -n "s/^ \[$e\]=\"\(.*\)\".*/\1/p" $S/porta-b7.sh); [ -n "$m" ] || exit 7
bash $S/commitar.sh "$m" $(cat $S/x-mudou.txt); r=$?; echo "$e: codigo $r"; exit $r
