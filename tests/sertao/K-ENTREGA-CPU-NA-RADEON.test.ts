// O envio parcial de textura do Three pergunta a placa, a cada quadro, tres ajustes que a propria pagina definiu, e a pergunta espera
// a placa terminar tudo o que tem na fila. Aqui a pagina responde de memoria. O tempo se mede em tools/sertao/perfil-do-processador.mjs.
import { describe, expect, it } from 'vitest';
import { lembrarAjustesDeEnvio } from '../../src/three/sertao/materia/ajustes-de-envio';

const UNPACK_ROW_LENGTH = 0x0cf2; const UNPACK_SKIP_ROWS = 0x0cf3; const UNPACK_SKIP_PIXELS = 0x0cf4; const UNPACK_ALIGNMENT = 0x0cf5; const VIEWPORT = 0x0ba2;

function placaFalsa(): { gl: WebGL2RenderingContext; perguntas: number[]; guardado: Map<number, unknown>; tela: EventTarget } {
  const perguntas: number[] = []; const guardado = new Map<number, unknown>([[UNPACK_ALIGNMENT, 4], [VIEWPORT, 'a janela']]); const tela = new EventTarget();
  const gl = {
    UNPACK_ROW_LENGTH, UNPACK_SKIP_ROWS, UNPACK_SKIP_PIXELS, UNPACK_IMAGE_HEIGHT: 0x806e, UNPACK_SKIP_IMAGES: 0x806d, canvas: tela,
    getParameter(p: number): unknown { perguntas.push(p); return guardado.get(p) ?? 0; },
    pixelStorei(p: number, v: number): void { guardado.set(p, v); },
  };
  return { gl: gl as unknown as WebGL2RenderingContext, perguntas, guardado, tela };
}

describe('K-ENTREGA-CPU-NA-RADEON', () => {
  it('os ajustes de envio saem da memoria da pagina, com o valor certo, e a placa nao e perguntada', () => {
    const { gl, perguntas, guardado } = placaFalsa();
    lembrarAjustesDeEnvio(gl);
    expect([gl.getParameter(UNPACK_ROW_LENGTH), gl.getParameter(UNPACK_SKIP_PIXELS), gl.getParameter(UNPACK_SKIP_ROWS)]).toEqual([0, 0, 0]);
    gl.pixelStorei(UNPACK_ROW_LENGTH, 1024); gl.pixelStorei(UNPACK_SKIP_ROWS, 7);
    expect([gl.getParameter(UNPACK_ROW_LENGTH), gl.getParameter(UNPACK_SKIP_PIXELS), gl.getParameter(UNPACK_SKIP_ROWS)]).toEqual([1024, 0, 7]);
    expect(perguntas).toEqual([]);
    // o ajuste continua chegando a placa
    expect([guardado.get(UNPACK_ROW_LENGTH), guardado.get(UNPACK_SKIP_ROWS)]).toEqual([1024, 7]);
  });

  it('todo o resto continua sendo pergunta a placa', () => {
    const { gl, perguntas } = placaFalsa();
    lembrarAjustesDeEnvio(gl);
    expect([gl.getParameter(VIEWPORT), gl.getParameter(UNPACK_ALIGNMENT)]).toEqual(['a janela', 4]);
    expect(perguntas).toEqual([VIEWPORT, UNPACK_ALIGNMENT]);
  });

  it('a placa que caiu e voltou recomeca do zero, e a memoria tambem', () => {
    const { gl, tela } = placaFalsa();
    lembrarAjustesDeEnvio(gl);
    gl.pixelStorei(UNPACK_ROW_LENGTH, 512);
    tela.dispatchEvent(new Event('webglcontextrestored'));
    expect(gl.getParameter(UNPACK_ROW_LENGTH)).toBe(0);
  });
});
