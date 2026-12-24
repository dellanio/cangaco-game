p='BALANCE_LOG.md'
b=open(p,'rb').read(); crlf=b'\r\n' in b; t=b.decode('utf8').replace('\r\n','\n')
marca='\n## Observações abertas'
i=t.index('## 2026-12-22 — a batalha com bandos'); j=t.find('\n## ',i+5)
novo='''
## 2026-12-22 — Soledade (3) e Areia (6) para quem monta vila (Fase K, bloco B7), antes e depois

Um lote só, nas duas fases. O jogador automático que monta vila (`tests/helpers/jogador-da-vila.ts`) usa os mesmos comandos do mouse e não
recebe nada de graça. Com os números antigos ele perdia as duas: o ouro acabava antes de a tropa passar a guarda, e o reforço do inimigo
repunha mais do que ele formava. Nenhuma regra de luta, custo ou tempo mudou; só estoque inicial, guarda e reforço destas duas fases.

| fase | número | antes | depois |
|---|---|---:|---:|
| 3 Soledade | ouro no começo | 20 | 28 |
| 3 Soledade | guarda: cabras / bodoqueiros / cabras de gibão | 16 / 8 / 6 | 14 / 7 / 5 |
| 3 Soledade | reforço: intervalo, teto da sobra | 110 s, 20 | 200 s, 8 |
| 6 Areia | ouro / madeira / pedra no começo | 30 / 40 / 35 | 36 / 60 / 50 |
| 6 Areia | guarda: valentes / cabras de fogo / cabras / cabras de gibão | 8 / 6 / 10 / 4 | 7 / 4 / 8 / 3 |
| 6 Areia | reforço: intervalo, teto da sobra | 90 s, 24 | 180 s, 8 |

| quem joga | Soledade antes | Soledade depois | Areia antes | Areia depois |
|---|---|---|---|---|
| monta vila e sai com a tropa formada | derrota, passo 8.608 | vitória, 8.258, com 14 | derrota, 13.553 | vitória, 15.772, com 24 |
| parado | — | derrota, 10.606 | — | derrota, 18.000 |
| ataca logo com a tropa inicial | — | derrota, 556 | — | derrota, 751 |

- Os alvos da campanha continuam valendo: parado perde, atacar na hora perde, e com o reforço do roteiro as duas são vencidas (passos 1.536 e 1.131).
- Em Areia, uma guarda de 20 deixava a tropa inicial vencer sozinha, sem vila; por isso ficou em 22.
- "—" não foi medido neste lote. Os números são de sonda em Node, no mesmo dia; a prova permanente é a do item da campanha.
'''
t=t[:j]+'\n'+novo.strip('\n')+'\n'+t[j:]
open(p,'wb').write((t.replace('\n','\r\n') if crlf else t).encode('utf8'))
