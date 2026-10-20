# Game feel — PIANCÓ 3D, duelo militar RTS
Modo: POC · contrato de design, implementação e aferição PENDENTES · referência: `20-spec/GDD-SPIKE.md` §§3–7.

Não é checklist universal de action RPG. Preservar ordem→marcha→contato→rolagem→leitura. Números de apresentação são propostas do spike; números de combate são da fonte. Builder copia este arquivo e `tuning/` ao repo; não espalhar literais de tuning pelo código.

| Classe | Item | Valor / comportamento | Evidência exigida no build |
|---|---|---|---|
| CORE | Seleção | Aro nos pés no próximo frame; entrada por escala 0,9→1 em 100 ms, ease-out; nome do lado além da cor | Captura antes/depois e resposta ≤1 frame com RAF marcado |
| CORE | Ordem válida | Marcador no próximo frame, duração 1.000 ms (theme.ordem.segundosDoMarcador=1); movimento lógico na próxima atualização elegível ≤100 ms | Vídeo clique→marcador→primeiro deslocamento |
| CORE | Ordem recusada | Rótulo por 1.200 ms, ícone não dependente de cor; não mover unidade nem inimigo | Clique fora do mapa, tile de árvore e tile ocupado |
| CORE | Marcha | Render interpola ticks de 100 ms; pés plantados, ciclo de passada acompanha o caminho; olhar muda com o passo | Vídeo frente/lado, sem teleportes ou pé escorregando |
| CORE | Ataque corpo a corpo | Ciclo de 300 ms: preparar 60 ms, resolver no evento da sim, retorno 240 ms; preparar pela recarga antes do evento, nunca predizer acerto | Vídeo mais trace tick/recarga/evento; hit não espera animação |
| CORE | Acerto | HP -1 no tick; overlay de tronco 6° por 120 ms com retorno ease-out; rótulo -1 por 450 ms | `unit-struck` acertou=true e HP correspondente |
| CORE | Erro | Mesmo gesto ofensivo; rótulo Errou por 300 ms; 0 flash, 0 reação de dano e 0 perda de HP | `unit-struck` acertou=false |
| CORE | Morte | Remoção imediata da sim; render cai em 700 ms com ease-in, mantém pose final até reiniciar; 0 colisão do cadáver | `unit-killed`, estado sem morto, vídeo da queda |
| CORE | Resultado/reinício | Resultado da cena entra com fade de 180 ms; botão Reiniciar acessível durante/ao fim; estado restaurado em <3.000 ms | Repetir após vitória e derrota, comparar estado inicial |
| CORE | Feedback sonoro | Se habilitado: acerto/erro/morte e UI após gesto inicial; teto de vozes/cooldown conforme AUDIO-MAP; se cortado, manter todos os sinais visuais | Arquivos locais copiados + console sem erro; áudio é opcional neste spike |
| CORE | Pausa | P/botão a qualquer momento; aba oculta pausa, retorno requer ação explícita; pause congela sim e animação | HP/tick iguais antes/depois de 2 s pausado |
| CORE | Legibilidade | Altura aparente ≥48 px; nomes/HP e aro não encobrem mãos/pés; alvo clicável mínimo 44 px; escala de cinza distingue aro e barras | Screenshot desktop 1280×720 e mobile 390×844, mesmo encontro |
| CORE | Troca de câmera | Iso↔3/4 com transição de 180 ms ease-in-out, sem sorteio, dano ou reset; comparação pode usar captura direta após estabilizar | Estado/RNG antes/depois idênticos sem ticks transcorridos |
| GÊNERO | Hit-stop | OPCIONAL ligado no modo normal: somente pose de acerto por 35 ms; cooldown 250 ms; 0 bloqueio de sim/input/câmera | Trace confirma cadência intacta; se custar leitura, cortar sem alterar combate |
| GÊNERO | Flash local | Mistura de material de 25% por 60 ms, só na vítima de acerto; cooldown 500 ms (≤2 Hz); nunca flash de tela inteira | Acertos repetidos não superam teto; erro não pisca |
| GÊNERO | Poeira | 3 partículas por passo concluído em grama/areia, vida 250 ms, teto global 24, raio ≤0,25 tile; opacidade inicial 0,25→0 | Contagem de partículas e pés ainda legíveis |
| GÊNERO | Screen shake | N/A no padrão: amplitude 0; câmera de comando deve ficar estável | Captura não se desloca ao dano |
| GÊNERO | Knockback/stun | N/A: 0 tile / 0 ms; não existem no recorte fonte | Unidade não perde turno nem muda grid ao levar golpe |
| GÊNERO | Projétil→impacto | N/A: dupla de infantaria corpo a corpo sem tiro | Nenhum ataque distante |
| GÊNERO | Coyote/input buffer/pulo/look-ahead | N/A: não há plataforma nem controle direto de herói | Sem tecla de pulo/joystick inventada |
| GÊNERO | Construção/colocação/upgrade | N/A: nenhuma economia/edificação nesta cena | UI não anuncia ações ausentes |
| OPCIONAL | WASD/arrasto | Só desloca câmera limitada ao mapa; não muda direção/posição lógica da tropa | Mesma trajetória da unidade com/sem navegação da câmera |
| OPCIONAL | Música adaptativa | N/A: música desativada; 0 loops musicais necessários | Nenhum download externo |

## Acessibilidade obrigatória
`prefers-reduced-motion: reduce`: hit-stop 0 ms, flash 0%, shake 0, poeira 0; transições diretas; idle sem oscilação; reação estática de HP/rótulo preservada, queda pode ir direto à pose final. Pausa continua disponível. Sem flash >3 Hz em qualquer configuração (teto local já é 2 Hz). Opção Sem som não altera combate.

## Gate enxuto para consumo pelo verificador
Uma volta completa sem softlock; escolha/destino no próximo frame; acerto/erro visualmente distintos e HP fiel; morte e reinício <3 s; ≥50 fps com equipamento/viewport registrados; controles visíveis. Gate visual e fidelidade sprite→3D são do AD/designer visual, não desta folha. Nenhum desses gates foi declarado aprovado neste card de plano.
