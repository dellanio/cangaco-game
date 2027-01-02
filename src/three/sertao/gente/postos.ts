// O posto pertence ao desenho da casa. Não participa de seleção, colisão, vida ou som.
import { gameData } from '../../../sim/data';
import { caixaDoPredio } from '../../../sim/footprint';
import type { GameState } from '../../../sim/state';
import type { Acervo } from '../acervo';
import { corDoBando } from '../cores';
import type { VisaoLocal } from '../ponte/visao-local';
import { oficioDoPredio } from '../predios/estado';
import { clipeDe, nascer, type Corpo } from './corpo';

// Casas sem vaga na simulação têm figurantes de atendimento, nunca produtores.
const atendimento: Readonly<Record<string, string>> = {
  storehouse: 'laborer', schoolhouse: 'recruit', inn: 'baker', barracks: 'recruit',
  marketplace: 'laborer', church: 'priest', reservoir: 'laborer', town_hall: 'recruit',
};
export const servicos: Readonly<Record<string, string>> = {
  barracks: 'exercitar',
  storehouse: 'descarregar',
  schoolhouse: 'ensinar',
  inn: 'servir',
  marketplace: 'oferecer',
  church: 'repicar',
  town_hall: 'carimbar',
  reservoir: 'abastecer',
};
export const ritmoDeAtendimento = 1.7;
export const frentes: Readonly<Record<string, { gesto: string; giro: number; ferramenta: boolean }>> = {
  tannery: { gesto: 'raspar', giro: 0, ferramenta: true },
  armory_workshop: { gesto: 'trancar', giro: 0, ferramenta: false },
  weapons_workshop: { gesto: 'serrarHaste', giro: 0, ferramenta: true },
  metallurgists: { gesto: 'verter', giro: 0, ferramenta: true },
  iron_smithy: { gesto: 'temperar', giro: 0, ferramenta: true },
  weapon_smithy: { gesto: 'forjar', giro: 0, ferramenta: true },
  armor_smithy: { gesto: 'rebater', giro: 0, ferramenta: true },
  farm: { gesto: 'debulhar', giro: 0, ferramenta: false },
  mill: { gesto: 'moer', giro: 1.18, ferramenta: false },
  butchers: { gesto: 'fatiar', giro: 0.38, ferramenta: true },
  swine_farm: { gesto: 'distribuir', giro: 0.8, ferramenta: false },
  fishermans: { gesto: 'remendar', giro: -1.31, ferramenta: false },
  wineyard: { gesto: 'prensar', giro: -1.85, ferramenta: false },
  woodcutters: { gesto: 'rachar', giro: -1.04, ferramenta: true },
  sawmill: { gesto: 'conduzir', giro: 0, ferramenta: false },
  quarry: { gesto: 'lavrar', giro: -0.80, ferramenta: true },
  coal_mine: { gesto: 'extrair', giro: -1.22, ferramenta: true },
  iron_mine: { gesto: 'desbastar', giro: -1.42, ferramenta: true },
  gold_mine: { gesto: 'lavar', giro: -1.58, ferramenta: false },
};
const gestos: Readonly<Record<string, string>> = {
  bakery: 'amassar', stables: 'alimentar',
  watchtower: 'vigiar',
};

export function preencherPostos(postos: Corpo[], estado: GameState, visao: VisaoLocal, dentro: ReadonlySet<string>, acervo: Acervo): void {
  postos.length = 0;
  const clipes = acervo.poses.pe.clipes;
  for (const id of estado.predios.ordem) {
    const p = estado.predios.porId[id];
    if (p?.estado !== 'completo' || p.pausado || p.lado !== visao.lado || !visao.predio(id)) continue;
    const u = p.ocupante === null ? undefined : estado.unidades.porId[p.ocupante];
    if (u && (u.lado !== p.lado || !dentro.has(u.id) || u.saindo !== undefined || u.fsm === 'comendo')) continue;
    if (u && p.tipo !== 'watchtower' && !oficioDoPredio(estado, p).dentro) continue;
    const tipo = u?.tipo ?? atendimento[p.tipo];
    const a = acervo.predios.get(p.tipo)?.ancoras['posto'];
    const caixa = caixaDoPredio(p, gameData);
    const frente = frentes[p.tipo];
    const gesto = frente?.gesto ?? servicos[p.tipo] ?? gestos[p.tipo];
    if (!a || !caixa || !tipo || !gesto || !acervo.gente.has(tipo)) continue;
    const x = (caixa.x0 + caixa.x1) / 2 + a.x;
    const z = (caixa.y0 + caixa.y1) / 2 + a.z;
    const giro = p.tipo === 'barracks' ? Math.PI / 2 : servicos[p.tipo] ? (p.tipo === 'church' || p.tipo === 'reservoir' ? Math.PI : 0) : frente?.giro ?? (p.tipo === 'stables' ? -1.02 : a.x > 0 ? -0.21 : 0.21);
    const c = nascer(u?.id ?? 'posto-' + id, tipo, p.lado, 'pe', 'civil',
      { x, z, giro, clipe: null, carga: null, ferramenta: false, recarga: null }, clipes);
    const cor = corDoBando(p.lado);
    c.r = cor.r; c.g = cor.g; c.b = cor.b;
    const { nome, clipe } = clipeDe(clipes, 'civil', gesto);
    c.nome = nome; c.clipe = c.outro = clipe;
    const duracao = gameData.tempo.tickHz * clipe.segundos * (u ? 1 : ritmoDeAtendimento);
    c.fase0 = c.outraFase0 = (estado.tick / duracao + c.acaso) % 1;
    c.fase1 = c.outraFase1 = c.fase0 + 1 / duracao;
    c.afundou = -a.y;
    c.mostra = (frente?.ferramenta ?? ['martelar', 'bater', 'serrar', 'cavar', 'pescar'].includes(gesto)) ? 1 : 0;
    if (p.tipo === 'watchtower') {
      // Acompanha a varredura da cabeça sem deslocar os pés para fora da plataforma.
      c.g0 = 0.63 * Math.sin(2 * Math.PI * c.fase0);
      c.g1 = 0.63 * Math.sin(2 * Math.PI * c.fase1);
    }
    postos.push(c);
    if (p.tipo === 'barracks') {
      const marca = acervo.predios.get(p.tipo)?.ancoras['instrutor'];
      if (!marca) continue;
      const { nome, clipe } = clipeDe(clipes, 'civil', 'instruir');
      const duracao = gameData.tempo.tickHz * clipe.segundos * ritmoDeAtendimento;
      // Uma demonstração a cada dois golpes, com a mesma origem de tempo.
      const fase = (estado.tick / duracao + c.acaso / 2) % 1;
      const fim = fase + 1 / duracao;
      postos.push({ ...c, id: 'instrutor-' + id, nome, clipe, outro: clipe,
        x0: x + marca.x - a.x, x1: x + marca.x - a.x,
        z0: z + marca.z - a.z, z1: z + marca.z - a.z, afundou: -marca.y,
        g0: 1.99, g1: 1.99, fase0: fase, outraFase0: fase, fase1: fim, outraFase1: fim });
    }
  }
}
