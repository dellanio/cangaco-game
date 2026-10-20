#!/usr/bin/env bash
# Valida o template de jogo 3D dentro da imagem do sandbox (mesmo ambiente do builder/verificador).
set -uo pipefail
cd /w
st=0
run() { echo; echo "=== $*"; "$@"; local r=$?; echo "--- exit $r"; [ $r -ne 0 ] && st=1; return 0; }
run pnpm install --frozen-lockfile=false
run pnpm typecheck
run pnpm test
run pnpm sim
run pnpm build
run pnpm test:e2e
run pnpm perf
run pnpm visual
run pnpm assets:check
du -sh dist 2>/dev/null
echo "STATUS_FINAL=$st"
exit $st
