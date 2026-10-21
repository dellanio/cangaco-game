# Unidades pintadas em 16 quadros — estado da rodada 2026-10-20

Meta incompleta. Nenhum ciclo novo de 16 quadros passou todos os portões; nenhuma candidata desta rodada substituiu o padrão. As animações anteriores permanecem.

27 pilotos encerrados após duas reprovações; Emboscador e Jagunço ficaram como candidatas estáticas porque a régua humana está oculta sob o chapéu. Isso não é aprovação de animação.

| Unidade (id) | Andar16 | Ações16 | Estado da rodada | Pendências |
| --- | --- | --- | --- | --- |
| Obreiro (`laborer`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Carregador (`serf`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Pedreiro (`stonemason`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Lenhador (`woodcutter`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Carpina (`carpenter`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Roceiro (`farmer`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Forneiro (`baker`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Criador (`animal_breeder`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Carneador (`butcher`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Pescador (`fisherman`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Mineiro (`miner`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Fundidor (`metallurgist`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Ferreiro (`blacksmith`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Aprendiz (`recruit`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Cabra (`militia`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Cabra de Gibão (`axe_fighter`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Valente (`sword_fighter`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Bodoqueiro (`bowman`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Cabra de Fogo (`crossbowman`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Aguilhadeiro (`lance_carrier`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Ferrão (`pikeman`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Padre (`priest`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Retirante (`rebel`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Emboscador (`rogue`) | não | não | candidata | Régua humana oculta pelo chapéu; caminhada/ações16 e prova no jogo. |
| Bruto do Mato (`barbarian`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Jagunço (`warrior`) | não | não | candidata | Régua humana oculta pelo chapéu; caminhada/ações16 e prova no jogo. |
| Vaqueiro (`scout`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Capitão do Bando (`knight`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |
| Andarilho (`vagabond`) | não | não | reprovada | Ciclo completo, outras vistas, ações16 e prova no jogo. |

## Direções de identidade

- Pedreiro: capacete branco; palha reservada ao Roceiro.
- Emboscador e Jagunço: candidatas com chapéu de cangaceiro em couro, sem integração.
- Valente, Cabra de Fogo e Ferrão: candidatas frontais novas de uniforme branco cru em 1254×1254; uma chamada por ID, revisão independente. Capitão do Bando já tinha candidata branca. Nenhuma homologada pelo operador.
- Ressalva comum nos três novos uniformes: proteção e mangas brancas perdem separação de material; revisar a leitura do gibão no tamanho de consumo.

## Nitidez e integração

Exigência registrada antes da integração: pelo menos 2× a resolução linear antiga por quadro, derivação direta do master grande, sem ampliar PNG reduzido. Manter o tamanho físico e o pivô no mundo. O helper de render ainda não recebeu compensação explícita de densidade nesta rodada; suporte ao atlas2× e nitidez nos zooms0.5/1/2 NÃO verificados. Capturas URL normal em cinco vistas/ações/transições continuam pendentes. Masters grandes não provam nitidez em execução.

Atlas novo: nenhum. `dist/` do último build:58.815.147bytes,abaixo de80MB; não houve novo build nesta continuidade porque produção não mudou. Pesos dos atlas legados e fontes externas estão nos registros individuais.

## Último piloto: Andarilho

Primeira E01 reprovou a fase dos anteriores. Correção acertou a ordem anatômica para orientarE02. E02 reprovou os três apoios no proxy geométrico: RF1.4208882497707598,LF8.91958001366628,RH8.862835393842015px,limite1px. Segunda reprovação encerraID. Nenhuma mudança de régua/limite/ritmo ou nova tentativa. Proxy de borda redesenhada sem incerteza física calibrada; não medição de deslize material no jogo.

Sem GIF novo: não foi produzido ciclo apto a representar como animação concluída. Fontes rejeitadas/prompts/medidas preservados fora do repositório em `D:/projetos-pessoal/cangaco-game-candidatos/arte/unidades16-20261020/`.

Não reabrir caminhadas encerradas nesta rodada. Uma próxima abordagem temporal requer decisão e orçamento próprios; não há motor temporal autorizado disponível nas ferramentas expostas. Não declarar naturalidade,integração ou aprovação visual.
