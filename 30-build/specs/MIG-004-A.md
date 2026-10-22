# MIG-004-A — feedback de tropas (SDD prévia)
Modo POC; base 28760ce; composição final exclusiva de MIG-004-INT.
1. combat.ts mostra seleção, lado, direção/formação, HP, condição, pedido/refeição e alvo usando estado e helpers originais; sem retexturar modelos.
2. Cada sync consecutivo percorre todos os eventos, preservando acertos, recusa em paz, treino, conversão e fim entre rAFs; bootstrap/reset não reexecuta eventos salvos.
3. projectiles.ts interpola projéteis autoritativos com o helper original; disparos/acertos não causam dano nem comandos.
4. deaths.ts registra mortes de cada tick na última posição conhecida, com sinal transitório explicitamente sem clip; sinais não entram em picking.
5. Reset limpa memória/efeitos mesmo com IDs/tick iguais; dispose libera só recursos próprios; nevoeiro e unidades dentro de prédio respeitados.
Arquivos: somente src/three/layers/{combat,projectiles,deaths}.ts; esta SDD e evidências diagnósticas. Sem alterações sim/data/UI/input/composição/assets/testes.
Validação: typecheck, builds Phaser/Three e smoke importando camadas com sim/comandos originais, JSON e captura; QA/INT validam paridade integrada. Sem proxy/sintético como migração homologada.
Fora de escopo: novos clips/arte, Meshy, áudio, GPU FPS, deploy e redesenho DOM. Sem walk fingindo ataque/morte.
