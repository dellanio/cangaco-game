// K-ENTREGA-PLACAR — a regra pura do placar da reconstrucao. Nao le disco nem git: recebe tudo por parametro.
// O que uma linha precisa para valer: uma execucao que saiu 0, com os testes declarados de fato rodados, as entradas
// ainda iguais, cada prova com o hash guardado e o estado OBSERVADO igual ao DECLARADO em tools/sertao/casos.json.

/** Os conjuntos cujo tamanho a meta fixa. Se o dado mudar de tamanho, a meta nao muda com ele. */
export const TOTAIS = { predios: 30, unidades: 29, mercadorias: 28, batalha: 8, fases: 10 };

/** Os oito itens de batalha do B2, na ordem do pedido. */
export const ITENS_DE_BATALHA = [
  'atirar-por-ordem', 'grupo-permanente', 'parar-dividir-juntar', 'socorro',
  'perseguicao', 'recomposicao', 'ia-em-formacao', 'investida-por-fileiras',
];

/** Os aceites tecnicos de cada bloco. O B8 nao tem "fechado": ele e a soma de todos. */
export const ACEITES = {
  B0: ['b0-mesma-partida', 'b0-isolamento', 'b0-base-registrada', 'b0-verificador'],
  B1: ['b1-hashes-identicos', 'b1-custo-medido'],
  B2: ['b2-batalhas-20-60-150', 'b2-duas-partidas-em-rede', 'b2-saves-antigos', 'b2-fechamento'],
  B3: ['b3-percurso-obra', 'b3-percurso-pao', 'b3-percurso-tropa', 'b3-resposta-aos-controles', 'b3-doze-vistas', 'b3-duas-rodadas'],
  B4: ['b4-ponte-sem-rastro', 'b4-dez-mapas-e-salas', 'b4-celula-tela-celula', 'b4-sigilo-e-aliados', 'b4-sem-alocacao-por-ator'],
  B5: ['b5-prancha-em-silhueta', 'b5-estados-do-predio', 'b5-ciclo-visivel', 'b5-cadeias-produtivas', 'b5-porta-livre'],
  B6: ['b6-prancha-tres-zooms', 'b6-animacao-em-movimento', 'b6-batalha-60x60-legivel', 'b6-eventos-do-golpe', 'b6-lado-local', 'b6-dois-clientes', 'b6-fechamento'],
  B7: ['b7-alvos-da-campanha', 'b7-campanha-pela-interface', 'b7-derrotas-e-reinicio', 'b7-regras-novas', 'b7-abertura-fecho-retratos'],
  B8: [
    'b8-desempenho-rtx-120', 'b8-desempenho-rtx-300', 'b8-desempenho-rtx-1000-desenho', 'b8-desempenho-radeon-120', 'b8-desempenho-radeon-300',
    'b8-orcamento-do-quadro', 'b8-sessenta-minutos', 'b8-telas-e-teclado', 'b8-audio', 'b8-regua-alto', 'b8-regua-leve',
    'b8-manifesto-da-arte', 'b8-paginas-antigas', 'b8-hud-sem-imagem-antiga', 'b8-falhas-herdadas',
  ],
};

const CAMPOS_DA_IMAGEM = ['camera', 'lado', 'semente', 'tick', 'clima', 'resolucao'];

export const COMANDOS_DO_FECHAMENTO = [
  'npm run verify', 'npm run build:sertao', 'npm run shot:todos',
  'npm run determinismo -- tests/fixtures/gravacao-combate-20min.json --ate 12000', 'npm run test:longo', 'npm run selo:longo',
];

/** Os ids que cada grupo TEM de ter, lidos dos dados do jogo. */
export function conjuntosEsperados({ buildings, units, economy, fases }) {
  return {
    predios: buildings.predios.map((p) => p.id),
    unidades: ['civis', 'militares', 'mercenarios'].flatMap((g) => units[g].tipos.map((t) => t.id)),
    mercadorias: [...economy.mercadorias],
    batalha: [...ITENS_DE_BATALHA],
    fases: fases.map((f) => f.id),
    aceites: Object.values(ACEITES).flat(),
  };
}

function valorEm(objeto, caminho) {
  return caminho.split('.').reduce((o, k) => (o === null || o === undefined ? undefined : o[k]), objeto);
}

/** O declarado bate com o observado? Numero aceita `{min,max}`; texto, `{umDe:[...]}`; objeto compara campo a campo do declarado. */
export function confere(declarado, observado) {
  if (declarado !== null && typeof declarado === 'object' && !Array.isArray(declarado)) {
    // foto tirada com o jogo andando: a estacao depende do passo, e o caso diz quais valem
    if ('umDe' in declarado) return Array.isArray(declarado.umDe) && typeof observado === 'string' && declarado.umDe.includes(observado);
    if (('min' in declarado || 'max' in declarado) && typeof observado === 'number') {
      return observado >= (declarado.min ?? -Infinity) && observado <= (declarado.max ?? Infinity);
    }
    return observado !== null && typeof observado === 'object' && Object.entries(declarado).every(([k, v]) => confere(v, observado[k]));
  }
  if (Array.isArray(declarado)) return Array.isArray(observado) && declarado.length === observado.length && declarado.every((v, i) => confere(v, observado[i]));
  return Object.is(declarado, observado);
}

function conferirProva(prova, caso, { ler }) {
  const declarada = caso.provas.find((p) => p.id === prova.id);
  if (declarada === undefined) return `prova ${prova.id} nao foi declarada no caso`;
  const lida = ler(prova.caminho);
  if (lida === null) return `prova ${prova.id}: ${prova.caminho} nao existe`;
  if (lida.bytes === 0) return `prova ${prova.id}: ${prova.caminho} esta vazio`;
  if (lida.sha256 !== prova.sha256) return `prova ${prova.id}: o hash de ${prova.caminho} nao e o registrado`;
  if (declarada.tipo === 'imagem') {
    const falta = CAMPOS_DA_IMAGEM.filter((c) => valorEm(declarada.estado, c) === undefined);
    if (falta.length > 0) return `prova ${prova.id}: o caso nao declarou ${falta.join(', ')}`;
    if (prova.observado === undefined || prova.observado === null) return `prova ${prova.id}: sem estado observado`;
  }
  if (declarada.estado !== undefined && !confere(declarada.estado, prova.observado)) return `prova ${prova.id}: o estado observado nao e o declarado`;
  for (const regra of declarada.exige ?? []) {
    const valor = valorEm(lida.json(), regra.campo);
    const { campo: _campo, ...limite } = regra;
    if (!confere('igual' in limite ? limite.igual : limite, valor)) return `prova ${prova.id}: ${regra.campo} = ${JSON.stringify(valor)} nao cumpre ${JSON.stringify(limite)}`;
  }
  return null;
}

/** O primeiro motivo que derruba a execucao, ou `null` se ela vale hoje. */
export function motivoDaExecucao(execucao, caso, contexto) {
  if (caso === undefined) return `o caso ${execucao.caso} nao esta declarado`;
  if (execucao.saida !== 0) return `saiu com codigo ${execucao.saida}`;
  if (!contexto.ehAncestral(execucao.commit)) return `o commit ${String(execucao.commit).slice(0, 8)} nao e ancestral do HEAD`;
  for (const arquivo of caso.testes ?? []) {
    const rodada = (execucao.testes ?? []).find((t) => t.arquivo === arquivo);
    if (rodada === undefined || rodada.passaram === 0) return `o teste ${arquivo} nao rodou`;
    if (rodada.falharam > 0 || rodada.pulados > 0) return `o teste ${arquivo} falhou ou foi pulado`;
  }
  if ((caso.testes ?? []).length === 0 && caso.provas.length === 0) return 'o caso nao declara teste nem prova';
  if (contexto.hashDasEntradas(caso.entradas) !== execucao.hashDasEntradas) return 'resultado antigo: as entradas mudaram depois da rodada';
  for (const p of caso.provas) if (!(execucao.provas ?? []).some((q) => q.id === p.id)) return `falta a prova ${p.id}`;
  for (const p of execucao.provas ?? []) {
    const motivo = conferirProva(p, caso, contexto);
    if (motivo !== null) return motivo;
  }
  return null;
}

function motivoDoFechamento(fechamento, contexto) {
  if (fechamento === null) return 'sem o registro do fechamento (node tools/sertao/fechar.mjs)';
  if (fechamento.commit !== contexto.head) return `o fechamento e do commit ${String(fechamento.commit).slice(0, 8)}, e o HEAD e outro`;
  if (fechamento.arvoreLimpa !== true || !contexto.arvoreLimpa) return 'a arvore nao esta limpa';
  for (const comando of COMANDOS_DO_FECHAMENTO) {
    const linha = fechamento.comandos.find((c) => c.comando === comando);
    if (linha === undefined) return `o fechamento nao rodou: ${comando}`;
    if (linha.saida !== 0) return `${comando} saiu com codigo ${linha.saida}`;
  }
  return null;
}

/**
 * Confere o placar inteiro. `contexto`: `ler(caminho)`, `ehAncestral(sha)`, `hashDasEntradas(lista)`, `head`, `arvoreLimpa`.
 * Devolve `grupos` (o progresso), `erros` (reprovam sempre: id repetido ou inventado) e `faltas` (reprovam so no `--final`).
 */
export function conferirPlacar({ placar, casos, esperados, fechamento, contexto }) {
  const erros = [];
  const faltas = [];
  const porCaso = new Map(casos.map((c) => [c.id, c]));
  if (porCaso.size !== casos.length) erros.push('ha caso repetido em casos.json');
  const ultima = new Map();
  for (const e of placar.execucoes) ultima.set(e.caso, e);
  const situacao = new Map([...ultima].map(([id, e]) => [id, motivoDaExecucao(e, porCaso.get(id), contexto)]));

  const grupos = {};
  for (const [grupo, ids] of Object.entries(esperados)) {
    if (TOTAIS[grupo] !== undefined && ids.length !== TOTAIS[grupo]) erros.push(`${grupo}: o dado tem ${ids.length} ids e a meta pede ${TOTAIS[grupo]}`);
    const linhas = placar.linhas[grupo] ?? [];
    const vistos = new Set();
    for (const l of linhas) {
      if (vistos.has(l.id)) erros.push(`${grupo}: ${l.id} esta repetido`);
      if (!ids.includes(l.id)) erros.push(`${grupo}: ${l.id} nao existe no jogo`);
      vistos.add(l.id);
    }
    const cumpridos = [];
    for (const id of ids) {
      const linha = linhas.find((l) => l.id === id);
      if (linha === undefined) { erros.push(`${grupo}: falta a linha ${id}`); continue; }
      const motivos = [];
      if ((linha.provas ?? []).length === 0) motivos.push('sem prova');
      for (const { caso, prova, onde } of linha.provas ?? []) {
        if (!porCaso.has(caso)) motivos.push(`${caso}: caso nao declarado`);
        else if (!ultima.has(caso)) motivos.push(`${caso}: nunca rodou`);
        else if (situacao.get(caso) !== null) motivos.push(`${caso}: ${situacao.get(caso)}`);
        else if (prova !== undefined && !porCaso.get(caso).provas.some((p) => p.id === prova)) motivos.push(`${caso}: a prova ${prova} nao existe`);
        else if (grupo !== 'aceites' && (onde === undefined || onde === '')) motivos.push(`${caso}: nao diz onde ${id} aparece`);
      }
      if (motivos.length === 0) cumpridos.push(id);
      else faltas.push(`${grupo}/${id}: ${motivos.join('; ')}`);
    }
    grupos[grupo] = { cumpridos, total: ids.length };
  }
  const doFechamento = motivoDoFechamento(fechamento, contexto);
  if (doFechamento !== null) faltas.push(`fechamento: ${doFechamento}`);
  return { grupos, erros, faltas };
}
