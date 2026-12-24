#!/bin/bash
# porta-b8.sh <etapa...> : aceites desempenho telas audio efeitos retrato entrega. Um commit por etapa, cada um com o verify:rapido verde.
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
declare -A M=(
 [aceites]="docs(B8): os aceites do acabamento e da entrega"
 [desempenho]="feat(K-ENTREGA-DESEMPENHO-NAS-DUAS-PLACAS): multidao com menos detalhe, sombra mais leve e a matriz de medidas"
 [telas]="feat(K-TELA-TELAS-E-TECLADO): menos movimento nas opcoes, as teclas na ajuda e o percurso das telas"
 [audio]="feat(K-TELA-AUDIO-DA-PARTIDA): teto de vozes, com o aviso na frente do som repetido"
 [efeitos]="feat(K-ARTE-EFEITOS-NO-LIMITE): com o anel cheio, o golpe fica e a poeira sai"
 [retrato]="feat(K-TELA-RETRATO-DO-BANDO): retrato e icone com o pano do lado de quem joga"
 [entrega]="test(B8): paginas antigas, regua final, sessenta minutos, falhas herdadas e manifesto da arte e o teste com pessoas" )
for e in "$@"; do
  [ -e AGENT_STOP ] && { echo "AGENT_STOP"; exit 3; }
  git status --short | grep -q . && { echo "arvore suja antes de $e"; git status --short | head; exit 4; }
  python $S/monta-b8.py $e || exit 5
  if [ $e = retrato ]; then
    node tools/trava-de-testes.js node tools/sertao/retratos.mjs > test-output/b8-retratos.log 2>&1; r=$?; echo "retratos: codigo $r"; [ $r = 0 ] || { tail -5 test-output/b8-retratos.log; exit 6; }
    node tools/sertao/manifesto.mjs > test-output/b8-manifesto.log 2>&1; r=$?; echo "manifesto: codigo $r"; [ $r = 0 ] || exit 6
    git status --short -uall | cut -c4- | grep '^public/sertao-novo/' >> $S/b8-$e.txt
  fi
  git status --short -uall | cut -c4- | sort > $S/x-mudou.txt; sort -u $S/b8-$e.txt > $S/x-lista.txt
  comm -23 $S/x-mudou.txt $S/x-lista.txt | grep . && { echo "mudou fora da lista em $e"; exit 8; }
  bash $S/commitar.sh "${M[$e]}" $(cat $S/x-mudou.txt); r=$?; echo "$e: codigo $r"; [ $r = 0 ] || exit $r
done
