/** O posto é público. A posição do comandante só pode vir da visão local. */
export function identificarComandante(fase: string | undefined, lado: number, tipo: string, visivel: boolean): string {
  return fase === 'fase-07-itabaiana' && lado === 1 && tipo === 'knight' && visivel ? 'Vicente' : '';
}

/** Rumo em linha reta. Não sugere que a passagem esteja desimpedida. */
export function rumoDaTropa(dx: number, dy: number, distancia: number): string {
  const setor = (Math.round(Math.atan2(dy, dx) * 4 / Math.PI) + 8) % 8;
  return '→↘↓↙←↖↑↗'.charAt(setor) + '  Tropa · ' + String(Math.round(distancia)) + ' casas em linha reta';
}
