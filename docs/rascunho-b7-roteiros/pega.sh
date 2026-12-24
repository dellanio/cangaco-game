# pega.sh <commit> "mensagem"  : cherry-pick sem commit; sem conflito, grava; com conflito, lista
cd C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b6 || exit 1
git cherry-pick --no-commit "$1" 2>&1 | grep -i "conflict" | cut -c1-200
if [ -z "$(git diff --name-only --diff-filter=U)" ]; then git add -A 2>/dev/null; git -c user.email=1160254+dellanio@users.noreply.github.com commit -q -m "${2:-$(git log -1 --format=%s $1)}" && git log --oneline -1 | cat; else echo "PENDENTE $1"; exit 3; fi
