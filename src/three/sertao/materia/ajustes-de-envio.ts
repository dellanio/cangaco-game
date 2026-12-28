// K-ENTREGA-CPU-NA-RADEON — os ajustes de envio de textura (`UNPACK_*`) respondidos de memoria.
//
// O envio parcial do Three (`updateTexture`, r180) le os tres com `getParameter` antes de mudar e devolve depois. Quem os define e so a
// pagina, mas o navegador vai perguntar a placa, e a resposta so vem quando ela termina tudo o que tem na fila: na Radeon isso era de
// 63% a 72% do tempo do processador. O lote das casas e da gente manda um pedaco de textura por quadro, e pagava a espera em todos.

/** Troca, neste contexto, a pergunta por lembranca. O ajuste continua indo para a placa; so a leitura deixa de ir. */
export function lembrarAjustesDeEnvio(gl: WebGL2RenderingContext): void {
  // o valor de fabrica dos cinco e zero
  const ajustes = new Map<number, number>();
  const zerar = (): void => { for (const p of [gl.UNPACK_ROW_LENGTH, gl.UNPACK_SKIP_PIXELS, gl.UNPACK_SKIP_ROWS, gl.UNPACK_IMAGE_HEIGHT, gl.UNPACK_SKIP_IMAGES]) ajustes.set(p, 0); };
  zerar();
  const perguntar = gl.getParameter.bind(gl);
  const ajustar = gl.pixelStorei.bind(gl);
  gl.getParameter = (p: number): unknown => ajustes.get(p) ?? perguntar(p);
  gl.pixelStorei = (p: number, v: number | boolean): void => { if (ajustes.has(p)) ajustes.set(p, Number(v)); ajustar(p, v); };
  // a placa que caiu volta com tudo de fabrica
  gl.canvas.addEventListener('webglcontextrestored', zerar);
}
