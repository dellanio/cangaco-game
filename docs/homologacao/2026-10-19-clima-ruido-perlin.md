# Perlin na chuva e no vento — 2026-10-19

I-TELA-CLIMA-RUIDO-PERLIN (variação orgânica da chuva e do vento). Aceite antes do código: 5544124f.

## Implementado

Ruído gradiente Perlin2D semeado, gradientes unitários e interpolação quíntica C2. Função pura compartilhada em src/render/perlin.ts; não é value noise nem sorteio por quadro. Tempo vem de tick+interpolação, sem relógio de parede. Sem dependência nova.

Chuva: campo contínuo adiciona deriva lateral à trajetória; tangente central ajusta a direção do rastro à deriva. Origem do campo fixa na trajetória, sem reiniciar o ruído ao reciclar o y. Densidade, queda vertical, estações/transições, calor e cobertura conservados. Campo independente de pan/zoom; resize continua adaptando a distribuição ao novo tamanho da vista. data/clima-visual.json: semente20261019, escala320px, período48ticks, amplitude máxima26px. São unidades do campo, não uma promessa de repetição exata a cada período.

Vento da vegetação: mistura0,38 de Perlin com a oscilação existente, mantendo limites por espécie, força, pés/troncos e propagação/picos das rajadas. data/vento.json: semente193019, escala12tiles, período65ticks. Árvores próximas compartilham campo suave sem fases idênticas. Elementos que só consomem intensidade de rajada (bandeira/poeira) mantêm sua regra anterior; o Perlin atua no balanço das copas. Não foi alterado som nem vento de gameplay.

Validadores recusam campo ausente, semente fora de uint32, escalas não positivas/não finitas e intensidades inválidas. Debug publica ruído por árvore e deriva por gota.

## Verificado

- 63 testes dirigidos/6arquivos, saída0: novo teste, vento, cactos, chuva suave, clima e F04.
- Novo teste: determinismo/sementes distintas; grade positiva/negativa; continuidade de valor/derivada; limites; força zero; equivalência à fórmula antiga com intensidade zero; queda/quantidade/estações; configurações inválidas.
- Medição: maior deriva9,942443px nas amostras (teto26px),213tangentes conferidas fora da reciclagem vertical. Evidência test-output/I-TELA-CLIMA-RUIDO-PERLIN.json.
- npm run verify:rapido saída0:637testes/57arquivos,86segundos nesta corrida; tipos/lint/dados0. A primeira rodada apontou import explícito de URL ausente no roteiro; corrigido sem desativar regra. Primeiro teste encontrou -0 nos pontos inteiros; normalizado na função, sem afrouxar o teste.
- npm run shot -- I-TELA-CLIMA-RUIDO-PERLIN:saída0,10capturas,87afirmações,0falhas,0console. Inverno/vegetação0.5/1/2, passo despausado, pan/resize e seca. Material único64x256/232níveis alfa e pool220 conservados.
- Principal abriu screenshots/I-TELA-CLIMA-RUIDO-PERLIN-3-vento-chuva-zoom-2.png. Revisão independente revisao_chuva_suave abriu as10capturas e revisou matemática/consumidores: APTO para avaliação, sem corte/halo ou deslocamento de troncos identificado.
- Evidências: test-output/I-TELA-CLIMA-RUIDO-PERLIN-shot.json e test-output/perlin-no-jogo.json. Capturas screenshots/I-TELA-CLIMA-RUIDO-PERLIN-{1..10}-*.png.

## Limites

Homologação estética em reprodução contínua não realizada pelo operador. Capturas e passo despausado comprovam atualização, não fluidez percebida. Backend Canvas não foi executado. Não chamar esta entrega de alteração de toda partícula/som do vento.

Avaliação: aprovar / reprovar: ____________________

Jogo (recarregar, conferir durante o inverno): http://localhost:5204/?gaveta=1&arte=pintada&depuracao=serf,laborer&semNevoa&previaCorrecoes=1. Servidor confirmadoHTTP200.

Sem sim/GameState/mapa/PNG/manifesto/main/test-results.json alterados. Sem geração, teste completo/longo, merge ou push. Nenhuma página temporária adicional; teste e roteiro são proteção permanente. Arquivos antigos não rastreados {const e {if(!b)throw preservados.

Regressões finais: D-TELA-VENTO-VEGETACAO (vento da vegetação) saída0/3capturas/46afirmações/0falhas/0console; I-TELA-CLIMA-COBERTURA-ZOOM (clima cobre todo zoom) saída0/16capturas/122afirmações/0falhas/0console. Nenhuma verificação afrouxada. Capturas e JSONs nos caminhos homônimos em screenshots/ e test-output/.
