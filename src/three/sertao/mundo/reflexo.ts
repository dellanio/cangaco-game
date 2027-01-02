import { Color, Matrix4, OrthographicCamera, Vector3, WebGLRenderTarget } from 'three';
import type { Scene, WebGLRenderer } from 'three';
import type { Ambiente } from '../materia/ambiente';

/** Um único passe pequeno para o lote de casas que a visão local já
 * autorizou. A câmera sob o chão não enxerga o terreno nem a tropa. */
export function reflexoDaVila(cena: Scene, a: Ambiente) {
  const espelho = new OrthographicCamera();
  const alvo = new WebGLRenderTarget(448, 252);
  const direcao = new Vector3(), cor = new Color();
  const projecao = new Matrix4();
  const camada = 7;
  cena.traverse(o => {
    if (o.name === 'casas' || o.type === 'DirectionalLight' || o.type === 'HemisphereLight') o.layers.enable(camada);
  });
  return {
    desenhar(renderer: WebGLRenderer, camera: OrthographicCamera) {
      a.uTemReflexo.value = 0;
      if (a.uMolhado.value < 0.12) return;
      espelho.copy(camera);
      espelho.layers.set(camada);
      espelho.position.y *= -1;
      camera.getWorldDirection(direcao);
      direcao.y *= -1;
      espelho.lookAt(direcao.add(espelho.position));
      espelho.updateMatrixWorld();
      projecao.multiplyMatrices(espelho.projectionMatrix, espelho.matrixWorldInverse);
      const anterior = renderer.getRenderTarget(), fundo = cena.background;
      const alfa = renderer.getClearAlpha(), atualizar = renderer.shadowMap.autoUpdate;
      renderer.getClearColor(cor);
      try {
        cena.background = null;
        renderer.shadowMap.autoUpdate = false;
        renderer.setClearColor(0, 0);
        renderer.setRenderTarget(alvo);
        renderer.render(cena, espelho);
      } finally {
        renderer.setRenderTarget(anterior);
        renderer.setClearColor(cor, alfa);
        renderer.shadowMap.autoUpdate = atualizar;
        cena.background = fundo;
      }
      a.uReflexo.value = alvo.texture;
      a.uVistaRefletida.value.copy(projecao);
      a.uTemReflexo.value = 1;
    },
    descartar() { alvo.dispose(); },
  };
}
