cd C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b6 || exit 9; S=..
npx tsc --noEmit > $S/x-tsc.log 2>&1; r=$?; echo "tsc $r"; head -3 $S/x-tsc.log
npx eslint tests/K-ENTREGA-PROVA-SE-REPETE.test.ts tools/sertao --max-warnings 0 > $S/x-lint.log 2>&1; r=$?; echo "eslint $r"; tail -4 $S/x-lint.log
node tools/trava-de-testes.js npx vitest run tests/K-ENTREGA-PROVA-SE-REPETE.test.ts > $S/x-t.log 2>&1; r=$?; echo "teste $r $(grep -a 'Tests ' $S/x-t.log)"; grep -a "AssertionError\|Error:" $S/x-t.log | head -3
rm -rf node_modules/.vite/deps
node tools/trava-de-testes.js node tools/sertao/alocacao.mjs --saida test-output/x-aloc.json > $S/x-aloc.log 2>&1; r=$?; echo "alocacao $r; cache das paginas intocado: $([ -e node_modules/.vite/deps ] && echo NAO || echo sim)"
npm run shot -- K-TELA-SERTAO-PAGINA > $S/x-pag.log 2>&1; r=$?; echo "pagina com o cache frio $r"; grep -a "shot" $S/x-pag.log | tail -1 | cut -c1-260
