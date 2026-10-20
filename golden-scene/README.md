# Golden Scene — PIANCÓ

Este diretório é o **contrato de Fase A** para o builder copiar a `repo/golden-scene/`, não uma cena3D já executável. Não sobrescrever `game-feel.md`, que pertence ao game-designer.

- camera.json: desktop1280×720 e mobile390×844, iso45°/35,2643897° e comparação D-00510°/59,5051°.
- lighting.json: sol superior/sul, sem lateral, contato curto, shadow1024/512.
- scale.json:1u=1tile do GDD, não1m; Hgeométrico2,25u inferido para alinhar73px no preset3/4.
- materials.json: couro,tecido,metal,madeira,pedra,osso,vegetação,terra. Cerâmica/comida/plástico inativos.
- visual-states.json: início,seleção,jogo,duelo(alias técnico chefe sem bossnovo),resultado. Roteiro de harness a implementar, não endpoint pronto.
- performance-budget.json: metas, não medições/FPS do notebook.
- input-map.md: comando RTS por mouse/toque, C/?cam=34 e P.
- targets/INDEX.html + desktop-target.png/mobile-target.png: pranchas2D com sprites reais; **não render3D, screenshot de gameplay, teste de câmera nem aprovação**. O Retirante está espelhado apenas na composição; originais de gate não devem ser espelhados para esconder divergência.

As duas projeções têm altura teórica do segmentoH acima de48px. Este cálculo não mede mesh/roupa/oclusão no browser. Builder precisa capturar ambas, medir keyAreas(corredor,pés,seleção,unidades) e registrar HUDinterseção0. Mobile tem frustum/HUD/densidade/entrada próprios; não é desktop reduzido emCSS.

## Ordem de construção visual
1. HERO SCENE:2unidades,mandacaru,cupinzeiro,UIparcial. Comparativo original×modelo S/SE e cena real nos dois alvos.
2. Gate independente designer+Claude (limiar do plano≥8; referência de skill≥7,5 não o afrouxa). AD relata fidelidade/veto, não pontua a própria arte.
3. Só então perímetro completo conforme SET-DRESSING. Não criar 3ªtentativa da mesma estratégia; falha persistente vira risco/rota de ajuste autorizada, não novas imagens/GPU por conta própria.

Fonte: `20-spec/arte/` e `20-spec/design/MATRIZ-SPRITE-3D.md`. Atlas/medidas/hash em `20-spec/design/sprite-reference/measurements.json`. Relatório documental em `20-spec/design/VERIFICACAO-ARTE.json`. Sem declaração de gate aprovado nesta fase.
