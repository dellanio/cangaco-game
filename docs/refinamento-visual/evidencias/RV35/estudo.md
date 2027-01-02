# RV35 · Da tora ao minério

As referências são as vistas de buildings.zip identificadas no estudo RV33. A cabana e a mina de carvão não têm uma imagem separada de armação. Nelas a ordem das peças foi interpretada a partir do edifício pronto. A animação representa o trabalho interno registrado pela simulação e usa o ocupante real. Os tempos e gestos são uma interpretação dos ofícios.

| Edifício | Identificação na câmera | Ação interna |
|---|---|---|
| Lenhador | Palha escura amarrada, cabana de toras, estrado baixo | Golpe de machado sobre o cepo |
| Serraria | Empena de telha com duas alas | Condução da tora até a serra |
| Pedreira | Abrigo de palha, bancada e guincho com gancho | Corte do bloco com picareta |
| Carvão | Tesouras abertas, trilhos e pilha escura | Extração com golpe curto |
| Ferro | Telha vermelha, galeria e veio ferruginoso | Desbaste com maior elevação do braço |
| Ouro | Palha clara, calha e bateia | Lavagem com inclinação alternada da bateia |

O movimento de cada objeto usa a fase do clipe esquelético. Lascas só aparecem no impacto. A simulação segue controlando coleta, capacidade e pausa. O Lenhador e o canteiro da Pedreira deixam de aparecer no posto quando trabalham no campo.

## Conferência visual

Ensaio WebGL 2 do cliente Three.js. O roteiro monta os seis lotes, avança a obra em 15 quadros e amostra 24 passos de trabalho a 10 Hz. A área útil de ferro e ouro tem uma célula de profundidade. Reduzi o comprimento dos trilhos e da calha para preservar os acessos. A câmera frontal expõe menos as laterais que os desenhos do ZIP. A aprovação artística permanece a cargo do operador.

![Armação](obra.webp)
![Trabalho a 80 pixels por célula](trabalho.webp)
![Partida a 44 pixels por célula](partida.webp)
