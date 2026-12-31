# RV00 · Fluxo gráfico

Vite empacota o cliente TypeScript. A sessão avança por passos lógicos. Em src/three/sertao/partida.ts a visão do lado local alimenta o palco e os painéis. A câmera ortográfica converte tela em terreno no palco. O canvas recebe o ponteiro enquanto a interface Gibão ocupa camadas DOM independentes.

O manifesto de public/sertao-novo contém as malhas e imagens. O cliente instancia prédios e plantas por nível de detalhe. Os corpos interpolam poses no shader e usam dados por instância. O terreno mistura camadas por máscara. Água e marcas de contato são superfícies próprias. A luz e o mapeamento AgX passam pelo WebGLRenderer. Os perfis leve e alto compartilham a simulação.

Limites da intervenção ficam na entrada, composição e apresentação. Nenhum dado de adversário deve orientar a abertura. Não há alteração no relógio, na gravação, nas regras ou nos modelos persistidos. As capturas usam dist via HTTP local, escala 1, relógio pausado com avanço explícito e duas janelas de 1366×768 e 1920×1080.
