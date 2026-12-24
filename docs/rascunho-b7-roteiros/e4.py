import sys; sys.path.insert(0,'..'); from ed import ed
ed('src/three/sertao/sinais/sinais.ts',[("new Marcas(cena, a, fracao, 8, 24, 3, false)","new Marcas(cena, a, fracao, 24, 24, 3, false)")])
ed('src/three/sertao/sinais/placas.ts',[
 ("['pausado', 'sem-gente', 'fome', ...","['pausado', 'sem-gente', 'fome', 'fogo-amigo', ..."),
 ("const PACIENCIA = 25;\n","const PACIENCIA = 25;\n/** Passos em que fica no alto o aviso de quem levou tiro do proprio lado. */\nconst DOI = 30;\n"),
 ("    } else {\n      // o chapeu sem ninguem embaixo","""    } else if (tipo === 'fogo-amigo') {
      // o chapeu de couro de aba virada, varado por uma flecha
      c.fillStyle = '#6b4423'; c.strokeStyle = '#24150c'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(18, 46); c.quadraticCurveTo(24, 22, 48, 26); c.quadraticCurveTo(72, 22, 78, 46); c.quadraticCurveTo(48, 60, 18, 46); c.closePath(); c.fill(); c.stroke();
      c.beginPath(); c.moveTo(48, 31); c.lineTo(51, 38); c.lineTo(58, 38); c.lineTo(52.5, 42.5); c.lineTo(55, 50); c.lineTo(48, 45.5); c.lineTo(41, 50); c.lineTo(43.5, 42.5); c.lineTo(38, 38); c.lineTo(45, 38); c.closePath(); c.fillStyle = '#e7c580'; c.fill();
      c.lineCap = 'round'; c.beginPath(); c.moveTo(22, 63); c.lineTo(74, 18); c.lineWidth = 9; c.strokeStyle = '#f1dfb9'; c.stroke(); c.lineWidth = 5; c.strokeStyle = '#c4432f'; c.stroke();
      c.beginPath(); c.moveTo(80, 13); c.lineTo(64, 17); c.lineTo(75, 29); c.closePath(); c.fillStyle = '#c4432f'; c.fill();
    } else {
      // o chapeu sem ninguem embaixo"""),
 ("import type { Alturas } from '../mundo/alturas';","import type { Golpe } from '../efeitos/golpes';\nimport type { Alturas } from '../mundo/alturas';"),
 ("  readonly noAlto: ReadonlyMap<string, Placa>;\n  sincronizar(estado: GameState, lado: number): void;","  readonly noAlto: ReadonlyMap<string, Placa>;\n  /** Quem acabou de levar tiro do proprio lado, e ha quantos passos. */\n  readonly feridosPorNos: ReadonlyMap<string, number>;\n  sincronizar(estado: GameState, lado: number, golpes: readonly Golpe[]): void;"),
 ("  let famintos: string[] = [];\n","  let famintos: string[] = [];\n  const feridosPorNos = new Map<string, number>();\n"),
 ("    noAlto,\n    sincronizar(estado, lado) {\n","    noAlto, feridosPorNos,\n    sincronizar(estado, lado, golpes) {\n      for (const [id, idade] of feridosPorNos) if (idade >= DOI || estado.unidades.porId[id] === undefined) feridosPorNos.delete(id); else feridosPorNos.set(id, idade + 1);\n      for (const g of golpes) if (g.amigo && g.tipo === 'acerto' && !g.matou && g.alvo !== null) feridosPorNos.set(g.alvo, 0);\n"),
 ("      for (const id of famintos) {\n        const c = gente.vivos.get(id);\n        if (c === undefined || c.lado !== ladoLocal) continue;\n        const alto = c.familia === 'montado' ? 1.55 : 1.05;\n        por(c.x0, alturas.em(c.x0, c.z0) + alto, c.z0, c.x1, alturas.em(c.x1, c.z1) + alto, c.z1, 'fome', true);\n      }\n",
  """      const sobre = (id: string, placa: Placa): void => {
        const c = gente.vivos.get(id);
        if (c === undefined) return;
        const alto = c.familia === 'montado' ? 1.55 : 1.05;
        por(c.x0, alturas.em(c.x0, c.z0) + alto, c.z0, c.x1, alturas.em(c.x1, c.z1) + alto, c.z1, placa, true);
      };
      // o tiro nas costas passa na frente da fome: e o que ainda da para parar agora
      for (const id of feridosPorNos.keys()) sobre(id, 'fogo-amigo');
      for (const id of famintos) if (!feridosPorNos.has(id) && gente.vivos.get(id)?.lado === ladoLocal) sobre(id, 'fome');
"""),
 ("famintos = []; malha.visible = false; },","famintos = []; feridosPorNos.clear(); malha.visible = false; },")])
ed('src/three/sertao/efeitos/efeitos.ts',[
 ("import type { GameState } from '../../../sim/state';","import { FSM_EM_CARGA } from '../../../sim/carga';\nimport type { GameState } from '../../../sim/state';"),
 ("import { JEITO, Particulas } from './particulas';","import type { Golpe } from './golpes';\nimport { JEITO, Particulas } from './particulas';"),
 ("fogo: [1.0, 0.36, 0.06] } as const;","fogo: [1.0, 0.36, 0.06], brasa: [1.0, 0.62, 0.20], aco: [1.0, 0.93, 0.74], luz: [0.88, 0.95, 1.0], polvora: [0.80, 0.77, 0.72] } as const;"),
 ("  readonly particulas: Particulas;\n  sincronizar(antes: GameState | null, estado: GameState, visao: VisaoLocal): void;","  readonly particulas: Particulas;\n  /** Quantos de cada a tela mostrou desde o comeco da partida: bate com os eventos da simulacao, um por um. */\n  readonly contas: Readonly<Record<Golpe['tipo'] | 'amigo', number>>;\n  /** Sem ela, o passo comum nao levanta poeira. */\n  poeiraDePasso: boolean;\n  sincronizar(antes: GameState | null, estado: GameState, visao: VisaoLocal, golpes: readonly Golpe[]): void;"),
 ("  return {\n    particulas: p,\n    sincronizar(antes, estado, visao) {\n","""  const faisca = (x: number, y: number, z: number, quantas: number, cor: readonly [number, number, number], forca: number): void => {
    for (let i = 0; i < quantas; i += 1) p.nascer(agora(), JEITO.fagulha, x + s(0.03), y + s(0.03), z + s(0.03), s(1.3), 0.5 + p.acaso() * 0.9, s(1.3), 0.16 + p.acaso() * 0.12, 0.05, 0.02, ...cor, forca);
  };
  /** Um golpe, uma resposta. Acerto suja de vermelho; erro risca claro do lado; no chao, so terra. */
  function golpear(g: Golpe): void {
    const y = alturas.em(g.x, g.z);
    if (g.tipo === 'disparo') {
      if (g.arma !== 'virote') return;
      const [x, z] = [g.x + g.dx * 0.5, g.z + g.dz * 0.5];
      faisca(x, y + 0.62, z, 4, COR.brasa, 1);
      for (let i = 0; i < 3; i += 1) p.nascer(agora(), JEITO.bafo, x + g.dx * i * 0.09, y + 0.62, z + g.dz * i * 0.09, g.dx * (0.7 - i * 0.2) + s(0.1), 0.16 + p.acaso() * 0.12, g.dz * (0.7 - i * 0.2) + s(0.1), 0.9 + p.acaso() * 0.4, 0.05, 0.24, ...COR.polvora, 0.6);
    } else if (g.tipo === 'acerto') {
      poeira(g.x, g.z, 2, 0.1, 0.4);
      for (let i = 0; i < 4; i += 1) p.nascer(agora(), JEITO.lasca, g.x + s(0.05), y + 0.6 + s(0.05), g.z + s(0.05), g.dx * 0.6 + s(0.6), 0.7 + p.acaso() * 0.7, g.dz * 0.6 + s(0.6), 0.45 + p.acaso() * 0.25, 0.03, 0.022, ...COR.sangue, 1);
    } else if (g.tipo === 'erro') {
      // a lamina passa ao lado: a faisca sai fora do corpo, nunca em cima dele
      if (g.arma === 'corpo') faisca(g.x - g.dz * 0.3 - g.dx * 0.2, y + 0.55, g.z + g.dx * 0.3 - g.dz * 0.2, 3, COR.aco, 0.9);
      else poeira(g.x + g.dx * 0.42, g.z + g.dz * 0.42, 2, 0.06, 0.5);
    } else if (g.tipo === 'chao') poeira(g.x + g.dx * 0.08, g.z + g.dz * 0.08, 3, 0.07, 0.6);
    else if (g.tipo === 'casa') { lascas(g.x, y + 0.55, g.z, 3, COR.lasca); poeira(g.x - g.dx * 0.1, g.z - g.dz * 0.1, 1, 0.08, 0.45); }
    else for (let i = 0; i < 14; i += 1) { const v = (i / 14) * Math.PI * 2; p.nascer(agora(), JEITO.fagulha, g.x + Math.cos(v) * 0.3, y + 0.2 + p.acaso() * 0.5, g.z + Math.sin(v) * 0.3, Math.cos(v) * 0.35, 1.5 + p.acaso() * 0.6, Math.sin(v) * 0.35, 0.7 + p.acaso() * 0.4, 0.05, 0.02, ...COR.luz, 1); }
  }
  const zeradas = (): Record<Golpe['tipo'] | 'amigo', number> => ({ disparo: 0, acerto: 0, erro: 0, chao: 0, casa: 0, conversao: 0, amigo: 0 });
  let contas = zeradas();
  return {
    particulas: p,
    get contas() { return contas; },
    poeiraDePasso: true,
    sincronizar(antes, estado, visao, golpes) {
"""),
 ("""        if (e.type === 'unit-struck' && e.acertou) {
          const c = gente.vivos.get(e.alvo);
          if (c !== undefined) { poeira(c.x1, c.z1, 2, 0.1, 0.4); lascas(c.x1, alturas.em(c.x1, c.z1) + 0.6, c.z1, 4, COR.sangue); }
        } else if (e.type === 'building-demolished') {
""","        if (e.type === 'building-demolished') {\n"),
 ("      casas.clear();\n      for (const v of predios.naTela.values()) casas.set","      for (const g of golpes) { contas[g.tipo] += 1; if (g.amigo) contas.amigo += 1; golpear(g); }\n      casas.clear();\n      for (const v of predios.naTela.values()) casas.set"),
 ("        if (corre && passou && c.familia === 'montado')","        // a investida corre dentro da propria poeira, em qualquer perfil: e o que a separa da marcha\n        if (corre && estado.unidades.porId[c.id]?.fsm === FSM_EM_CARGA) poeira(c.x1, c.z1, 3, 0.16, 0.7);\n        else if (!this.poeiraDePasso && corre) continue;\n        else if (corre && passou && c.familia === 'montado')"),
 ("reiniciar() { relogio.clear(); casas.clear(); p.limpar(); },","reiniciar() { relogio.clear(); casas.clear(); contas = zeradas(); p.limpar(); },")])
ed('src/three/sertao/mundo/vegetacao.ts',[
 ("  readonly refeitos: number;\n","  readonly refeitos: number;\n  /** Quanto do capim nasce, de 0 a 1: enfeite, que o perfil leve corta. */\n  ralear(quanto: number): void;\n"),
 ("  let refeitos = 0;\n","  let refeitos = 0;\n  let capim = 1;\n"),
 ("const denso = nivelDoCapim === 0 ? 3 : nivelDoCapim === 1 ? 2 : 0;","const denso = Math.round((nivelDoCapim === 0 ? 3 : nivelDoCapim === 1 ? 2 : 0) * capim);"),
 ("    get refeitos() { return refeitos; },\n","    get refeitos() { return refeitos; },\n    ralear(quanto) { if (quanto !== capim) { capim = quanto; sujo = true; } },\n")])
ed('src/three/sertao/efeitos/passaros.ts',[
 ("export interface Passaros { enquadrar(v: Vista): void;","export interface Passaros { enquadrar(v: Vista): void; ligar(sim: boolean): void;"),
 ("  let ultima = '';\n  return {\n    enquadrar(v) {\n","  let ultima = '';\n  let ligados = true;\n  return {\n    ligar(sim) { if (sim === ligados) return; ligados = sim; ultima = ''; if (!sim) { lote.limpar(); lote.enviar(); } },\n    enquadrar(v) {\n      if (!ligados) return;\n")])
ed('src/three/sertao/mundo/mundo.ts',[
 ("import { criarPassaros } from '../efeitos/passaros';","import { golpesAVista, lerGolpes } from '../efeitos/golpes';\nimport { criarPassaros } from '../efeitos/passaros';\nimport { criarProjeteis } from '../efeitos/projeteis';\nimport type { CamadaDeProjeteis } from '../efeitos/projeteis';"),
 ("import type { Camada } from '../nucleo/camada';","import type { Camada } from '../nucleo/camada';\nimport type { Enfeite } from '../nucleo/perfil';"),
 ("  readonly efeitos: Efeitos;\n","  readonly efeitos: Efeitos;\n  readonly projeteis: CamadaDeProjeteis;\n  /** O perfil da imagem: so mexe no enfeite. */\n  enfeitar(e: Enfeite): void;\n"),
 ("  const passaros = criarPassaros(cena, ambiente);","  const projeteis = criarProjeteis(cena, ambiente, fracao, acervo, alturas);\n  const passaros = criarPassaros(cena, ambiente);"),
 ("placas, efeitos,\n    fixarClima","placas, efeitos, projeteis,\n    enfeitar(e) { passaros.ligar(e.passaros); efeitos.poeiraDePasso = e.poeiraDePasso; vegetacao.ralear(e.capim); luz.sombra(true, e.sombra); },\n    fixarClima"),
 ("      vegetacao.sincronizar(agora, visao);\n      predios.sincronizar(agora, visao);\n      gente.sincronizar(antes, agora, visao);\n      sinais.sincronizar(agora, visao);","      const golpes = antes === null ? [] : golpesAVista(lerGolpes(antes, agora), visao);\n      vegetacao.sincronizar(agora, visao);\n      predios.sincronizar(agora, visao);\n      gente.sincronizar(antes, agora, visao, golpes);\n      sinais.sincronizar(agora, visao, golpes);"),
 ("      placas.sincronizar(agora, visao.lado);\n      efeitos.sincronizar(antes, agora, visao);","      placas.sincronizar(agora, visao.lado, golpes);\n      efeitos.sincronizar(antes, agora, visao, golpes);\n      projeteis.sincronizar(agora, golpes, visao);"),
 ("efeitos.reiniciar(); ruas = null;","efeitos.reiniciar(); projeteis.reiniciar(); ruas = null;"),
 ("placas, efeitos, passaros, chuva","placas, efeitos, projeteis, passaros, chuva")])
ed('src/three/sertao/palco.ts',[
 ("  readonly fileira: () => Mao['fileira'];\n  readonly centro","  readonly fileira: () => Mao['fileira'];\n  /** Quem o botao direito atacaria se fosse apertado neste ponto. */\n  readonly mirar: (tile: { readonly gx: number; readonly gy: number }, ponto: PontoNoMundo) => string | null;\n  readonly centro"),
 ("import type { Camada, Mao, Quadro, Recibo } from './nucleo/camada';","import type { Camada, Mao, Quadro, Recibo } from './nucleo/camada';\nimport { ENFEITE, perfilDaPlaca } from './nucleo/perfil';\nimport type { EscolhaDePerfil, Perfil } from './nucleo/perfil';"),
 ("  readonly gpu: string;\n  descartar(): void;","  readonly gpu: string;\n  readonly mira: string | null;\n  readonly perfil: Perfil;\n  /** Troca o perfil com a partida aberta: nada recarrega. */\n  usarPerfil(e: EscolhaDePerfil): void;\n  descartar(): void;"),
 ("  let recibo: Recibo | null = null;\n\n","  let recibo: Recibo | null = null;\n  let mira: string | null = null;\n  /** De que mouse, estado, vista e tropa saiu a mira de agora: parado tudo isso, nao se pergunta de novo. */\n  let miraLida: readonly unknown[] = [];\n  let perfil: Perfil = 'alto';\n\n"),
 ("  const controle = new AbortController();","""  function reverMira(tropa: readonly string[]): void {
    const chave = [ponteiro, estado, vista, tropa.length, tropa[0], o.ferramenta.modo, arrastoDaCamera];
    if (chave.every((x, i) => x === miraLida[i])) return;
    miraLida = chave;
    const a = ponteiro === null || estado === null || tropa.length === 0 || arrastoDaCamera !== null || o.ferramenta.modo !== 'nenhum' ? null : alvo(ponteiro);
    mira = a === null ? null : o.mirar(a.tile, a.ponto);
    canvas.style.cursor = mira === null ? '' : 'crosshair';
  }

  const controle = new AbortController();"""),
 ("    const mao: Mao = {\n","    const tropa = o.visao.filtrarUnidades(o.tropa());\n    reverMira(tropa);\n    const mao: Mao = {\n"),
 ("      tropa: o.visao.filtrarUnidades(o.tropa()), predioAberto: o.predioAberto(), destino, fileira: o.fileira(), recibo,","      tropa, predioAberto: o.predioAberto(), destino, fileira: o.fileira(), recibo, mira,"),
 ("      estado = null;\n      destino = null;\n      recibo = null;\n","      estado = null;\n      destino = null;\n      recibo = null;\n      mira = null;\n      miraLida = [];\n"),
 ("    gpu: info === null ? 'desconhecida' : String(contexto.getParameter(info.UNMASKED_RENDERER_WEBGL)),\n","    gpu,\n    get mira() { return mira; },\n    get perfil() { return perfil; },\n    usarPerfil(e) {\n      perfil = e === 'automatico' ? perfilDaPlaca(gpu) : e;\n      renderer.setPixelRatio(Math.min(window.devicePixelRatio, ENFEITE[perfil].densidade));\n      mundo.enfeitar(ENFEITE[perfil]);\n      medir();\n    },\n"),
 ("  const info = contexto.getExtension('WEBGL_debug_renderer_info');\n","  const info = contexto.getExtension('WEBGL_debug_renderer_info');\n  const gpu = info === null ? 'desconhecida' : String(contexto.getParameter(info.UNMASKED_RENDERER_WEBGL));\n")])
ed('src/three/sertao/partida.ts',[
 ("    // em rede a tela abre na vila deste lado","""    mirar(tile, ponto) {
      const tropa = soldadosDoJogador(selecaoMilitar.ids);
      const sobre = palco.unidadesNoPonto(ponto);
      // com o Converter armado, o clique esquerdo so converte
      if (painelGrupo.mirandoConversao()) return alvoDosComandos(ordemDeConversao(sessao.estado, gameData, ladoLocal, tropa, sobre));
      return alvoDosComandos(ordemDoBotaoDireito(sessao.estado, gameData, ladoLocal, tropa, tile, sobre).comandos);
    },
    // em rede a tela abre na vila deste lado"""),
 ("  o.carregamento?.atualizar(1);\n","  if (o.perfil !== undefined) o.perfil.ouvir((e) => { palco.usarPerfil(e); });\n  o.carregamento?.atualizar(1);\n"),
 ("  readonly preferenciasDeSom?: PreferenciasVivas | null;\n","  readonly preferenciasDeSom?: PreferenciasVivas | null;\n  /** A qualidade da imagem que o jogador escolheu; sem ela, o perfil alto. */\n  readonly perfil?: PerfilVivo;\n")])
