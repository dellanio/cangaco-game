S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad
cd $S/base-b0
: > $S/bugy.txt
for c in 9df9a34 $(git log --reverse --format=%h 9df9a34..ffa7cbc -- src/sim data tests/helpers) ffa7cbc 2af05d4a; do
  git checkout -q --detach $c || { echo "$c checkout falhou" >> $S/bugy.txt; continue; }
  rm -f test-output/BUG-Y-vila.json
  node tools/trava-de-testes.js npx vitest run --config vitest.longo.config.mts tests/BUG-Y-refeicao-garantida.longo.test.ts > $S/bugy.log 2>&1
  r=$?
  echo "$c $r $(node -e "try{const e=require('./test-output/BUG-Y-vila.json');const a=e.aceite4??e.dados?.aceite4??JSON.stringify(e);console.log(JSON.stringify(a))}catch(x){console.log('sem saida')}") $(git log -1 --format=%s | cut -c1-70)" >> $S/bugy.txt
done
echo fim >> $S/bugy.txt
