# Contrato `window.__game` (versão 1.3)

Interface estável de automação. **Não adicione propriedades soltas**: mudou o contrato → suba `GAME_API_VERSION` e atualize este arquivo e os testes.

```ts
window.__game = {
  version: "1",
  game: { id, version },
  ready: boolean,
  getState(): { game, version, seed, status, time, tick, state, entityCount, pacing, softlocked },
  getMetrics(): { perf: {fpsP50, frameTimeP50Ms, frameTimeP95Ms, frameTimeP99Ms, drawCalls, triangles, geometries,
                          textures, jsHeapMb, loadTimeMs, pixelRatio, gpu, softwareRenderer},
                  pacing: {durationS, decisions, decisionsPerMinute, firstMeaningfulActionS, downtimeRatio, decisionsByType} },
  getEntities(): { id, kind, pos, hp, maxHp }[],
  events(n?): SimEvent[],                 // últimos eventos da simulação
  simulation: {                            // API INTERNA — bots de estabilidade e balanceamento
    reset(seed?), setSeed(seed), dispatch(cmd), setTimeScale(k), advance(seconds), runToEnd(policy, maxSeconds?), policies: string[]
  },
  player: {                                // SÓ o que o jogador vê — bot de jogador decide com isto
    visible(): { id, kind, hp, screen: {x, y, onScreen} }[], hud(): { status, ...estado do HUD }, worldToScreen(x,y,z),
    target: "desktop" | "mobile",                       // alvo da Golden Scene ativo (?target= força)
    keyAreas(): { name, critical, rect: {x,y,w,h}, points }[]   // de GameRender.keyAreas(), usado pelo pnpm visual
  },
  anim(id): string,                // 1.2: "parado"|"andar"|"atacar"|"levar-golpe"|"morrer" (cadáver reporta "morrer")
  view: { preset(): "iso"|"pianco34", setPreset(p) },   // 1.2
  presentation(): { epoch, time, deathSettleS, views: { id, instance, kind, dead, deadT, settled, ringVisible, selVisible, pickable, flashVisible, anim, inSim }[], fx: { dustActive, dustSpawned, dustDropped, flashesStarted, flashesSuppressed, markersActive, markersSpawned, lastAt } },   // 1.3: estado real da apresentação (leitura)
  player.cameraState(): { position, target, verticalSpan, azimuthDeg, elevationDeg },   // aditivo (R3/D-024): cÃ¢mera viva, comparada Ã  Golden Scene canÃ´nica pelo pnpm visual
  perf: { reset() },
  frame: { freeze(), resume() }   // 1.1: congela o render num frame (prints)
}
```

## Três bots, três regras (resultados nunca misturados)

| Bot | Arquivo | Pode usar | Prova |
|---|---|---|---|
| Estabilidade | `tests/e2e/stability.spec.ts` | `simulation.*`, `getState`, `getEntities` | sem crash, sem softlock, sem NaN, restart ok |
| Balanceamento | `scripts/simulate.ts` (Node, sem render) | a simulação direto (`runHeadless`) | faixas de `tuning/balance-targets.json`, estratégia dominante, ritmo |
| Jogador | `tests/e2e/player.spec.ts` | **só** `player.*` para decidir e **mouse/toque reais** para agir | o caminho real de input funciona em desktop e mobile |

## Métricas indiretas (nunca "diversão")
`decisionsPerMinute`, `downtimeRatio`, `firstMeaningfulActionS`, restart rápido, taxa de estratégia dominante, variação entre estratégias. A conclusão automática é sempre do tipo "os indicadores não identificaram problemas óbvios de ritmo, escolha ou balanceamento".

## Parâmetros de URL
`?seed=N` · `?target=desktop|mobile` · `?nopost` (sem pós-processamento) · `?perf=1` (painel de desempenho) · `?autoplay=<política>` (o jogo se joga) · `?golden=1` (grade de 1 m da Golden Scene) · `?mute`

## Visual QA (`pnpm visual`)
Roda os 2 alvos × os estados de `golden-scene/visual-states.json`, salva prints em `reports/visual/` e bloqueia: texto cortado/fora da tela, fonte < mínimo, contraste < 4,5:1 sobre painel opaco, HUD sobre área crítica, área de jogo < mínimo, HUD > máximo, entidade crítica fora da tela/sob o HUD, controle na safe area simulada, erro de console. Skill `fabrica-visual-qa`.
