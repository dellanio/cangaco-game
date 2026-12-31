/**
 * F-SPR — o carregamento de sprite de terreno, recurso, vegetacao e unidade.
 *
 * Prova os DOIS lados do §9, como a F17f: com a textura declarada E carregada, o
 * resolvedor devolve a chave; sem entrada, sem estado ou sem arquivo, devolve o
 * placeholder de hoje (`null` ou `marcador`). Nenhum arquivo de arte existe nesta
 * feature — os casos com arte usam manifesto sintetico, e o `carregada` do teste
 * faz o papel do loader do Phaser.
 *
 * Os guardas do manifesto REAL valem para as entradas que o Codex (ou quem for)
 * acrescentar depois, e cada um prova que acusa com uma entrada sintetica errada.
 */
import { describe, it, expect } from 'vitest';

import { assetDoPredio, chaveDaPose, chaveDaTextura, chaveDeTextura, desenhoDoRecurso, direcaoDoPasso, spriteDaUnidade, texturaDaCamada, DIRECOES_DE_QUATRO, ESTADO_DO_TERRENO, ESTADO_PRESENTE, POSE_PARADO } from '../src/tela/manifesto';
import type {
  Direcao, EntradaDeAsset, EntradaDeCamada, Manifesto, TexturaCarregada, TipoDeCamada,
} from '../src/tela/manifesto';

function camada(tipo: TipoDeCamada, id: string, estados: Record<string, string>): EntradaDeCamada {
  return {
    id, tipo, footprint: [1, 1], tamanho: [64, 96], anchor: [0.5, 1], estados,
    licenca: 'sintetica, so no teste', origem: { base: `base/${id}/${id}.png`, semente: null },
  };
}

function predio(id: string): EntradaDeAsset {
  return {
    id, tipo: 'predio', footprint: [3, 3], tamanho: [192, 128], anchor: [0.5, 1],
    estados: { completo: `sprites/${id}/completo.png` },
    licenca: 'sintetica, so no teste', origem: { base: `base/${id}/${id}.png`, semente: null },
  };
}

/** O loader sintetico: carregou tudo o que o manifesto declara. */
function tudoCarregado(m: Manifesto): TexturaCarregada {
  const chaves = new Set(m.assets.flatMap((e) => Object.keys(e.estados).map((s) => chaveDeTextura(e.tipo, e.id, s))));
  return (chave) => chaves.has(chave);
}
const nadaCarregado: TexturaCarregada = () => false;

describe('F-SPR — o manifesto aceita as camadas novas sem mudar a entrada de predio', () => {
  it('a chave de predio e a mesma de antes, e a de camada tem o tipo na frente', () => {
    expect(chaveDaTextura('storehouse', 'completo')).toBe('predio:storehouse:completo');
    expect(chaveDeTextura('predio', 'storehouse', 'completo')).toBe(chaveDaTextura('storehouse', 'completo'));
    expect(chaveDeTextura('terreno', 'grama', ESTADO_DO_TERRENO)).toBe('terreno:grama:padrao');
    expect(chaveDeTextura('unidade', 'serf', chaveDaPose(POSE_PARADO, 'l'))).toBe('unidade:serf:parado:l');
  });

  it('predio e camada com o MESMO id nao se confundem', () => {
    const m: Manifesto = { versao: 1, assets: [predio('tree'), camada('vegetacao', 'tree', { presente: 'x.png' })] };
    expect(assetDoPredio(m, 'tree')?.tipo).toBe('predio');
    expect(texturaDaCamada(m, 'vegetacao', 'tree', ESTADO_PRESENTE, tudoCarregado(m))).toBe('vegetacao:tree:presente');
    expect(texturaDaCamada(m, 'recurso', 'tree', ESTADO_PRESENTE, tudoCarregado(m))).toBeNull();
    // e o predio sozinho num manifesto nao da arte a camada nenhuma
    const soPredio: Manifesto = { versao: 1, assets: [predio('tree')] };
    expect(desenhoDoRecurso(soPredio, 'tree', tudoCarregado(soPredio))).toEqual({ como: 'marcador' });
  });
});

describe('F-SPR — terreno e recurso: textura de tile, ou o placeholder', () => {
  it('terreno com textura carregada resolve a chave; sem entrada, sem estado ou sem arquivo, null', () => {
    const m: Manifesto = { versao: 1, assets: [camada('terreno', 'agua', { padrao: 'sprites/agua.png' })] };
    expect(texturaDaCamada(m, 'terreno', 'agua', ESTADO_DO_TERRENO, tudoCarregado(m))).toBe('terreno:agua:padrao');
    expect(texturaDaCamada(m, 'terreno', 'grama', ESTADO_DO_TERRENO, tudoCarregado(m))).toBeNull();
    expect(texturaDaCamada(m, 'terreno', 'agua', 'estado_que_nao_existe', tudoCarregado(m))).toBeNull();
    expect(texturaDaCamada(m, 'terreno', 'agua', ESTADO_DO_TERRENO, nadaCarregado)).toBeNull();
  });

  it('recurso: textura > marcador; vegetacao vence textura; nada carregado e marcador', () => {
    const m: Manifesto = {
      versao: 1,
      assets: [
        camada('recurso', 'rock', { presente: 'sprites/rock.png' }),
        camada('vegetacao', 'tree', { presente: 'sprites/tree.png' }),
      ],
    };
    const c = tudoCarregado(m);
    expect(desenhoDoRecurso(m, 'rock', c)).toEqual({ como: 'textura', chave: 'recurso:rock:presente' });
    const arvore = desenhoDoRecurso(m, 'tree', c);
    expect(arvore.como).toBe('vegetacao');
    expect(arvore.como === 'vegetacao' && arvore.chave).toBe('vegetacao:tree:presente');
    expect(arvore.como === 'vegetacao' && arvore.entrada.anchor).toEqual([0.5, 1]);
    expect(desenhoDoRecurso(m, 'fish', c)).toEqual({ como: 'marcador' });
    expect(desenhoDoRecurso(m, 'rock', nadaCarregado)).toEqual({ como: 'marcador' });
    expect(desenhoDoRecurso(m, 'tree', nadaCarregado)).toEqual({ como: 'marcador' });
  });
});

describe('F-SPR — unidade: um arquivo por direcao, oeste espelhado', () => {
  const serf = camada('unidade', 'serf', {
    'parado:n': 'n.png', 'parado:l': 'l.png', 'parado:s': 's.png',
  });
  const militia = camada('unidade', 'militia', {
    'parado:n': 'n.png', 'parado:ne': 'ne.png', 'parado:l': 'l.png', 'parado:se': 'se.png', 'parado:s': 's.png',
  });
  const m: Manifesto = { versao: 1, assets: [serf, militia] };
  const c = tudoCarregado(m);

  it('4 direcoes custam 3 arquivos: o oeste e o leste virado', () => {
    for (const d of ['n', 'l', 's'] as const) {
      expect(spriteDaUnidade(m, 'serf', POSE_PARADO, d, 4, c)).toMatchObject({ chave: `unidade:serf:parado:${d}`, espelhar: false });
    }
    expect(spriteDaUnidade(m, 'serf', POSE_PARADO, 'o', 4, c)).toMatchObject({ chave: 'unidade:serf:parado:l', espelhar: true });
  });

  it('8 direcoes custam 5 arquivos: no, so e o sao espelho de ne, se e l', () => {
    expect(spriteDaUnidade(m, 'militia', POSE_PARADO, 'no', 8, c)).toMatchObject({ chave: 'unidade:militia:parado:ne', espelhar: true });
    expect(spriteDaUnidade(m, 'militia', POSE_PARADO, 'so', 8, c)).toMatchObject({ chave: 'unidade:militia:parado:se', espelhar: true });
    expect(spriteDaUnidade(m, 'militia', POSE_PARADO, 'o', 8, c)).toMatchObject({ chave: 'unidade:militia:parado:l', espelhar: true });
  });

  it('diagonal sem quadro cai na horizontal: o civil de 8 com arte de 3 desenha como o de 4', () => {
    // a arte civil de hoje e `n l s`; o dado passou a 8 (decisao do operador, 2026-09-30)
    for (const [d, passo] of [['ne', [1, -1]], ['se', [1, 1]], ['no', [-1, -1]], ['so', [-1, 1]]] as const) {
      const com8 = spriteDaUnidade(m, 'serf', POSE_PARADO, d, 8, c);
      const com4 = spriteDaUnidade(m, 'serf', POSE_PARADO, direcaoDoPasso(passo[0], passo[1], 4) as Direcao, 4, c);
      expect(com8, d).not.toBeNull();
      expect(com8, d).toEqual(com4);
    }
    // com o quadro diagonal, ele vence a horizontal
    expect(spriteDaUnidade(m, 'militia', POSE_PARADO, 'se', 8, c)).toMatchObject({ chave: 'unidade:militia:parado:se', espelhar: false });
  });

  it('a direcao declarada vence o espelho', () => {
    const comOeste: Manifesto = { versao: 1, assets: [camada('unidade', 'serf', { 'parado:l': 'l.png', 'parado:o': 'o.png' })] };
    expect(spriteDaUnidade(comOeste, 'serf', POSE_PARADO, 'o', 4, tudoCarregado(comOeste)))
      .toMatchObject({ chave: 'unidade:serf:parado:o', espelhar: false });
  });

  it('o outro lado: sem entrada, sem direcao, sem arquivo ou fora do conjunto do tipo, placeholder', () => {
    expect(spriteDaUnidade(m, 'stonemason', POSE_PARADO, 's', 4, c)).toBeNull();
    expect(spriteDaUnidade(m, 'serf', POSE_PARADO, 'ne', 4, c)).toBeNull(); // civil nao tem diagonal
    expect(spriteDaUnidade(m, 'serf', POSE_PARADO, 's', null, c)).toBeNull(); // tipo sem direcoes no dado
    expect(spriteDaUnidade(m, 'serf', POSE_PARADO, 's', 4, nadaCarregado)).toBeNull();
    expect(spriteDaUnidade(m, 'serf', 'andando', 's', 4, c)).toBeNull(); // pose sem arte
    const soLeste: Manifesto = { versao: 1, assets: [camada('unidade', 'serf', { 'parado:l': 'l.png' })] };
    expect(spriteDaUnidade(soLeste, 'serf', POSE_PARADO, 'o', 4, nadaCarregado)).toBeNull();
  });

  it('a direcao do passo: 4 cai nos eixos, 8 separa a diagonal', () => {
    expect(direcaoDoPasso(0, 0, 8)).toBeNull();
    expect(direcaoDoPasso(1, 0, 4)).toBe('l');
    expect(direcaoDoPasso(-1, 0, 4)).toBe('o');
    expect(direcaoDoPasso(0, 1, 4)).toBe('s');
    expect(direcaoDoPasso(0, -1, 4)).toBe('n');
    expect(direcaoDoPasso(1, 1, 4)).toBe('l'); // empate na diagonal cai na horizontal
    expect(direcaoDoPasso(-1, -1, 4)).toBe('o');
    const oito: Record<string, Direcao> = {
      '0,-1': 'n', '1,-1': 'ne', '1,0': 'l', '1,1': 'se', '0,1': 's', '-1,1': 'so', '-1,0': 'o', '-1,-1': 'no',
    };
    for (const [passo, esperada] of Object.entries(oito)) {
      const [dx, dy] = passo.split(',').map(Number) as [number, number];
      expect(direcaoDoPasso(dx * 0.2, dy * 0.2, 8), passo).toBe(esperada);
    }
    expect(direcaoDoPasso(1, 0.3, 8)).toBe('l'); // eixo menor que metade conta como zero
    // toda direcao de 4 esta no conjunto de 4: o sprite do civil sempre tem para onde olhar
    for (const [dx, dy] of [[1, 0.9], [-0.2, 1], [0.5, -0.5], [-3, 2]] as const) {
      expect(DIRECOES_DE_QUATRO).toContain(direcaoDoPasso(dx, dy, 4));
    }
  });
});
