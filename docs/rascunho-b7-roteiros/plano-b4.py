p='BUILD_PLAN.md'
s=open(p,encoding='utf8',newline='').read(); crlf='\r\n' in s; s=s.replace('\r\n','\n')
novo_b3='''#### K-TELA-PLANOS-NO-CHAO — o pedido fica à vista até ser feito, e a recusa aparece no lugar
**Aceite (escrito antes do código):** achado ao preparar o percurso da estrada: em `sertao.html` a rua e a roça marcadas não são desenhadas, e a
recusa da regra (`command-rejected`) não tem sinal nenhum. O jogador manda, nada muda, e ele manda de novo.
1. A rua marcada aparece no passo seguinte ao comando, com risco de cal só nas beiras de fora; muda de leitura com a pedra entregue e com o
   obreiro batendo; sai quando a rua fica pronta. A roça marcada diz a cultura pela forma do sulco, sem depender de cor.
2. Só as marcações do lado local e de quem divide a vista com ele. A de outro bando não aparece nem com o chão à vista.
3. A recusa volta em cima do lote ou da célula pedida, com o motivo de `theme-sertao.json`, por cerca de 2,5 s. A recusa de outro lado não
   aparece aqui. Se o que impede é algo que este lado não vê, o aviso diz só que algo fora da vista impede.
4. Teste sem tela dos três; captura do percurso da estrada com a marcação nos três estados e com a recusa.

'''
b4='''### Bloco B4 — o núcleo e o mundo

Mesma ordem de sempre: sim antes de tela quando houver sim. Aqui não há: o bloco inteiro é desenho e leitura.

#### K-TELA-LOTE-UNICO — uma chamada por família, e nada nasce por ator
**Aceite (escrito antes do código):**
1. Peças (prédios e mercadorias), plantas e gente saem em um lote por família, com nível de detalhe por tamanho na tela e histerese. O mundo é
   dividido em setores de 16×16 células; as plantas usam o quarto de setor (8×8), porque na aproximação de 80 px o setor inteiro
   desenha triângulo fora da tela. A medida dos dois tamanhos vai para a evidência.
2. A mesma cena, no lote antigo e no único, dá as mesmas cópias: teste sem tela que conta malha, nível e números de cada cópia. No navegador, a
   vista das duas versões é comparada pixel a pixel, com sombra, nas duas GPUs e também sem a extensão de desenho múltiplo.
3. **Sem alocação por ator** (`b4-sem-alocacao-por-ator`): no build, com a amostragem de memória do navegador, 100 e 1.000 unidades em marcha na
   tela. Os bytes alocados por quadro nas funções de `src/three/sertao/` não crescem com o número de atores (diferença por ator abaixo de
   16 bytes por quadro, contando a sim à parte).
4. Mudança pequena sobe só o retalho dela para a placa: uma rua nova não reenvia a textura do mapa inteiro. Contagem de bytes, por teste.

#### K-TERRENO-MUNDO-DE-DEZ-MAPAS — o chão de cada mapa sai da geografia dele
**Aceite (escrito antes do código):**
1. O relevo novo nasce do terreno do mapa (água, serra, lajedo) e do id dele, sem ler a altura emitida para o desenho antigo (`*.relevo.json`), e o
   teste de isolamento passa a recusar esse arquivo. Vale também para as salas, que hoje saem planas. Mesmo mapa, mesmo relevo.
2. Nos dez mapas da campanha, no jogo livre e nas salas: a margem fica acima do espelho d'água; nenhum degrau maior que 0,6 de célula no chão em
   que se anda; célula → tela → **a mesma célula** no centro e perto dos quatro cantos de toda célula em que se anda, em 80, 44 e 22 px, com lotes
   aplainados. Teste sem tela.
3. No navegador (`b4-celula-tela-celula`): o mesmo vai e volta com o ponteiro de verdade no centro e nos cantos da área útil, nos três zooms, com
   painel aberto, seleção por área cruzando um morro, e cursor sobre a borda do mapa. O zoom mantém o ponto sob o cursor sempre que a
   câmera pode se deslocar (erro até 1 px), e preso à borda não treme.
4. (`b4-dez-mapas-e-salas`) Os dez mapas, o jogo livre e as duas salas abrem no build; uma captura de cada nos dois climas e uma do mapa inteiro. Nas
   imagens não há emenda de setor, bloco provisório nem grade aparente. O roteiro confirma que toda peça desenhada tem modelo (nenhuma
   caixa no lugar) e que o console está limpo.

#### K-TELA-SIGILO-DA-PREVIA — a tela não conta o que o lado não viu
**Aceite (escrito antes do código):** a regra decide com o estado inteiro, e está certo. O erro é a tela **antecipar** a resposta com ele: a planta
fica vermelha sobre a casa que ninguém achou, o destino pula para a porta dela, e o martelo do vizinho soa.
1. `ponte/conhecido.ts` entrega o estado como o lado o conhece: sem unidade nem prédio fora da vista, com a rua e o recurso como foram vistos por
   último, e só com as marcações do lado e de quem divide a vista. Prévia, fileira, recibo, som do trabalho e som da rua leem daí.
2. (`b4-sigilo-e-aliados`) Dois estados com a mesma informação conhecida e ocupação oculta diferente dão a mesma prévia, o mesmo texto, o mesmo destino
   marcado, o mesmo cursor, o mesmo minimapa, os mesmos sons pedidos e as mesmas sombras e partículas. O teste também mostra que a
   mesma casa **à vista** muda tudo isso. Vale depois de carregar uma partida e de trocar de lado.
3. Sobre terra nunca vista a prévia não promete nem recusa: fica âmbar, "Terra ainda não vista", sem dizer água nem serra.
4. A ordem que sai do clique não muda: a navegação e a descoberta continuam as mesmas (mesmo hash com e sem a mudança).

#### K-TELA-ALIADO-NAO-E-ALVO — dois aliados e um inimigo
**Aceite (escrito antes do código):** o clique direito trata todo lado diferente como inimigo, e a regra recusa a ordem contra o aliado.
1. Quem é alvo sai de `src/sim/times.ts`: clicar em tropa ou casa aliada marcha; em inimiga, ataca; o Padre não tenta converter aliado.
2. Jogada no navegador com dois aliados e um inimigo, com a vista junta e com a separada (`nevoaSeparada`): o que cada lado vê, o que o clique faz e o
   que a regra responde vão para a evidência, com captura das duas.

#### K-TELA-PONTE-SEM-RASTRO — trocar de partida não deixa nada para trás
**Aceite (escrito antes do código):** (`b4-ponte-sem-rastro`) no build, em sequência: jogar, salvar, abrir outra partida, carregar a primeira, rever a
gravação e trocar de lado. Depois de cada troca, o resumo do que vai para a placa é igual ao de uma página recém-aberta no mesmo estado; geometrias,
texturas, programas e canais de som voltam ao mesmo número; nenhuma marca, partícula, recibo ou aviso da partida anterior aparece.

#### K-ARTE-CLIMA-DO-SERTAO — seca, chuva e um vento só
**Aceite (escrito antes do código):**
1. A chuva cai na estação dela, com pingo no espelho d'água e no chão molhado, sem esconder unidade, ordem nem perigo; na seca há pó e luz dura. O
   mesmo vento move copa, capim, pano, fumaça e chuva.
2. Seis solos que se distinguem em cinza; água com fundo, margem e espuma; névoa sem revelar costa nem relevo do que não foi visto.
3. Par seca/chuva da mesma vista nos três zooms, aberto e criticado, com nota ≥ 8 pela mesma régua do recorte.

'''
def poe(antes, texto):
    global s
    assert s.count(antes)==1,(s.count(antes),antes)
    s=s.replace(antes,texto+antes)
poe('### Bloco B2 — a batalha (sim e tela;',novo_b3)
poe('### Bloco B5 — os 30 prédios e a economia à vista',b4)
open(p,'w',encoding='utf8',newline='').write(s.replace('\n','\r\n') if crlf else s)
