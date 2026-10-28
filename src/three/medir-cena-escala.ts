/** WP-009 — cena de evidencia da escala: o armazem (e o quartel) com a grade do
 *  footprint de `data/buildings.json` por cima, e uma unidade de cada caminho de
 *  normalizacao ao lado. Nao e o jogo: nao carrega a partida nem a sim.
 */
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { aplicarCaminhoDeEscala, aplicarPoseParada, atualizarEsqueletos, type CaminhoEscala } from './escala-medida';
import { cameraDoGrid } from './projecao';

declare global {
  interface Window {
    __migCena?: { pronto: boolean; erro?: string; itens: number; alturaCanvas: number };
  }
}

interface ItemCena {
  tipo: string;
  arquivo: string;
  caminho: CaminhoEscala;
  pos: [number, number, number];
}

interface Cena {
  itens: ItemCena[];
  centro: { gx: number; gy: number };
  zoom: number;
  grade: { w: number; d: number; x0: number; z0: number };
}

const LARGURA = 1180;
const ALTURA = 900;

const CENAS: Record<string, Cena> = {
  // Uma unidade de cada caminho ao lado do armazem (unidade-normalizada e unidade-pivote).
  unidades: {
    itens: [
      { tipo: 'storehouse', arquivo: 'lots/m4/storehouse.glb', caminho: 'predio-normalizado', pos: [1.5, 0, 1.5] },
      { tipo: 'serf', arquivo: 'serf--10-meshy--serf-walk.glb', caminho: 'unidade-normalizada', pos: [0.5, 0, 4.5] },
      { tipo: 'carpenter', arquivo: 'lots/m4/carpenter-lod0.glb', caminho: 'unidade-pivote', pos: [1.5, 0, 4.5] },
      { tipo: 'farmer', arquivo: 'lots/mig-006-r/farmer-lod0.glb', caminho: 'unidade-pivote', pos: [2.5, 0, 4.5] },
    ],
    centro: { gx: 1.5, gy: 2.3 },
    zoom: 2.4,
    grade: { w: 3, d: 3, x0: 0, z0: 0 },
  },
  // O proprio armazem com a grade do footprint 3x3 por cima.
  armazem: {
    itens: [{ tipo: 'storehouse', arquivo: 'lots/m4/storehouse.glb', caminho: 'predio-normalizado', pos: [1.5, 0, 1.5] }],
    centro: { gx: 1.5, gy: 1.5 },
    zoom: 3,
    grade: { w: 3, d: 3, x0: 0, z0: 0 },
  },
  // O quartel 4x4: o pior caso do footprint (medido em 62 % e 0,99 u de altura).
  quartel: {
    itens: [{ tipo: 'barracks', arquivo: 'lots/m4/barracks.glb', caminho: 'predio-normalizado', pos: [2, 0, 2] }],
    centro: { gx: 2, gy: 2 },
    zoom: 2.6,
    grade: { w: 4, d: 4, x0: 0, z0: 0 },
  },
};

const COR_TERRA = 0xb5763a;
const COR_GRADE = 0xeac66b;

/** A area do footprint que o dado declara, com a borda grossa para aparecer na tela. */
function desenharGrade(cena: Cena, scene: T.Scene): void {
  const { w, d, x0, z0 } = cena.grade;
  const preenchimento = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({ color: COR_GRADE, transparent: true, opacity: 0.22, depthWrite: false }),
  );
  preenchimento.rotation.x = -Math.PI / 2;
  preenchimento.position.set(x0 + w / 2, 0.012, z0 + d / 2);
  scene.add(preenchimento);

  const espessura = 0.09;
  const material = new T.MeshBasicMaterial({ color: COR_GRADE });
  const bordas: [number, number, number, number][] = [
    [x0 + w / 2, z0, w, espessura],
    [x0 + w / 2, z0 + d, w, espessura],
    [x0, z0 + d / 2, espessura, d],
    [x0 + w, z0 + d / 2, espessura, d],
  ];
  for (const [cx, cz, bw, bd] of bordas) {
    const borda = new T.Mesh(new T.PlaneGeometry(bw, bd), material);
    borda.rotation.x = -Math.PI / 2;
    borda.position.set(cx, 0.02, cz);
    scene.add(borda);
  }
}

async function montarCena(nome: string): Promise<void> {
  const cena = CENAS[nome];
  if (!cena) throw new Error(`cena desconhecida: ${nome}`);

  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(1);
  renderer.setSize(LARGURA, ALTURA);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.setClearColor(0x191915);
  document.body.style.margin = '0';
  document.body.append(renderer.domElement);

  const scene = new T.Scene();
  const chao = new T.Mesh(new T.PlaneGeometry(40, 40), new T.MeshStandardMaterial({ color: COR_TERRA, roughness: 1 }));
  chao.rotation.x = -Math.PI / 2;
  chao.receiveShadow = true;
  scene.add(chao);

  // `game.ts:54` — uma DirectionalLight, de cima e levemente do sul.
  const light = new T.DirectionalLight(0xffffff, 3);
  light.position.set(cena.centro.gx, 30, cena.centro.gy + 16);
  light.target.position.set(cena.centro.gx, 0, cena.centro.gy);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.camera.left = -20;
  light.shadow.camera.right = 20;
  light.shadow.camera.top = 20;
  light.shadow.camera.bottom = -20;
  light.shadow.camera.far = 100;
  light.shadow.bias = -0.001;
  scene.add(light, light.target);

  desenharGrade(cena, scene);

  const loader = new GLTFLoader();
  for (const item of cena.itens) {
    const gltf = await loader.loadAsync(`/meshy/${item.arquivo}`);
    const origem = clone(gltf.scene);
    origem.traverse(o => {
      if (o instanceof T.Light) o.removeFromParent();
      if (o instanceof T.Mesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    const objeto = aplicarCaminhoDeEscala(origem, item.caminho);
    aplicarPoseParada(objeto, item.tipo, gltf.animations);
    objeto.updateMatrixWorld(true);
    atualizarEsqueletos(objeto);
    objeto.position.set(item.pos[0], item.pos[1], item.pos[2]);
    scene.add(objeto);
  }

  const camera = cameraDoGrid(LARGURA, ALTURA, cena.centro, cena.zoom);
  renderer.render(scene, camera);
  window.__migCena = { pronto: true, itens: cena.itens.length, alturaCanvas: ALTURA };
}

const nomeCena = new URLSearchParams(location.search).get('cena') ?? 'unidades';
void montarCena(nomeCena).catch((erro: unknown) => {
  window.__migCena = { pronto: false, erro: String(erro), itens: 0, alturaCanvas: 0 };
});
