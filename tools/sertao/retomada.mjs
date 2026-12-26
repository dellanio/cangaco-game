// K-ENTREGA-CAMPANHA-PELA-INTERFACE, aceite 9 — quando e de onde a campanha interrompida continua. So a regra: disco e navegador ficam em campanha.mjs.

/** A parada serve se nada do que decide a partida mudou e a corrida ainda nao tinha reprovado. Devolve o motivo da recusa, ou `null`. */
export function porqueNaoRetoma(parada, agora) {
  if (parada === null) return 'nao ha corrida parada';
  for (const campo of ['entradas', 'build', 'navegador', 'pontos']) if (parada[campo] !== agora[campo]) return `mudou: ${campo}`;
  if (parada.falhas.length > 0) return 'a corrida parada ja tinha falha';
  if (parada.erros.length > 0) return 'a pagina ja tinha dado erro';
  return null;
}

/** A fase em que parou, e o que ja se jogou dela: a derrota pedida nao se repete, e cada tentativa perdida continua gasta. */
export function deOndeRetoma(registro, fases) {
  const venceu = (id) => registro.some((t) => t.fase === id && t.intencao === 'vencer' && t.resultado === 'vitoria');
  const indice = fases.findIndex((id) => !venceu(id));
  if (indice < 0) return { indice: fases.length, perdeu: true, gastas: 0 };
  const daFase = registro.filter((t) => t.fase === fases[indice]);
  return {
    indice,
    perdeu: daFase.some((t) => t.intencao === 'perder' && t.resultado === 'derrota'),
    gastas: daFase.filter((t) => t.intencao === 'vencer').length,
  };
}
