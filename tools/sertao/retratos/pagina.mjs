// O estudio: cada modelo do jogo, com o material e a luz do jogo, fotografado sobre fundo vazio para virar icone do painel.
import { AgXToneMapping, Box3, DataTexture, FloatType, OrthographicCamera, PCFSoftShadowMap, RGFormat, Scene, Vector3, WebGLRenderer } from 'three';
import { carregarAcervo } from '../../../src/three/sertao/acervo.ts';
import { gameData } from '../../../src/sim/data/index.ts';
import { LADO_DO_JOGADOR } from '../../../src/sim/state.ts';
import { corDoBando } from '../../../src/three/sertao/cores.ts';
import { nascer } from '../../../src/three/sertao/gente/corpo.ts';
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
  // K-TELA-RETRATO-DO-BANDO: quem joga de azul ve a propria tropa de azul. A mercadoria nao tem bando.
  const LADOS = [0, 1, 2, 3];
  for (const [grupo, modelos] of [['icones-predios', acervo.predios], ['icones-mercadorias', acervo.mercadorias]]) {
    for (const [id, modelo] of modelos) {
      const carga = grupo === 'icones-mercadorias';
      // a cana so existe nas costas do roceiro: nao tem icone de mercadoria
      if (carga && !gameData.economia.mercadorias.includes(id)) continue;
      const giro = carga ? giroDaCarga(modelo) : 0;
      const caixa = carga ? caixaDaCarga(modelo, 4, 4, giro) : caixaDe(modelo, 4, 4);
      if (!carga) { caixa.min.y = 0; caixa.max.y = Math.min(caixa.max.y, 2.5); }
      for (const lado of carga ? [LADO_DO_JOGADOR] : LADOS) {
        const cor = corDoBando(lado);
        const lote = new FamiliaDePecas(cena, ambiente, [{ nome: id, modelo, sombra: true }]);
        lote.por(0, 4, 0, 4, giro, 1, 0, 0.06, 1, cor.r, cor.g, cor.b, 0);
        lote.enviar();
        await foto(grupo, carga ? id : `${id}-${lado}`, caixa);
        lote.descartar();
      }
    }
  }
  for (const [id, modelo] of acervo.gente) {
    const familia = modelo.familia === 'montado' ? 'montado' : 'pe';
    const poses = acervo.poses[familia];
    for (const lado of LADOS) {
      const cor = corDoBando(lado);
      const c = nascer(id, id, lado, familia, familia === 'montado' ? 'monta' : modelo.jeito ?? 'civil', { x: 4, z: 4, giro: 0.42, clipe: null, carga: null, recarga: null, ferramenta: true }, poses.clipes);
      Object.assign(c, { r: cor.r, g: cor.g, b: cor.b, tamanho: 1, fase0: 0.1, fase1: 0.1, mostra: 1 });
      const lote = new FamiliaDeGente(cena, ambiente, { value: 1 }, new Map([[id, modelo]]), poses);
      lote.por(id, c); lote.enviar();
      const alto = modelo.familia === 'montado' ? 1.5 : 1.04;
      const meio = modelo.familia === 'montado' ? 0.36 : 0.27;
      await foto('retratos', `${id}-${lado}`, new Box3(new Vector3(4 - meio, alto - meio * 2.5, 3.98), new Vector3(4 + meio, alto + 0.02, 4.02)));
      lote.descartar();
    }
  }
  return fotos;
}
window.__retratos = fotografar().catch((e) => ({ erro: String(e?.stack ?? e) }));
