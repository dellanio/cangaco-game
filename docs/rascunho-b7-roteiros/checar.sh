#!/bin/bash
# tipos e lint do 3D novo ao mesmo tempo
cd /d/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
npx tsc --noEmit > test-output/tsc.log 2>&1 & a=$!
npx eslint src/three/sertao tests/sertao tools/sertao > test-output/eslint.log 2>&1 & b=$!
wait $a; ra=$?; wait $b; rb=$?
head -12 test-output/tsc.log; tail -12 test-output/eslint.log; echo "tsc=$ra eslint=$rb"
