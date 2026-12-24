#!/bin/bash
# leva o B5 (b1, novo) para b6, b7 e b8, nesta ordem; termina com b8 na mao
cd C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b6 || exit 9
G="git -c user.email=1160254+dellanio@users.noreply.github.com"; git fetch -q origin novo
for b in "b6 origin/novo" "b7 b6" "b8 b7"; do set -- $b; git checkout -q $1 2>/dev/null; $G merge --no-edit -q $2 2>&1 | grep -i conflict
  U=$(git diff --name-only --diff-filter=U); if [ -n "$U" ]; then echo "$1 conflito: $U"; [ "$U" = "eslint.config.mjs" ] && python ../une-lint.py && git add eslint.config.mjs && $G commit -q -m "rascunho: $1 sobre o B5" || { echo PARA; exit 1; }; fi
  echo "$1 $(git log --oneline -1 | cat)"; done
