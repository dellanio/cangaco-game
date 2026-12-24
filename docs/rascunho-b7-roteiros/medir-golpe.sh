S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad
cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja
node tools/sertao/medir-sim.mjs --raiz $S/antes-golpe --saida $S/sim-antes-golpe.json > $S/medir-golpe.log 2>&1; echo "antes: codigo $?"
node tools/sertao/medir-sim.mjs --saida $S/sim-depois-golpe.json --comparar $S/sim-antes-golpe.json >> $S/medir-golpe.log 2>&1; echo "depois: codigo $?"
node tools/sertao/comparar-sim.mjs $S/sim-antes-golpe.json $S/sim-depois-golpe.json $S/sim-golpe-comparada.json; echo "comparar: codigo $?"
