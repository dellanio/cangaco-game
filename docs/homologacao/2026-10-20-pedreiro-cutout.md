# Pedreiro: experimento isolado de cutout 2D — 2026-10-20

Status: **implementação experimental concluída até o portão de duas reprovações; ciclo tecnicamente reprovado, integração no jogo não executada**. **Reprovado visualmente pelo operador em 2026-10-20: "Pode descartar ficou muito ruim". Candidatas descartadas para integração; evidências mantidas somente como histórico.** Nada muda o padrão. Branch codex/pedreiro-cutout, main de origem15fd12c2, aceite3e2b3f4b.

## O que foi feito

- 3 chamadas nativas image_gen de6 permitidas; peças em S/SE/L da identidade aprovada sem chapéu (original SHA13bfecf99ded75ebe08c3314d0ff52d1b312a0780c745c82aeebd48394c64808, conferido).
- Cada vista tem cabeça, tronco, braços/antebraços, coxas/canelas/pés bilaterais, martelo e cinzel. Peças pintadas completas sob juntas; fontes e recortes fora do git. Revisor independente apontou mangas residuais e lenço duplicado, apto apenas a ensaio.
- JSON hierárquico com pivôs, ordem de camadas e8poses; interpolação cúbica periódica Catmull-Rom para16quadros. Tronco/cabeça com pequena rotação, corpo com oscilação vertical, contrabalanço, flexão de joelho e frente com cruzamento/encurtamento. Escala uniforme por vista a partir do bind; sem normalização por quadro nem alargamento artificial.
- Assador offline gera48quadros em atlas1536x336. O runtime não monta esqueleto.
- Verificador independente de render mede bbox alfa>=128, centro geométrico, posição agregada dos pixels inferiores do pé, componentes8conexos, XOR entre silhuetas vizinhas e fechamento15→0. **Centro não é centro de massa físico; pé agregado não separa apoio direito/esquerdo nem prova ausência de deslize.** O portão geométrico não certifica naturalidade.
- 6 testes dirigidos verdes. CLI0 no controle sintético limpo e1 na fabricação com altura60→66(+10%) no quadro2 e mancha3x3 no5. Também prova completude e rejeição de quebra no fechamento.
- Pranchas16com linhas azuis do topo e amarelas do pé. GIFs de comparação offline: atual8q/cutout16q, mesma escala mundial, ambos normalizados para ciclo de1s; isso não mede velocidade da simulação. Ampliação de visualização3x aplicada aos dois lados.

## Resultados sem alterar limites

| Candidata | Saída CLI | Quadros com falhas | Motivos |
|---|---:|---:|---|
| 1 | 1 | 17/48 | largura, salto do pé, componente isolado |
| 2 | 1 | 7/48 | largura e salto do pé |

Na2: S quadro8 salto do pé3,011px>3; SE quadros5/7/9 largura30ante mediana31,5 (4,762%>=3%); L quadros7/8 largura31ante30 (3,333%>=3%) e quadro9 salto3,856px>3. Índices começam em0. A peça desconectada da1foi corrigida com maior sobreposição no tornozelo. Dimensões medianas na2: S38x86, SE31,5x89, L30x91. Perfil ainda1px abaixo do alvo92; não declarar escala exata satisfeita em todas as vistas. Altura, centro e fechamento passaram nas duas candidatas. Nenhum terceiro ajuste/conferência real.

Limites do aceite permanecem: largura/altura estritamente<3%; pé-mediana3px; centro-mediana4px; centro-vizinho2,5px; pé-vizinho3px; XOR/união<=0,24; componente secundário>=2px reprova; borda reprova. JSON SHA256 BCAC048AFC8038513D881F0FF86A0AC8449DF6B3B0C822EE2357FC316327187F.

## O que não foi feito e por quê

Após duas reprovações, aplica-se a saída expressamente pedida pelo operador: preservar candidatas e entregar relatório. Não copiei atlas reprovado para assets/sprites, não criei flag nem integração de runtime. **Não existem capturas lado a lado dentro do jogo deste experimento.** As imagens/GIFs entregues são comparação offline com os arquivos reais dos dois atlas, não prova de Phaser, caminho da sim ou aparência no mapa. Nenhuma mudança em src/sim, data, .claude ou test-results.json. NO não foi fabricado pelo espelho de SE: depende de NE adiado.

## Pesos e verificações

- Atlas candidato2 PNG: **286139bytes** (279,43KiB), fora do repositório.
- Build padrão: **58815141bytes**,724arquivos, npm run build saída0, conferir-dist sem problema. **O atlas experimental está excluído deste peso**, pois não foi integrado.
- GIFs864x456,16frames,1s; perfil confirmado com ffprobe; os três decodificados integralmente com FFmpeg sem erro.
- Principais e revisor abriram pranchas das três vistas; principal abriu quadros lado a lado. Revisor avaliou progressão estática, não reprodução dos GIFs.
- Portão rápido final e commit registrados no PROGRESS.

## Avaliação visual

A identidade é reconhecível e as articulações permitem controlar poses. Em S, o avental esconde quase toda a passada; em SE/L, as botas alternam, mas o tronco está rígido e os segmentos continuam com leitura de peças girando. A redução de amplitude diminuiu defeitos geométricos e também a expressividade. **Minha inferência é que ainda parece marionete, não uma solução natural pronta.** Não afirmo que ficou mais fluido no jogo: não houve teste em jogo nem inspeção de reprodução temporal por ferramenta. A nitidez e o volume precisam de homologação em tamanho real.

## Arquivo e reprodução

Pasta de evidências: D:/projetos-pessoal/cangaco-game-candidatos/arte/pedreiro-cutout-20261020/
Cada tentativa preserva atlas/JSON, bake, esqueleto e assador correspondente; tentativa2 tem GIFs comparacao-s.gif, comparacao-se.gif, comparacao-l.gif, pranchas contato-s/se/l.png e quadros estáticos comparacao-s/se/l-quadro.png. Fontes pecas-s/se/l.png, prompts integrais e prova-negativa ficam na raiz externa. São candidatas, nunca bases aprovadas.

Comandos (na worktree, sempre sob trava):
- node tools/trava-de-testes.js node --test tools/pedreiro-cutout.test.js
- node tools/trava-de-testes.js node tools/assar-pedreiro-cutout.js tools/pedreiro-cutout-esqueleto.json FONTES SAIDA
- node tools/trava-de-testes.js node tools/conferir-pedreiro-cutout.js SAIDA/stonemason-cutout.png SAIDA/stonemason-cutout.json SAIDA/conferencia.json
- node tools/trava-de-testes.js node tools/comparar-pedreiro-cutout.js SAIDA

Os dois ciclos reais já consumiram o limite deste contrato; os comandos são documentação de reprodutibilidade, não autorização para terceira tentativa. Aprovação visual pertence ao operador.
