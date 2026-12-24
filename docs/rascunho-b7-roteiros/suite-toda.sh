#!/bin/bash
cd /d/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 9
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; export CANGACO_TEST_WORKERS=4
date +%H:%M; npx tsc --noEmit; echo "tsc $?"; npx eslint src tests tools --max-warnings 0; echo "eslint $?"
npm run test > test-output/toda.log 2>&1; echo "normal: codigo $?"; grep -aE "^ +(Tests|Test Files) " test-output/toda.log; grep -aE "^ FAIL|AssertionError|timed out" test-output/toda.log | cut -c1-230 | head -40
date +%H:%M; npm run test:transladado > test-output/toda-t.log 2>&1; echo "deslocado: codigo $?"; grep -aE "^ +(Tests|Test Files) " test-output/toda-t.log; grep -aE "^ FAIL|AssertionError|timed out" test-output/toda-t.log | cut -c1-230 | head -40; date +%H:%M
