// O estudio: cada modelo do jogo, com o material e a luz do jogo, fotografado sobre fundo vazio para virar icone do painel.
import { AgXToneMapping, Box3, DataTexture, FloatType, OrthographicCamera, PCFSoftShadowMap, RGFormat, Scene, Vector3, WebGLRenderer } from 'three';
import { carregarAcervo } from '../../../src/three/sertao/acervo.ts';
import { gameData } from '../../../src/sim/data/index.ts';
import { LADO_DO_JOGADOR } from '../../../src/sim/state.ts';
import { corDoBando } from '../../../src/three/sertao/cores.ts';
import { clipeDe, nascer } from '../../../src/three/sertao/gente/corpo.ts';
import { FamiliaDeGente } from '../../../src/three/sertao/gente/familia-de-gente.ts';
import { criarAmbiente } from '../../../src/three/sertao/materia/ambiente.ts';
import { FamiliaDePecas } from '../../../src/three/sertao/materia/familia-de-pecas.ts';
import { criarLuz } from '../../../src/three/sertao/mundo/luz.ts';

const FOTOS = {
  'icones-predios': { largo: 176, alto: 132, graus: 40, folga: 1.05 },
  'icones-mercadorias': { largo: 96, alto: 96, graus: 42, folga: 1.12 },
  retratos: { largo: 96, alto: 120, graus: 14, folga: 1 },
};

function umPonto(r, g) {
  const t = new DataTexture(new Float32Array([r, g]), 1, 1, RGFormat, FloatType);
  t.needsUpdate = true;
  return t;
}

async function fotografar() {
  const acervo = await carregarAcervo();
  const tela = new WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  tela.setClearColor(0x000000, 0);
  tela.toneMapping = AgXToneMapping;
  tela.toneMappingExposure = 1.22;
  tela.shadowMap.enabled = true;
  tela.shadowMap.type = PCFSoftShadowMap;
  document.body.append(tela.domElement);
  const cena = new Scene();
  const ambiente = criarAmbiente(acervo.texturas, 8, 8);
  ambiente.uAlturas.value = umPonto(0, 0);
  ambiente.uNevoa.value = umPonto(1, 1);
  ambiente.uVerde.value = 0.7;
  const luz = criarLuz(cena);
  const camera = new OrthographicCamera();
  const papel = document.createElement('canvas');
  const fotos = {};
  const pequenas = new Map();

  /** `caixa` nas celulas do mundo; o retrato enquadra so ela. */
  async function foto(grupo, id, caixa) {
    const { largo, alto, graus, folga } = FOTOS[grupo];
    const a = (graus * Math.PI) / 180;
    const cx = (caixa.min.x + caixa.max.x) / 2; const cy = (caixa.min.y + caixa.max.y) / 2; const cz = (caixa.min.z + caixa.max.z) / 2;
    const meiaAltura = ((caixa.max.y - caixa.min.y) * Math.cos(a) + (caixa.max.z - caixa.min.z) * Math.sin(a)) / 2;
    const meiaLargura = (caixa.max.x - caixa.min.x) / 2;
    const m = Math.max(meiaAltura, (meiaLargura * alto) / largo) * folga;
    camera.left = (-m * largo) / alto; camera.right = (m * largo) / alto; camera.top = m; camera.bottom = -m; camera.near = 0.1; camera.far = 60;
    camera.position.set(cx, cy + Math.sin(a) * 30, cz + Math.cos(a) * 30);
    camera.lookAt(cx, cy, cz);
    camera.updateProjectionMatrix();
    luz.enquadrar({ x: cx, z: cz, pxPorCelula: 160, inclinacao: 52, largura: 900, altura: 900 });
    tela.setSize(largo * 4, alto * 4, false);
    tela.render(cena, camera);
    papel.width = largo; papel.height = alto;
    const p = papel.getContext('2d');
    p.imageSmoothingQuality = 'high';
    p.clearRect(0, 0, largo, alto);
    p.drawImage(tela.domElement, 0, 0, largo, alto);
    fotos[`${grupo}/${id}`] = papel.toDataURL('image/webp', 0.9);
  }
  const caixaDe = (modelo, x, z) => {
    modelo.niveis[0].computeBoundingBox();
    return new Box3().copy(modelo.niveis[0].boundingBox).translate(new Vector3(x, 0, z));
  };
  /** A caixa do modelo girado. A lanca e comprida demais para um quadrado: o icone mostra a ponta, que e o que a distingue. */
  const COMPRIDA = 1; const PONTA = 0.62;
  function caixaDaCarga(modelo, x, z, giro) {
    const { min, max } = caixaDe(modelo, 0, 0);
    const deX = max.x - min.x > COMPRIDA ? max.x - PONTA : min.x;
    const cantos = [[deX, min.z], [deX, max.z], [max.x, min.z], [max.x, max.z]].map(([a, b]) => new Vector3(x + a * Math.cos(giro) + b * Math.sin(giro), 0, z - a * Math.sin(giro) + b * Math.cos(giro)));
    const caixa = new Box3().setFromPoints(cantos);
    caixa.min.y = min.y; caixa.max.y = max.y;
    return caixa;
  }
  /** O bicho se reconhece de perfil; o resto, um pouco de quina. */
  const giroDaCarga = (modelo) => { const { min, max } = caixaDe(modelo, 0, 0); return max.z - min.z > (max.x - min.x) * 1.8 ? 1.25 : 0.45; };
  const cor = corDoBando(LADO_DO_JOGADOR);
  for (const [grupo, modelos] of [['icones-predios', acervo.predios], ['icones-mercadorias', acervo.mercadorias]]) {
    for (const [id, modelo] of modelos) {
      const carga = grupo === 'icones-mercadorias';
      // a cana so existe nas costas do roceiro: nao tem icone de mercadoria
      if (carga && !gameData.economia.mercadorias.includes(id)) continue;
      const lote = new FamiliaDePecas(cena, ambiente, [{ nome: id, modelo, sombra: true }]);
      const giro = carga ? giroDaCarga(modelo) : 0;
      lote.por(0, 4, 0, 4, giro, 1, 0, 0.06, 1, cor.r, cor.g, cor.b, 0);
      lote.enviar();
      const caixa = carga ? caixaDaCarga(modelo, 4, 4, giro) : caixaDe(modelo, 4, 4);
      if (grupo === 'icones-predios') { caixa.min.y = 0; caixa.max.y = Math.min(caixa.max.y, 2.5); }
      await foto(grupo, id, caixa);
      lote.descartar();
    }
  }
  // quem luta aparece com a arma na mao e o chapeu inteiro: o clipe, a fase, o giro e o meio do quadro de cada jeito
  const COM_ARMA = {
    lamina: { acao: 'atacar', fase: 0, giro: 0.30, dx: -0.06, alto: 1.10, meio: 0.40 },
    haste: { acao: 'parado', fase: 0.1, giro: 0.45, dx: -0.08, alto: 1.28, meio: 0.40 },
    cano: { acao: 'parado', fase: 0.1, giro: 0.20, dx: 0.02, alto: 1.10, meio: 0.42 },
    bodoque: { acao: 'atacar', fase: 0.45, giro: 0.75, dx: 0.08, alto: 1.10, meio: 0.40 },
    funda: { acao: 'atacar', fase: 0.30, giro: 0.35, dx: 0, alto: 1.24, meio: 0.40 },
    padre: { acao: 'converter', fase: 0.45, giro: 0.35, dx: -0.04, alto: 1.10, meio: 0.36 },
    monta: { acao: 'atacar', fase: 0, giro: 0.75, dx: 0, alto: 1.62, meio: 0.62 },
  };
  for (const [id, modelo] of acervo.gente) {
    const familia = modelo.familia === 'montado' ? 'montado' : 'pe';
    const poses = acervo.poses[familia];
    const jeito = familia === 'montado' ? 'monta' : modelo.jeito ?? 'civil';
    const q = COM_ARMA[jeito] ?? { acao: 'parado', fase: 0.1, giro: 0.42, dx: 0, alto: 1.04, meio: 0.27 };
    const c = nascer(id, id, LADO_DO_JOGADOR, familia, jeito, { x: 4, z: 4, giro: q.giro, clipe: null, carga: null, recarga: null, ferramenta: true }, poses.clipes);
    Object.assign(c, { r: cor.r, g: cor.g, b: cor.b, tamanho: 1, clipe: clipeDe(poses.clipes, jeito, q.acao).clipe, fase0: q.fase, fase1: q.fase, mostra: jeito === 'bodoque' ? 3 : 1 });
    const lote = new FamiliaDeGente(cena, ambiente, { value: 1 }, new Map([[id, modelo]]), poses);
    lote.por(id, c); lote.enviar();
    await foto('retratos', id, new Box3(new Vector3(4 + q.dx - q.meio, q.alto - q.meio * 2.5, 3.98), new Vector3(4 + q.dx + q.meio, q.alto + 0.02, 4.02)));
    lote.descartar();
    // o retrato que acabou de ser tirado, sobre a cor do painel e em metade do tamanho, para a conferencia
    const reduzido = document.createElement('canvas'); reduzido.width = 48; reduzido.height = 60;
    const r = reduzido.getContext('2d'); r.fillStyle = '#decda6'; r.fillRect(0, 0, 48, 60); r.drawImage(papel, 0, 0, 48, 60);
    pequenas.set(id, r.getImageData(0, 0, 48, 60).data);
  }
  conferirRetratos(pequenas);
  return fotos;
}
/** Dois tipos com o mesmo retrato na barra da tropa sao um defeito: a parte da imagem que muda de um para o outro nao pode ser menor que isto. */
const MUDA = 0.05;
function conferirRetratos(pequenas) {
  const nomes = [...pequenas.keys()];
  let menor = { parte: 1, par: '' };
  nomes.forEach((a, i) => nomes.slice(i + 1).forEach((b) => {
    const [p, q] = [pequenas.get(a), pequenas.get(b)];
    let n = 0;
    for (let k = 0; k < p.length; k += 4) if (Math.max(Math.abs(p[k] - q[k]), Math.abs(p[k + 1] - q[k + 1]), Math.abs(p[k + 2] - q[k + 2])) > 40) n += 1;
    const parte = n / (p.length / 4);
    if (parte < menor.parte) menor = { parte, par: `${a} e ${b}` };
  }));
  console.log(`retratos mais parecidos: ${menor.par}, ${(menor.parte * 100).toFixed(1)}% da imagem muda`);
  if (menor.parte < MUDA) throw new Error(`retratos iguais: ${menor.par}`);
}
window.__retratos = fotografar().catch((e) => ({ erro: String(e?.stack ?? e) }));
