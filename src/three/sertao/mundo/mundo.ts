// O mundo inteiro numa camada: luz, chao, agua, nevoa, plantas e predios, na ordem em que um depende do outro.
import { Vector2 } from 'three';
import type { DataTexture, IUniform, Scene } from 'three';
import { terrenoDeRender } from '../../../tela/mapa';
import { origemDoSorteio } from '../../../sim/caatinga';
import { gameData } from '../../../sim/data';
import { faseNoTick, pesoDoInverno } from '../../../sim/clima';
import type { Acervo } from '../acervo';
import { criarAmbiente } from '../materia/ambiente';
import type { Ambiente } from '../materia/ambiente';
import { FamiliaDePecas } from '../materia/familia-de-pecas';
import type { Camada } from '../nucleo/camada';
import type { Enfeite } from '../nucleo/perfil';
import { criarCamadaDeGente } from '../gente/camada';
import type { CamadaDeGente } from '../gente/camada';
import { criarCamadaDePredios } from '../predios/camada';
import type { CamadaDePredios } from '../predios/camada';
import { criarEstoque } from '../predios/estoque';
import type { Estoque } from '../predios/estoque';
import { criarEfeitos } from '../efeitos/efeitos';
import type { Efeitos } from '../efeitos/efeitos';
import { chuvaNoTick, criarChuva, molhadoNoTick } from '../efeitos/chuva';
import { golpesAVista, lerGolpes } from '../efeitos/golpes';
import { criarPassaros } from '../efeitos/passaros';
import { criarProjeteis } from '../efeitos/projeteis';
import type { CamadaDeProjeteis } from '../efeitos/projeteis';
import { criarPlacas } from '../sinais/placas';
import type { CamadaDePlacas } from '../sinais/placas';
import { criarPlanos } from '../sinais/planos';
import type { Planos } from '../sinais/planos';
import { criarSinais } from '../sinais/sinais';
import type { Sinais } from '../sinais/sinais';
import { criarAgua } from './agua';
import { criarAlturas } from './alturas';
import type { Alturas } from './alturas';
import { criarContato } from './contato';
import { criarBeiras, criarFormas } from './formas';
import type { Aberto, FormasDoChao } from './formas';
import { criarCenario, portaoDoMapa } from './cenario';
import type { Cenario } from './cenario';
import { criarLuz } from './luz';
import { criarNevoa } from './nevoa';
import { criarPaisagem } from './paisagem';
import type { Paisagem } from './paisagem';
import { criarSolo } from './solo';
import { criarTerreno } from './terreno';
import { criarVegetacao } from './vegetacao';
import type { Vegetacao } from './vegetacao';

export interface Mundo extends Camada {
  readonly ambiente: Ambiente;
  readonly alturas: Alturas;
  readonly predios: CamadaDePredios;
  readonly estoque: Estoque;
  readonly cenario: Cenario;
  readonly vegetacao: Vegetacao;
  readonly gente: CamadaDeGente;
  readonly sinais: Sinais;
  /** O que o chao aberto tem para ver: funcao do mapa, sem estado. */
  readonly formas: FormasDoChao;
  readonly planos: Planos;
  readonly placas: CamadaDePlacas;
  readonly efeitos: Efeitos;
  /** As texturas que o estado pinta no chao: rua, rocado e terreiro numa, a altura na outra. Para teste e diagnostico. */
  chaoPintado(): readonly DataTexture[];
  readonly projeteis: CamadaDeProjeteis;
  /** O perfil da imagem: so mexe no enfeite. */
  enfeitar(e: Enfeite): void;
  /** Forca o clima do desenho (0 seca, 1 inverno); `null` volta a seguir a estacao. So para prancha e diagnostico. */
  fixarClima(peso: number | null): void;
}

/** Onde o chao e so chao: capim ou areia, longe da agua, sem pedra, peca da paisagem nem largo pisado. */
function chaoAberto(paisagem: Paisagem, alturas: Alturas): Aberto {
  const { largura, recursos } = gameData.mapa; const { codigos, tipos } = terrenoDeRender;
  const abertos = (['grama', 'areia'] as const).map((t) => tipos.indexOf(t));
  const plantadas = new Set<number>(Object.values(recursos).flatMap((l) => (l ?? []).map((c) => c[1] * largura + c[0])));
  const tomadas = new Set<number>();
  for (const p of paisagem.pecas) for (const [x, z] of p.celulas) tomadas.add(z * largura + x);
  for (const b of paisagem.batidos) for (let z = Math.floor(b.z0); z < b.z1; z += 1) for (let x = Math.floor(b.x0); x < b.x1; x += 1) tomadas.add(z * largura + x);
  return (x, z) => {
    const i = z * largura + x;
    if (!abertos.includes(codigos[i]!) || tomadas.has(i) || alturas.daAgua(x + 0.5, z + 0.5) <= 1.6) return 0;
    return plantadas.has(i) ? 1 : 2;
  };
}

export function criarMundo(cena: Scene, acervo: Acervo): Mundo {
  const { largura, altura } = gameData.mapa;
  const { codigos, tipos } = terrenoDeRender;
  const codigoDe = (t: string): number => tipos.indexOf(t as (typeof tipos)[number]);
  const ambiente = criarAmbiente(acervo.texturas, largura, altura);
  const alturas = criarAlturas(gameData.mapa.id, codigos, largura, altura, codigoDe);
  const nevoa = criarNevoa(largura, altura);
  const solo = criarSolo(largura, altura);
  ambiente.uAlturas.value = alturas.textura;
  ambiente.uNevoa.value = nevoa.textura;
  const luz = criarLuz(cena);
  const paisagem = criarPaisagem(gameData.mapa.id, (x, z) => x >= 0 && z >= 0 && x < largura && z < altura && codigos[z * largura + x] === codigoDe('rocha'));
  const beiras = criarBeiras(codigos, largura, altura, codigoDe, paisagem.ruas, origemDoSorteio('tree'));
  const formas = criarFormas(largura, altura, chaoAberto(paisagem, alturas), origemDoSorteio('tree'));
  const terreno = criarTerreno(cena, ambiente, codigos, largura, altura, solo.textura, formas.textura, beiras.textura);
  const agua = criarAgua(cena, ambiente, alturas);
  const fracao: IUniform<number> = { value: 1 };
  const contato = criarContato(cena, ambiente, fracao, acervo);
  const portao = paisagem.temPortao ? portaoDoMapa() : null;
  solo.trilhas(paisagem.trilhas, paisagem.batidos);
  ambiente.uVico.value = paisagem.vico;
  const vegetacao = criarVegetacao(cena, ambiente, acervo, alturas, solo, contato.plantas, codigos, codigoDe, paisagem, portao?.chaves ?? new Set(), formas, agua.juncos);
  const casas = new FamiliaDePecas(cena, ambiente, [
    ...[...acervo.predios].map(([nome, modelo]) => ({ nome, modelo, sombra: true })),
    ...[...acervo.mercadorias].map(([nome, modelo]) => ({ nome, modelo, sombra: false })),
    ...[...acervo.cenario].map(([nome, modelo]) => ({ nome, modelo, sombra: true })),
  ], 'casas');
  const predios = criarCamadaDePredios(casas, acervo, alturas);
  const estoque = criarEstoque(casas, acervo, alturas);
  const cenario = criarCenario(casas, acervo, alturas, paisagem, portao, contato.cenario);
  const gente = criarCamadaDeGente(cena, ambiente, acervo, fracao);
  const sinais = criarSinais(cena, ambiente, fracao, predios, gente, alturas.em);
  const planos = criarPlanos(cena, ambiente, fracao);
  const placas = criarPlacas(cena, ambiente, fracao, acervo, alturas, predios, gente);
  const efeitos = criarEfeitos(cena, ambiente, acervo, alturas, predios, gente);
  const projeteis = criarProjeteis(cena, ambiente, fracao, acervo, alturas);
  const passaros = criarPassaros(cena, ambiente);
  const chuva = criarChuva(cena, ambiente);
  let clima: number | null = null;
  let vento = 1;
  let peso = 0.6;
  let chove = 0;
  let molhado = 0;
  let ruas: unknown = null;
  /** O chao mudou nestas celulas: o canteiro de cada uma nasce de novo. */
  const revolver = (celulas: ReadonlySet<string>): void => { for (const c of celulas) { const [x, z] = c.split(',').map(Number) as [number, number]; vegetacao.refazer(x, z); } };
  return {
    ambiente, alturas, predios, estoque, cenario, vegetacao, gente, sinais, formas, planos, placas, efeitos, projeteis,
    enfeitar(e) { passaros.ligar(e.passaros); efeitos.poeiraDePasso = e.poeiraDePasso; vegetacao.ralear(e.capim); luz.sombra(true, e.sombra); vento = e.vento; cenario.animar(e.bichos); },
    fixarClima(p) { clima = p; },
    chaoPintado: () => [solo.textura, alturas.textura],
    sincronizar(antes, agora, visao) {
      nevoa.sincronizar(visao);
      peso = pesoDoInverno(faseNoTick(agora.tick));
      chove = chuvaNoTick(agora.tick, peso);
      molhado = molhadoNoTick(agora.tick, peso);
      const golpes = antes === null ? [] : golpesAVista(lerGolpes(antes, agora), visao);
      vegetacao.sincronizar(agora, visao);
      predios.sincronizar(agora, visao);
      gente.sincronizar(antes, agora, visao, golpes);
      sinais.sincronizar(agora, visao, golpes);
      planos.sincronizar(agora, visao);
      placas.sincronizar(agora, visao.lado, golpes);
      efeitos.sincronizar(antes, agora, visao, golpes);
      projeteis.sincronizar(agora, golpes, visao);
      if (visao.estradas !== ruas) { ruas = visao.estradas; revolver(solo.ruas(visao.estradas)); }
      revolver(solo.rocados(vegetacao.rocado));
      const cavados = solo.terreiros(predios.prontos, predios.obras);
      const mexidos = alturas.aplainar([...predios.prontos, ...predios.obras, ...predios.plantas]);
      for (const l of [...cavados, ...mexidos]) for (let z = l.z0 - 1; z <= l.z1; z += 1) for (let x = l.x0 - 1; x <= l.x1; x += 1) vegetacao.refazer(x, z);
      estoque.sincronizar(agora, predios.naTela, mexidos.length > 0);
      cenario.sincronizar(agora, visao, [...predios.prontos, ...predios.obras, ...predios.plantas]);
    },
    desenhar(q) {
      const alvo = clima ?? peso;
      ambiente.uTela.value = q.agoraMs / 1000;
      ambiente.uPx.value = q.vista.pxPorCelula;
      ambiente.uTempo.value += q.deltaDoJogoMs / 1000;
      // o brejo guarda agua: na estiagem ele amarela, mas nao vira palha
      ambiente.uVerde.value = Math.max(0.12 + 0.88 * alvo, 0.72 * paisagem.vico);
      const fixo = clima !== null && clima > 0.9 ? 1 : 0;
      ambiente.uChuva.value = clima === null ? chove : fixo;
      ambiente.uMolhado.value = clima === null ? molhado : 0.75 * fixo;
      luz.clima(ambiente.uChuva.value);
      (ambiente.uVento.value as Vector2).set(0.82 * vento, 0.35 * vento);
      nevoa.desenhar(q.deltaMs);
      luz.enquadrar(q.vista);
      terreno.enquadrar(q.vista, 4);
      vegetacao.enquadrar(q.vista);
      predios.desenhar(q);
      estoque.desenhar(q.vista.pxPorCelula);
      cenario.desenhar(q.vista, q.deltaMs, ambiente.uTempo.value);
      casas.enviar();
      fracao.value = q.fracao;
      gente.desenhar(q);
      contato.desenhar(predios, gente, estoque.chao);
      sinais.desenhar(q);
      planos.enquadrar(q.vista);
      placas.desenhar(q);
      efeitos.desenhar(q, cenario.fumacas);
      passaros.enquadrar(q.vista);
      chuva.enquadrar(q.vista);
    },
    // o relogio do jogo volta ao zero com a partida: a particula conta a idade por ele
    reiniciar() { ambiente.uTempo.value = 0; nevoa.reiniciar(); vegetacao.reiniciar(); predios.reiniciar(); estoque.reiniciar(); cenario.reiniciar(); gente.reiniciar(); sinais.reiniciar(); planos.reiniciar(); placas.reiniciar(); efeitos.reiniciar(); projeteis.reiniciar(); ruas = null; },
    descartar() { for (const x of [luz, terreno, agua, vegetacao, predios, estoque, cenario, casas, gente, contato, sinais, planos, placas, efeitos, projeteis, passaros, chuva, solo, formas, beiras, alturas, nevoa]) x.descartar(); },
  };
}
