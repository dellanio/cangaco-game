# portar.sh <ref no clone> arquivos... : traz os arquivos do clone para a arvore principal, sem commit
cd D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja || exit 1
REF=$1; shift
git fetch -q C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad/b1 "$REF" || exit 1
for f in "$@"; do if git cat-file -e "FETCH_HEAD:$f" 2>/dev/null; then git checkout FETCH_HEAD -- "$f"; else git rm -q --ignore-unmatch "$f"; fi; done 2>&1 | grep -v warning
git status --short | head -60
