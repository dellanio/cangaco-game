#!/bin/bash
# provas do B6 no commit, desempenho em duas corridas, e a repeticao das provas vencidas de B0 a B5
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
E=docs/propostas/evidencias
bash $S/commitar.sh "docs(K-ENTREGA-PLACAR): as provas do B6 no placar" docs/propostas/placar-reconstrucao.json $E/b6-batalha-no-build $E/b6-dois-clientes-no-build $E/b6-elenco-no-build $E/b6-golpes-no-build $E/b6-movimento-no-build $E/batalha-60x60 $E/dois-clientes $E/elenco $E/golpes $E/movimento; r=$?
echo "$(date +%H:%M:%S) provas: codigo $r"; [ $r = 0 ] || exit $r
[ -z "$(git status --short)" ] || { echo "arvore suja"; git status --short | head; exit 5; }
npm run build:sertao > test-output/reg-build.log 2>&1; r=$?; echo "build: codigo $r"; [ $r = 0 ] || exit $r
powershell -NoProfile -ExecutionPolicy Bypass -File $S/calma.ps1
node tools/trava-de-testes.js node tools/sertao/medir-tela.mjs --saida test-output/tela-b6.json > test-output/tela-b6.log 2>&1; r=$?; echo "$(date +%H:%M:%S) desempenho: codigo $r"
export CANGACO_TEST_WORKERS=2
for c in b4-sem-alocacao-por-ator-no-navegador b0-mesma-partida b0-isolamento b1-busca-igual-a-varredura b2-batalhas-ate-o-fim b2-rede-com-ordens-da-batalha b2-save-e-versao b2-atirar-por-ordem b2-grupo-permanente b2-parar-dividir-juntar b2-socorro b2-perseguicao b2-recomposicao b2-ia-em-formacao b2-investida-por-fileiras b2-bando-na-tela b3-percursos-na-tela b3-percurso-tropa-depois-da-batalha b3-resposta-aos-controles b3-sem-texto b4-ponte-sem-rastro-no-build b4-dez-mapas-e-salas-no-build b4-celula-tela-celula-no-build b4-sigilo-e-aliados-no-build b5-golpe-na-obra b5-casas-no-build b5-ciclo-no-build b5-pele-no-build b5-cadeias-no-build; do
  [ -e AGENT_STOP ] && exit 8
  node tools/sertao/registrar.mjs $c > test-output/reg-$c.log 2>&1; r=$?; echo "$(date +%H:%M:%S) $c: codigo $r"; [ $r = 0 ] || grep -aE "NAO |Error|error|FAIL|reprov|motivo" test-output/reg-$c.log | cut -c1-240 | tail -6
done
node tools/sertao/placar.mjs | head -16 | cut -c1-180
