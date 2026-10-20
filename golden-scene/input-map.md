# Mapa de entrada — contrato de apresentação

Toda ação vira Command no builder; estes são nomes conceituais, não API já implementada. Gameplay e prioridade pertencem ao GDD-SPIKE, não ao renderer.

| Ação | Mouse | Toque | Teclado |
|---|---|---|---|
| Selecionar militar | Esquerdo no Cabra | Toque no Cabra | Não obrigatório |
| Mover | Direito no chão livre | Toque no chão após seleção | WASD não move unidade |
| Atacar | Direito no Retirante | Toque no Retirante após seleção | Não obrigatório |
| Pausar/retomar | Botão Pausar | Botão44px | P |
| Reiniciar | Botão Reiniciar | Botão44px | Não obrigatório |
| Trocar iso/3/4 | Botão Câmera | Botão44px | C, conforme SPEC |
| Pan de câmera opcional | Arrasto botão do meio | Não obrigatório no POC | WASD só câmera |

`?cam=34` abre preset de comparação como SPEC; não alterar RNG ou sim. Sem joystick, pulo, ataque por spam, tecla de controlar civil ou órbita livre. Alvos dos atores têm proxy de44px mínimo para toque sem aumentar malha nem colisão.

Nome+lado, aro e HP com contraste tinta/papel, não só vermelho/azul. Controle recusado recebe feedback visível. Barra mobile usa safeArea e não cobre pés/armas. `prefers-reduced-motion` e pausa seguem game-feel.md.
