/** O posto é público. A posição do comandante só pode vir da visão local. */
export function identificarComandante(fase: string | undefined, lado: number, tipo: string, visivel: boolean): string {
  return fase === 'fase-07-itabaiana' && lado === 1 && tipo === 'knight' && visivel ? 'Vicente' : '';
}

/** Rumo em linha reta. Não sugere que a passagem esteja desimpedida. */
export function rumoDaTropa(dx: number, dy: number, distancia: number): string {
  const setor = (Math.round(Math.atan2(dy, dx) * 4 / Math.PI) + 8) % 8;
  return '→↘↓↙←↖↑↗'.charAt(setor) + '  Tropa · ' + String(Math.round(distancia)) + ' casas em linha reta';
}

/** Vista de orientação, alinhada ao mapa. Só recebe a posição pública do
 * posto e uma unidade local. Não consulta a rota nem posições inimigas. */
export function enquadrarPosto(largura: number, altura: number, dx: number, dz: number): number {
  return Math.max(10, Math.min(32, largura * 0.68 / Math.max(1, Math.abs(dx)), altura * 0.48 / Math.max(1, Math.abs(dz))));
}
