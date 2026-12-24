#!/bin/bash
# porta-b7.sh <etapa...> : aceites regra muralha roteiro paisagem campanha. Um commit por etapa, cada um com o verify:rapido verde.
# A paisagem precisa dos GLBs que S/gera-b7.sh fez no clone b6 (ramo b8): copia os arquivos e confere o hash.
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
[ -e AGENT_STOP ] && { echo "AGENT_STOP"; exit 3; }
declare -A M=(
 [aceites]="docs(K-OBRA-POSTO-ONDE-SE-CHEGA, K-COMBATE-FASE-COM-MARCOS, K-ARTE-PAISAGEM-DAS-DEZ-FASES, K-TELA-ROTEIRO-DA-CAMPANHA, K-ENTREGA-CAMPANHA-PELA-INTERFACE): o aceite do posto, os do B7 e a decisao de cada fase"
 [regra]="feat(K-COMBATE-FASE-COM-MARCOS): a fuga de Vicente, o portao de Januaria, os marcos, a muralha de Cabedelo e os numeros das fases"
 [muralha]="feat(K-ARTE-PAISAGEM-DAS-DEZ-FASES): a muralha do forte de Cabedelo no mapa, com duas bocas"
 [roteiro]="feat(K-TELA-ROTEIRO-DA-CAMPANHA): abertura, falas, objetivos, motivo da derrota, fecho e a volta a Pianco"
 [paisagem]="feat(K-ARTE-PAISAGEM-DAS-DEZ-FASES): cada fase num lugar que se reconhece"
 [campanha]="test(K-ENTREGA-CAMPANHA-PELA-INTERFACE): as dez fases jogadas com mouse e teclado, e sem tela na suite longa" )
for e in "$@"; do
  git status --short | grep -q . && { echo "arvore suja antes de $e"; git status --short | head; exit 4; }
  python $S/monta-b7.py $e || exit 5
  if [ $e = paisagem ]; then
    cp $S/b6/public/sertao-novo/cenario/*.glb public/sertao-novo/cenario/ 2>/dev/null || { mkdir -p public/sertao-novo/cenario; cp $S/b6/public/sertao-novo/cenario/*.glb public/sertao-novo/cenario/ || exit 6; }
    for p in carnauba coqueiro bananeira embauba milho-restolho cana-restolho; do cp $S/b6/public/sertao-novo/plantas/$p.glb public/sertao-novo/plantas/ || exit 6; done
    ls public/sertao-novo/cenario/*.glb public/sertao-novo/plantas/{carnauba,coqueiro,bananeira,embauba,milho-restolho,cana-restolho}.glb >> $S/b7-$e.txt
  fi
  case $e in roteiro|paisagem) node tools/sertao/manifesto.mjs | tail -1; echo public/sertao-novo/manifesto.json >> $S/b7-$e.txt;; esac
  if [ $e = regra ] || [ $e = muralha ]; then node tools/gerar-fases.mjs --conferir; r=$?; echo "gerar-fases $r"; [ $r = 0 ] || exit 7; fi
  # o registro de progresso da etapa, se ja redigido
  [ -e $S/p-b7-$e.md ] && { python $S/prog.py $S/p-b7-$e.md || exit 6; echo PROGRESS.md >> $S/b7-$e.txt; }
  # o que mudou na arvore tem de ser o que a etapa declarou
  git status --short -uall | cut -c4- | sort > $S/x-mudou.txt; sort -u $S/b7-$e.txt > $S/x-lista.txt
  comm -23 $S/x-mudou.txt $S/x-lista.txt | grep . && { echo "mudou fora da lista em $e"; exit 8; }
  bash $S/commitar.sh "${M[$e]}" $(cat $S/x-mudou.txt); r=$?; echo "$e: codigo $r"; [ $r = 0 ] || exit $r
done
