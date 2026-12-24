# reaplica os commits pedidos; conflito so no manifesto gerado se resolve gerando de novo
G="git -c user.email=1160254+dellanio@users.noreply.github.com -c core.editor=true"
seguir() { u=$(git diff --name-only --diff-filter=U); if [ "$u" = "public/sertao-novo/manifesto.json" ]; then git checkout -q --theirs public/sertao-novo/manifesto.json; node tools/sertao/manifesto.mjs | tail -1; git add -A; $G cherry-pick --continue > ../cp.log 2>&1; return $?; fi; return 1; }
for c in "$@"; do $G cherry-pick $c > ../cp.log 2>&1 && { echo "ok $c"; continue; }; seguir && { echo "ok $c (manifesto)"; continue; }; echo "conflito $c"; break; done
for f in $(git diff --name-only --diff-filter=U); do echo "=== $f"; awk '/^<<<<<<< /{p=1} p{print FNR": "$0} /^>>>>>>> /{p=0; print "--"}' $f | cut -c1-240 | head -${LINHAS:-90}; done
