#!/bin/bash
# leva para a arvore principal o que mudou no clone (b6) desde o HEAD dele: copia o que so a paisagem toca, e aplica o diff nos que divergem.
S=C:/Users/della/AppData/Local/Temp/claude/s/918598257043/scratchpad; M=D:/projetos/fabrica/pianco-3d-spike/.mig/claude-igreja
cd $S/b6 || exit 9
DIVERGEM="src/three/sertao/mundo/mundo.ts tests/sertao/K-TELA-LOTE-UNICO.test.ts tools/data-rules.js eslint.config.mjs tools/sertao/casos.json BUILD_PLAN.md PROGRESS.md public/sertao-novo/manifesto.json"
: > $S/b7-paisagem-mais.txt
{ git diff --name-only HEAD; git ls-files --others --exclude-standard -- src data public tests tools; } | sort -u | while read -r f; do
  case " $DIVERGEM " in *" $f "*) case $f in *.json|*.md) echo "pula $f"; continue;; esac
    git diff HEAD -- "$f" | tr -d '\r' > $S/_d.patch; [ -s $S/_d.patch ] || continue
    if (cd $M && python - "$f" "$S/_d.patch" <<'P'
import sys,subprocess
f,p=sys.argv[1:]
b=open(f,'rb').read(); crlf=b'\r\n' in b
open(f,'wb').write(b.replace(b'\r\n',b'\n'))
r=subprocess.run(['git','apply','--unidiff-zero' if False else '--recount','--whitespace=nowarn','--ignore-whitespace',p]).returncode
b2=open(f,'rb').read().replace(b'\r\n',b'\n')
if r: b2=b.replace(b'\r\n',b'\n')
open(f,'wb').write(b2.replace(b'\n',b'\r\n') if crlf else b2)
sys.exit(r)
P
    ); then echo "aplicado $f"; else echo "FALHOU $f"; fi;;
  *) mkdir -p "$M/$(dirname "$f")"; cp "$f" "$M/$f" && echo "copiado $f";; esac
  echo "$f" >> $S/b7-paisagem-mais.txt
done
grep -vxFf $S/b7-paisagem.txt $S/b7-paisagem-mais.txt > $S/_m.txt; mv $S/_m.txt $S/b7-paisagem-mais.txt; echo "fora da lista:"; cat $S/b7-paisagem-mais.txt
