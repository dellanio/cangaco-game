// K-MOVIMENTO-INDICE-POR-TILE — os cenarios da simulacao isolada, os mesmos no medidor (`medir-sim.mjs`) e no teste.
// Mudar um cenario invalida os hashes guardados em `docs/propostas/evidencias/base-b0/`: acrescente outro, nao mexa neste.

export const FASE = 'fase-08-santa-rita';
/** Passos antes de a medida contar. */
export const AQUECIMENTO = 20;
/** De quantos em quantos passos o hash e guardado. */
export const A_CADA = 50;
const TROPA = ['militia', 'axe_fighter', 'bowman', 'knight', 'pikeman', 'sword_fighter', 'crossbowman', 'scout', 'lance_carrier'];
const MISTA = ['militia', 'axe_fighter', 'bowman', 'serf', 'laborer', 'knight', 'pikeman', 'farmer'];

/** Os cenarios, montados com os modulos da arvore que se quer medir. `k` anda com as posicoes, na suite do mundo deslocado. */
export function criarCenarios({ criarFase, tileAndavel, dados, k = 0 }) {
  /** A fase 8 com unidades a mais ate `total`: `fazer(i)` diz tipo, lado e tile da i-esima. */
  function comUnidades(total, fazer) {
    const s = criarFase(FASE, dados);
    const base = s.unidades.porId[s.unidades.ordem.find((id) => s.unidades.porId[id].tipo === 'militia')];
    const porId = { ...s.unidades.porId };
    const ordem = [...s.unidades.ordem];
    let n = s.proximoId;
    for (let i = 0; ordem.length < total; i += 1) {
      const u = fazer(i);
      if (u === null || !tileAndavel(s, u, 'livre', dados)) { if (i > 20_000) throw new Error('medir-sim: sem chao para as unidades'); continue; }
      const id = `u${n}`;
      n += 1;
      porId[id] = { ...base, id, ...u, fsm: 'ocioso', fsmData: {} };
      ordem.push(id);
    }
    return { ...s, proximoId: n, unidades: { porId, ordem } };
  }

  const semComandos = () => [];

  /** Vila e tropa misturadas, dois lados entrelacados. */
  const mista = (total) => () => ({
    estado: comUnidades(total, (i) => {
      const lado = i % 3 === 0 ? 1 : 0;
      return { tipo: MISTA[i % MISTA.length], lado, gx: k + 80 + (i % 20) * 2 + (lado === 1 ? 20 : 0), gy: k + 60 + Math.floor(i / 20) };
    }),
    comandos: semComandos,
  });

  /** So tropa: duas frentes que marcham uma contra a outra no segundo passo. */
  const batalha = (porLado) => () => {
    const inicial = criarFase(FASE, dados).unidades.ordem.length;
    const estado = comUnidades(inicial + porLado * 2, (i) => {
      const lado = i % 2;
      const n = Math.floor(i / 2);
      const fila = Math.floor(n / 30);
      return { tipo: TROPA[n % TROPA.length], lado, gx: k + 60 + (n % 30), gy: k + (lado === 0 ? 70 - fila : 84 + fila), direcao: lado === 0 ? 4 : 0 };
    });
    const novas = estado.unidades.ordem.slice(inicial).map((id) => estado.unidades.porId[id]);
    const do0 = novas.filter((u) => u.lado === 0).map((u) => u.id);
    const do1 = novas.filter((u) => u.lado === 1).map((u) => u.id);
    return {
      estado,
      comandos: (tick) => (tick !== 2 ? [] : [
        { type: 'MoveUnits', unidades: do0, destino: { gx: k + 75, gy: k + 78 }, direcao: 4, lado: 0 },
        { type: 'MoveUnits', unidades: do1, destino: { gx: k + 75, gy: k + 76 }, direcao: 0, lado: 1 },
      ]),
    };
  };

  /**
   * A luta que nao acaba na corrida. Com a vida normal, 190 contra 190 viram 98 pessoas em 60 s: o fim da corrida mediria uma vila vazia.
   * Aqui cada soldado comeca com `folego` golpes de vida, muito mais que os 2 a 8 da regra, para a briga durar o que a medida dura. So a vida
   * inicial muda: golpe, tiro, busca de alvo e morte sao os do jogo. A ordem dos dois lados sai no segundo passo, e dali em diante ninguem
   * manda mais nada: a pagina, que so tem um lado, continua igual ao Node.
   */
  const continuo = (porLado, colunas, folego) => () => {
    const inicial = criarFase(FASE, dados).unidades.ordem.length;
    const estado = comUnidades(inicial + porLado * 2, (i) => {
      const lado = i % 2;
      const n = Math.floor(i / 2);
      const fila = Math.floor(n / colunas);
      return { tipo: TROPA[(n + fila) % TROPA.length], lado, gx: k + 75 - Math.floor(colunas / 2) + (n % colunas), gy: k + (lado === 0 ? 74 - fila : 80 + fila), direcao: lado === 0 ? 4 : 0, hp: folego };
    });
    const novas = estado.unidades.ordem.slice(inicial).map((id) => estado.unidades.porId[id]);
    const [do0, do1] = [0, 1].map((lado) => novas.filter((u) => u.lado === lado).map((u) => u.id));
    return {
      estado,
      ordemAte: 2,
      comandos: (tick) => (tick !== 2 ? [] : [
        { type: 'AttackUnit', unidades: do0, alvo: do1[0], lado: 0 },
        { type: 'AttackUnit', unidades: do1, alvo: do0[0], lado: 1 },
      ]),
    };
  };

  /** Empates de proposito: varios inimigos a mesma distancia, varios no mesmo tile, a ordem da lista fora da ordem do mapa. */
  const empates = () => () => ({
    estado: comUnidades(260, (i) => {
      const n = (i * 7919) % 400;
      const anel = n % 8;
      const centro = Math.floor(n / 8) % 12;
      const [dx, dy] = [[0, -5], [5, 0], [0, 5], [-5, 0], [0, 0], [1, 0], [-1, 0], [0, 1]][anel];
      return {
        tipo: anel < 4 ? 'militia' : ['bowman', 'crossbowman', 'serf', 'laborer'][anel - 4], lado: anel < 4 ? 1 : 0,
        gx: k + 66 + (centro % 4) * 12 + dx, gy: k + 62 + Math.floor(centro / 4) * 12 + dy, direcao: (anel * 2) % 8,
      };
    }),
    comandos: semComandos,
  });

  return {
    'mista-120': mista(120), 'mista-300': mista(300), 'mista-600': mista(600), 'mista-1000': mista(1000),
    'batalha-60x60': batalha(60), 'batalha-150x150': batalha(150), 'batalha-300x300': batalha(300), empates: empates(),
    'combate-continuo-300': continuo(170, 34, 60), 'combate-continuo-600': continuo(345, 46, 60),
  };
}
