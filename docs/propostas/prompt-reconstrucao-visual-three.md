# Piancó · Revisão visual e plano de reconstrução AAA em Three.js

Atue como um **Conselho Técnico-Artístico de Estúdio AAA** com três especialidades.
1. **Art Director (Especialista em direção de arte para RTS)** — use como referências *Knights and Merchants* (alma, legibilidade de cadeia produtiva e vilas vivas), *Manor Lords* (materiais táteis, iluminação natural e organicidade) e *Age of Empires IV* (leitura tática impecável de unidades e silhuetas).
2. **Principal Graphics Engineer (Three.js / WebGL2 / WebGPU)** — especialista em renderização massiva de entidades, shaders customizados (GLSL/TSL) e orçamento estrito de GPU.
3. **Senior Technical Artist & VFX Lead** — especialista em iluminação PBR, atmosfera, folhagem procedural, partículas GPU e pós-processamento leve.

---

## 1. CONTEXTO E REGRA DE OURO (CLEAN SLATE)
O jogo é **Piancó, um RTS no sertão paraibano por volta de 1930**. Use os RTS medievais como referências de legibilidade, economia e acabamento. Respeite a caatinga, a arquitetura regional, os bandos fictícios e a linguagem de cordel.
- **Leia obrigatoriamente o GDD e analise o projeto atual** apenas para entender as regras de simulação, entidades, estados de jogo, escala de mapa e temática.
- **PROIBIÇÃO ABSOLUTA DE REUTILIZAÇÃO VISUAL** — Não reaproveite **nenhuma** malha, material, shader, sistema de terreno, iluminação, câmera ou estrutura visual existente. Vamos descartar 100% da camada visual atual e projetar uma **nova arquitetura de renderização desacoplada da lógica de simulação** (Simulation/ECS -> Renderer Bridge).
- **NÃO ESCREVA CÓDIGO AINDA.** Sua entrega nesta etapa é uma **Auditoria + Blueprint Técnico-Artístico de Reconstrução Total** pronto para ser executado em fases incrementais e verificáveis.

### Ferramentas de arte autorizadas pelo operador

Você pode escolher e combinar as ferramentas abaixo a qualquer momento, conforme a necessidade do trabalho em curso, sem pedir nova autorização por imagem, modelo ou família de arte.

- **Codex ou `agy` da máquina** podem gerar imagens originais, incluindo estudos de silhueta, vistas de frente, perfil e costas, referências de materiais, texturas e ícones.
- **Meshy** pode gerar os modelos 3D das unidades que faltarem no novo catálogo. Use descrições ou imagens originais desta reconstrução.
- **Blender instalado na máquina** pode substituir o Meshy na modelagem desde o início ou complementar os modelos com ajustes de anatomia, retopologia, UVs, materiais, rigging, animação, níveis de detalhe e exportação GLB.

Registre a origem, a licença e os créditos efetivamente consumidos, quando houver. Preserve a direção de arte do sertão de 1930 e a proibição de reutilizar a camada visual anterior. A autorização de ferramentas mantém o ponto de parada antes da implementação da Fase 0.

---

## 2. PILARES OBRIGATÓRIOS DO PROJETO VISUAL

### A. Direção de Arte e Leitura Tática (DNA *Knights and Merchants*)
- **Hierarquia Visual de RTS** — O terreno deve ter baixa frequência visual e saturação controlada (tons terrosos e naturais) para que unidades, recursos carregados por carregadores, estradas e edificações se destaquem instantaneamente na câmera ortográfica inclinada sobre grade ortogonal (45°–60°).
- **Silhueta e Reconhecimento em 0.5s** — Cada tipo de construção (serraria, padaria, quartel, moinho, fazenda) e classe militar (aguilhadeiros, bodoqueiros, cavalaria, milícia) precisa ter silhueta inconfundível mesmo no zoom máximo afastado.
- **Mundo Vivo (Micro-Storytelling)** — Planeje sinais visuais de economia ativa — fumaça saindo apenas de forjas/padarias em operação, milho e cana crescendo em estágios, pilhas dinâmicas de madeira/pedra nos depósitos e desgaste natural nas estradas percorridas pelos carregadores.

### B. Arquitetura de Alta Performance para RTS (60 FPS com Centenas de Entidades)
Considere telas lotadas (300–1.000+ unidades, 150+ construções, 2.000+ árvores/props) e especifique os seguintes requisitos.
- **Orçamento Rígido (Budgets)** — Defina metas claras de **Draw Calls (< 100–150 por frame)**, triângulos visíveis, VRAM de texturas e frame time (< 16.6ms em GPUs intermediárias).
- **Instancing & Batching Massivo** — Uso estratégico de `THREE.InstancedMesh` e `THREE.BatchedMesh` para vegetação, props, projéteis, peças modulares de construção e unidades repetidas.
- **Animação de Multidões na GPU** — Evite `SkinnedMesh` individual por unidade na CPU. Projete animação via **VAT (Vertex Animation Textures)** ou skinning instanciado em shader, permitindo marchas, combates e transporte de recursos sem gargalo de CPU.
- **Culling, LODs e Zero-GC** — Particionamento espacial (Grid/Quadtree) fora do Scene Graph padrão do Three.js, frustum culling por chunk/instância, sistema de LOD (incluindo impostors/silhuetas simplificadas no zoom macro), compartilhamento de `BufferGeometry` + Texture Atlases/DataArrayTexture (pronto para KTX2/Basis) e **zero alocação de objetos/vetores dentro do loop `render()`**.

### C. Engenharia de Cada Camada Visual
Detalhe a reconstrução dos cinco domínios abaixo.

1. **Terreno, Mapa e Água**
   - Sistema de chunks com **Splatmap Multi-Camada** (grama, terra batida, lama, pedra, areia, estradas de paralelepípedo) usando **Height-Based Blending** (sem misturas borradas lineares) e quebra de repetição (macro/micro noise ou triplanar/stochastic sampling).
   - **Água Estilizada PBR** — Profundidade baseada em altura do terreno (água rasa esverdeada/transparente -> funda escura), espuma procedural na margem, ripples via dual scrolling normal maps e reflexo de ambiente.
   - **Fog of War (Névoa de Guerra) AAA** — Renderizada via textura dinâmica suavizada em shader (transição atmosférica/névoa densa para áreas exploradas e pergaminho/nuvem escura para inexploradas — nunca tiles pretos duros).

2. **Vegetação e Bioma**
   - Árvores com copas estilizadas/volumétricas (normais esféricas transferidas ou custom foliage shader com aproximação de **Subsurface Scattering** contra o sol).
   - Grama instanciada em tufos reativos ao vento com fade suave por distância e sem renderizar sob estradas/construções (máscara pelo splatmap).
   - **Global Wind Uniform** — Vento global sincronizado em Vertex Shader afetando copas, grama, roçados de milho e canaviais, bandeiras e fumaça na mesma direção.

3. **Construções e Arquitetura do Sertão**
   - Sistema modular ou pipeline PBR de alta coesão (taipa, madeira aparente, cal, palha, telha colonial e base de pedra) com variações sutis por instância (tint/weathering no shader) para evitar aparência de "clones".
   - **Aterramento (Grounding)** — Decals de contato / Ambient Occlusion projetado na base e adaptação ao relevo (fundação em pedra em terrenos inclinados) para nenhuma casa parecer "flutuando".
   - **Estados Visuais** — Fundação -> Andaimes em construção -> Pronta -> Danificada/Em chamas -> Ruína.

4. **Unidades Militares e Carregadores**
   - **Team Color Masking** via `InstancedBufferAttribute` (sem duplicar materiais por facção).
   - Projete anéis de seleção, setas de formação e indicadores de destino sobre o relevo do terreno.
   - Leitura clara de formações (fileiras, frente de gibões, flancos) e feedback visual de combate.

5. **Iluminação PBR, Atmosfera, VFX e Pós-Processamento**
   - **Color Pipeline** — `THREE.AgXToneMapping` (ou ACES Filmic bem calibrado), espaço de cor sRGB correto e `PMREMGenerator` para IBL (Environment Map) coerente com o céu do sertão.
   - **Sombras sem Serrilhado em Mapa Grande** — Estratégia de **CSM (Cascaded Shadow Maps)** ou frustum ortográfico dinâmico travado na área visível da câmera (texel snapping para eliminar shadow shimmering), evitando `PointLight` individual para tochas/fogueiras (usar emissive + light decals/baked glow).
   - **VFX GPU** — Sistema unificado de partículas instanciadas para fumaça de chaminés, poeira de marcha/cavalaria, fagulhas de ferraria, rastros dos projéteis de bodoque, funda e bacamarte, respingos de construção, pássaros ambientais e impacto de combate.
   - **Pós-Processamento Leve (`postprocessing`)** — Selective Bloom (fogo, metais sob o sol), Height/Distance Fog atmosférica para separar horizonte, Color Grading sutil e anti-aliasing eficiente (SMAA/FXAA) mantendo margem de FPS.

---

## 3. FORMATO OBRIGATÓRIO DA SUA RESPOSTA

Entregue o planejamento com estas cinco seções, na ordem indicada.

1. **Diagnóstico & Alinhamento com o GDD** — Resumo da identidade visual extraída do GDD e lista dos problemas estruturais da versão atual que serão eliminados na raiz.
2. **Bíblia de Direção de Arte (Look-Dev)** — Paleta cromática (terreno vs. construções vs. unidades vs. facções), regras de proporção/escala, ângulos e limites da câmera RTS, e mood de iluminação.
3. **Arquitetura Técnica do Novo Renderer** — Diagrama textual da estrutura de pastas/módulos, contrato de dados entre Simulação e Renderer, estratégia de Instancing/BatchedMesh/VAT, gestão de assets/memória e tabela de **Budgets de Performance** (Draw Calls, Triângulos, Texturas, FPS alvo).
4. **Roadmap de Reconstrução em Fases Executáveis** — Divida a reconstrução em seis fases, de 0 a 5. Comece com a prova visual, seguida de núcleo, câmera e iluminação. Reúna terreno, água, névoa e vegetação na fase 2. Dedique as três últimas fases a construções, unidades e acabamento com medição de desempenho, respectivamente. Para cada fase, defina *escopo, arquivos criados, critério visual de aprovação e métrica de performance*.
5. **Riscos Técnicos & Mitigações** — Principais armadilhas de performance/visual no Three.js para este GDD e como vamos evitá-las desde o dia 1.

**Ao finalizar o plano, pare e aguarde minha aprovação antes de iniciar a implementação da Fase 0 (Vertical Slice de Look-Dev).**
