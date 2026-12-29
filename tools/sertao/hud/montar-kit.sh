#!/bin/sh
# BLENDER=/caminho/blender sh tools/sertao/hud/montar-kit.sh [pecas...]: renderiza o kit do gibao, instala em public/sertao-novo/gibao e refaz o manifesto e o build.
# Sem nomes, faz as 53 pecas (demora). Com nomes, so elas; os cortes e as cores saem sempre do kit que esta em test-output/kit-do-gibao.
set -e
K=test-output/kit-do-gibao; mkdir -p "$K"
[ -f "$K/cortes.json" ] || cp public/sertao-novo/gibao/*.webp public/sertao-novo/gibao/cortes.json "$K/"
"${BLENDER:-blender}" -b -P tools/sertao/blender/gerar_hud.py -- "$K" "$@"
rm -rf tools/sertao/blender/__pycache__
cp "$K"/*.webp "$K/cortes.json" public/sertao-novo/gibao/
python3 -c "
from PIL import Image
p = 'public/sertao-novo/gibao/'
Image.open(p + 'cursor.webp').convert('RGBA').resize((40, 40), Image.LANCZOS).save(p + 'cursor-1x.png')"
node tools/sertao/manifesto.mjs
npm run build:sertao
