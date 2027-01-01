# Piancó · Atlas visual e sala de som

Na raiz desta cópia do repositório, execute `python3 docs/atlas/gerar.py` com Python 3.9 ou superior. Abra os dois HTML da pasta `atlas-offline`. Eles funcionam sem servidor nem conexão. O comando recria os arquivos nessa pasta a cada execução. Não é necessário versionar essas cópias.

Para consultar diretamente, execute `python3 -m http.server 8080 --bind 127.0.0.1` na raiz do repositório e abra as páginas no navegador.

- [Atlas visual](http://127.0.0.1:8080/docs/atlas/Pianco-Atlas-Visual.html) reúne 151 modelos, 201 recursos e cinco vistas da RV32. A interação em 3D requer WebGL 2.
- [Sala de som](http://127.0.0.1:8080/docs/atlas/Pianco-Sala-de-Som.html) reúne 26 sons e 26 fontes. O botão Jogo → Original alterna entre as gravações.

Os arquivos prancha guardam as prévias e vistas do atlas. Os recursos completos vêm dos manifestos em public/sertao-novo e assets. Os favoritos ficam no navegador.
