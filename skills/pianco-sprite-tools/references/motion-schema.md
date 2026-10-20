# Diagnostico temporal de unidades

Execute `node skills/pianco-sprite-tools/scripts/analyze-motion.mjs spec.json pasta-externa`.
Requer FFmpeg no PATH. Gera GIF limpo, GIF de diagnostico e PNG por quadro, alem de movimento.json. Nao gera poses nem integra atlas no jogo.

Exemplo minimo (caminhos relativos ao spec):

```json
{
  "id": "lenhador-walk",
  "frameSize": [96, 128],
  "cycleSeconds": 0.8,
  "background": "grama.png",
  "view": {"width":384,"height":320,"zoom":2,"footline":122},
  "clips": [{
    "id":"andar", "label":"Caminhada", "atlas":"atlas.png",
    "frames":[
      {"sourceIndex":1,"rect":{"x":0,"y":0,"w":96,"h":128},"phase":"contato esquerdo","support":"left","landmarks":{"leftFoot":{"x":40,"y":122}}},
      {"sourceIndex":2,"rect":{"x":96,"y":0,"w":96,"h":128},"phase":"descida","support":"left","landmarks":{"leftFoot":{"x":40,"y":122}}}
    ]
  }]
}
```

`frames` e a ordem de reproducao; `sourceIndex` deve ser unico por ciclo. Identificadores de clips aceitam letras minusculas, numeros e hifen. `phase` descreve a anotacao do autor: nao significa que a imagem executa a fase. `support`: left/right/both/none; omitir quando incerto. `landmarks` opcionais em pixels locais: leftFoot, rightFoot, axeHead. Apoio/impacto anatomico exige anotacao e revisao: o script nao extrai esqueleto nem deduz massa do alfa.

O relatorio mede borda inferior, dimensoes alfa>=128, centro geometrico da silhueta incluindo equipamento, diferenca de silhueta/RGBA entre pares e fechamento ultimo-primeiro. Deslocamento de pe so aparece se o mesmo pe tem marco e apoio nos dois quadros. Sem isso, `not-evaluated`. Duplicatas exatas sao listadas; pequenas diferencas de pintura nao garantem poses distintas. Nao ha nota automatica de naturalidade nem substituicao do validador de arte existente.

Compare a mesma duracao total e a mesma escala. O GIF de diagnostico sobrepoe a pose anterior em azul, traca a borda de apoio configurada, a trilha do centro da silhueta e marcos declarados. A linha amarela e uma referencia de exportacao, nao prova de contato anatomico. PNGs individuais permitem pausar/inspecionar; os GIFs limpos sao a entrega visual quando o operador nao quer HTML. GIF tem resolucao temporal de centesimos; confira sua duracao final com ffprobe.

Teste: `node tools/trava-de-testes.js node --test --test-isolation=none skills/pianco-sprite-tools/tests/analyze-motion.test.mjs`.
Para ritmo por fase, forneca durationMs em TODOS os quadros do ciclo: inteiros multiplos de10ms, somando exatamente cycleSeconds*1000. O exportador altera apenas os atrasos do GIF, sem criar poses. Use antecipacao mais lenta, aceleracao curta e recuperacao com peso quando as imagens sustentarem essas fases. FPS no relatorio e nominal; o atraso por quadro e o que controla a reproducao. Deslocamento de pe e medido em coordenadas locais: sozinho nao comprova deslize no mundo, especialmente numa animacao in-place.
